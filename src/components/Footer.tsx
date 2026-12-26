import Link from "next/link";
import { SYSTEM_PARAMETERS } from "@/config/system";

export function Footer() {
  return (
    <footer className="border-t border-slate-200 bg-white mt-12">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-slate-500">
        <div>
          <span className="font-semibold text-slate-700">CloudWise</span> · Cloud Hackathon 2026 · Problem 2 ·{" "}
          {SYSTEM_PARAMETERS.providerName}. All costs are simulated — nothing is billed.
        </div>
        <div className="flex items-center gap-4">
          <Link href="/how-we-decide" className="hover:text-slate-900 transition">
            Rules &amp; Rate Card
          </Link>
          <Link href="/health" className="font-mono hover:text-slate-900 transition">
            GET /health
          </Link>
          <span className="text-slate-400">
            Target {Math.round(SYSTEM_PARAMETERS.targetUtilisation * 100)}% · Min {SYSTEM_PARAMETERS.minInstances} · Delay {SYSTEM_PARAMETERS.scaleUpDelayHours}h
          </span>
        </div>
      </div>
    </footer>
  );
}
