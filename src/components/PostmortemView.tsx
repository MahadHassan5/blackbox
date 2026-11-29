"use client";

import { useState } from "react";
import {
  Briefcase,
  Check,
  CheckCircle2,
  Code2,
  Copy,
  FileText,
  TrendingUp,
} from "lucide-react";
import type { PostmortemReport } from "@/lib/types";

interface PostmortemViewProps {
  report: PostmortemReport;
}

export function PostmortemView({ report }: PostmortemViewProps) {
  const [tab, setTab] = useState<"executive" | "technical">("executive");
  const [copied, setCopied] = useState(false);

  const toMarkdown = () => {
    const ex = report.executiveSummary;
    const tech = report.technicalReport;
    return [
      `# BLACKBOX Incident Postmortem: ${tech.incidentTitle}`,
      ``,
      `## Executive Brief`,
      `**${ex.headline}**`,
      ``,
      `- **What Happened:** ${ex.plainEnglishCause}`,
      `- **Business Impact:** ${ex.businessImpact}`,
      `- **How It Was Fixed:** ${ex.howItWasFixed}`,
      `- **Revenue Protected:** ${ex.revenueProtectedSummary}`,
      ``,
      `### Key Takeaways`,
      ...ex.keyTakeaways.map((t) => `- ${t}`),
      ``,
      `## Technical Report`,
      `**Root Cause:** ${tech.rootCause}`,
      ``,
      `### Timeline`,
      ...tech.timeline.map((t) => `- **${t.time}** (${t.actor}): ${t.event}`),
      ``,
      `### Remediation Audit`,
      ...tech.remediationAudit.map((r) => `- ${r}`),
      ``,
      `### Preventive Actions`,
      ...tech.preventiveActions.map(
        (p) => `- **[${p.priority}]** ${p.action} _(Owner: ${p.owner})_`
      ),
    ].join("\n");
  };

  const handleCopy = async () => {
    await navigator.clipboard.writeText(toMarkdown());
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <div className="rounded-xl border-2 border-emerald-400/60 bg-[#10201a] p-5 shadow-xl">
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3 border-b border-emerald-400/25 pb-3.5">
        <div className="flex items-center gap-3">
          <div className="flex h-9 w-9 items-center justify-center rounded-lg border border-emerald-400/50 bg-emerald-500/20 text-emerald-200">
            <FileText className="h-5 w-5" />
          </div>
          <div>
            <h2 className="text-base font-bold text-white">
              Outage Verified Fixed · Automated Final Report
            </h2>
            <p className="text-xs text-emerald-200">
              Switch between plain-English Executive Brief and Technical
              Engineering Report
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <div className="flex rounded-lg border border-slate-600 bg-[#0f131c] p-0.5 text-xs">
            <button
              type="button"
              onClick={() => setTab("executive")}
              className={`flex items-center gap-1.5 rounded-md px-3 py-1.5 font-bold transition ${
                tab === "executive"
                  ? "bg-emerald-400 text-slate-950"
                  : "text-slate-300 hover:text-white"
              }`}
            >
              <Briefcase className="h-3.5 w-3.5" />
              Executive Brief
            </button>
            <button
              type="button"
              onClick={() => setTab("technical")}
              className={`flex items-center gap-1.5 rounded-md px-3 py-1.5 font-bold transition ${
                tab === "technical"
                  ? "bg-white text-slate-950"
                  : "text-slate-300 hover:text-white"
              }`}
            >
              <Code2 className="h-3.5 w-3.5" />
              Technical Report
            </button>
          </div>

          <button
            type="button"
            onClick={handleCopy}
            className="flex items-center gap-1.5 rounded-lg border border-slate-500 bg-slate-800 px-3 py-1.5 text-xs font-semibold text-white hover:bg-slate-700 transition"
          >
            {copied ? (
              <>
                <Check className="h-3.5 w-3.5 text-emerald-400" />
                Copied
              </>
            ) : (
              <>
                <Copy className="h-3.5 w-3.5 text-slate-300" />
                Copy Report
              </>
            )}
          </button>
        </div>
      </div>

      {tab === "executive" ? (
        <div className="space-y-3.5 text-sm">
          <div className="rounded-xl border border-emerald-400/40 bg-emerald-500/15 p-4">
            <div className="text-base font-bold text-white">
              {report.executiveSummary.headline}
            </div>
            <div className="mt-2 flex items-start gap-2 text-sm font-semibold text-emerald-200">
              <TrendingUp className="mt-0.5 h-4 w-4 shrink-0" />
              <span>{report.executiveSummary.revenueProtectedSummary}</span>
            </div>
          </div>

          <div className="grid grid-cols-1 gap-3 md:grid-cols-3">
            <div className="rounded-xl border border-slate-700 bg-[#161c2a] p-3.5">
              <div className="text-xs font-bold uppercase tracking-wider text-sky-300">
                What Went Wrong
              </div>
              <p className="mt-1.5 text-xs leading-relaxed text-slate-100">
                {report.executiveSummary.plainEnglishCause}
              </p>
            </div>
            <div className="rounded-xl border border-slate-700 bg-[#161c2a] p-3.5">
              <div className="text-xs font-bold uppercase tracking-wider text-amber-300">
                Business &amp; Customer Impact
              </div>
              <p className="mt-1.5 text-xs leading-relaxed text-slate-100">
                {report.executiveSummary.businessImpact}
              </p>
            </div>
            <div className="rounded-xl border border-slate-700 bg-[#161c2a] p-3.5">
              <div className="text-xs font-bold uppercase tracking-wider text-emerald-300">
                How BLACKBOX Verified Recovery
              </div>
              <p className="mt-1.5 text-xs leading-relaxed text-slate-100">
                {report.executiveSummary.howItWasFixed}
              </p>
            </div>
          </div>

          <div className="rounded-xl border border-slate-700 bg-[#161c2a] p-3.5">
            <div className="mb-2 text-xs font-bold uppercase tracking-wider text-slate-300">
              Key Leadership Takeaways
            </div>
            <ul className="space-y-1.5 text-xs">
              {report.executiveSummary.keyTakeaways.map((item, idx) => (
                <li key={idx} className="flex items-start gap-2 text-slate-100">
                  <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-400" />
                  <span>{item}</span>
                </li>
              ))}
            </ul>
          </div>
        </div>
      ) : (
        <div className="space-y-3 text-xs">
          <div className="rounded-xl border border-slate-700 bg-[#161c2a] p-3.5">
            <div className="text-xs font-bold uppercase tracking-wider text-sky-300">
              Verified Technical Root Cause
            </div>
            <p className="mt-1.5 text-sm font-medium text-white">
              {report.technicalReport.rootCause}
            </p>
          </div>

          <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
            <div className="rounded-xl border border-slate-700 bg-[#161c2a] p-3.5">
              <div className="mb-2 text-xs font-bold uppercase tracking-wider text-slate-300">
                Incident Timeline
              </div>
              <div className="space-y-2">
                {report.technicalReport.timeline.map((row, idx) => (
                  <div key={idx} className="flex gap-2 text-xs">
                    <span className="shrink-0 font-mono font-semibold text-sky-300">
                      {row.time}
                    </span>
                    <span className="shrink-0 font-bold text-white">
                      [{row.actor}]
                    </span>
                    <span className="text-slate-200">{row.event}</span>
                  </div>
                ))}
              </div>
            </div>

            <div className="space-y-3">
              <div className="rounded-xl border border-slate-700 bg-[#161c2a] p-3.5">
                <div className="mb-2 text-xs font-bold uppercase tracking-wider text-slate-300">
                  Remediation Audit
                </div>
                <ul className="list-disc space-y-1.5 pl-4 text-xs text-slate-200">
                  {report.technicalReport.remediationAudit.map((line, i) => (
                    <li key={i}>{line}</li>
                  ))}
                </ul>
              </div>

              <div className="rounded-xl border border-slate-700 bg-[#161c2a] p-3.5">
                <div className="mb-2 text-xs font-bold uppercase tracking-wider text-slate-300">
                  Preventive Engineering Actions
                </div>
                <div className="space-y-2">
                  {report.technicalReport.preventiveActions.map((act, i) => (
                    <div
                      key={i}
                      className="flex items-start justify-between gap-2 rounded-lg bg-[#111622] px-3 py-2 text-xs"
                    >
                      <div className="flex items-start gap-2">
                        <span
                          className={`rounded px-1.5 py-0.5 font-mono text-[11px] font-bold ${
                            act.priority === "P0"
                              ? "bg-rose-500/25 text-rose-200"
                              : act.priority === "P1"
                                ? "bg-amber-500/25 text-amber-200"
                                : "bg-sky-500/25 text-sky-200"
                          }`}
                        >
                          {act.priority}
                        </span>
                        <span className="text-slate-100">{act.action}</span>
                      </div>
                      <span className="shrink-0 font-mono text-[11px] text-slate-300">
                        {act.owner}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
