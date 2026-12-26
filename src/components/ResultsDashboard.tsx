"use client";

import { useState } from "react";
import Link from "next/link";
import {
  BookmarkPlus,
  Check,
  Copy,
  Download,
  ExternalLink,
  Loader2,
} from "lucide-react";
import type { EstimateResponse } from "@/lib/types";
import { exportScenarioPdf } from "@/lib/pdf-export";
import { RecommendationCard } from "./RecommendationCard";
import { CostComparisonSection } from "./CostComparisonSection";
import { ElasticitySimulator } from "./ElasticitySimulator";
import { BonusInsights } from "./BonusInsights";

interface ResultsDashboardProps {
  estimate: EstimateResponse;
  /** If already saved, pass its id and shareable url */
  savedId?: string;
  savedShareUrl?: string;
  /** Whether to show Save Scenario button (hidden on already-saved view) */
  allowSave?: boolean;
}

export function ResultsDashboard({
  estimate,
  savedId,
  savedShareUrl,
  allowSave = true,
}: ResultsDashboardProps) {
  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState<string | null>(null);
  const [createdLink, setCreatedLink] = useState<{
    id: string;
    path: string;
    url: string;
  } | null>(
    savedId && savedShareUrl
      ? { id: savedId, path: `/scenario/${savedId}`, url: savedShareUrl }
      : null
  );
  const [copied, setCopied] = useState(false);

  async function handleSaveScenario() {
    setSaving(true);
    setSaveError(null);
    try {
      const res = await fetch("/api/scenarios", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(estimate.workload),
      });
      const data = await res.json();
      if (!res.ok) {
        setSaveError(data.error || "Could not save scenario.");
        return;
      }
      setCreatedLink({
        id: data.id,
        path: data.path,
        url: data.url,
      });
    } catch {
      setSaveError("Network error while saving scenario.");
    } finally {
      setSaving(false);
    }
  }

  async function handleCopy(text: string) {
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // Fallback ignored
    }
  }

  return (
    <div className="space-y-6">
      {/* Action Bar */}
      <div className="rounded-2xl border border-slate-200 bg-white px-5 py-4 shadow-sm flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <div className="text-xs font-medium text-slate-500">
            Active Scenario Estimate
          </div>
          <div className="text-base font-bold text-slate-900">
            {estimate.workload.name}
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() =>
              exportScenarioPdf(estimate, {
                scenarioId: createdLink?.id || savedId,
                shareUrl: createdLink?.url || savedShareUrl,
              })
            }
            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-slate-800 hover:bg-slate-50 transition cursor-pointer"
          >
            <Download className="h-3.5 w-3.5" />
            Export PDF Report
          </button>

          {allowSave && !createdLink && (
            <button
              type="button"
              onClick={handleSaveScenario}
              disabled={saving}
              className="inline-flex items-center gap-1.5 rounded-xl bg-sky-600 px-3.5 py-2 text-xs font-semibold text-white hover:bg-sky-700 disabled:opacity-60 transition cursor-pointer"
            >
              {saving ? (
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
              ) : (
                <BookmarkPlus className="h-3.5 w-3.5" />
              )}
              Save &amp; Share Scenario
            </button>
          )}

          {createdLink && (
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => handleCopy(createdLink.url)}
                className="inline-flex items-center gap-1.5 rounded-xl border border-emerald-200 bg-emerald-50 px-3 py-2 text-xs font-semibold text-emerald-800 hover:bg-emerald-100 transition cursor-pointer"
              >
                {copied ? (
                  <>
                    <Check className="h-3.5 w-3.5" /> Copied URL
                  </>
                ) : (
                  <>
                    <Copy className="h-3.5 w-3.5" /> Copy Share Link
                  </>
                )}
              </button>
              <Link
                href={createdLink.path}
                className="inline-flex items-center gap-1 rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-100 transition"
              >
                Open <ExternalLink className="h-3 w-3" />
              </Link>
            </div>
          )}
        </div>
      </div>

      {saveError && (
        <div className="rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-xs text-amber-900">
          <strong>Could not save to cloud database:</strong> {saveError}
        </div>
      )}

      <RecommendationCard
        recommendation={estimate.recommendation}
        trafficStats={estimate.trafficStats}
      />

      <CostComparisonSection estimate={estimate} />

      <ElasticitySimulator estimate={estimate} />

      <BonusInsights estimate={estimate} />
    </div>
  );
}
