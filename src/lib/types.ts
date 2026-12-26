import type { IaasSizeKey } from "@/config/system";

export type ServiceModel = "IaaS" | "PaaS" | "SaaS";
export type DeploymentModel = "Public" | "Private" | "Hybrid" | "Community";

export interface WorkloadInput {
  name?: string;
  description?: string;
  users: number;
  /** Exactly 24 hourly values representing requests per second (hours 0..23) */
  trafficCurve: number[];
  storageGb: number;
  dataOutGb: number;
  osLevelControl: boolean;
  dataOnCampus: boolean;
  /** Optional: true if multiple colleges/departments share the platform */
  communityShared?: boolean;
}

export interface CostOptionBreakdown {
  id:
    | "iaas_on_demand_small"
    | "iaas_on_demand_medium"
    | "iaas_on_demand_large"
    | "iaas_reserved_small"
    | "iaas_reserved_medium"
    | "iaas_reserved_large"
    | "paas"
    | "saas"
    | "on_premise"
    | "mixed_plan";
  label: string;
  category: "IaaS On-Demand" | "IaaS Reserved" | "PaaS" | "SaaS" | "On-Premise" | "Mixed Plan";
  serviceModel: ServiceModel | "On-Premise";
  computeMonthlyInr: number;
  storageMonthlyInr: number;
  transferMonthlyInr: number;
  totalMonthlyInr: number;
  /** Additional cost detail for transparency (e.g., CapEx vs OpEx, reserved count) */
  notes: string;
  /** Peak instances required (null for SaaS unlimited) */
  peakInstances: number | null;
  /** Average instances running per hour (null for SaaS unlimited) */
  avgInstances: number | null;
  /** Daily instance-hours billed */
  dailyInstanceHours: number | null;
  isRecommendedCheapest?: boolean;
}

export interface ElasticityHourPoint {
  hour: number;
  label: string;
  rps: number;
  neededInstances: number;
  /** Instances actually ready to serve after 1-hour scale-up delay */
  availableInstances: number;
  fixedPeakInstances: number;
  effectiveCapacityRps: number;
  rawCapacityRps: number;
  isSlaBreach: boolean;
  instanceDeficit: number;
  rpsShortfallVsTarget: number;
}

export interface ElasticitySimulation {
  optionKey: IaasSizeKey | "paas";
  label: string;
  capacityRps: number;
  hourlyRateInr: number;
  peakInstances: number;
  minInstancesUsed: number;
  avgNeededInstances: number;
  dailyElasticInstanceHours: number;
  dailyFixedInstanceHours: number;
  overProvisioningWastePct: number;
  fixedMonthlyComputeInr: number;
  elasticMonthlyComputeInr: number;
  moneySavedMonthlyInr: number;
  moneySavedPct: number;
  slaBreachHours: number[];
  slaBreachDetails: ElasticityHourPoint[];
  hourly: ElasticityHourPoint[];
}

export interface MixedPlanResult {
  vmSize: IaasSizeKey;
  vmLabel: string;
  reservedInstances: number;
  peakInstances: number;
  maxOnDemandBurst: number;
  reservedMonthlyComputeInr: number;
  onDemandMonthlyComputeInr: number;
  computeMonthlyInr: number;
  storageMonthlyInr: number;
  transferMonthlyInr: number;
  totalMonthlyInr: number;
  savingsVsOnDemandInr: number;
  savingsVsReservedInr: number;
  savingsVsFixedPeakInr: number;
  hourlyMix: Array<{
    hour: number;
    label: string;
    needed: number;
    reservedUsed: number;
    onDemandUsed: number;
  }>;
  /** Best mix per VM size for inspection */
  bySize: Array<{
    vmSize: IaasSizeKey;
    vmLabel: string;
    reservedInstances: number;
    peakInstances: number;
    totalMonthlyInr: number;
  }>;
}

export interface BreakEvenPoint {
  month: number;
  onPremiseCumulativeInr: number;
  cloudBestCumulativeInr: number;
  onDemandBestCumulativeInr: number;
  mixedPlanCumulativeInr: number;
}

export interface BreakEvenAnalysis {
  onPremServersRequired: number;
  onPremCapexTotalInr: number;
  onPremMonthlyOpexInr: number;
  onPremMonthlyAmortisedInr: number;
  comparedCloudLabel: string;
  comparedCloudMonthlyInr: number;
  /** Exact month when cumulative on-premise cost <= cumulative cloud cost (null if never) */
  breakEvenMonth: number | null;
  breakEvenSummary: string;
  series: BreakEvenPoint[];
}

export interface RuleTrigger {
  id: string;
  category: "service_model" | "deployment_model";
  result: ServiceModel | DeploymentModel;
  title: string;
  condition: string;
  explanation: string;
}

export interface RecommendationResult {
  serviceModel: ServiceModel;
  serviceRuleId: string;
  serviceReasons: string[];
  deploymentModel: DeploymentModel;
  deploymentRuleId: string;
  deploymentReasons: string[];
  summaryHeadline: string;
}

export interface TrafficStats {
  peakRps: number;
  minRps: number;
  avgRps: number;
  totalDailyRequests: number;
  peakToAvgRatio: number;
  peakHour: number;
  quietestHour: number;
}

export interface EstimateResponse {
  workload: Required<Pick<WorkloadInput, "users" | "trafficCurve" | "storageGb" | "dataOutGb" | "osLevelControl" | "dataOnCampus">> & {
    name: string;
    description: string;
    communityShared: boolean;
  };
  parameters: {
    targetUtilisation: number;
    minInstances: number;
    scaleUpDelayHours: number;
    hoursPerMonth: number;
    daysPerMonth: number;
    onPremAmortisationMonths: number;
  };
  trafficStats: TrafficStats;
  recommendation: RecommendationResult;
  costComparison: {
    /** The 5 core options requested on Page 1 (best IaaS OD, best IaaS Res, PaaS, SaaS, On-Prem) + Mixed Plan */
    summary: CostOptionBreakdown[];
    /** All 3 IaaS VM sizes for on-demand */
    iaasOnDemandAll: CostOptionBreakdown[];
    /** All 3 IaaS VM sizes for reserved */
    iaasReservedAll: CostOptionBreakdown[];
    bestIaasOnDemandSize: IaasSizeKey;
    bestIaasReservedSize: IaasSizeKey;
    cheapestOptionId: CostOptionBreakdown["id"];
    cheapestCloudOptionId: CostOptionBreakdown["id"];
  };
  mixedPlan: MixedPlanResult;
  elasticity: {
    defaultKey: IaasSizeKey | "paas";
    simulations: Record<IaasSizeKey | "paas", ElasticitySimulation>;
  };
  breakEven: BreakEvenAnalysis;
  generatedAt: string;
}

export interface SavedScenarioRecord {
  id: string;
  name: string;
  description: string;
  workload: WorkloadInput;
  estimate: EstimateResponse;
  createdAt: string;
}
