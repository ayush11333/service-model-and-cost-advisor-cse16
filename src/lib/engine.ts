import {
  RATE_CARD,
  SYSTEM_PARAMETERS,
  type IaasSizeKey,
} from "@/config/system";
import { recommendModels } from "./recommendation";
import type {
  BreakEvenAnalysis,
  BreakEvenPoint,
  CostOptionBreakdown,
  ElasticityHourPoint,
  ElasticitySimulation,
  EstimateResponse,
  MixedPlanResult,
  TrafficStats,
  WorkloadInput,
} from "./types";

function round2(n: number): number {
  return Math.round(n * 100) / 100;
}

function formatHourLabel(hour: number): string {
  return `${hour.toString().padStart(2, "0")}:00`;
}

/**
 * Page 1 formula:
 * instances needed in an hour = ceiling(rps ÷ (instance capacity × target utilisation)),
 * never below minimum instances.
 */
export function calculateInstancesNeeded(
  rps: number,
  capacityRps: number
): number {
  if (rps <= 0) return SYSTEM_PARAMETERS.minInstances;
  const effectiveCap = capacityRps * SYSTEM_PARAMETERS.targetUtilisation;
  return Math.max(
    SYSTEM_PARAMETERS.minInstances,
    Math.ceil(rps / effectiveCap)
  );
}

export function computeTrafficStats(trafficCurve: number[]): TrafficStats {
  let peakRps = -Infinity;
  let minRps = Infinity;
  let sumRps = 0;
  let peakHour = 0;
  let quietestHour = 0;

  trafficCurve.forEach((rps, hour) => {
    sumRps += rps;
    if (rps > peakRps) {
      peakRps = rps;
      peakHour = hour;
    }
    if (rps < minRps) {
      minRps = rps;
      quietestHour = hour;
    }
  });

  const avgRps = sumRps / trafficCurve.length;
  const peakToAvgRatio = avgRps > 0 ? peakRps / avgRps : 1;

  return {
    peakRps: round2(peakRps),
    minRps: round2(minRps),
    avgRps: round2(avgRps),
    totalDailyRequests: Math.round(sumRps * 3600),
    peakToAvgRatio: round2(peakToAvgRatio),
    peakHour,
    quietestHour,
  };
}

/**
 * Simulates hourly elasticity with the mandatory 1-hour scale-up delay.
 * In a repeating 24-hour cycle, instances serving in hour h are those already
 * running/ordered from hour (h - 1 mod 24). When needed[h] > available[h],
 * the new instances only come online next hour, causing an SLA breach in hour h.
 */
export function simulateElasticity(
  trafficCurve: number[],
  optionKey: IaasSizeKey | "paas",
  label: string,
  capacityRps: number,
  hourlyRateInr: number
): ElasticitySimulation {
  const neededByHour = trafficCurve.map((rps) =>
    calculateInstancesNeeded(rps, capacityRps)
  );

  const peakInstances = Math.max(...neededByHour);
  const minInstancesUsed = Math.min(...neededByHour);
  const dailyElasticInstanceHours = neededByHour.reduce((a, b) => a + b, 0);
  const dailyFixedInstanceHours = peakInstances * SYSTEM_PARAMETERS.hoursPerDay;

  const hourly: ElasticityHourPoint[] = neededByHour.map((needed, hour) => {
    const prevHour = (hour + SYSTEM_PARAMETERS.hoursPerDay - SYSTEM_PARAMETERS.scaleUpDelayHours) % SYSTEM_PARAMETERS.hoursPerDay;
    const available = neededByHour[prevHour];
    const rps = trafficCurve[hour];
    const effectiveCapacityRps = round2(
      available * capacityRps * SYSTEM_PARAMETERS.targetUtilisation
    );
    const rawCapacityRps = round2(available * capacityRps);
    const isSlaBreach = needed > available;
    const instanceDeficit = Math.max(0, needed - available);
    const rpsShortfallVsTarget = isSlaBreach
      ? round2(Math.max(0, rps - effectiveCapacityRps))
      : 0;

    return {
      hour,
      label: formatHourLabel(hour),
      rps: round2(rps),
      neededInstances: needed,
      availableInstances: available,
      fixedPeakInstances: peakInstances,
      effectiveCapacityRps,
      rawCapacityRps,
      isSlaBreach,
      instanceDeficit,
      rpsShortfallVsTarget,
    };
  });

  const slaBreachDetails = hourly.filter((p) => p.isSlaBreach);
  const slaBreachHours = slaBreachDetails.map((p) => p.hour);

  const overProvisioningWastePct =
    dailyFixedInstanceHours > 0
      ? round2(
          ((dailyFixedInstanceHours - dailyElasticInstanceHours) /
            dailyFixedInstanceHours) *
            100
        )
      : 0;

  const fixedMonthlyComputeInr = round2(
    peakInstances * hourlyRateInr * SYSTEM_PARAMETERS.hoursPerMonth
  );
  const elasticMonthlyComputeInr = round2(
    dailyElasticInstanceHours * hourlyRateInr * SYSTEM_PARAMETERS.daysPerMonth
  );
  const moneySavedMonthlyInr = round2(
    fixedMonthlyComputeInr - elasticMonthlyComputeInr
  );
  const moneySavedPct =
    fixedMonthlyComputeInr > 0
      ? round2((moneySavedMonthlyInr / fixedMonthlyComputeInr) * 100)
      : 0;

  return {
    optionKey,
    label,
    capacityRps,
    hourlyRateInr,
    peakInstances,
    minInstancesUsed,
    avgNeededInstances: round2(
      dailyElasticInstanceHours / SYSTEM_PARAMETERS.hoursPerDay
    ),
    dailyElasticInstanceHours,
    dailyFixedInstanceHours,
    overProvisioningWastePct,
    fixedMonthlyComputeInr,
    elasticMonthlyComputeInr,
    moneySavedMonthlyInr,
    moneySavedPct,
    slaBreachHours,
    slaBreachDetails,
    hourly,
  };
}

