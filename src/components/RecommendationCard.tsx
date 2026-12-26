import Link from "next/link";
import { ArrowRight, CheckCircle2, CloudCog, Layers } from "lucide-react";
import type { RecommendationResult, TrafficStats } from "@/lib/types";

interface RecommendationCardProps {
  recommendation: RecommendationResult;
  trafficStats: TrafficStats;
}

const MODEL_COLORS: Record<string, string> = {
  IaaS: "bg-indigo-100 text-indigo-800 border-indigo-200",
  PaaS: "bg-sky-100 text-sky-800 border-sky-200",
  SaaS: "bg-emerald-100 text-emerald-800 border-emerald-200",
  Public: "bg-blue-100 text-blue-800 border-blue-200",
  Private: "bg-slate-200 text-slate-800 border-slate-300",
  Hybrid: "bg-amber-100 text-amber-800 border-amber-200",
  Community: "bg-violet-100 text-violet-800 border-violet-200",
};

export function RecommendationCard({
  recommendation,
  trafficStats,
}: RecommendationCardProps) {
  return (
    <section className="rounded-2xl border border-slate-200 bg-white p-5 sm:p-6 shadow-sm space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <div className="text-xs font-semibold uppercase tracking-wider text-sky-600">
            Recommendation Engine
          </div>
          <h2 className="text-xl sm:text-2xl font-bold text-slate-900 mt-0.5">
            {recommendation.summaryHeadline}
          </h2>
        </div>
        <Link
          href="/how-we-decide"
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-sky-700 hover:text-sky-900 bg-sky-50 border border-sky-200 rounded-lg px-3 py-2 w-fit transition"
        >
          See every rule
          <ArrowRight className="h-3.5 w-3.5" />
        </Link>
      </div>

      {/* Traffic Quick Stats */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        <div className="rounded-xl bg-slate-50 border border-slate-100 p-3">
          <div className="text-[11px] font-medium text-slate-500">Peak Traffic</div>
          <div className="text-lg font-bold text-slate-900 tabular-nums">
            {trafficStats.peakRps} req/s
          </div>
          <div className="text-[11px] text-slate-400">
            at {String(trafficStats.peakHour).padStart(2, "0")}:00
          </div>
        </div>
        <div className="rounded-xl bg-slate-50 border border-slate-100 p-3">
          <div className="text-[11px] font-medium text-slate-500">Average Traffic</div>
          <div className="text-lg font-bold text-slate-900 tabular-nums">
            {trafficStats.avgRps} req/s
          </div>
          <div className="text-[11px] text-slate-400">
            min {trafficStats.minRps} req/s
          </div>
        </div>
        <div className="rounded-xl bg-slate-50 border border-slate-100 p-3">
          <div className="text-[11px] font-medium text-slate-500">Peak / Avg Ratio</div>
          <div className="text-lg font-bold text-slate-900 tabular-nums">
            {trafficStats.peakToAvgRatio}×
          </div>
          <div className="text-[11px] text-slate-400">
            {trafficStats.peakToAvgRatio > 1.6 ? "Bursty profile" : "Steady profile"}
          </div>
        </div>
        <div className="rounded-xl bg-slate-50 border border-slate-100 p-3">
          <div className="text-[11px] font-medium text-slate-500">Daily Requests</div>
          <div className="text-lg font-bold text-slate-900 tabular-nums">
            {(trafficStats.totalDailyRequests / 1_000_000).toFixed(2)}M
          </div>
          <div className="text-[11px] text-slate-400">across 24 hours</div>
        </div>
      </div>

      {/* Service + Deployment Model Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div className="rounded-xl border border-slate-200 p-4 space-y-2.5">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <Layers className="h-4 w-4 text-slate-500" />
              <span className="text-xs font-semibold uppercase tracking-wide text-slate-500">
                Service Model
              </span>
            </div>
            <span className="font-mono text-[11px] px-2 py-0.5 rounded bg-slate-100 text-slate-600">
              Rule {recommendation.serviceRuleId}
            </span>
          </div>
          <div>
            <span
              className={`inline-flex items-center px-3 py-1 rounded-full text-sm font-bold border ${
                MODEL_COLORS[recommendation.serviceModel] || "bg-slate-100 text-slate-800"
              }`}
            >
              {recommendation.serviceModel}
            </span>
          </div>
          <ul className="space-y-1.5">
            {recommendation.serviceReasons.map((reason, idx) => (
              <li
                key={idx}
                className="flex items-start gap-2 text-xs text-slate-600 leading-relaxed"
              >
                <CheckCircle2 className="h-3.5 w-3.5 text-emerald-600 mt-0.5 shrink-0" />
                <span>{reason}</span>
              </li>
            ))}
          </ul>
        </div>

        <div className="rounded-xl border border-slate-200 p-4 space-y-2.5">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <CloudCog className="h-4 w-4 text-slate-500" />
              <span className="text-xs font-semibold uppercase tracking-wide text-slate-500">
                Deployment Model
              </span>
            </div>
            <span className="font-mono text-[11px] px-2 py-0.5 rounded bg-slate-100 text-slate-600">
              Rule {recommendation.deploymentRuleId}
            </span>
          </div>
          <div>
            <span
              className={`inline-flex items-center px-3 py-1 rounded-full text-sm font-bold border ${
                MODEL_COLORS[recommendation.deploymentModel] || "bg-slate-100 text-slate-800"
              }`}
            >
              {recommendation.deploymentModel} Cloud
            </span>
          </div>
          <ul className="space-y-1.5">
            {recommendation.deploymentReasons.map((reason, idx) => (
              <li
                key={idx}
                className="flex items-start gap-2 text-xs text-slate-600 leading-relaxed"
              >
                <CheckCircle2 className="h-3.5 w-3.5 text-emerald-600 mt-0.5 shrink-0" />
                <span>{reason}</span>
              </li>
            ))}
          </ul>
        </div>
      </div>
    </section>
  );
}
