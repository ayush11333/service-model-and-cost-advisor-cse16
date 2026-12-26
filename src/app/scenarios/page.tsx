"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  Bookmark,
  Check,
  Copy,
  Database,
  ExternalLink,
  GitCompareArrows,
  Loader2,
  Trash2,
} from "lucide-react";
import type { SavedScenarioRecord } from "@/lib/types";
import { formatDateShort, formatInr } from "@/lib/format";

export default function ScenariosPage() {
  const router = useRouter();
  const [scenarios, setScenarios] = useState<SavedScenarioRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [deletingId, setDeletingId] = useState<string | null>(null);

  async function loadScenarios() {
    setLoading(true);
    setError(null);
    try {
      const res = await fetch("/api/scenarios", { cache: "no-store" });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Failed to load saved scenarios.");
        setScenarios([]);
        return;
      }
      setScenarios(data.scenarios || []);
    } catch {
      setError("Network error while fetching saved scenarios.");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    void loadScenarios();
  }, []);

  function toggleSelect(id: string) {
    setSelectedIds((prev) => {
      if (prev.includes(id)) return prev.filter((x) => x !== id);
      if (prev.length >= 2) return [prev[1], id];
      return [...prev, id];
    });
  }

  async function handleCopyShare(id: string) {
    const url = `${window.location.origin}/scenario/${id}`;
    try {
      await navigator.clipboard.writeText(url);
      setCopiedId(id);
      setTimeout(() => setCopiedId(null), 2000);
    } catch {
      // ignore
    }
  }

  async function handleDelete(id: string) {
    setDeletingId(id);
    try {
      const res = await fetch(`/api/scenarios/${id}`, { method: "DELETE" });
      if (res.ok) {
        setScenarios((prev) => prev.filter((s) => s.id !== id));
        setSelectedIds((prev) => prev.filter((x) => x !== id));
      }
    } finally {
      setDeletingId(null);
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold text-slate-900 flex items-center gap-2.5">
            <Bookmark className="h-7 w-7 text-sky-600" />
            Saved Scenarios
          </h1>
          <p className="text-sm text-slate-500 mt-1">
            Stored persistently in Postgres with unique shareable URLs. Select any two to compare side by side.
          </p>
        </div>

        <button
          type="button"
          disabled={selectedIds.length !== 2}
          onClick={() =>
            router.push(`/compare?a=${selectedIds[0]}&b=${selectedIds[1]}`)
          }
          className="inline-flex items-center gap-2 rounded-xl bg-slate-900 px-4 py-2.5 text-sm font-semibold text-white hover:bg-slate-800 disabled:opacity-40 transition cursor-pointer w-fit"
        >
          <GitCompareArrows className="h-4 w-4" />
          Compare Selected ({selectedIds.length}/2)
        </button>
      </div>

      {loading && (
        <div className="rounded-2xl border border-slate-200 bg-white p-12 flex flex-col items-center justify-center gap-3 text-slate-500">
          <Loader2 className="h-6 w-6 animate-spin text-sky-600" />
          <span className="text-sm">Loading scenarios from cloud database…</span>
        </div>
      )}

      {!loading && error && (
        <div className="rounded-2xl border border-amber-200 bg-amber-50 p-6 space-y-2">
          <div className="flex items-center gap-2 text-amber-900 font-semibold">
            <Database className="h-5 w-5" />
            Cloud Database Notice
          </div>
          <p className="text-sm text-amber-800">{error}</p>
          <p className="text-xs text-amber-700">
            Tip: Create a free Postgres database on Neon or Supabase (no credit card required) and set{" "}
            <code className="font-mono bg-white/70 px-1 py-0.5 rounded">DATABASE_URL</code> in your environment variables.
          </p>
        </div>
      )}

      {!loading && !error && scenarios.length === 0 && (
        <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-12 text-center space-y-3">
          <Bookmark className="h-8 w-8 text-slate-400 mx-auto" />
          <h2 className="text-base font-semibold text-slate-800">
            No saved scenarios yet
          </h2>
          <p className="text-sm text-slate-500 max-w-md mx-auto">
            Configure a workload on the Advisor page and click{" "}
            <strong>Save &amp; Share Scenario</strong> to persist it here.
          </p>
          <Link
            href="/"
            className="inline-flex items-center gap-1.5 rounded-xl bg-sky-600 px-4 py-2 text-sm font-semibold text-white hover:bg-sky-700 transition"
          >
            Go to Advisor
          </Link>
        </div>
      )}

      {!loading && !error && scenarios.length > 0 && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {scenarios.map((sc) => {
            const cheapest = sc.estimate.costComparison.summary.find(
              (o) => o.isRecommendedCheapest
            );
            const selected = selectedIds.includes(sc.id);
            return (
              <div
                key={sc.id}
                className={`rounded-2xl border bg-white p-5 shadow-sm space-y-3 transition ${
                  selected
                    ? "border-sky-500 ring-2 ring-sky-100"
                    : "border-slate-200 hover:border-slate-300"
                }`}
              >
                <div className="flex items-start justify-between gap-3">
                  <label className="flex items-start gap-2.5 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={selected}
                      onChange={() => toggleSelect(sc.id)}
                      className="mt-1 h-4 w-4 rounded border-slate-300 text-sky-600 focus:ring-sky-500"
                    />
                    <div>
                      <div className="font-bold text-slate-900">{sc.name}</div>
                      <div className="text-xs text-slate-500">
                        {formatDateShort(sc.createdAt)} · ID:{" "}
                        <span className="font-mono">{sc.id}</span>
                      </div>
                    </div>
                  </label>
                  <span className="text-xs font-bold px-2.5 py-1 rounded-full bg-sky-50 text-sky-800 border border-sky-200 shrink-0">
                    {sc.estimate.recommendation.serviceModel} /{" "}
                    {sc.estimate.recommendation.deploymentModel}
                  </span>
                </div>

                {sc.description && (
                  <p className="text-xs text-slate-600 line-clamp-2">
                    {sc.description}
                  </p>
                )}

                <div className="grid grid-cols-3 gap-2 text-xs bg-slate-50 rounded-xl p-3 border border-slate-100">
                  <div>
                    <div className="text-slate-400">Peak RPS</div>
                    <div className="font-semibold text-slate-800 tabular-nums">
                      {sc.estimate.trafficStats.peakRps} req/s
                    </div>
                  </div>
                  <div>
                    <div className="text-slate-400">Users</div>
                    <div className="font-semibold text-slate-800 tabular-nums">
                      {sc.workload.users.toLocaleString("en-IN")}
                    </div>
                  </div>
                  <div>
                    <div className="text-slate-400">Cheapest / mo</div>
                    <div className="font-bold text-emerald-700 tabular-nums">
                      {cheapest ? formatInr(cheapest.totalMonthlyInr) : "–"}
                    </div>
                  </div>
                </div>

                <div className="flex items-center justify-between gap-2 pt-1">
                  <div className="flex items-center gap-2">
                    <Link
                      href={`/scenario/${sc.id}`}
                      className="inline-flex items-center gap-1 rounded-lg bg-slate-900 px-3 py-1.5 text-xs font-semibold text-white hover:bg-slate-800 transition"
                    >
                      Open <ExternalLink className="h-3 w-3" />
                    </Link>
                    <button
                      type="button"
                      onClick={() => handleCopyShare(sc.id)}
                      className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-2.5 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50 transition cursor-pointer"
                    >
                      {copiedId === sc.id ? (
                        <>
                          <Check className="h-3 w-3 text-emerald-600" /> Copied
                        </>
                      ) : (
                        <>
                          <Copy className="h-3 w-3" /> Share URL
                        </>
                      )}
                    </button>
                  </div>
                  <button
                    type="button"
                    onClick={() => handleDelete(sc.id)}
                    disabled={deletingId === sc.id}
                    className="inline-flex items-center gap-1 rounded-lg px-2 py-1.5 text-xs font-medium text-rose-600 hover:bg-rose-50 transition cursor-pointer"
                    title="Delete scenario"
                  >
                    {deletingId === sc.id ? (
                      <Loader2 className="h-3.5 w-3.5 animate-spin" />
                    ) : (
                      <Trash2 className="h-3.5 w-3.5" />
                    )}
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
