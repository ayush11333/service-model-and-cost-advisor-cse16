"use client";

import { useState } from "react";
import { Award, ChevronDown, ChevronUp } from "lucide-react";
import {
  Bar,
  BarChart,
  CartesianGrid,
  Legend,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import type { EstimateResponse } from "@/lib/types";
import { formatInr } from "@/lib/format";

interface CostComparisonSectionProps {
  estimate: EstimateResponse;
}

export function CostComparisonSection({ estimate }: CostComparisonSectionProps) {
  const [showAllSizes, setShowAllSizes] = useState(false);

  const chartData = estimate.costComparison.summary.map((opt) => ({
    name: opt.category,
    label: opt.label,
    Compute: Math.round(opt.computeMonthlyInr),
    Storage: Math.round(opt.storageMonthlyInr),
    Transfer: Math.round(opt.transferMonthlyInr),
    Total: Math.round(opt.totalMonthlyInr),
  }));

  return (
    <section className="rounded-2xl border border-slate-200 bg-white p-5 sm:p-6 shadow-sm space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
        <div>
          <h2 className="text-lg font-bold text-slate-900">
            Monthly Cost Comparison (30-Day Month)
          </h2>
          <p className="text-xs text-slate-500">
            Compute, storage (₹2/GB-mo), and outbound transfer (₹5/GB) separated for every ABES Cloud option.
          </p>
        </div>
        <button
          type="button"
          onClick={() => setShowAllSizes((v) => !v)}
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-lg px-3 py-1.5 transition cursor-pointer w-fit"
        >
          {showAllSizes ? (
            <>
              <ChevronUp className="h-3.5 w-3.5" /> Hide all VM sizes
            </>
          ) : (
            <>
              <ChevronDown className="h-3.5 w-3.5" /> Show all IaaS VM sizes
            </>
          )}
        </button>
      </div>

      {/* Stacked Bar Chart */}
      <div className="h-72 w-full">
        <ResponsiveContainer width="100%" height="100%">
          <BarChart data={chartData} margin={{ top: 10, right: 16, left: 10, bottom: 4 }}>
            <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" vertical={false} />
            <XAxis
              dataKey="name"
              tick={{ fontSize: 11, fill: "#475569" }}
              axisLine={false}
              tickLine={false}
            />
            <YAxis
              tick={{ fontSize: 11, fill: "#475569" }}
              tickFormatter={(v) => `₹${Math.round(v / 1000)}k`}
              axisLine={false}
              tickLine={false}
            />
            <Tooltip
              formatter={(value: number, name: string) => [formatInr(value), name]}
              labelFormatter={(_, payload) => payload?.[0]?.payload?.label || ""}
              contentStyle={{
                borderRadius: 12,
                border: "1px solid #e2e8f0",
                fontSize: 12,
              }}
            />
            <Legend wrapperStyle={{ fontSize: 12 }} />
            <Bar dataKey="Compute" stackId="a" fill="#0284c7" radius={[0, 0, 0, 0]} />
            <Bar dataKey="Storage" stackId="a" fill="#10b981" />
            <Bar dataKey="Transfer" stackId="a" fill="#f59e0b" radius={[6, 6, 0, 0]} />
          </BarChart>
        </ResponsiveContainer>
      </div>

      {/* Cost Breakdown Table */}
      <div className="overflow-x-auto rounded-xl border border-slate-200">
        <table className="w-full text-sm">
          <thead>
            <tr className="bg-slate-50 border-b border-slate-200 text-left text-xs font-semibold text-slate-600 uppercase tracking-wider">
              <th className="py-3 px-4">Option</th>
              <th className="py-3 px-3 text-right">Compute</th>
              <th className="py-3 px-3 text-right">Storage</th>
              <th className="py-3 px-3 text-right">Transfer Out</th>
              <th className="py-3 px-4 text-right">Total / mo</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {estimate.costComparison.summary.map((opt) => (
              <tr
                key={opt.id}
                className={
                  opt.isRecommendedCheapest
                    ? "bg-emerald-50/60"
                    : "hover:bg-slate-50/80"
                }
              >
                <td className="py-3 px-4">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-semibold text-slate-900">
                      {opt.label}
                    </span>
                    {opt.isRecommendedCheapest && (
                      <span className="inline-flex items-center gap-1 text-[10px] font-bold uppercase px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-800 border border-emerald-200">
                        <Award className="h-3 w-3" /> Cheapest
                      </span>
                    )}
                    {opt.id === "mixed_plan" && (
                      <span className="text-[10px] font-semibold uppercase px-1.5 py-0.5 rounded-full bg-sky-100 text-sky-800">
                        Bonus
                      </span>
                    )}
                  </div>
                  <div className="text-[11px] text-slate-500 mt-0.5">
                    {opt.notes}
                  </div>
                </td>
                <td className="py-3 px-3 text-right tabular-nums text-slate-700">
                  {formatInr(opt.computeMonthlyInr)}
                </td>
                <td className="py-3 px-3 text-right tabular-nums text-slate-700">
                  {opt.storageMonthlyInr === 0 ? (
                    <span className="text-xs text-slate-400">
                      ₹0 (incl.)
                    </span>
                  ) : (
                    formatInr(opt.storageMonthlyInr)
                  )}
                </td>
                <td className="py-3 px-3 text-right tabular-nums text-slate-700">
                  {opt.transferMonthlyInr === 0 ? (
                    <span className="text-xs text-slate-400">
                      ₹0 (incl.)
                    </span>
                  ) : (
                    formatInr(opt.transferMonthlyInr)
                  )}
                </td>
                <td className="py-3 px-4 text-right tabular-nums font-bold text-slate-900">
                  {formatInr(opt.totalMonthlyInr)}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* Expanded IaaS VM Sizes Table */}
      {showAllSizes && (
        <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-4 space-y-3">
          <div className="text-xs font-semibold text-slate-700 uppercase tracking-wide">
            All IaaS VM Sizes (On-Demand vs Reserved)
          </div>
          <div className="overflow-x-auto rounded-lg border border-slate-200 bg-white">
            <table className="w-full text-xs">
              <thead>
                <tr className="bg-slate-50 border-b border-slate-200 text-left font-semibold text-slate-600">
                  <th className="py-2.5 px-3">Tier</th>
                  <th className="py-2.5 px-3 text-right">Peak VMs</th>
                  <th className="py-2.5 px-3 text-right">Avg VMs</th>
                  <th className="py-2.5 px-3 text-right">Compute</th>
                  <th className="py-2.5 px-3 text-right">Total / mo</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {[
                  ...estimate.costComparison.iaasOnDemandAll,
                  ...estimate.costComparison.iaasReservedAll,
                ].map((opt) => (
                  <tr key={opt.id} className="hover:bg-slate-50">
                    <td className="py-2 px-3 font-medium text-slate-800">
                      {opt.label}
                    </td>
                    <td className="py-2 px-3 text-right tabular-nums">
                      {opt.peakInstances}
                    </td>
                    <td className="py-2 px-3 text-right tabular-nums">
                      {opt.avgInstances}
                    </td>
                    <td className="py-2 px-3 text-right tabular-nums">
                      {formatInr(opt.computeMonthlyInr)}
                    </td>
                    <td className="py-2 px-3 text-right tabular-nums font-semibold">
                      {formatInr(opt.totalMonthlyInr)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </section>
  );
}
