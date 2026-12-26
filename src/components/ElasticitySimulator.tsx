"use client";

import { useState } from "react";
import { AlertTriangle, TrendingDown, Gauge, CheckCircle2 } from "lucide-react";
import {
  Area,
  CartesianGrid,
  ComposedChart,
  Legend,
  Line,
  ReferenceDot,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import type { EstimateResponse } from "@/lib/types";
import type { IaasSizeKey } from "@/config/system";
import { formatInr } from "@/lib/format";

interface ElasticitySimulatorProps {
  estimate: EstimateResponse;
}

const OPTION_TABS: Array<{ key: IaasSizeKey | "paas"; label: string }> = [
  { key: "small", label: "VM Small (100 req/s)" },
  { key: "medium", label: "VM Medium (200 req/s)" },
  { key: "large", label: "VM Large (400 req/s)" },
  { key: "paas", label: "PaaS (150 req/s)" },
];

export function ElasticitySimulator({ estimate }: ElasticitySimulatorProps) {
  const [selectedKey, setSelectedKey] = useState<IaasSizeKey | "paas">(
    estimate.elasticity.defaultKey
  );

  const sim = estimate.elasticity.simulations[selectedKey];

  return (
    <section className="rounded-2xl border border-slate-200 bg-white p-5 sm:p-6 shadow-sm space-y-5">
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
        <div>
          <h2 className="text-lg font-bold text-slate-900">
            Elasticity Simulator (24-Hour Curve)
          </h2>
          <p className="text-xs text-slate-500">
            Formula:{" "}
            <code className="font-mono text-slate-700">
              max({estimate.parameters.minInstances}, ceil(req/s ÷ ({sim.capacityRps} ×{" "}
              {Math.round(estimate.parameters.targetUtilisation * 100)}%)))
            </code>{" "}
            · Scale-up delay: {estimate.parameters.scaleUpDelayHours} hour
          </p>
        </div>

        <div className="flex flex-wrap gap-1.5">
          {OPTION_TABS.map((tab) => {
            const active = selectedKey === tab.key;
            return (
              <button
                key={tab.key}
                type="button"
                onClick={() => setSelectedKey(tab.key)}
                className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition cursor-pointer ${
                  active
                    ? "bg-slate-900 text-white shadow-sm"
                    : "bg-slate-100 text-slate-700 hover:bg-slate-200"
                }`}
              >
                {tab.label}
              </button>
            );
          })}
        </div>
      </div>

      {/* KPI Strip */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
        <div className="rounded-xl border border-amber-200 bg-amber-50/70 p-4 flex items-start gap-3">
          <div className="p-2 rounded-lg bg-amber-100 text-amber-700">
            <Gauge className="h-5 w-5" />
          </div>
          <div>
            <div className="text-xs font-semibold text-amber-900">
              Over-Provisioning Waste
            </div>
            <div className="text-2xl font-bold text-amber-950 tabular-nums">
              {sim.overProvisioningWastePct}%
            </div>
            <div className="text-[11px] text-amber-800/80">
              {sim.dailyFixedInstanceHours - sim.dailyElasticInstanceHours} idle
              instance-hrs/day if fixed at peak ({sim.peakInstances})
            </div>
          </div>
        </div>

        <div className="rounded-xl border border-emerald-200 bg-emerald-50/70 p-4 flex items-start gap-3">
          <div className="p-2 rounded-lg bg-emerald-100 text-emerald-700">
            <TrendingDown className="h-5 w-5" />
          </div>
          <div>
            <div className="text-xs font-semibold text-emerald-900">
              Money Saved by Scaling
            </div>
            <div className="text-2xl font-bold text-emerald-950 tabular-nums">
              {formatInr(sim.moneySavedMonthlyInr)}/mo
            </div>
            <div className="text-[11px] text-emerald-800/80">
              {sim.moneySavedPct}% saved vs fixed peak (
              {formatInr(sim.fixedMonthlyComputeInr)}/mo)
            </div>
          </div>
        </div>

        <div
          className={`rounded-xl border p-4 flex items-start gap-3 ${
            sim.slaBreachHours.length > 0
              ? "border-rose-200 bg-rose-50/70"
              : "border-emerald-200 bg-emerald-50/70"
          }`}
        >
          <div
            className={`p-2 rounded-lg ${
              sim.slaBreachHours.length > 0
                ? "bg-rose-100 text-rose-700"
                : "bg-emerald-100 text-emerald-700"
            }`}
          >
            {sim.slaBreachHours.length > 0 ? (
              <AlertTriangle className="h-5 w-5" />
            ) : (
              <CheckCircle2 className="h-5 w-5" />
            )}
          </div>
          <div>
            <div
              className={`text-xs font-semibold ${
                sim.slaBreachHours.length > 0
                  ? "text-rose-900"
                  : "text-emerald-900"
              }`}
            >
              SLA Breach Hours (1h delay)
            </div>
            <div
              className={`text-2xl font-bold tabular-nums ${
                sim.slaBreachHours.length > 0
                  ? "text-rose-950"
                  : "text-emerald-950"
              }`}
            >
              {sim.slaBreachHours.length}{" "}
              {sim.slaBreachHours.length === 1 ? "hour" : "hours"}
            </div>
            <div
              className={`text-[11px] ${
                sim.slaBreachHours.length > 0
                  ? "text-rose-800/80"
                  : "text-emerald-800/80"
              }`}
            >
              {sim.slaBreachHours.length > 0
                ? `At: ${sim.slaBreachHours
                    .map((h) => `${String(h).padStart(2, "0")}:00`)
                    .join(", ")}`
                : "No scale-up breaches detected"}
            </div>
          </div>
        </div>
      </div>

      {/* Elasticity Chart */}
      <div className="h-80 w-full">
        <ResponsiveContainer width="100%" height="100%">
          <ComposedChart
            data={sim.hourly}
            margin={{ top: 14, right: 20, left: -6, bottom: 4 }}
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
              allowDecimals={false}
              tick={{ fontSize: 11, fill: "#475569" }}
              axisLine={false}
              tickLine={false}
              label={{
                value: "Instances",
                angle: -90,
                position: "insideLeft",
                offset: 16,
                style: { fontSize: 11, fill: "#64748b" },
              }}
            />
            <Tooltip
              contentStyle={{
                borderRadius: 12,
                border: "1px solid #e2e8f0",
                fontSize: 12,
              }}
              formatter={(value: number, name: string) => [value, name]}
              labelFormatter={(label) => {
                const pt = sim.hourly.find((h) => h.label === label);
                if (!pt) return `Hour ${label}`;
                return `Hour ${label} · ${pt.rps} req/s${
                  pt.isSlaBreach ? " · ⚠ SLA BREACH" : ""
                }`;
              }}
            />
            <Legend wrapperStyle={{ fontSize: 12 }} />
            <Line
              type="monotone"
              dataKey="fixedPeakInstances"
              name="Fixed Peak Provisioning"
              stroke="#94a3b8"
              strokeWidth={2}
              strokeDasharray="6 4"
              dot={false}
            />
            <Area
              type="stepAfter"
              dataKey="neededInstances"
              name="Instances Needed (Elastic)"
              fill="#bae6fd"
              fillOpacity={0.55}
              stroke="#0284c7"
              strokeWidth={2.5}
            />
            <Line
              type="stepAfter"
              dataKey="availableInstances"
              name="Serving After 1h Delay"
              stroke="#e11d48"
              strokeWidth={2}
              dot={false}
            />
            {sim.slaBreachDetails.map((breach) => (
              <ReferenceDot
                key={breach.hour}
                x={breach.label}
                y={breach.neededInstances}
                r={5}
                fill="#e11d48"
                stroke="#ffffff"
                strokeWidth={2}
              />
            ))}
          </ComposedChart>
        </ResponsiveContainer>
      </div>

      {/* SLA Breach Table */}
      {sim.slaBreachDetails.length > 0 && (
        <div className="space-y-2">
          <div className="flex items-center gap-2 text-xs font-semibold text-rose-800">
            <AlertTriangle className="h-4 w-4" />
            SLA Breach Hours Caused by 1-Hour Scale-Up Delay
          </div>
          <div className="overflow-x-auto rounded-xl border border-rose-200 bg-rose-50/30">
            <table className="w-full text-xs">
              <thead>
                <tr className="bg-rose-50 border-b border-rose-200 text-left font-semibold text-rose-900">
                  <th className="py-2.5 px-3">Hour</th>
                  <th className="py-2.5 px-3 text-right">Traffic (req/s)</th>
                  <th className="py-2.5 px-3 text-right">Serving (from h-1)</th>
                  <th className="py-2.5 px-3 text-right">Needed</th>
                  <th className="py-2.5 px-3 text-right">Instance Deficit</th>
                  <th className="py-2.5 px-3 text-right">Target Cap. Shortfall</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-rose-100">
                {sim.slaBreachDetails.map((b) => (
                  <tr key={b.hour}>
                    <td className="py-2 px-3 font-mono font-semibold text-rose-900">
                      {b.label}
                    </td>
                    <td className="py-2 px-3 text-right tabular-nums">
                      {b.rps}
                    </td>
                    <td className="py-2 px-3 text-right tabular-nums">
                      {b.availableInstances}
                    </td>
                    <td className="py-2 px-3 text-right tabular-nums font-semibold">
                      {b.neededInstances}
                    </td>
                    <td className="py-2 px-3 text-right tabular-nums text-rose-700 font-semibold">
                      -{b.instanceDeficit}
                    </td>
                    <td className="py-2 px-3 text-right tabular-nums text-rose-700">
                      {b.rpsShortfallVsTarget} req/s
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
