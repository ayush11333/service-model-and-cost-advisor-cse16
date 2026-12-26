/**
 * SINGLE SOURCE OF TRUTH — Cloud Hackathon 2026 · Problem 2 · CloudWise
 *
 * Every system parameter and ABES Cloud rate card value from Page 1 of the
 * problem statement lives here so it is easy to find, explain, and modify
 * (including during the viva live change).
 */

export const SYSTEM_PARAMETERS = {
  /** Problem identifier returned by GET /health */
  problemNumber: 2,
  /** Fictional cloud provider name */
  providerName: "ABES Cloud (simulated)",
  /** Target CPU/capacity utilisation per running instance (70%) */
  targetUtilisation: 0.7,
  /** Minimum number of instances running during every hour */
  minInstances: 1,
  /** Scale-up delay in hours: a new instance serves traffic only from the next hour */
  scaleUpDelayHours: 1,
  /** Standard billing month length in days */
  daysPerMonth: 30,
  /** Hours in a single day */
  hoursPerDay: 24,
  /** Total billable hours in a 30-day month (30 × 24) */
  hoursPerMonth: 720,
  /** On-premise server hardware amortisation period in months */
  onPremAmortisationMonths: 36,
  /** Horizon displayed in the break-even chart */
  breakEvenHorizonMonths: 60,
} as const;

export type IaasSizeKey = "small" | "medium" | "large";

export interface IaasTier {
  key: IaasSizeKey;
  label: string;
  specs: string;
  vcpu: number;
  memoryGb: number;
  hourlyRateInr: number;
  capacityRps: number;
}

/**
 * ABES Cloud rate card (fictional INR pricing from Page 1).
 * All costs are simulated and nothing is really charged.
 */
export const RATE_CARD = {
  iaas: {
    small: {
      key: "small",
      label: "IaaS VM Small",
      specs: "2 vCPU, 4 GB",
      vcpu: 2,
      memoryGb: 4,
      hourlyRateInr: 4,
      capacityRps: 100,
    },
    medium: {
      key: "medium",
      label: "IaaS VM Medium",
      specs: "4 vCPU, 8 GB",
      vcpu: 4,
      memoryGb: 8,
      hourlyRateInr: 8,
      capacityRps: 200,
    },
    large: {
      key: "large",
      label: "IaaS VM Large",
      specs: "8 vCPU, 16 GB",
      vcpu: 8,
      memoryGb: 16,
      hourlyRateInr: 16,
      capacityRps: 400,
    },
  } satisfies Record<IaasSizeKey, IaasTier>,

  /** Reserved IaaS discount across all VM sizes, billed for all 720 hours/month */
  reservedDiscountRate: 0.4,

  /** PaaS app instance — scales one instance at a time */
  paas: {
    label: "PaaS App Instance",
    hourlyRateInr: 6,
    capacityRps: 150,
  },

  /** SaaS subscription — per user per month, unlimited capacity */
  saas: {
    label: "SaaS Subscription",
    perUserMonthlyInr: 150,
  },

  /** On-premise server (= VM Large: 400 req/s) */
  onPremise: {
    label: "On-Premise Server (= VM Large)",
    oneTimeCapexInr: 240000,
    monthlyOpexInr: 3000,
    capacityRps: 400,
  },

  /** Cloud storage cost per GB per month */
  storagePerGbMonthInr: 2,

  /** Cloud outbound data transfer cost per GB */
  dataTransferOutPerGbInr: 5,
} as const;

/**
 * Named thresholds used by the deterministic recommendation engine.
 * Displayed directly on the /how-we-decide page so docs never drift from code.
 */
export const RECOMMENDATION_THRESHOLDS = {
  /** Peak-to-average RPS ratio above which traffic is considered bursty */
  burstyPeakToAvgRatio: 1.6,
  /** Peak-to-average RPS ratio above which on-campus workloads benefit from hybrid bursting */
  hybridBurstRatio: 2.2,
  /** Minimum peak RPS where steady reserved/mixed IaaS becomes preferable to PaaS */
  steadyIaasMinPeakRps: 200,
} as const;
