import assert from "node:assert/strict";
import test from "node:test";
import { RATE_CARD, SYSTEM_PARAMETERS } from "../src/config/system";
import {
  calculateBreakEven,
  calculateInstancesNeeded,
  calculateMixedPlan,
  estimateWorkload,
  simulateElasticity,
} from "../src/lib/engine";
import { parseWorkloadHeuristic } from "../src/lib/nlp-parser";
import { WORKLOAD_TEMPLATES } from "../src/lib/templates";

test("system parameters match Page 1 values", () => {
  assert.equal(SYSTEM_PARAMETERS.targetUtilisation, 0.7);
  assert.equal(SYSTEM_PARAMETERS.minInstances, 1);
  assert.equal(SYSTEM_PARAMETERS.scaleUpDelayHours, 1);
  assert.equal(SYSTEM_PARAMETERS.daysPerMonth, 30);
  assert.equal(SYSTEM_PARAMETERS.hoursPerMonth, 720);
  assert.equal(RATE_CARD.storagePerGbMonthInr, 2);
  assert.equal(RATE_CARD.dataTransferOutPerGbInr, 5);
  assert.equal(RATE_CARD.reservedDiscountRate, 0.4);
});

test("calculateInstancesNeeded follows ceiling(rps / (cap * 0.7)), never below 1", () => {
  // Zero traffic -> minimum 1 instance
  assert.equal(calculateInstancesNeeded(0, 100), 1);
  // 70 req/s on 100 req/s VM at 70% = exactly 1
  assert.equal(calculateInstancesNeeded(70, 100), 1);
  // 71 req/s on 100 req/s VM at 70% = ceil(71 / 70) = 2
  assert.equal(calculateInstancesNeeded(71, 100), 2);
  // 420 req/s on 150 req/s PaaS at 70% = ceil(420 / 105) = 4
  assert.equal(calculateInstancesNeeded(420, 150), 4);
  // 280 req/s on 400 req/s VM Large at 70% = exactly 1
  assert.equal(calculateInstancesNeeded(280, 400), 1);
  // 281 req/s on 400 req/s VM Large at 70% = 2
  assert.equal(calculateInstancesNeeded(281, 400), 2);
});

test("simulateElasticity detects SLA breach hours from 1-hour scale-up delay", () => {
  // Flat 10 req/s with a sharp spike at hour 10 to 400 req/s
  const curve = Array(24).fill(10);
  curve[10] = 400;
  curve[11] = 400;

  const sim = simulateElasticity(curve, "small", "VM Small", 100, 4);
  // Needed: 1 for most hours, ceil(400/70) = 6 at hours 10 and 11
  assert.equal(sim.peakInstances, 6);
  // Hour 10 jumps 1 -> 6 => breach at hour 10 only; hour 11 already has 6 serving
  assert.deepEqual(sim.slaBreachHours, [10]);
  assert.equal(sim.slaBreachDetails[0].instanceDeficit, 5);
  assert.ok(sim.overProvisioningWastePct > 70);
  assert.ok(sim.moneySavedMonthlyInr > 0);
});

test("estimateWorkload produces complete cost breakdown and optimal mixed plan", () => {
  const food = WORKLOAD_TEMPLATES.find((t) => t.id === "food-delivery")!.workload;
  const est = estimateWorkload(food);

  // Storage & transfer match rate card
  assert.equal(est.costComparison.summary.length, 6);
  const paas = est.costComparison.summary.find((o) => o.id === "paas")!;
  assert.equal(paas.storageMonthlyInr, food.storageGb * 2);
  assert.equal(paas.transferMonthlyInr, food.dataOutGb * 5);

  // SaaS computes users * 150
  const saas = est.costComparison.summary.find((o) => o.id === "saas")!;
  assert.equal(saas.totalMonthlyInr, food.users * 150);

  // Mixed plan must be <= pure on-demand and <= pure reserved for its chosen VM size
  const mixed = est.mixedPlan;
  assert.ok(mixed.savingsVsOnDemandInr >= -0.01);
  assert.ok(mixed.savingsVsReservedInr >= -0.01);
});

test("mixed plan beats or ties pure on-demand and reserved on spiky workloads", () => {
  const curve = [
    100, 100, 100, 100, 100, 100, 150, 200,
    250, 300, 500, 600, 550, 300, 250, 200,
    180, 250, 480, 520, 400, 200, 120, 100,
  ];
  const mix = calculateMixedPlan(curve, 500, 1000);
  assert.ok(mix.reservedInstances >= 0 && mix.reservedInstances <= mix.peakInstances);
  assert.ok(mix.savingsVsOnDemandInr >= 0);
  assert.ok(mix.savingsVsReservedInr >= 0);
  assert.ok(mix.savingsVsFixedPeakInr >= 0);
});

test("recommendation engine handles OS control, on-campus hybrid/private, SaaS, and community", () => {
  // 1. OS control -> IaaS
  const ml = WORKLOAD_TEMPLATES.find((t) => t.id === "ml-inference")!.workload;
  assert.equal(estimateWorkload(ml).recommendation.serviceModel, "IaaS");
  assert.equal(estimateWorkload(ml).recommendation.serviceRuleId, "SM-1");

  // 2. Small team -> SaaS
  const crm = WORKLOAD_TEMPLATES.find((t) => t.id === "small-saas")!.workload;
  assert.equal(estimateWorkload(crm).recommendation.serviceModel, "SaaS");
  assert.equal(estimateWorkload(crm).recommendation.deploymentModel, "Public");

  // 3. On-campus spiky -> Hybrid
  const exam = WORKLOAD_TEMPLATES.find((t) => t.id === "exam-results")!.workload;
  assert.equal(estimateWorkload(exam).recommendation.deploymentModel, "Hybrid");

  // 4. On-campus steady -> Private
  const steadyOnCampus = {
    ...ml,
    dataOnCampus: true,
    osLevelControl: false,
  };
  assert.equal(estimateWorkload(steadyOnCampus).recommendation.deploymentModel, "Private");

  // 5. Community flag -> Community
  const community = {
    ...crm,
    communityShared: true,
    dataOnCampus: false,
  };
  assert.equal(estimateWorkload(community).recommendation.deploymentModel, "Community");
});

test("calculateBreakEven returns exact month and handles never case", () => {
  // 1 server: 240,000 upfront + 3,000/mo upkeep. Cloud = 13,000/mo => diff = 10,000/mo => Month 24
  const be = calculateBreakEven(1, "Best Cloud", 13000, 14000, 12500);
  assert.equal(be.breakEvenMonth, 24);

  // Cloud cheaper than upkeep alone => never
  const never = calculateBreakEven(1, "Best Cloud", 2500, 3000, 2500);
  assert.equal(never.breakEvenMonth, null);
});

test("heuristic NLP parser extracts users, campus constraint, and storage", () => {
  const parsed = parseWorkloadHeuristic(
    "College exam portal for 4000 students, peak 900 req/s, 300 GB storage, data must stay on campus"
  );
  assert.equal(parsed.users, 4000);
  assert.equal(parsed.storageGb, 300);
  assert.equal(parsed.dataOnCampus, true);
  assert.equal(parsed.trafficCurve.length, 24);
  assert.equal(Math.max(...parsed.trafficCurve), 900);
});
