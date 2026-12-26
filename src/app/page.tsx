"use client";

import { useState } from "react";
import { WorkloadForm } from "@/components/WorkloadForm";
import { ResultsDashboard } from "@/components/ResultsDashboard";
import { DEFAULT_WORKLOAD } from "@/lib/templates";
import { estimateWorkload } from "@/lib/engine";
import type { EstimateResponse, WorkloadInput } from "@/lib/types";

export default function HomePage() {
  const [workload, setWorkload] = useState<WorkloadInput>(DEFAULT_WORKLOAD);
  const [estimate, setEstimate] = useState<EstimateResponse>(() =>
    estimateWorkload(DEFAULT_WORKLOAD)
  );
  const [isEstimating, setIsEstimating] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  async function runEstimate(nextWorkload: WorkloadInput) {
    setIsEstimating(true);
    setErrorMessage(null);
    try {
      const res = await fetch("/api/estimate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(nextWorkload),
      });
      const data = await res.json();
      if (!res.ok) {
        const detail =
          Array.isArray(data.details) && data.details.length > 0
            ? data.details.map((d: { path: string; message: string }) => d.message).join(" ")
            : data.error;
        setErrorMessage(detail || "Unable to estimate workload.");
        return;
      }
      setEstimate(data as EstimateResponse);
    } catch {
      setErrorMessage("Network error calling POST /api/estimate.");
    } finally {
      setIsEstimating(false);
    }
  }

  return (
    <div className="space-y-8">
      {/* Hero Header */}
      <section className="rounded-3xl bg-gradient-to-br from-slate-900 via-slate-800 to-sky-900 text-white p-6 sm:p-8 shadow-sm">
        <div className="max-w-3xl space-y-2.5">
          <div className="inline-flex items-center gap-2 rounded-full bg-white/10 border border-white/15 px-3 py-1 text-xs font-medium text-sky-200">
            Cloud Hackathon 2026 · Problem 2 · ABES Cloud (Simulated)
          </div>
          <h1 className="text-2xl sm:text-4xl font-bold tracking-tight">
            Cloud Service-Model &amp; Cost Advisor
          </h1>
          <p className="text-sm sm:text-base text-slate-300 leading-relaxed">
            Describe your startup workload to get an explainable{" "}
            <strong className="text-white">IaaS / PaaS / SaaS</strong> and{" "}
            <strong className="text-white">Public / Private / Hybrid / Community</strong>{" "}
            recommendation, compare monthly costs, simulate 24-hour elasticity with scale-up delay, and share scenarios.
          </p>
        </div>
      </section>

      <WorkloadForm
        workload={workload}
        onChange={setWorkload}
        onEstimate={runEstimate}
        isEstimating={isEstimating}
        errorMessage={errorMessage}
      />

      <ResultsDashboard estimate={estimate} allowSave />
    </div>
  );
}
