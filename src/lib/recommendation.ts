import {
  RECOMMENDATION_THRESHOLDS,
  SYSTEM_PARAMETERS,
} from "@/config/system";
import type {
  RecommendationResult,
  RuleTrigger,
  TrafficStats,
  WorkloadInput,
} from "./types";

/**
 * Single source of truth for EVERY recommendation rule.
 * Rendered directly on /how-we-decide and executed by recommendModels().
 */
export const RECOMMENDATION_RULES: RuleTrigger[] = [
  {
    id: "SM-1",
    category: "service_model",
    result: "IaaS",
    title: "OS-level control required",
    condition: "osLevelControl === true",
    explanation:
      "When a workload requires root access, custom kernels, or system daemons, only Infrastructure as a Service (IaaS) exposes the operating system layer.",
  },
  {
    id: "SM-2",
    category: "service_model",
    result: "SaaS",
    title: "SaaS is the most economical managed option",
    condition:
      "!osLevelControl && !dataOnCampus && SaaS total ≤ cheapest IaaS & PaaS total",
    explanation:
      "For small teams or low-usage tools where a ₹150/user/month subscription beats running even a single minimum instance 24×7, SaaS eliminates operational effort and lowers cost.",
  },
  {
    id: "SM-3",
    category: "service_model",
    result: "IaaS",
    title: "Steady high-throughput workload suits reserved/mixed IaaS",
    condition: `!osLevelControl && peakToAvgRatio ≤ ${RECOMMENDATION_THRESHOLDS.burstyPeakToAvgRatio} && peakRps ≥ ${RECOMMENDATION_THRESHOLDS.steadyIaasMinPeakRps} && best reserved/mixed IaaS < PaaS`,
    explanation:
      "Predictable, high-volume workloads benefit from IaaS reserved pricing (40% off) or a mixed reserved + on-demand plan, beating PaaS hourly rates.",
  },
  {
    id: "SM-4",
    category: "service_model",
    result: "PaaS",
    title: "Bursty traffic or lowest operational overhead",
    condition: `!osLevelControl && (peakToAvgRatio > ${RECOMMENDATION_THRESHOLDS.burstyPeakToAvgRatio} || PaaS ≤ cheapest IaaS)`,
    explanation:
      "Platform as a Service (PaaS) scales one instance at a time with zero OS patching overhead, ideal for student startups and spiky web/mobile traffic.",
  },
  {
    id: "SM-5",
    category: "service_model",
    result: "IaaS",
    title: "Lowest raw compute cost fallback",
    condition: "Default when IaaS is strictly cheaper than PaaS and SaaS",
    explanation:
      "Falls back to IaaS when raw virtual machines yield the lowest simulated monthly cost among the available cloud options.",
  },
  {
    id: "DM-1",
    category: "deployment_model",
    result: "Hybrid",
    title: "On-campus data residency with spiky demand",
    condition: `dataOnCampus === true && peakToAvgRatio > ${RECOMMENDATION_THRESHOLDS.hybridBurstRatio}`,
    explanation:
      "Sensitive records remain on private campus infrastructure while elastic public-cloud compute absorbs sudden peak bursts (cloud bursting) without buying idle servers.",
  },
  {
    id: "DM-2",
    category: "deployment_model",
    result: "Private",
    title: "Strict on-campus residency with predictable traffic",
    condition: `dataOnCampus === true && peakToAvgRatio ≤ ${RECOMMENDATION_THRESHOLDS.hybridBurstRatio}`,
    explanation:
      "All data and compute remain on dedicated campus servers or a private cloud when traffic is steady enough to avoid costly over-provisioning.",
  },
  {
    id: "DM-3",
    category: "deployment_model",
    result: "Community",
    title: "Shared multi-institution workload",
    condition: "dataOnCampus === false && communityShared === true",
    explanation:
      "When several colleges, labs, or departments share compliance requirements and infrastructure costs, a community cloud balances governance and economy.",
  },
  {
    id: "DM-4",
    category: "deployment_model",
    result: "Public",
    title: "Cloud-native public deployment",
    condition: "dataOnCampus === false && !communityShared",
    explanation:
      "With no on-campus residency restriction, the public cloud provides maximum on-demand elasticity, measured service billing, and zero upfront hardware CapEx.",
  },
];