/**
 * Bonus feature: Automatically finds the cheapest mixed plan across all
 * 3 IaaS VM sizes and every possible count of reserved base instances (0..peak).
 */
export function calculateMixedPlan(
  trafficCurve: number[],
  storageMonthlyInr: number,
  transferMonthlyInr: number
): MixedPlanResult {
  const vmSizes: IaasSizeKey[] = ["small", "medium", "large"];
  const bySize: MixedPlanResult["bySize"] = [];

  let best: MixedPlanResult | null = null;

  for (const vmSize of vmSizes) {
    const tier = RATE_CARD.iaas[vmSize];
    const neededByHour = trafficCurve.map((rps) =>
      calculateInstancesNeeded(rps, tier.capacityRps)
    );
    const peakInstances = Math.max(...neededByHour);
    const reservedHourlyRate =
      tier.hourlyRateInr * (1 - RATE_CARD.reservedDiscountRate);

    let bestForSizeTotal = Infinity;
    let bestRForSize = 0;

    for (let r = 0; r <= peakInstances; r++) {
      const reservedMonthlyComputeInr = round2(
        r * reservedHourlyRate * SYSTEM_PARAMETERS.hoursPerMonth
      );
      const dailyBurstInstanceHours = neededByHour.reduce(
        (sum, needed) => sum + Math.max(0, needed - r),
        0
      );
      const onDemandMonthlyComputeInr = round2(
        dailyBurstInstanceHours *
          tier.hourlyRateInr *
          SYSTEM_PARAMETERS.daysPerMonth
      );
      const computeMonthlyInr = round2(
        reservedMonthlyComputeInr + onDemandMonthlyComputeInr
      );
      const totalMonthlyInr = round2(
        computeMonthlyInr + storageMonthlyInr + transferMonthlyInr
      );

      if (totalMonthlyInr < bestForSizeTotal) {
        bestForSizeTotal = totalMonthlyInr;
        bestRForSize = r;
      }

      if (!best || totalMonthlyInr < best.totalMonthlyInr) {
        const pureOnDemandMonthly =
          neededByHour.reduce((sum, n) => sum + n, 0) *
            tier.hourlyRateInr *
            SYSTEM_PARAMETERS.daysPerMonth +
          storageMonthlyInr +
          transferMonthlyInr;
        const pureReservedMonthly =
          peakInstances * reservedHourlyRate * SYSTEM_PARAMETERS.hoursPerMonth +
          storageMonthlyInr +
          transferMonthlyInr;
        const fixedPeakMonthly =
          peakInstances * tier.hourlyRateInr * SYSTEM_PARAMETERS.hoursPerMonth +
          storageMonthlyInr +
          transferMonthlyInr;

        best = {
          vmSize,
          vmLabel: `${tier.label} (${tier.specs})`,
          reservedInstances: r,
          peakInstances,
          maxOnDemandBurst: Math.max(0, peakInstances - r),
          reservedMonthlyComputeInr,
          onDemandMonthlyComputeInr,
          computeMonthlyInr,
          storageMonthlyInr,
          transferMonthlyInr,
          totalMonthlyInr,
          savingsVsOnDemandInr: round2(pureOnDemandMonthly - totalMonthlyInr),
          savingsVsReservedInr: round2(pureReservedMonthly - totalMonthlyInr),
          savingsVsFixedPeakInr: round2(fixedPeakMonthly - totalMonthlyInr),
          hourlyMix: neededByHour.map((needed, hour) => ({
            hour,
            label: formatHourLabel(hour),
            needed,
            reservedUsed: Math.min(r, needed),
            onDemandUsed: Math.max(0, needed - r),
          })),
          bySize,
        };
      }
    }

    bySize.push({
      vmSize,
      vmLabel: `${tier.label} (${tier.specs})`,
      reservedInstances: bestRForSize,
      peakInstances,
      totalMonthlyInr: round2(bestForSizeTotal),
    });
  }

  return best!;
}

