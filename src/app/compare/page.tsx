"use client";

import { Suspense, useEffect, useState } from "react";
import { useSearchParams } from "next/navigation";
import Link from "next/link";
import { Database, GitCompareArrows, Loader2 } from "lucide-react";
import {
  CartesianGrid,
  Legend,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import type { SavedScenarioRecord } from "@/lib/types";
import { formatInr } from "@/lib/format";

function CompareContent() {
  const searchParams = useSearchParams();
  const initialA = searchParams.get("a") || "";
  const initialB = searchParams.get("b") || "";

  const [scenarios, setScenarios] = useState<SavedScenarioRecord[]>([]);
  const [idA, setIdA] = useState(initialA);
  const [idB, setIdB] = useState(initialB);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    async function load() {
      setLoading(true);
      setError(null);
      try {
        const res = await fetch("/api/scenarios", { cache: "no-store" });
        const data = await res.json();
        if (cancelled) return;
        if (!res.ok) {
          setError(data.error || "Failed to load saved scenarios.");
          return;
        }
        const list = (data.scenarios || []) as SavedScenarioRecord[];
        setScenarios(list);
        if (!initialA && list[0]) setIdA(list[0].id);
        if (!initialB && list[1]) setIdB(list[1].id);
      } catch {
        if (!cancelled) setError("Network error while loading scenarios.");
      } finally {
        if (!cancelled) setLoading(false);
      }
    }
    void load();
    return () => {
      cancelled = true;
    };
  }, [initialA, initialB]);

  const scA = scenarios.find((s) => s.id === idA) || null;
  const scB = scenarios.find((s) => s.id === idB) || null;

  const trafficOverlay =
    scA && scB
      ? Array.from({ length: 24 }, (_, hour) => ({
          label: `${String(hour).padStart(2, "0")}:00`,
          [scA.name]: scA.workload.trafficCurve[hour] ?? 0,
          [scB.name]: scB.workload.trafficCurve[hour] ?? 0,
        }))
      : [];

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl sm:text-3xl font-bold text-slate-900 flex items-center gap-2.5">
          <GitCompareArrows className="h-7 w-7 text-sky-600" />
          Compare Two Saved Scenarios
        </h1>
        <p className="text-sm text-slate-500 mt-1">
          Side-by-side comparison of inputs, cloud recommendations, monthly costs, elasticity waste, and SLA breaches.
        </p>
      </div>

      {loading && (
        <div className="rounded-2xl border border-slate-200 bg-white p-12 flex flex-col items-center justify-center gap-3 text-slate-500">
          <Loader2 className="h-6 w-6 animate-spin text-sky-600" />
          <span className="text-sm">Loading saved scenarios…</span>
        </div>
      )}

      {!loading && error && (
        <div className="rounded-2xl border border-amber-200 bg-amber-50 p-6 space-y-2">
          <div className="flex items-center gap-2 text-amber-900 font-semibold">
            <Database className="h-5 w-5" />
            Cloud Database Notice
          </div>
          <p className="text-sm text-amber-800">{error}</p>
        </div>
      )}

      {!loading && !error && scenarios.length < 2 && (
        <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-10 text-center space-y-3">
          <p className="text-sm text-slate-600">
            You need at least <strong>2 saved scenarios</strong> to compare side by side.
          </p>
          <Link
            href="/"
            className="inline-flex items-center gap-1.5 rounded-xl bg-sky-600 px-4 py-2 text-sm font-semibold text-white hover:bg-sky-700 transition"
          >
            Create &amp; Save Scenarios
          </Link>
        </div>
      )}

      {!loading && !error && scenarios.length >= 2 && (
        <>
          {/* Selectors */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
            <div>
              <label className="block text-xs font-semibold text-sky-700 mb-1">
                Scenario A
              </label>
              <select
                value={idA}
                onChange={(e) => setIdA(e.target.value)}
                className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-sky-500"
              >
                <option value="">Select Scenario A…</option>
                {scenarios.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.name} ({s.id})
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold text-emerald-700 mb-1">
                Scenario B
              </label>
              <select
                value={idB}
                onChange={(e) => setIdB(e.target.value)}
                className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-emerald-500"
              >
                <option value="">Select Scenario B…</option>
                {scenarios.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.name} ({s.id})
                  </option>
                ))}
              </select>
            </div>
          </div>

          {scA && scB && (() => {
            const simA = scA.estimate.elasticity.simulations[scA.estimate.elasticity.defaultKey];
            const simB = scB.estimate.elasticity.simulations[scB.estimate.elasticity.defaultKey];
            const cheapA = scA.estimate.costComparison.summary.find((o) => o.isRecommendedCheapest);
            const cheapB = scB.estimate.costComparison.summary.find((o) => o.isRecommendedCheapest);

            const rows: Array<{
              label: string;
              a: string;
              b: string;
              delta?: string;
            }> = [
              {
                label: "Recommended Service Model",
                a: scA.estimate.recommendation.serviceModel,
                b: scB.estimate.recommendation.serviceModel,
              },
              {
                label: "Recommended Deployment Model",
                a: scA.estimate.recommendation.deploymentModel,
                b: scB.estimate.recommendation.deploymentModel,
              },
              {
                label: "Users",
                a: scA.workload.users.toLocaleString("en-IN"),
                b: scB.workload.users.toLocaleString("en-IN"),
              },
              {
                label: "Peak / Avg Traffic (req/s)",
                a: `${scA.estimate.trafficStats.peakRps} / ${scA.estimate.trafficStats.avgRps}`,
                b: `${scB.estimate.trafficStats.peakRps} / ${scB.estimate.trafficStats.avgRps}`,
              },
              {
                label: "Storage / Transfer Out (GB)",
                a: `${scA.workload.storageGb} / ${scA.workload.dataOutGb}`,
                b: `${scB.workload.storageGb} / ${scB.workload.dataOutGb}`,
              },
              {
                label: "OS Control / On-Campus",
                a: `${scA.workload.osLevelControl ? "Yes" : "No"} / ${scA.workload.dataOnCampus ? "Yes" : "No"}`,
                b: `${scB.workload.osLevelControl ? "Yes" : "No"} / ${scB.workload.dataOnCampus ? "Yes" : "No"}`,
              },
              {
                label: "Cheapest Option / mo",
                a: cheapA ? `${cheapA.label} (${formatInr(cheapA.totalMonthlyInr)})` : "–",
                b: cheapB ? `${cheapB.label} (${formatInr(cheapB.totalMonthlyInr)})` : "–",
                delta:
                  cheapA && cheapB
                    ? `${cheapB.totalMonthlyInr - cheapA.totalMonthlyInr >= 0 ? "+" : ""}${formatInr(
                        cheapB.totalMonthlyInr - cheapA.totalMonthlyInr
                      )}`
                    : undefined,
              },
              {
                label: "Optimal Mixed Plan / mo",
                a: formatInr(scA.estimate.mixedPlan.totalMonthlyInr),
                b: formatInr(scB.estimate.mixedPlan.totalMonthlyInr),
                delta: `${scB.estimate.mixedPlan.totalMonthlyInr - scA.estimate.mixedPlan.totalMonthlyInr >= 0 ? "+" : ""}${formatInr(
                  scB.estimate.mixedPlan.totalMonthlyInr - scA.estimate.mixedPlan.totalMonthlyInr
                )}`,
              },
              {
                label: "Over-Provisioning Waste (%)",
                a: `${simA.overProvisioningWastePct}%`,
                b: `${simB.overProvisioningWastePct}%`,
              },
              {
                label: "Monthly Savings from Elasticity",
                a: formatInr(simA.moneySavedMonthlyInr),
                b: formatInr(simB.moneySavedMonthlyInr),
              },
              {
                label: "SLA Breach Hours (1h delay)",
                a: `${simA.slaBreachHours.length} hr(s)`,
                b: `${simB.slaBreachHours.length} hr(s)`,
              },
              {
                label: "On-Premise Break-Even Month",
                a: scA.estimate.breakEven.breakEvenMonth
                  ? `Month ${scA.estimate.breakEven.breakEvenMonth}`
                  : "Never",
                b: scB.estimate.breakEven.breakEvenMonth
                  ? `Month ${scB.estimate.breakEven.breakEvenMonth}`
                  : "Never",
              },
            ];

            return (
              <div className="space-y-6">
                {/* Overlaid 24-Hour Traffic Chart */}
                <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm space-y-3">
                  <h2 className="text-base font-bold text-slate-900">
                    24-Hour Traffic Overlay (req/s)
                  </h2>
                  <div className="h-64 w-full">
                    <ResponsiveContainer width="100%" height="100%">
                      <LineChart
                        data={trafficOverlay}
                        margin={{ top: 10, right: 16, left: -6, bottom: 4 }}
                      >
                        <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" vertical={false} />
                        <XAxis
                          dataKey="label"
                          tick={{ fontSize: 11, fill: "#475569" }}
                          interval={1}
                          axisLine={false}
                          tickLine={false}
                        />
                        <YAxis
                          tick={{ fontSize: 11, fill: "#475569" }}
                          axisLine={false}
                          tickLine={false}
                        />
                        <Tooltip
                          contentStyle={{
                            borderRadius: 10,
                            border: "1px solid #e2e8f0",
                            fontSize: 12,
                          }}
                        />
                        <Legend wrapperStyle={{ fontSize: 12 }} />
                        <Line
                          type="monotone"
                          dataKey={scA.name}
                          stroke="#0284c7"
                          strokeWidth={2.5}
                          dot={false}
                        />
                        <Line
                          type="monotone"
                          dataKey={scB.name}
                          stroke="#10b981"
                          strokeWidth={2.5}
                          dot={false}
                        />
                      </LineChart>
                    </ResponsiveContainer>
                  </div>
                </section>

                {/* Comparison Table */}
                <section className="rounded-2xl border border-slate-200 bg-white overflow-hidden shadow-sm">
                  <div className="overflow-x-auto">
                    <table className="w-full text-sm">
                      <thead>
                        <tr className="bg-slate-50 border-b border-slate-200 text-left text-xs font-semibold uppercase tracking-wider text-slate-600">
                          <th className="py-3.5 px-4">Metric</th>
                          <th className="py-3.5 px-4 text-sky-800">
                            {scA.name}
                          </th>
                          <th className="py-3.5 px-4 text-emerald-800">
                            {scB.name}
                          </th>
                          <th className="py-3.5 px-4 text-right">B − A</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100">
                        {rows.map((r) => (
                          <tr key={r.label} className="hover:bg-slate-50/70">
                            <td className="py-3 px-4 font-medium text-slate-700">
                              {r.label}
                            </td>
                            <td className="py-3 px-4 tabular-nums text-slate-900">
                              {r.a}
                            </td>
                            <td className="py-3 px-4 tabular-nums text-slate-900">
                              {r.b}
                            </td>
                            <td className="py-3 px-4 text-right tabular-nums text-xs font-semibold text-slate-600">
                              {r.delta || "–"}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </section>
              </div>
            );
          })()}
        </>
      )}
    </div>
  );
}

export default function ComparePage() {
  return (
    <Suspense
      fallback={
        <div className="rounded-2xl border border-slate-200 bg-white p-12 flex items-center justify-center">
          <Loader2 className="h-6 w-6 animate-spin text-sky-600" />
        </div>
      }
    >
      <CompareContent />
    </Suspense>
  );
}