export interface RecommendInputs {
  workload: WorkloadInput;
  trafficStats: TrafficStats;
  bestIaasOnDemandMonthlyInr: number;
  bestIaasReservedMonthlyInr: number;
  mixedPlanMonthlyInr: number;
  paasMonthlyInr: number;
  saasMonthlyInr: number;
}

export function recommendModels(inputs: RecommendInputs): RecommendationResult {
  const {
    workload,
    trafficStats,
    bestIaasOnDemandMonthlyInr,
    bestIaasReservedMonthlyInr,
    mixedPlanMonthlyInr,
    paasMonthlyInr,
    saasMonthlyInr,
  } = inputs;

  const bestIaasAny = Math.min(
    bestIaasOnDemandMonthlyInr,
    bestIaasReservedMonthlyInr,
    mixedPlanMonthlyInr
  );
  const ratio = Number(trafficStats.peakToAvgRatio.toFixed(2));
  const peak = Math.round(trafficStats.peakRps);
  const avg = Math.round(trafficStats.avgRps);

  // ---- Service Model Decision ----
  let serviceModel: RecommendationResult["serviceModel"];
  let serviceRuleId: string;
  const serviceReasons: string[] = [];

  if (workload.osLevelControl) {
    serviceModel = "IaaS";
    serviceRuleId = "SM-1";
    serviceReasons.push(
      "You selected OS-level control, which requires direct root/kernel access that PaaS and SaaS hide."
    );
    serviceReasons.push(
      `With peak traffic of ${peak} req/s (avg ${avg} req/s, ratio ${ratio}×), IaaS lets you size VMs and apply reserved/mixed discounts.`
    );
  } else if (
    !workload.dataOnCampus &&
    saasMonthlyInr <= Math.min(bestIaasAny, paasMonthlyInr)
  ) {
    serviceModel = "SaaS";
    serviceRuleId = "SM-2";
    serviceReasons.push(
      `With ${workload.users} user(s) and no OS-level control needed, SaaS costs ₹${Math.round(
        saasMonthlyInr
      ).toLocaleString("en-IN")}/mo — cheaper than PaaS (₹${Math.round(
        paasMonthlyInr
      ).toLocaleString("en-IN")}) and IaaS (₹${Math.round(
        bestIaasAny
      ).toLocaleString("en-IN")}).`
    );
    serviceReasons.push(
      "No instances or scaling policies need to be managed because the provider runs the full application stack."
    );
  } else if (
    trafficStats.peakToAvgRatio <= RECOMMENDATION_THRESHOLDS.burstyPeakToAvgRatio &&
    trafficStats.peakRps >= RECOMMENDATION_THRESHOLDS.steadyIaasMinPeakRps &&
    Math.min(bestIaasReservedMonthlyInr, mixedPlanMonthlyInr) < paasMonthlyInr
  ) {
    serviceModel = "IaaS";
    serviceRuleId = "SM-3";
    serviceReasons.push(
      `Your 24-hour curve is relatively steady (peak-to-average ratio ${ratio}× ≤ ${RECOMMENDATION_THRESHOLDS.burstyPeakToAvgRatio}×) with high peak demand (${peak} req/s).`
    );
    serviceReasons.push(
      `Reserved/Mixed IaaS (₹${Math.round(
        Math.min(bestIaasReservedMonthlyInr, mixedPlanMonthlyInr)
      ).toLocaleString("en-IN")}/mo) beats PaaS (₹${Math.round(
        paasMonthlyInr
      ).toLocaleString("en-IN")}/mo) thanks to the 40% reserved discount over ${SYSTEM_PARAMETERS.hoursPerMonth} monthly hours.`
    );
  } else if (
    trafficStats.peakToAvgRatio > RECOMMENDATION_THRESHOLDS.burstyPeakToAvgRatio ||
    paasMonthlyInr <= bestIaasAny
  ) {
    serviceModel = "PaaS";
    serviceRuleId = "SM-4";
    if (trafficStats.peakToAvgRatio > RECOMMENDATION_THRESHOLDS.burstyPeakToAvgRatio) {
      serviceReasons.push(
        `Your traffic is bursty (peak ${peak} req/s vs average ${avg} req/s — ${ratio}× ratio > ${RECOMMENDATION_THRESHOLDS.burstyPeakToAvgRatio}× threshold), so managed elasticity prevents over-provisioning waste.`
      );
    }
    serviceReasons.push(
      `No OS-level control is needed, so PaaS (₹${Math.round(
        paasMonthlyInr
      ).toLocaleString("en-IN")}/mo) handles patching, deployment, and one-instance-at-a-time scaling automatically.`
    );
    if (bestIaasAny < paasMonthlyInr) {
      serviceReasons.push(
        `Note: Raw IaaS (best ₹${Math.round(bestIaasAny).toLocaleString(
          "en-IN"
        )}/mo) is slightly lower on infrastructure cost, trading lower bills for higher VM management effort.`
      );
    }
  } else {
    serviceModel = "IaaS";
    serviceRuleId = "SM-5";
    serviceReasons.push(
      `IaaS (best ₹${Math.round(bestIaasAny).toLocaleString(
        "en-IN"
      )}/mo) yields the lowest monthly cost compared to PaaS (₹${Math.round(
        paasMonthlyInr
      ).toLocaleString("en-IN")}/mo) and SaaS (₹${Math.round(
        saasMonthlyInr
      ).toLocaleString("en-IN")}/mo).`
    );
    serviceReasons.push(
      `Peak demand is ${peak} req/s with a ${ratio}× peak-to-average ratio.`
    );
  }

  // ---- Deployment Model Decision ----
  let deploymentModel: RecommendationResult["deploymentModel"];
  let deploymentRuleId: string;
  const deploymentReasons: string[] = [];

  if (workload.dataOnCampus) {
    if (trafficStats.peakToAvgRatio > RECOMMENDATION_THRESHOLDS.hybridBurstRatio) {
      deploymentModel = "Hybrid";
      deploymentRuleId = "DM-1";
      deploymentReasons.push(
        "Data must stay on campus, so primary databases and sensitive records stay on local private servers."
      );
      deploymentReasons.push(
        `Because traffic spikes sharply (${ratio}× peak-to-average > ${RECOMMENDATION_THRESHOLDS.hybridBurstRatio}× threshold), bursting stateless web/API traffic to the public cloud avoids buying idle peak hardware.`
      );
    } else {
      deploymentModel = "Private";
      deploymentRuleId = "DM-2";
      deploymentReasons.push(
        "Data must stay on campus to satisfy residency and institutional compliance requirements."
      );
      deploymentReasons.push(
        `Traffic is relatively predictable (${ratio}× peak-to-average ≤ ${RECOMMENDATION_THRESHOLDS.hybridBurstRatio}×), so dedicated private campus infrastructure stays well utilised.`
      );
    }
  } else if (workload.communityShared) {
    deploymentModel = "Community";
    deploymentRuleId = "DM-3";
    deploymentReasons.push(
      "This workload is flagged as shared across multiple colleges or partner departments with common governance needs."
    );
    deploymentReasons.push(
      "A community cloud pools infrastructure costs while enforcing shared academic policies."
    );
  } else {
    deploymentModel = "Public";
    deploymentRuleId = "DM-4";
    deploymentReasons.push(
      "Data is not required to stay on campus, unlocking full pay-as-you-go elasticity on the public cloud."
    );
    deploymentReasons.push(
      `Public cloud lets your startup scale from ${Math.round(
        trafficStats.minRps
      )} req/s to ${peak} req/s without ₹2,40,000 upfront server CapEx.`
    );
  }

  return {
    serviceModel,
    serviceRuleId,
    serviceReasons,
    deploymentModel,
    deploymentRuleId,
    deploymentReasons,
    summaryHeadline: `${serviceModel} on ${deploymentModel} Cloud`,
  };
}
