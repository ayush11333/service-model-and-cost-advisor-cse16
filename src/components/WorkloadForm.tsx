"use client";

import { useState } from "react";
import {
  Sparkles,
  Users,
  HardDrive,
  ArrowUpRight,
  ShieldCheck,
  Terminal,
  Network,
  Loader2,
  RotateCcw,
} from "lucide-react";
import {
  Bar,
  BarChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import type { WorkloadInput } from "@/lib/types";
import { WORKLOAD_TEMPLATES } from "@/lib/templates";

interface WorkloadFormProps {
  workload: WorkloadInput;
  onChange: (next: WorkloadInput) => void;
  onEstimate: (next: WorkloadInput) => void;
  isEstimating: boolean;
  errorMessage?: string | null;
}

export function WorkloadForm({
  workload,
  onChange,
  onEstimate,
  isEstimating,
  errorMessage,
}: WorkloadFormProps) {
  const [aiText, setAiText] = useState("");
  const [aiLoading, setAiLoading] = useState(false);
  const [aiStatus, setAiStatus] = useState<string | null>(null);

  const curveChartData = workload.trafficCurve.map((rps, hour) => ({
    hour: `${hour.toString().padStart(2, "0")}`,
    rps,
  }));

  function updateField<K extends keyof WorkloadInput>(
    key: K,
    value: WorkloadInput[K]
  ) {
    onChange({ ...workload, [key]: value });
  }

  function updateHour(hour: number, raw: string) {
    const num = Number(raw);
    const nextCurve = [...workload.trafficCurve];
    nextCurve[hour] = Number.isFinite(num) && num >= 0 ? Math.min(100000, num) : 0;
    onChange({ ...workload, trafficCurve: nextCurve });
  }

  function applyTemplate(templateId: string) {
    const found = WORKLOAD_TEMPLATES.find((t) => t.id === templateId);
    if (!found) return;
    const cloned: WorkloadInput = {
      ...found.workload,
      trafficCurve: [...found.workload.trafficCurve],
    };
    onChange(cloned);
    onEstimate(cloned);
  }

  function scaleCurve(factor: number) {
    const nextCurve = workload.trafficCurve.map((v) =>
      Math.max(0, Math.round(v * factor))
    );
    onChange({ ...workload, trafficCurve: nextCurve });
  }

  async function handleAiParse() {
    if (aiText.trim().length < 5) {
      setAiStatus("Please describe your workload in a sentence or two.");
      return;
    }
    setAiLoading(true);
    setAiStatus(null);
    try {
      const res = await fetch("/api/parse-workload", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ text: aiText }),
      });
      const data = await res.json();
      if (!res.ok) {
        setAiStatus(data.error || "Could not parse description.");
        return;
      }
      const next = data.workload as WorkloadInput;
      onChange(next);
      onEstimate(next);
      setAiStatus(data.note || "Form auto-filled from your description.");
    } catch {
      setAiStatus("Network error while parsing description.");
    } finally {
      setAiLoading(false);
    }
  }

  return (
    <div className="space-y-5">
      {/* Optional AI Bonus: Plain-English Workload Filler */}
      <div className="rounded-2xl border border-sky-200 bg-gradient-to-br from-sky-50/90 to-indigo-50/60 p-4 sm:p-5 shadow-sm">
        <div className="flex items-center justify-between gap-2 mb-2">
          <div className="flex items-center gap-2">
            <Sparkles className="h-4 w-4 text-sky-600" />
            <h3 className="text-sm font-semibold text-slate-900">
              Describe in plain English
            </h3>
            <span className="text-[10px] font-semibold uppercase tracking-wide px-1.5 py-0.5 rounded-full bg-white text-sky-700 border border-sky-200">
              AI Bonus
            </span>
          </div>
        </div>
        <div className="flex flex-col sm:flex-row gap-2">
          <input
            type="text"
            value={aiText}
            onChange={(e) => setAiText(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter") {
                e.preventDefault();
                void handleAiParse();
              }
            }}
            placeholder='e.g. "College exam portal for 4000 students, peak 800 req/s, 300 GB storage, data must stay on campus"'
            className="flex-1 rounded-xl border border-sky-200 bg-white px-3.5 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-sky-500"
          />
          <button
            type="button"
            onClick={handleAiParse}
            disabled={aiLoading}
            className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-sky-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-sky-700 disabled:opacity-60 transition cursor-pointer shrink-0"
          >
            {aiLoading ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <Sparkles className="h-4 w-4" />
            )}
            Auto-fill Form
          </button>
        </div>
        {aiStatus && (
          <p className="mt-2 text-xs text-sky-800">{aiStatus}</p>
        )}
      </div>

      {/* Main Workload Card */}
      <form
        onSubmit={(e) => {
          e.preventDefault();
          onEstimate(workload);
        }}
        className="rounded-2xl border border-slate-200 bg-white p-5 sm:p-6 shadow-sm space-y-6"
      >
        {/* Header + Templates */}
        <div className="flex flex-col gap-3">
          <div className="flex items-center justify-between gap-2">
            <h2 className="text-lg font-bold text-slate-900">
              1. Configure Workload
            </h2>
            <button
              type="button"
              onClick={() => applyTemplate("food-delivery")}
              className="inline-flex items-center gap-1 text-xs font-medium text-slate-500 hover:text-slate-800 cursor-pointer"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              Reset
            </button>
          </div>
          <div>
            <div className="text-xs font-medium text-slate-500 mb-2">
              Quick templates:
            </div>
            <div className="flex flex-wrap gap-2">
              {WORKLOAD_TEMPLATES.map((tpl) => (
                <button
                  key={tpl.id}
                  type="button"
                  onClick={() => applyTemplate(tpl.id)}
                  title={tpl.tagline}
                  className="rounded-lg border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-sky-50 hover:border-sky-300 hover:text-sky-800 transition cursor-pointer"
                >
                  {tpl.label}
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* Name & Description */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Scenario Name
            </label>
            <input
              type="text"
              value={workload.name || ""}
              onChange={(e) => updateField("name", e.target.value)}
              placeholder="e.g. CampusBite Food Delivery"
              className="w-full rounded-xl border border-slate-200 px-3.5 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-sky-500"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Short Note (optional)
            </label>
            <input
              type="text"
              value={workload.description || ""}
              onChange={(e) => updateField("description", e.target.value)}
              placeholder="Brief context for this scenario"
              className="w-full rounded-xl border border-slate-200 px-3.5 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-sky-500"
            />
          </div>
        </div>

        {/* Numeric Inputs */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div>
            <label className="flex items-center gap-1.5 text-xs font-semibold text-slate-700 mb-1">
              <Users className="h-3.5 w-3.5 text-slate-500" />
              Active Users
            </label>
            <input
              type="number"
              min={1}
              max={10000000}
              required
              value={workload.users}
              onChange={(e) =>
                updateField("users", Math.max(1, Number(e.target.value) || 0))
              }
              className="w-full rounded-xl border border-slate-200 px-3.5 py-2 text-sm tabular-nums focus:outline-none focus:ring-2 focus:ring-sky-500"
            />
            <span className="text-[11px] text-slate-400">
              Used for SaaS (₹150/user/mo)
            </span>
          </div>

          <div>
            <label className="flex items-center gap-1.5 text-xs font-semibold text-slate-700 mb-1">
              <HardDrive className="h-3.5 w-3.5 text-slate-500" />
              Storage (GB)
            </label>
            <input
              type="number"
              min={0}
              max={1000000}
              required
              value={workload.storageGb}
              onChange={(e) =>
                updateField("storageGb", Math.max(0, Number(e.target.value) || 0))
              }
              className="w-full rounded-xl border border-slate-200 px-3.5 py-2 text-sm tabular-nums focus:outline-none focus:ring-2 focus:ring-sky-500"
            />
            <span className="text-[11px] text-slate-400">
              ₹2 per GB-month
            </span>
          </div>

          <div>
            <label className="flex items-center gap-1.5 text-xs font-semibold text-slate-700 mb-1">
              <ArrowUpRight className="h-3.5 w-3.5 text-slate-500" />
              Data Transfer Out (GB/mo)
            </label>
            <input
              type="number"
              min={0}
              max={10000000}
              required
              value={workload.dataOutGb}
              onChange={(e) =>
                updateField("dataOutGb", Math.max(0, Number(e.target.value) || 0))
              }
              className="w-full rounded-xl border border-slate-200 px-3.5 py-2 text-sm tabular-nums focus:outline-none focus:ring-2 focus:ring-sky-500"
            />
            <span className="text-[11px] text-slate-400">
              ₹5 per GB egress
            </span>
          </div>
        </div>

        {/* Constraint Toggles */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <label className="flex items-start gap-3 rounded-xl border border-slate-200 p-3.5 cursor-pointer hover:border-slate-300 transition">
            <input
              type="checkbox"
              checked={workload.osLevelControl}
              onChange={(e) => updateField("osLevelControl", e.target.checked)}
              className="mt-0.5 h-4 w-4 rounded border-slate-300 text-sky-600 focus:ring-sky-500"
            />
            <div>
              <div className="text-xs font-semibold text-slate-900 flex items-center gap-1.5">
                <Terminal className="h-3.5 w-3.5 text-sky-600" />
                OS-level control needed
              </div>
              <div className="text-[11px] text-slate-500 mt-0.5">
                Root SSH, custom kernel, daemons → drives IaaS
              </div>
            </div>
          </label>

          <label className="flex items-start gap-3 rounded-xl border border-slate-200 p-3.5 cursor-pointer hover:border-slate-300 transition">
            <input
              type="checkbox"
              checked={workload.dataOnCampus}
              onChange={(e) => updateField("dataOnCampus", e.target.checked)}
              className="mt-0.5 h-4 w-4 rounded border-slate-300 text-sky-600 focus:ring-sky-500"
            />
            <div>
              <div className="text-xs font-semibold text-slate-900 flex items-center gap-1.5">
                <ShieldCheck className="h-3.5 w-3.5 text-emerald-600" />
                Data must stay on campus
              </div>
              <div className="text-[11px] text-slate-500 mt-0.5">
                Residency constraint → Private or Hybrid
              </div>
            </div>
          </label>

          <label className="flex items-start gap-3 rounded-xl border border-slate-200 p-3.5 cursor-pointer hover:border-slate-300 transition">
            <input
              type="checkbox"
              checked={Boolean(workload.communityShared)}
              onChange={(e) => updateField("communityShared", e.target.checked)}
              className="mt-0.5 h-4 w-4 rounded border-slate-300 text-sky-600 focus:ring-sky-500"
            />
            <div>
              <div className="text-xs font-semibold text-slate-900 flex items-center gap-1.5">
                <Network className="h-3.5 w-3.5 text-violet-600" />
                Shared by multiple colleges
              </div>
              <div className="text-[11px] text-slate-500 mt-0.5">
                Optional consortium flag → Community cloud
              </div>
            </div>
          </label>
        </div>

        {/* 24-Hour Traffic Curve */}
        <div className="space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h3 className="text-xs font-semibold text-slate-800">
                24-Hour Traffic Curve (requests per second)
              </h3>
              <p className="text-[11px] text-slate-500">
                Edit any hour below (00:00 to 23:00) or scale quickly.
              </p>
            </div>
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => scaleCurve(0.5)}
                className="rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1 text-[11px] font-medium text-slate-700 hover:bg-slate-100 cursor-pointer"
              >
                ×0.5
              </button>
              <button
                type="button"
                onClick={() => scaleCurve(1.5)}
                className="rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1 text-[11px] font-medium text-slate-700 hover:bg-slate-100 cursor-pointer"
              >
                ×1.5
              </button>
              <button
                type="button"
                onClick={() => scaleCurve(2)}
                className="rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1 text-[11px] font-medium text-slate-700 hover:bg-slate-100 cursor-pointer"
              >
                ×2
              </button>
            </div>
          </div>

          <div className="h-36 w-full rounded-xl border border-slate-100 bg-slate-50/70 p-2">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={curveChartData} margin={{ top: 4, right: 6, left: -18, bottom: 0 }}>
                <XAxis
                  dataKey="hour"
                  tick={{ fontSize: 10, fill: "#64748b" }}
                  tickLine={false}
                  axisLine={false}
                />
                <YAxis
                  tick={{ fontSize: 10, fill: "#64748b" }}
                  tickLine={false}
                  axisLine={false}
                />
                <Tooltip
                  formatter={(v: number) => [`${v} req/s`, "Traffic"]}
                  labelFormatter={(l) => `Hour ${l}:00`}
                  contentStyle={{
                    borderRadius: 10,
                    border: "1px solid #e2e8f0",
                    fontSize: 12,
                  }}
                />
                <Bar dataKey="rps" fill="#0284c7" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>

          <div className="grid grid-cols-4 sm:grid-cols-6 md:grid-cols-8 lg:grid-cols-12 gap-2">
            {workload.trafficCurve.map((val, hour) => (
              <div key={hour} className="flex flex-col">
                <label className="text-[10px] font-mono text-slate-500 mb-0.5 text-center">
                  {hour.toString().padStart(2, "0")}h
                </label>
                <input
                  type="number"
                  min={0}
                  max={100000}
                  value={val}
                  onChange={(e) => updateHour(hour, e.target.value)}
                  className="w-full rounded-lg border border-slate-200 px-1.5 py-1 text-xs text-center tabular-nums focus:outline-none focus:ring-2 focus:ring-sky-500"
                />
              </div>
            ))}
          </div>
        </div>

        {errorMessage && (
          <div className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700">
            {errorMessage}
          </div>
        )}

        <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
          <p className="text-xs text-slate-500">
            Calculated via <code className="font-mono text-slate-700">POST /api/estimate</code> using ABES Cloud rate card.
          </p>
          <button
            type="submit"
            disabled={isEstimating}
            className="inline-flex items-center gap-2 rounded-xl bg-slate-900 px-5 py-2.5 text-sm font-semibold text-white hover:bg-slate-800 disabled:opacity-60 shadow-sm transition cursor-pointer"
          >
            {isEstimating && <Loader2 className="h-4 w-4 animate-spin" />}
            Estimate &amp; Recommend
          </button>
        </div>
      </form>
    </div>
  );
}
