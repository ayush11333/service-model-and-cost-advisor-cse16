import Link from "next/link";
import { ArrowLeft, BookOpen, Cpu, IndianRupee, Shield } from "lucide-react";
import {
  RATE_CARD,
  RECOMMENDATION_THRESHOLDS,
  SYSTEM_PARAMETERS,
} from "@/config/system";
import { RECOMMENDATION_RULES } from "@/lib/recommendation";

export default function HowWeDecidePage() {
  const serviceRules = RECOMMENDATION_RULES.filter(
    (r) => r.category === "service_model"
  );
  const deploymentRules = RECOMMENDATION_RULES.filter(
    (r) => r.category === "deployment_model"
  );

  return (
    <div className="space-y-8">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <Link
            href="/"
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-sky-700 hover:text-sky-900 mb-2"
          >
            <ArrowLeft className="h-3.5 w-3.5" /> Back to Advisor
          </Link>
          <h1 className="text-2xl sm:text-3xl font-bold text-slate-900 flex items-center gap-2.5">
            <BookOpen className="h-7 w-7 text-sky-600" />
            How We Decide
          </h1>
          <p className="text-sm text-slate-600 mt-1 max-w-3xl">
            Every recommendation, cost, and scaling number in CloudWise is deterministic and transparent. Below are the exact rules, system parameters, and ABES Cloud rate card values imported directly from{" "}
            <code className="font-mono text-xs bg-slate-200/70 px-1.5 py-0.5 rounded">
              src/config/system.ts
            </code>
            .
          </p>
        </div>
      </div>

      {/* Service Model Rules */}
      <section className="rounded-2xl border border-slate-200 bg-white p-5 sm:p-6 shadow-sm space-y-4">
        <div className="flex items-center gap-2">
          <Cpu className="h-5 w-5 text-indigo-600" />
          <h2 className="text-lg font-bold text-slate-900">
            Service Model Rules (evaluated top to bottom)
          </h2>
        </div>
        <div className="overflow-x-auto rounded-xl border border-slate-200">
          <table className="w-full text-sm">
            <thead>
              <tr className="bg-slate-50 border-b border-slate-200 text-left text-xs font-semibold uppercase tracking-wider text-slate-600">
                <th className="py-3 px-4">Rule</th>
                <th className="py-3 px-4">Output</th>
                <th className="py-3 px-4">Condition</th>
                <th className="py-3 px-4">Rationale</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {serviceRules.map((rule) => (
                <tr key={rule.id} className="align-top hover:bg-slate-50/70">
                  <td className="py-3 px-4 font-mono text-xs font-bold text-slate-700 whitespace-nowrap">
                    {rule.id}
                  </td>
                  <td className="py-3 px-4 whitespace-nowrap">
                    <span className="inline-flex px-2.5 py-0.5 rounded-full text-xs font-bold bg-indigo-50 text-indigo-800 border border-indigo-200">
                      {rule.result}
                    </span>
                  </td>
                  <td className="py-3 px-4 font-mono text-xs text-slate-700">
                    {rule.condition}
                  </td>
                  <td className="py-3 px-4 text-xs text-slate-600 leading-relaxed">
                    <div className="font-semibold text-slate-800 mb-0.5">
                      {rule.title}
                    </div>
                    {rule.explanation}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      {/* Deployment Model Rules */}
      <section className="rounded-2xl border border-slate-200 bg-white p-5 sm:p-6 shadow-sm space-y-4">
        <div className="flex items-center gap-2">
          <Shield className="h-5 w-5 text-emerald-600" />
          <h2 className="text-lg font-bold text-slate-900">
            Deployment Model Rules (evaluated top to bottom)
          </h2>
        </div>
        <div className="overflow-x-auto rounded-xl border border-slate-200">
          <table className="w-full text-sm">
            <thead>
              <tr className="bg-slate-50 border-b border-slate-200 text-left text-xs font-semibold uppercase tracking-wider text-slate-600">
                <th className="py-3 px-4">Rule</th>
                <th className="py-3 px-4">Output</th>
                <th className="py-3 px-4">Condition</th>
                <th className="py-3 px-4">Rationale</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {deploymentRules.map((rule) => (
                <tr key={rule.id} className="align-top hover:bg-slate-50/70">
                  <td className="py-3 px-4 font-mono text-xs font-bold text-slate-700 whitespace-nowrap">
                    {rule.id}
                  </td>
                  <td className="py-3 px-4 whitespace-nowrap">
                    <span className="inline-flex px-2.5 py-0.5 rounded-full text-xs font-bold bg-emerald-50 text-emerald-800 border border-emerald-200">
                      {rule.result}
                    </span>
                  </td>
                  <td className="py-3 px-4 font-mono text-xs text-slate-700">
                    {rule.condition}
                  </td>
                  <td className="py-3 px-4 text-xs text-slate-600 leading-relaxed">
                    <div className="font-semibold text-slate-800 mb-0.5">
                      {rule.title}
                    </div>
                    {rule.explanation}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      {/* Parameters + Rate Card */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <section className="rounded-2xl border border-slate-200 bg-white p-5 sm:p-6 shadow-sm space-y-4">
          <h2 className="text-lg font-bold text-slate-900">
            System Parameters (Single Config File)
          </h2>
          <div className="overflow-x-auto rounded-xl border border-slate-200">
            <table className="w-full text-sm">
              <tbody className="divide-y divide-slate-100">
                <tr>
                  <td className="py-2.5 px-4 text-slate-600">Target utilisation</td>
                  <td className="py-2.5 px-4 font-semibold text-right tabular-nums">
                    {Math.round(SYSTEM_PARAMETERS.targetUtilisation * 100)}% per instance
                  </td>
                </tr>
                <tr>
                  <td className="py-2.5 px-4 text-slate-600">Minimum instances</td>
                  <td className="py-2.5 px-4 font-semibold text-right tabular-nums">
                    {SYSTEM_PARAMETERS.minInstances} at every hour
                  </td>
                </tr>
                <tr>
                  <td className="py-2.5 px-4 text-slate-600">Scale-up delay</td>
                  <td className="py-2.5 px-4 font-semibold text-right tabular-nums">
                    {SYSTEM_PARAMETERS.scaleUpDelayHours} hour
                  </td>
                </tr>
                <tr>
                  <td className="py-2.5 px-4 text-slate-600">Billing month</td>
                  <td className="py-2.5 px-4 font-semibold text-right tabular-nums">
                    {SYSTEM_PARAMETERS.daysPerMonth} days ({SYSTEM_PARAMETERS.hoursPerMonth} hours)
                  </td>
                </tr>
                <tr>
                  <td className="py-2.5 px-4 text-slate-600">On-premise amortisation</td>
                  <td className="py-2.5 px-4 font-semibold text-right tabular-nums">
                    {SYSTEM_PARAMETERS.onPremAmortisationMonths} months
                  </td>
                </tr>
                <tr>
                  <td className="py-2.5 px-4 text-slate-600">Bursty ratio threshold</td>
                  <td className="py-2.5 px-4 font-semibold text-right tabular-nums">
                    {RECOMMENDATION_THRESHOLDS.burstyPeakToAvgRatio}× peak/avg
                  </td>
                </tr>
                <tr>
                  <td className="py-2.5 px-4 text-slate-600">Hybrid burst threshold</td>
                  <td className="py-2.5 px-4 font-semibold text-right tabular-nums">
                    {RECOMMENDATION_THRESHOLDS.hybridBurstRatio}× peak/avg
                  </td>
                </tr>
              </tbody>
            </table>
          </div>
          <p className="text-xs text-slate-500">
            Elasticity formula:{" "}
            <code className="font-mono text-slate-700">
              instances(h) = max(minInstances, ceil(rps(h) ÷ (capacity × targetUtilisation)))
            </code>
          </p>
        </section>

        <section className="rounded-2xl border border-slate-200 bg-white p-5 sm:p-6 shadow-sm space-y-4">
          <div className="flex items-center gap-2">
            <IndianRupee className="h-5 w-5 text-sky-600" />
            <h2 className="text-lg font-bold text-slate-900">
              ABES Cloud Rate Card (Simulated)
            </h2>
          </div>
          <div className="overflow-x-auto rounded-xl border border-slate-200">
            <table className="w-full text-xs">
              <thead>
                <tr className="bg-slate-50 border-b border-slate-200 text-left font-semibold text-slate-600">
                  <th className="py-2.5 px-3">Option</th>
                  <th className="py-2.5 px-3 text-right">Price</th>
                  <th className="py-2.5 px-3 text-right">Capacity</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {Object.values(RATE_CARD.iaas).map((tier) => (
                  <tr key={tier.key}>
                    <td className="py-2 px-3 font-medium text-slate-800">
                      {tier.label} ({tier.specs})
                    </td>
                    <td className="py-2 px-3 text-right tabular-nums">
                      ₹{tier.hourlyRateInr}/hr
                    </td>
                    <td className="py-2 px-3 text-right tabular-nums">
                      {tier.capacityRps} req/s
                    </td>
                  </tr>
                ))}
                <tr>
                  <td className="py-2 px-3 font-medium text-slate-800">
                    Reserved IaaS (any size)
                  </td>
                  <td className="py-2 px-3 text-right">
                    {Math.round(RATE_CARD.reservedDiscountRate * 100)}% off · 720 hrs
                  </td>
                  <td className="py-2 px-3 text-right">Same as OD</td>
                </tr>
                <tr>
                  <td className="py-2 px-3 font-medium text-slate-800">
                    {RATE_CARD.paas.label}
                  </td>
                  <td className="py-2 px-3 text-right tabular-nums">
                    ₹{RATE_CARD.paas.hourlyRateInr}/hr
                  </td>
                  <td className="py-2 px-3 text-right tabular-nums">
                    {RATE_CARD.paas.capacityRps} req/s
                  </td>
                </tr>
                <tr>
                  <td className="py-2 px-3 font-medium text-slate-800">
                    {RATE_CARD.saas.label}
                  </td>
                  <td className="py-2 px-3 text-right tabular-nums">
                    ₹{RATE_CARD.saas.perUserMonthlyInr}/user/mo
                  </td>
                  <td className="py-2 px-3 text-right">Unlimited</td>
                </tr>
                <tr>
                  <td className="py-2 px-3 font-medium text-slate-800">
                    {RATE_CARD.onPremise.label}
                  </td>
                  <td className="py-2 px-3 text-right">
                    ₹2,40,000/36mo + ₹3,000/mo
                  </td>
                  <td className="py-2 px-3 text-right tabular-nums">
                    {RATE_CARD.onPremise.capacityRps} req/s
                  </td>
                </tr>
                <tr>
                  <td className="py-2 px-3 font-medium text-slate-800">Storage</td>
                  <td className="py-2 px-3 text-right tabular-nums">
                    ₹{RATE_CARD.storagePerGbMonthInr}/GB-month
                  </td>
                  <td className="py-2 px-3 text-right">–</td>
                </tr>
                <tr>
                  <td className="py-2 px-3 font-medium text-slate-800">
                    Data transfer out
                  </td>
                  <td className="py-2 px-3 text-right tabular-nums">
                    ₹{RATE_CARD.dataTransferOutPerGbInr}/GB
                  </td>
                  <td className="py-2 px-3 text-right">–</td>
                </tr>
              </tbody>
            </table>
          </div>
        </section>
      </div>
    </div>
  );
}