/**
 * Bonus feature: Month in which cumulative on-premise cost (upfront CapEx +
 * monthly power & upkeep) becomes cheaper than cumulative cloud spending.
 */
export function calculateBreakEven(
  onPremServersRequired: number,
  comparedCloudLabel: string,
  comparedCloudMonthlyInr: number,
  onDemandBestMonthlyInr: number,
  mixedPlanMonthlyInr: number
): BreakEvenAnalysis {
  const onPremCapexTotalInr = round2(
    onPremServersRequired * RATE_CARD.onPremise.oneTimeCapexInr
  );
  const onPremMonthlyOpexInr = round2(
    onPremServersRequired * RATE_CARD.onPremise.monthlyOpexInr
  );
  const onPremMonthlyAmortisedInr = round2(
    onPremCapexTotalInr / SYSTEM_PARAMETERS.onPremAmortisationMonths
  );

  let breakEvenMonth: number | null = null;
  let breakEvenSummary: string;

  if (comparedCloudMonthlyInr <= onPremMonthlyOpexInr) {
    breakEvenSummary =
      "Never — the selected cloud plan costs less per month than on-premise power & upkeep alone.";
  } else {
    breakEvenMonth = Math.ceil(
      onPremCapexTotalInr / (comparedCloudMonthlyInr - onPremMonthlyOpexInr)
    );
    breakEvenSummary = `Month ${breakEvenMonth} (${(breakEvenMonth / 12).toFixed(
      1
    )} years) — on-premise overtakes ${comparedCloudLabel} after upfront CapEx pays back.`;
  }

  const horizon = Math.max(
    SYSTEM_PARAMETERS.breakEvenHorizonMonths,
    breakEvenMonth ? Math.min(120, breakEvenMonth + 12) : 60
  );

  const series: BreakEvenPoint[] = [];
  for (let m = 0; m <= horizon; m++) {
    series.push({
      month: m,
      onPremiseCumulativeInr: round2(
        onPremCapexTotalInr + onPremMonthlyOpexInr * m
      ),
      cloudBestCumulativeInr: round2(comparedCloudMonthlyInr * m),
      onDemandBestCumulativeInr: round2(onDemandBestMonthlyInr * m),
      mixedPlanCumulativeInr: round2(mixedPlanMonthlyInr * m),
    });
  }

  return {
    onPremServersRequired,
    onPremCapexTotalInr,
    onPremMonthlyOpexInr,
    onPremMonthlyAmortisedInr,
    comparedCloudLabel,
    comparedCloudMonthlyInr,
    breakEvenMonth,
    breakEvenSummary,
    series,
  };
}

/**
 * Full workload estimator powering both the interactive UI and POST /api/estimate.
 */
