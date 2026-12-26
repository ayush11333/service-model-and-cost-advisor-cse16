"use client";

import { CalendarClock, Layers } from "lucide-react";
import {
  Bar,
  BarChart,
  CartesianGrid,
  Legend,
  Line,
  LineChart,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import type { EstimateResponse } from "@/lib/types";
import { formatInr } from "@/lib/format";

interface BonusInsightsProps {
  estimate: EstimateResponse;
}

export function BonusInsights({ estimate }: BonusInsightsProps) {
  const { mixedPlan, breakEven } = estimate;

  return (
    <div className="grid grid-cols-1 xl:grid-cols-2 gap-6">
      {/* Bonus 1: Break-Even Chart */}
      <section className="rounded-2xl border border-slate-200 bg-white p-5 sm:p-6 shadow-sm space-y-4">
        <div className="flex items-start justify-between gap-2">
          <div>
            <div className="flex items-center gap-2">
              <CalendarClock className="h-4 w-4 text-sky-600" />
              <h2 className="text-base font-bold text-slate-900">
                On-Premise vs Cloud Break-Even
              </h2>
              <span className="text-[10px] font-semibold uppercase px-1.5 py-0.5 rounded-full bg-sky-100 text-sky-800">
                Bonus
              </span>
            </div>
            <p className="text-xs text-slate-500 mt-0.5">
              {breakEven.breakEvenSummary}
            </p>
          </div>
        </div>

        <div className="grid grid-cols-3 gap-2 text-center">
          <div className="rounded-xl bg-slate-50 border border-slate-100 p-2.5">
            <div className="text-[10px] uppercase font-semibold text-slate-500">
              Break-Even
            </div>
            <div className="text-sm sm:text-base font-bold text-slate-900">
              {breakEven.breakEvenMonth ? `Month ${breakEven.breakEvenMonth}` : "Never"}
            </div>
          </div>
          <div className="rounded-xl bg-slate-50 border border-slate-100 p-2.5">
            <div className="text-[10px] uppercase font-semibold text-slate-500">
              On-Prem CapEx
            </div>
            <div className="text-sm sm:text-base font-bold text-slate-900 tabular-nums">
              {formatInr(breakEven.onPremCapexTotalInr)}
            </div>
          </div>
          <div className="rounded-xl bg-slate-50 border border-slate-100 p-2.5">
            <div className="text-[10px] uppercase font-semibold text-slate-500">
              Upkeep / mo
            </div>
            <div className="text-sm sm:text-base font-bold text-slate-900 tabular-nums">
              {formatInr(breakEven.onPremMonthlyOpexInr)}
            </div>
          </div>
        </div>

        <div className="h-64 w-full">
          <ResponsiveContainer width="100%" height="100%">
            <LineChart
              data={breakEven.series}
              margin={{ top: 10, right: 16, left: 6, bottom: 4 }}
            >
              <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" vertical={false} />
              <XAxis
                dataKey="month"
                tick={{ fontSize: 11, fill: "#475569" }}
                tickFormatter={(m) => `M${m}`}
                axisLine={false}
                tickLine={false}
              />
              <YAxis
                tick={{ fontSize: 11, fill: "#475569" }}
                tickFormatter={(v) => `₹${(v / 100000).toFixed(1)}L`}
                axisLine={false}
                tickLine={false}
              />
              <Tooltip
                formatter={(value: number, name: string) => [formatInr(value), name]}
                labelFormatter={(m) => `Month ${m}`}
                contentStyle={{
                  borderRadius: 12,
                  border: "1px solid #e2e8f0",
                  fontSize: 12,
                }}
              />
              <Legend wrapperStyle={{ fontSize: 11 }} />
              <Line
                type="monotone"
                dataKey="onPremiseCumulativeInr"
                name={`On-Prem (${breakEven.onPremServersRequired} server)`}
                stroke="#0f172a"
                strokeWidth={2.5}
                dot={false}
              />
              <Line
                type="monotone"
                dataKey="cloudBestCumulativeInr"
                name={breakEven.comparedCloudLabel}
                stroke="#0284c7"
                strokeWidth={2.5}
                dot={false}
              />
              <Line
                type="monotone"
                dataKey="onDemandBestCumulativeInr"
                name="Best On-Demand IaaS"
                stroke="#10b981"
                strokeWidth={1.8}
                strokeDasharray="4 4"
                dot={false}
              />
              {breakEven.breakEvenMonth && (
                <ReferenceLine
                  x={breakEven.breakEvenMonth}
                  stroke="#e11d48"
                  strokeDasharray="4 3"
                  label={{
                    value: `M${breakEven.breakEvenMonth}`,
                    position: "top",
                    fill: "#e11d48",
                    fontSize: 11,
                    fontWeight: 700,
                  }}
                />
              )}
            </LineChart>
          </ResponsiveContainer>
        </div>
      </section>

      {/* Bonus 2: Optimal Mixed Plan */}
      <section className="rounded-2xl border border-slate-200 bg-white p-5 sm:p-6 shadow-sm space-y-4">
        <div className="flex items-start justify-between gap-2">
          <div>
            <div className="flex items-center gap-2">
              <Layers className="h-4 w-4 text-emerald-600" />
              <h2 className="text-base font-bold text-slate-900">
                Optimal Mixed Plan (Reserved + Burst)
              </h2>
              <span className="text-[10px] font-semibold uppercase px-1.5 py-0.5 rounded-full bg-emerald-100 text-emerald-800">
                Bonus
              </span>
            </div>
            <p className="text-xs text-slate-500 mt-0.5">
              Auto-selected cheapest combination: <strong>{mixedPlan.vmLabel}</strong> —{" "}
              {mixedPlan.reservedInstances} reserved base + up to {mixedPlan.maxOnDemandBurst} on-demand burst.
            </p>
          </div>
        </div>

        <div className="grid grid-cols-3 gap-2 text-center">
          <div className="rounded-xl bg-emerald-50 border border-emerald-100 p-2.5">
            <div className="text-[10px] uppercase font-semibold text-emerald-700">
              Mixed Total
            </div>
            <div className="text-sm sm:text-base font-bold text-emerald-950 tabular-nums">
              {formatInr(mixedPlan.totalMonthlyInr)}/mo
            </div>
          </div>
          <div className="rounded-xl bg-slate-50 border border-slate-100 p-2.5">
            <div className="text-[10px] uppercase font-semibold text-slate-500">
              vs On-Demand
            </div>
            <div className="text-sm sm:text-base font-bold text-slate-900 tabular-nums">
              {mixedPlan.savingsVsOnDemandInr >= 0
                ? `Save ${formatInr(mixedPlan.savingsVsOnDemandInr)}`
                : `+${formatInr(Math.abs(mixedPlan.savingsVsOnDemandInr))}`}
            </div>
          </div>
          <div className="rounded-xl bg-slate-50 border border-slate-100 p-2.5">
            <div className="text-[10px] uppercase font-semibold text-slate-500">
              vs Reserved
            </div>
            <div className="text-sm sm:text-base font-bold text-slate-900 tabular-nums">
              {mixedPlan.savingsVsReservedInr >= 0
                ? `Save ${formatInr(mixedPlan.savingsVsReservedInr)}`
                : `+${formatInr(Math.abs(mixedPlan.savingsVsReservedInr))}`}
            </div>
          </div>
        </div>

        <div className="h-52 w-full">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart
              data={mixedPlan.hourlyMix}
              margin={{ top: 8, right: 12, left: -16, bottom: 0 }}
            >
              <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" vertical={false} />
              <XAxis
                dataKey="label"
                tick={{ fontSize: 10, fill: "#475569" }}
                interval={2}
                axisLine={false}
                tickLine={false}
              />
              <YAxis
                allowDecimals={false}
                tick={{ fontSize: 10, fill: "#475569" }}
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
              <Legend wrapperStyle={{ fontSize: 11 }} />
              <Bar
                dataKey="reservedUsed"
                name="Reserved Base (40% off)"
                stackId="mix"
                fill="#0f766e"
              />
              <Bar
                dataKey="onDemandUsed"
                name="On-Demand Peak Burst"
                stackId="mix"
                fill="#f59e0b"
                radius={[4, 4, 0, 0]}
              />
            </BarChart>
          </ResponsiveContainer>
        </div>

        <div className="grid grid-cols-3 gap-2 text-[11px]">
          {mixedPlan.bySize.map((row) => (
            <div
              key={row.vmSize}
              className={`rounded-lg border px-2.5 py-2 ${
                row.vmSize === mixedPlan.vmSize
                  ? "border-emerald-300 bg-emerald-50/70"
                  : "border-slate-200 bg-slate-50/60"
              }`}
            >
              <div className="font-semibold text-slate-800 capitalize">
                {row.vmSize} VM
              </div>
              <div className="text-slate-500">
                {row.reservedInstances} res / {row.peakInstances} peak
              </div>
              <div className="font-bold text-slate-900 tabular-nums mt-0.5">
                {formatInr(row.totalMonthlyInr)}
              </div>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
