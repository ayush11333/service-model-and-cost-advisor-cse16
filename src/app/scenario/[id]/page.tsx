"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { ArrowLeft, GitCompareArrows, Loader2 } from "lucide-react";
import type { SavedScenarioRecord } from "@/lib/types";
import { ResultsDashboard } from "@/components/ResultsDashboard";
import { formatDateShort } from "@/lib/format";

export default function ScenarioDetailPage() {
  const params = useParams<{ id: string }>();
  const id = params?.id;

  const [scenario, setScenario] = useState<SavedScenarioRecord | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [shareUrl, setShareUrl] = useState<string>("");

  useEffect(() => {
    if (!id) return;
    setShareUrl(`${window.location.origin}/scenario/${id}`);
    let cancelled = false;
    async function load() {
      setLoading(true);
      setError(null);
      try {
        const res = await fetch(`/api/scenarios/${id}`, { cache: "no-store" });
        const data = await res.json();
        if (cancelled) return;
        if (!res.ok) {
          setError(data.error || "Scenario not found.");
          return;
        }
        setScenario(data.scenario as SavedScenarioRecord);
      } catch {
        if (!cancelled) setError("Network error while loading scenario.");
      } finally {
        if (!cancelled) setLoading(false);
      }
    }
    void load();
    return () => {
      cancelled = true;
    };
  }, [id]);

  if (loading) {
    return (
      <div className="rounded-2xl border border-slate-200 bg-white p-14 flex flex-col items-center justify-center gap-3 text-slate-500">
        <Loader2 className="h-6 w-6 animate-spin text-sky-600" />
        <span className="text-sm">Loading shared scenario…</span>
      </div>
    );
  }

  if (error || !scenario) {
    return (
      <div className="rounded-2xl border border-rose-200 bg-rose-50 p-8 text-center space-y-3">
        <h1 className="text-lg font-bold text-rose-900">
          {error || "Scenario not found"}
        </h1>
        <p className="text-sm text-rose-700">
          Check the share link or browse all saved scenarios.
        </p>
        <Link
          href="/scenarios"
          className="inline-flex items-center gap-1.5 rounded-xl bg-slate-900 px-4 py-2 text-sm font-semibold text-white hover:bg-slate-800 transition"
        >
          Back to Saved Scenarios
        </Link>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <Link
            href="/scenarios"
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-sky-700 hover:text-sky-900 mb-2"
          >
            <ArrowLeft className="h-3.5 w-3.5" /> Saved Scenarios
          </Link>
          <h1 className="text-2xl sm:text-3xl font-bold text-slate-900">
            {scenario.name}
          </h1>
          <p className="text-xs text-slate-500 mt-1">
            Shared ID: <code className="font-mono">{scenario.id}</code> · Saved{" "}
            {formatDateShort(scenario.createdAt)}
          </p>
        </div>

        <Link
          href={`/compare?a=${scenario.id}`}
          className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-4 py-2 text-xs font-semibold text-slate-800 hover:bg-slate-50 transition w-fit"
        >
          <GitCompareArrows className="h-4 w-4" />
          Compare with another scenario
        </Link>
      </div>

      <ResultsDashboard
        estimate={scenario.estimate}
        savedId={scenario.id}
        savedShareUrl={shareUrl}
        allowSave={false}
      />
    </div>
  );
}