export function estimateWorkload(rawInput: WorkloadInput): EstimateResponse {
  const workload = {
    name: rawInput.name?.trim() || "Untitled Workload",
    description: rawInput.description?.trim() || "",
    users: rawInput.users,
    trafficCurve: rawInput.trafficCurve.map((v) => Math.max(0, v)),
    storageGb: rawInput.storageGb,
    dataOutGb: rawInput.dataOutGb,
    osLevelControl: Boolean(rawInput.osLevelControl),
    dataOnCampus: Boolean(rawInput.dataOnCampus),
    communityShared: Boolean(rawInput.communityShared),
  };

  const trafficStats = computeTrafficStats(workload.trafficCurve);
  const storageMonthlyInr = round2(
    workload.storageGb * RATE_CARD.storagePerGbMonthInr
  );
  const transferMonthlyInr = round2(
    workload.dataOutGb * RATE_CARD.dataTransferOutPerGbInr
  );

  // Elasticity simulations for every VM size + PaaS
  const simulations: Record<IaasSizeKey | "paas", ElasticitySimulation> = {
    small: simulateElasticity(
      workload.trafficCurve,
      "small",
      `${RATE_CARD.iaas.small.label} (${RATE_CARD.iaas.small.specs})`,
      RATE_CARD.iaas.small.capacityRps,
      RATE_CARD.iaas.small.hourlyRateInr
    ),
    medium: simulateElasticity(
      workload.trafficCurve,
      "medium",
      `${RATE_CARD.iaas.medium.label} (${RATE_CARD.iaas.medium.specs})`,
      RATE_CARD.iaas.medium.capacityRps,
      RATE_CARD.iaas.medium.hourlyRateInr
    ),
    large: simulateElasticity(
      workload.trafficCurve,
      "large",
      `${RATE_CARD.iaas.large.label} (${RATE_CARD.iaas.large.specs})`,
      RATE_CARD.iaas.large.capacityRps,
      RATE_CARD.iaas.large.hourlyRateInr
    ),
    paas: simulateElasticity(
      workload.trafficCurve,
      "paas",
      RATE_CARD.paas.label,
      RATE_CARD.paas.capacityRps,
      RATE_CARD.paas.hourlyRateInr
    ),
  };

  // All IaaS On-Demand options
  const vmKeys: IaasSizeKey[] = ["small", "medium", "large"];
  const iaasOnDemandAll: CostOptionBreakdown[] = vmKeys.map((key) => {
    const tier = RATE_CARD.iaas[key];
    const sim = simulations[key];
    const totalMonthlyInr = round2(
      sim.elasticMonthlyComputeInr + storageMonthlyInr + transferMonthlyInr
    );
    return {
      id: `iaas_on_demand_${key}` as CostOptionBreakdown["id"],
      label: `${tier.label} (On-Demand)`,
      category: "IaaS On-Demand",
      serviceModel: "IaaS",
      computeMonthlyInr: sim.elasticMonthlyComputeInr,
      storageMonthlyInr,
      transferMonthlyInr,
      totalMonthlyInr,
      notes: `${tier.specs} · ₹${tier.hourlyRateInr}/hr · Peak ${sim.peakInstances} VM(s) · Elastic scaling`,
      peakInstances: sim.peakInstances,
      avgInstances: sim.avgNeededInstances,
      dailyInstanceHours: sim.dailyElasticInstanceHours,
    };
  });

  // All IaaS Reserved options (40% off, 720 hours/month, sized for peak)
  const iaasReservedAll: CostOptionBreakdown[] = vmKeys.map((key) => {
    const tier = RATE_CARD.iaas[key];
    const sim = simulations[key];
    const discountedRate = tier.hourlyRateInr * (1 - RATE_CARD.reservedDiscountRate);
    const computeMonthlyInr = round2(
      sim.peakInstances * discountedRate * SYSTEM_PARAMETERS.hoursPerMonth
    );
    const totalMonthlyInr = round2(
      computeMonthlyInr + storageMonthlyInr + transferMonthlyInr
    );
    return {
      id: `iaas_reserved_${key}` as CostOptionBreakdown["id"],
      label: `${tier.label} (Reserved)`,
      category: "IaaS Reserved",
      serviceModel: "IaaS",
      computeMonthlyInr,
      storageMonthlyInr,
      transferMonthlyInr,
      totalMonthlyInr,
      notes: `${tier.specs} · 40% off (₹${round2(discountedRate)}/hr) × ${sim.peakInstances} VM(s) × 720 hrs`,
      peakInstances: sim.peakInstances,
      avgInstances: sim.peakInstances,
      dailyInstanceHours: sim.peakInstances * SYSTEM_PARAMETERS.hoursPerDay,
    };
  });

  const bestIaasOnDemand = iaasOnDemandAll.reduce((a, b) =>
    a.totalMonthlyInr <= b.totalMonthlyInr ? a : b
  );
  const bestIaasReserved = iaasReservedAll.reduce((a, b) =>
    a.totalMonthlyInr <= b.totalMonthlyInr ? a : b
  );

  const bestIaasOnDemandSize = bestIaasOnDemand.id.replace(
    "iaas_on_demand_",
    ""
  ) as IaasSizeKey;
  const bestIaasReservedSize = bestIaasReserved.id.replace(
    "iaas_reserved_",
    ""
  ) as IaasSizeKey;

  // PaaS option
  const paasSim = simulations.paas;
  const paasOption: CostOptionBreakdown = {
    id: "paas",
    label: RATE_CARD.paas.label,
    category: "PaaS",
    serviceModel: "PaaS",
    computeMonthlyInr: paasSim.elasticMonthlyComputeInr,
    storageMonthlyInr,
    transferMonthlyInr,
    totalMonthlyInr: round2(
      paasSim.elasticMonthlyComputeInr + storageMonthlyInr + transferMonthlyInr
    ),
    notes: `₹${RATE_CARD.paas.hourlyRateInr}/hr · 150 req/s/inst · Peak ${paasSim.peakInstances} instance(s)`,
    peakInstances: paasSim.peakInstances,
    avgInstances: paasSim.avgNeededInstances,
    dailyInstanceHours: paasSim.dailyElasticInstanceHours,
  };

  // SaaS option (unlimited capacity; storage & transfer included in per-user subscription)
  const saasComputeMonthlyInr = round2(
    workload.users * RATE_CARD.saas.perUserMonthlyInr
  );
  const saasOption: CostOptionBreakdown = {
    id: "saas",
    label: RATE_CARD.saas.label,
    category: "SaaS",
    serviceModel: "SaaS",
    computeMonthlyInr: saasComputeMonthlyInr,
    storageMonthlyInr: 0,
    transferMonthlyInr: 0,
    totalMonthlyInr: saasComputeMonthlyInr,
    notes: `₹${RATE_CARD.saas.perUserMonthlyInr}/user/mo × ${workload.users} user(s) · Storage & transfer included`,
    peakInstances: null,
    avgInstances: null,
    dailyInstanceHours: null,
  };

  // On-premise option (= VM Large, 400 req/s)
  const onPremServersRequired = calculateInstancesNeeded(
    trafficStats.peakRps,
    RATE_CARD.onPremise.capacityRps
  );
  const onPremAmortisedCapex = round2(
    (onPremServersRequired * RATE_CARD.onPremise.oneTimeCapexInr) /
      SYSTEM_PARAMETERS.onPremAmortisationMonths
  );
  const onPremMonthlyOpex = round2(
    onPremServersRequired * RATE_CARD.onPremise.monthlyOpexInr
  );
  const onPremComputeMonthlyInr = round2(
    onPremAmortisedCapex + onPremMonthlyOpex
  );
  const onPremOption: CostOptionBreakdown = {
    id: "on_premise",
    label: `On-Premise (${onPremServersRequired} server${
      onPremServersRequired > 1 ? "s" : ""
    })`,
    category: "On-Premise",
    serviceModel: "On-Premise",
    computeMonthlyInr: onPremComputeMonthlyInr,
    storageMonthlyInr: 0,
    transferMonthlyInr: 0,
    totalMonthlyInr: onPremComputeMonthlyInr,
    notes: `CapEx ₹${Math.round(onPremAmortisedCapex).toLocaleString(
      "en-IN"
    )}/mo (36-mo amort.) + OpEx ₹${Math.round(onPremMonthlyOpex).toLocaleString(
      "en-IN"
    )}/mo · Local storage/LAN`,
    peakInstances: onPremServersRequired,
    avgInstances: onPremServersRequired,
    dailyInstanceHours: onPremServersRequired * SYSTEM_PARAMETERS.hoursPerDay,
  };

  // Bonus: Mixed plan (reserved base + on-demand peak)
  const mixedPlan = calculateMixedPlan(
    workload.trafficCurve,
    storageMonthlyInr,
    transferMonthlyInr
  );
  const mixedOption: CostOptionBreakdown = {
    id: "mixed_plan",
    label: `Mixed Plan (${RATE_CARD.iaas[mixedPlan.vmSize].label.replace("IaaS ", "")})`,
    category: "Mixed Plan",
    serviceModel: "IaaS",
    computeMonthlyInr: mixedPlan.computeMonthlyInr,
    storageMonthlyInr,
    transferMonthlyInr,
    totalMonthlyInr: mixedPlan.totalMonthlyInr,
    notes: `${mixedPlan.reservedInstances} reserved base + up to ${mixedPlan.maxOnDemandBurst} on-demand burst`,
    peakInstances: mixedPlan.peakInstances,
    avgInstances: simulations[mixedPlan.vmSize].avgNeededInstances,
    dailyInstanceHours: simulations[mixedPlan.vmSize].dailyElasticInstanceHours,
  };

  const summary: CostOptionBreakdown[] = [
    bestIaasOnDemand,
    bestIaasReserved,
    paasOption,
    saasOption,
    onPremOption,
    mixedOption,
  ];

  const cheapestOverall = summary.reduce((a, b) =>
    a.totalMonthlyInr <= b.totalMonthlyInr ? a : b
  );
  cheapestOverall.isRecommendedCheapest = true;

  const cloudOptionsOnly = summary.filter((o) => o.serviceModel !== "On-Premise");
  const cheapestCloudOption = cloudOptionsOnly.reduce((a, b) =>
    a.totalMonthlyInr <= b.totalMonthlyInr ? a : b
  );

  // Break-even compares On-Premise against the best cloud option (excluding SaaS only if comparing infrastructure? Actually use cheapest cloud infra or cheapest cloud option overall — comparing best cloud infra option (IaaS/PaaS/Mixed) is most accurate for server buy-vs-rent!)
  const cloudInfraOptions = [
    bestIaasOnDemand,
    bestIaasReserved,
    paasOption,
    mixedOption,
  ];
  const bestCloudInfra = cloudInfraOptions.reduce((a, b) =>
    a.totalMonthlyInr <= b.totalMonthlyInr ? a : b
  );

  const breakEven = calculateBreakEven(
    onPremServersRequired,
    bestCloudInfra.label,
    bestCloudInfra.totalMonthlyInr,
    bestIaasOnDemand.totalMonthlyInr,
    mixedOption.totalMonthlyInr
  );

  // Recommendation engine
  const recommendation = recommendModels({
    workload,
    trafficStats,
    bestIaasOnDemandMonthlyInr: bestIaasOnDemand.totalMonthlyInr,
    bestIaasReservedMonthlyInr: bestIaasReserved.totalMonthlyInr,
    mixedPlanMonthlyInr: mixedOption.totalMonthlyInr,
    paasMonthlyInr: paasOption.totalMonthlyInr,
    saasMonthlyInr: saasOption.totalMonthlyInr,
  });

  // Default elasticity simulator view follows recommendation or cheapest VM
  const defaultKey: IaasSizeKey | "paas" =
    recommendation.serviceModel === "PaaS" ? "paas" : bestIaasOnDemandSize;

  return {
    workload,
    parameters: {
      targetUtilisation: SYSTEM_PARAMETERS.targetUtilisation,
      minInstances: SYSTEM_PARAMETERS.minInstances,
      scaleUpDelayHours: SYSTEM_PARAMETERS.scaleUpDelayHours,
      hoursPerMonth: SYSTEM_PARAMETERS.hoursPerMonth,
      daysPerMonth: SYSTEM_PARAMETERS.daysPerMonth,
      onPremAmortisationMonths: SYSTEM_PARAMETERS.onPremAmortisationMonths,
    },
    trafficStats,
    recommendation,
    costComparison: {
      summary,
      iaasOnDemandAll,
      iaasReservedAll,
      bestIaasOnDemandSize,
      bestIaasReservedSize,
      cheapestOptionId: cheapestOverall.id,
      cheapestCloudOptionId: cheapestCloudOption.id,
    },
    mixedPlan,
    elasticity: {
      defaultKey,
      simulations,
    },
    breakEven,
    generatedAt: new Date().toISOString(),
  };
}
