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
    <div className="rounded-2xl border-2 border-emerald-500/50 bg-gradient-to-b from-emerald-950/25 to-[#0d1322] p-5 shadow-xl shadow-emerald-500/10">
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2.5">
          <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-emerald-500/20 text-emerald-300 border border-emerald-500/40">
            <FileText className="h-4 w-4" />
          </div>
          <div>
            <h2 className="text-sm font-bold text-emerald-200">
              Incident Verified Resolved · Automated Postmortem Ready
            </h2>
            <p className="text-[11px] text-slate-400">
              Switch between plain-English Executive Brief and Technical SRE Report
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <div className="flex rounded-lg border border-slate-700 bg-slate-950/80 p-0.5 text-xs">
            <button
              type="button"
              onClick={() => setTab("executive")}
              className={`flex items-center gap-1.5 rounded-md px-3 py-1 font-semibold transition ${
                tab === "executive"
                  ? "bg-emerald-500/20 text-emerald-200"
                  : "text-slate-400 hover:text-slate-200"
              }`}
            >
              <Briefcase className="h-3.5 w-3.5" />
              Executive Brief
            </button>
            <button
              type="button"
              onClick={() => setTab("technical")}
              className={`flex items-center gap-1.5 rounded-md px-3 py-1 font-semibold transition ${
                tab === "technical"
                  ? "bg-cyan-500/20 text-cyan-200"
                  : "text-slate-400 hover:text-slate-200"
              }`}
            >
              <Code2 className="h-3.5 w-3.5" />
              Technical Report
            </button>
          </div>

          <button
            type="button"
            onClick={handleCopy}
            className="flex items-center gap-1.5 rounded-lg border border-slate-700 bg-slate-900 px-2.5 py-1.5 text-xs font-medium text-slate-200 hover:border-emerald-500/50 transition"
          >
            {copied ? (
              <>
                <Check className="h-3.5 w-3.5 text-emerald-400" />
                Copied
              </>
            ) : (
              <>
                <Copy className="h-3.5 w-3.5 text-slate-400" />
                Copy MD
              </>
            )}
          </button>
        </div>
      </div>

      {tab === "executive" ? (
        <div className="space-y-3 text-xs">
          <div className="rounded-xl border border-emerald-500/30 bg-emerald-950/20 p-3.5">
            <div className="text-sm font-bold text-white">
              {report.executiveSummary.headline}
            </div>
            <div className="mt-2 flex items-start gap-2 text-emerald-300">
              <TrendingUp className="mt-0.5 h-4 w-4 shrink-0" />
              <span className="font-medium">
                {report.executiveSummary.revenueProtectedSummary}
              </span>
            </div>
          </div>

          <div className="grid grid-cols-1 gap-3 md:grid-cols-3">
            <div className="rounded-xl border border-slate-800 bg-slate-900/70 p-3">
              <div className="text-[10px] font-bold uppercase tracking-wider text-cyan-400">
                What Went Wrong (Plain English)
              </div>
              <p className="mt-1.5 leading-relaxed text-slate-200">
                {report.executiveSummary.plainEnglishCause}
              </p>
            </div>
            <div className="rounded-xl border border-slate-800 bg-slate-900/70 p-3">
              <div className="text-[10px] font-bold uppercase tracking-wider text-amber-400">
                Customer &amp; Business Impact
              </div>
              <p className="mt-1.5 leading-relaxed text-slate-200">
                {report.executiveSummary.businessImpact}
              </p>
            </div>
            <div className="rounded-xl border border-slate-800 bg-slate-900/70 p-3">
              <div className="text-[10px] font-bold uppercase tracking-wider text-emerald-400">
                How BLACKBOX Verified Recovery
              </div>
              <p className="mt-1.5 leading-relaxed text-slate-200">
                {report.executiveSummary.howItWasFixed}
              </p>
            </div>
          </div>

          <div className="rounded-xl border border-slate-800 bg-slate-900/60 p-3">
            <div className="mb-1.5 text-[10px] font-bold uppercase tracking-wider text-slate-400">
              Leadership Key Takeaways
            </div>
            <ul className="space-y-1">
              {report.executiveSummary.keyTakeaways.map((item, idx) => (
                <li key={idx} className="flex items-start gap-2 text-slate-200">
                  <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-emerald-400" />
                  <span>{item}</span>
                </li>
              ))}
            </ul>
          </div>
        </div>
      ) : (
        <div className="space-y-3 text-xs">
          <div className="rounded-xl border border-slate-800 bg-slate-900/70 p-3">
            <div className="text-[10px] font-bold uppercase tracking-wider text-cyan-400">
              Verified Technical Root Cause
            </div>
            <p className="mt-1 font-medium text-slate-100">
              {report.technicalReport.rootCause}
            </p>
          </div>

          <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
            <div className="rounded-xl border border-slate-800 bg-slate-900/60 p-3">
              <div className="mb-2 text-[10px] font-bold uppercase tracking-wider text-slate-400">
                Closed-Loop Incident Timeline
              </div>
              <div className="space-y-1.5">
                {report.technicalReport.timeline.map((row, idx) => (
                  <div key={idx} className="flex gap-2 text-[11px]">
                    <span className="shrink-0 font-mono text-cyan-400">
                      {row.time}
                    </span>
                    <span className="shrink-0 font-semibold text-slate-300">
                      [{row.actor}]
                    </span>
                    <span className="text-slate-300">{row.event}</span>
                  </div>
                ))}
              </div>
            </div>

            <div className="space-y-3">
              <div className="rounded-xl border border-slate-800 bg-slate-900/60 p-3">
                <div className="mb-1.5 text-[10px] font-bold uppercase tracking-wider text-slate-400">
                  Remediation &amp; Verification Audit
                </div>
                <ul className="list-disc space-y-1 pl-4 text-[11px] text-slate-300">
                  {report.technicalReport.remediationAudit.map((line, i) => (
                    <li key={i}>{line}</li>
                  ))}
                </ul>
              </div>

              <div className="rounded-xl border border-slate-800 bg-slate-900/60 p-3">
                <div className="mb-1.5 text-[10px] font-bold uppercase tracking-wider text-slate-400">
                  Preventive Engineering Actions
                </div>
                <div className="space-y-1.5">
                  {report.technicalReport.preventiveActions.map((act, i) => (
                    <div
                      key={i}
                      className="flex items-start justify-between gap-2 rounded-lg bg-slate-950/60 px-2.5 py-1.5 text-[11px]"
                    >
                      <div className="flex items-start gap-2">
                        <span
                          className={`rounded px-1.5 py-0.5 font-mono text-[10px] font-bold ${
                            act.priority === "P0"
                              ? "bg-rose-500/20 text-rose-300"
                              : act.priority === "P1"
                                ? "bg-amber-500/20 text-amber-300"
                                : "bg-cyan-500/20 text-cyan-300"
                          }`}
                        >
                          {act.priority}
                        </span>
                        <span className="text-slate-200">{act.action}</span>
                      </div>
                      <span className="shrink-0 font-mono text-[10px] text-slate-400">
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
