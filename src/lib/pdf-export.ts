import jsPDF from "jspdf";
import autoTable from "jspdf-autotable";
import type { EstimateResponse } from "./types";

function pdfInr(amount: number): string {
  // Helvetica built-in font doesn't include the ₹ glyph cleanly, so use "INR "
  return `INR ${Math.round(amount).toLocaleString("en-IN")}`;
}

/**
 * Bonus feature: Client-side PDF report export for any estimated or saved scenario.
 */
export function exportScenarioPdf(
  estimate: EstimateResponse,
  options?: { scenarioId?: string; shareUrl?: string }
): void {
  const doc = new jsPDF({ orientation: "portrait", unit: "mm", format: "a4" });
  const pageWidth = doc.internal.pageSize.getWidth();

  // Header band
  doc.setFillColor(15, 23, 42); // slate-900
  doc.rect(0, 0, pageWidth, 30, "F");

  doc.setTextColor(255, 255, 255);
  doc.setFont("helvetica", "bold");
  doc.setFontSize(17);
  doc.text("CloudWise — Scenario Cost & Architecture Report", 14, 14);

  doc.setFont("helvetica", "normal");
  doc.setFontSize(9.5);
  doc.setTextColor(186, 230, 253);
  doc.text(
    "Cloud Hackathon 2026 · Problem 2 · ABES Cloud Rate Card (Simulated)",
    14,
    21
  );
  doc.text(
    `Generated: ${new Date(estimate.generatedAt).toLocaleString("en-IN")}`,
    pageWidth - 14,
    21,
    { align: "right" }
  );

  // Workload summary
  let y = 39;
  doc.setTextColor(15, 23, 42);
  doc.setFont("helvetica", "bold");
  doc.setFontSize(12);
  doc.text(estimate.workload.name || "Untitled Workload", 14, y);
  y += 5;

  doc.setFont("helvetica", "normal");
  doc.setFontSize(9);
  doc.setTextColor(71, 85, 105);
  if (estimate.workload.description) {
    const descLines = doc.splitTextToSize(estimate.workload.description, pageWidth - 28);
    doc.text(descLines, 14, y);
    y += descLines.length * 4 + 2;
  }
  if (options?.shareUrl) {
    doc.setTextColor(2, 132, 199);
    doc.text(`Shareable URL: ${options.shareUrl}`, 14, y);
    y += 5;
  }

  // Recommendation box
  doc.setFillColor(240, 249, 255);
  doc.setDrawColor(186, 230, 253);
  doc.roundedRect(14, y, pageWidth - 28, 28, 2, 2, "FD");
  doc.setTextColor(12, 74, 110);
  doc.setFont("helvetica", "bold");
  doc.setFontSize(11);
  doc.text(
    `Recommendation: ${estimate.recommendation.summaryHeadline}`,
    18,
    y + 7
  );
  doc.setFont("helvetica", "normal");
  doc.setFontSize(8.5);
  doc.setTextColor(30, 41, 59);
  const serviceReason = doc.splitTextToSize(
    `Service (${estimate.recommendation.serviceRuleId}): ${estimate.recommendation.serviceReasons[0] || ""}`,
    pageWidth - 36
  );
  doc.text(serviceReason, 18, y + 13);
  const deployReason = doc.splitTextToSize(
    `Deployment (${estimate.recommendation.deploymentRuleId}): ${estimate.recommendation.deploymentReasons[0] || ""}`,
    pageWidth - 36
  );
  doc.text(deployReason, 18, y + 20);
  y += 34;

  // Workload Inputs & System Parameters table
  autoTable(doc, {
    startY: y,
    head: [["Workload Input", "Value", "System Parameter", "Value"]],
    body: [
      [
        "Users",
        estimate.workload.users.toLocaleString("en-IN"),
        "Target Utilisation",
        `${Math.round(estimate.parameters.targetUtilisation * 100)}%`,
      ],
      [
        "Peak / Avg RPS",
        `${estimate.trafficStats.peakRps} / ${estimate.trafficStats.avgRps} req/s`,
        "Minimum Instances",
        `${estimate.parameters.minInstances} per hour`,
      ],
      [
        "Storage / Egress",
        `${estimate.workload.storageGb} GB / ${estimate.workload.dataOutGb} GB`,
        "Scale-up Delay",
        `${estimate.parameters.scaleUpDelayHours} hour`,
      ],
      [
        "OS Control / On-Campus",
        `${estimate.workload.osLevelControl ? "Yes" : "No"} / ${
          estimate.workload.dataOnCampus ? "Yes" : "No"
        }`,
        "Billing Month",
        `${estimate.parameters.daysPerMonth} days (${estimate.parameters.hoursPerMonth} hrs)`,
      ],
    ],
    theme: "grid",
    styles: { fontSize: 8.5, cellPadding: 2.5 },
    headStyles: { fillColor: [30, 58, 138], textColor: 255 },
    margin: { left: 14, right: 14 },
  });

  // Monthly Cost Comparison Table
  const afterInputsY = (doc as unknown as { lastAutoTable: { finalY: number } }).lastAutoTable.finalY + 7;
  doc.setFont("helvetica", "bold");
  doc.setFontSize(11);
  doc.setTextColor(15, 23, 42);
  doc.text("Monthly Cost Comparison (30-Day Month, Simulated INR)", 14, afterInputsY);

  autoTable(doc, {
    startY: afterInputsY + 3,
    head: [["Option", "Model", "Compute", "Storage", "Transfer", "Total / mo"]],
    body: estimate.costComparison.summary.map((opt) => [
      opt.label,
      opt.serviceModel,
      pdfInr(opt.computeMonthlyInr),
      pdfInr(opt.storageMonthlyInr),
      pdfInr(opt.transferMonthlyInr),
      pdfInr(opt.totalMonthlyInr),
    ]),
    theme: "striped",
    styles: { fontSize: 8.3, cellPadding: 2.4 },
    headStyles: { fillColor: [15, 23, 42], textColor: 255 },
    columnStyles: {
      2: { halign: "right" },
      3: { halign: "right" },
      4: { halign: "right" },
      5: { halign: "right", fontStyle: "bold" },
    },
    margin: { left: 14, right: 14 },
  });

  // Elasticity & Bonus Summary
  const afterCostY = (doc as unknown as { lastAutoTable: { finalY: number } }).lastAutoTable.finalY + 7;
  const sim = estimate.elasticity.simulations[estimate.elasticity.defaultKey];

  doc.setFont("helvetica", "bold");
  doc.setFontSize(11);
  doc.text(`Elasticity & Bonus Insights (${sim.label})`, 14, afterCostY);

  autoTable(doc, {
    startY: afterCostY + 3,
    head: [["Metric", "Value"]],
    body: [
      [
        "Peak vs Average Instances Needed",
        `${sim.peakInstances} peak / ${sim.avgNeededInstances} avg`,
      ],
      [
        "Over-Provisioning Waste Avoided",
        `${sim.overProvisioningWastePct}% (${sim.dailyFixedInstanceHours - sim.dailyElasticInstanceHours} inst-hrs/day)`,
      ],
      [
        "Monthly Money Saved by Elastic Scaling",
        `${pdfInr(sim.moneySavedMonthlyInr)} (${sim.moneySavedPct}%)`,
      ],
      [
        "SLA Breach Hours (1-hr scale-up delay)",
        sim.slaBreachHours.length > 0
          ? sim.slaBreachHours.map((h) => `${String(h).padStart(2, "0")}:00`).join(", ")
          : "None (0 hours)",
      ],
      [
        "Optimal Mixed Plan (Bonus)",
        `${estimate.mixedPlan.vmLabel}: ${estimate.mixedPlan.reservedInstances} reserved + up to ${estimate.mixedPlan.maxOnDemandBurst} on-demand = ${pdfInr(estimate.mixedPlan.totalMonthlyInr)}/mo`,
      ],
      [
        "On-Premise Break-Even Point (Bonus)",
        estimate.breakEven.breakEvenSummary,
      ],
    ],
    theme: "grid",
    styles: { fontSize: 8.5, cellPadding: 2.5 },
    headStyles: { fillColor: [2, 132, 199], textColor: 255 },
    margin: { left: 14, right: 14 },
  });

  // Footer disclaimer
  const footerY = doc.internal.pageSize.getHeight() - 10;
  doc.setFont("helvetica", "italic");
  doc.setFontSize(7.5);
  doc.setTextColor(100, 116, 139);
  doc.text(
    "All costs are simulated using the fictional ABES Cloud rate card. Nothing is actually billed.",
    pageWidth / 2,
    footerY,
    { align: "center" }
  );

  const safeSlug = (estimate.workload.name || "cloudwise-report")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "")
    .slice(0, 40);
  const suffix = options?.scenarioId ? `-${options.scenarioId}` : "";
  doc.save(`${safeSlug || "cloudwise"}${suffix}-report.pdf`);
}
