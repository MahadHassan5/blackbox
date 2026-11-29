"use client";

import { useState } from "react";
import {
  AlertTriangle,
  ArrowRight,
  Bot,
  CheckCircle2,
  ChevronDown,
  ChevronRight,
  Database,
  Play,
  ShieldAlert,
  Wrench,
  XCircle,
} from "lucide-react";
import type {
  AgentLogEvent,
  CriticVerdict,
  EvidenceItem,
  RootCauseHypothesis,
  VerificationVerdict,
} from "@/lib/types";

interface AgentFeedProps {
  events: AgentLogEvent[];
  evidence: EvidenceItem[];
  hypotheses: RootCauseHypothesis[];
  criticVerdicts: CriticVerdict[];
  verificationHistory: VerificationVerdict[];
  onRunFlagship?: () => void;
  isBusy?: boolean;
}

export function AgentFeed({
  events,
  evidence,
  hypotheses,
  criticVerdicts,
  verificationHistory,
  onRunFlagship,
  isBusy,
}: AgentFeedProps) {
  const [activeTab, setActiveTab] = useState<"timeline" | "evidence" | "hypotheses">(
    "timeline"
  );
  const [expandedTools, setExpandedTools] = useState<Record<string, boolean>>({});

  const toggleTool = (id: string) =>
    setExpandedTools((prev) => ({ ...prev, [id]: !prev[id] }));

  return (
    <div className="rounded-xl border border-slate-700/80 bg-[#161c2a] p-4 shadow-md">
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <Bot className="h-4 w-4 text-sky-400" />
          <h2 className="text-sm font-bold text-white">
            Step 3 · What the AI Team Found
          </h2>
        </div>

        <div className="flex rounded-lg border border-slate-600/80 bg-[#111622] p-0.5 text-xs">
          <button
            type="button"
            onClick={() => setActiveTab("timeline")}
            className={`rounded-md px-2.5 py-1 font-semibold transition ${
              activeTab === "timeline"
                ? "bg-white text-slate-950"
                : "text-slate-300 hover:text-white"
            }`}
          >
            Activity ({events.length})
          </button>
          <button
            type="button"
            onClick={() => setActiveTab("evidence")}
            className={`rounded-md px-2.5 py-1 font-semibold transition ${
              activeTab === "evidence"
                ? "bg-white text-slate-950"
                : "text-slate-300 hover:text-white"
            }`}
          >
            Evidence ({evidence.length})
          </button>
          <button
            type="button"
            onClick={() => setActiveTab("hypotheses")}
            className={`rounded-md px-2.5 py-1 font-semibold transition ${
              activeTab === "hypotheses"
                ? "bg-white text-slate-950"
                : "text-slate-300 hover:text-white"
            }`}
          >
            Root Causes ({hypotheses.length})
          </button>
        </div>
      </div>

      {/* Verification Callout Strip */}
      {verificationHistory.length > 0 && (
        <div className="mb-3 space-y-2">
          {verificationHistory.map((v, idx) => (
            <div
              key={`${v.executedActionId}-${idx}`}
              className={`rounded-xl border p-3.5 text-xs ${
                v.verdict === "RESOLVED"
                  ? "border-emerald-400/50 bg-emerald-950/35"
                  : "border-rose-400/60 bg-rose-950/40"
              }`}
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="flex items-center gap-1.5 text-sm font-bold text-white">
                  {v.verdict === "RESOLVED" ? (
                    <CheckCircle2 className="h-4 w-4 text-emerald-400" />
                  ) : (
                    <XCircle className="h-4 w-4 text-rose-400" />
                  )}
                  Verification #{idx + 1}: {v.verdict}
                </span>
                <span className="font-mono text-xs font-semibold tabular-nums text-slate-100">
                  Errors {v.metricsComparison.beforeErrorPct}% →{" "}
                  {v.metricsComparison.afterErrorPct}% · Speed{" "}
                  {v.metricsComparison.beforeLatencyMs}ms →{" "}
                  {v.metricsComparison.afterLatencyMs}ms
                </span>
              </div>
              <p className="mt-1.5 text-xs leading-relaxed text-slate-100">
                {v.summary}
              </p>
              {v.reasonIfNotResolved && (
                <p className="mt-1.5 text-xs font-semibold text-rose-200">
                  Why it looped back: {v.reasonIfNotResolved}
                </p>
              )}
            </div>
          ))}
        </div>
      )}

      {activeTab === "timeline" && (
        <div className="max-h-[360px] space-y-2.5 overflow-y-auto pr-1">
          {events.length === 0 ? (
            <div className="rounded-xl border border-slate-700/80 bg-[#111622] p-4">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <div className="text-sm font-bold text-white">
                    What Makes This Different From a Normal Chatbot?
                  </div>
                  <p className="mt-1 text-xs leading-relaxed text-slate-200">
                    Instead of guessing an answer and stopping, BLACKBOX runs a
                    real team of 7 AI specialists that check each other&apos;s
                    work and prove the fix actually worked.
                  </p>
                </div>
                {onRunFlagship && (
                  <button
                    type="button"
                    disabled={isBusy}
                    onClick={onRunFlagship}
                    className="inline-flex shrink-0 items-center gap-1.5 rounded-lg bg-sky-400 px-3.5 py-2 text-xs font-bold text-slate-950 hover:bg-sky-300 transition disabled:opacity-50"
                  >
                    <Play className="h-3.5 w-3.5 fill-current" />
                    Try Flagship Demo
                  </button>
                )}
              </div>

              <div className="mt-3.5 grid grid-cols-1 gap-2.5 sm:grid-cols-3">
                <div className="rounded-lg border border-amber-400/35 bg-amber-500/10 p-3">
                  <div className="text-xs font-bold text-amber-200">
                    1. Catches False Alarms
                  </div>
                  <p className="mt-1 text-xs leading-relaxed text-slate-200">
                    A Critic Agent rejects weak guesses and forces deeper checks
                    before touching production.
                  </p>
                </div>
                <div className="rounded-lg border border-rose-400/35 bg-rose-500/10 p-3">
                  <div className="text-xs font-bold text-rose-200">
                    2. Proves the Fix Worked
                  </div>
                  <p className="mt-1 text-xs leading-relaxed text-slate-200">
                    Try clicking a &ldquo;Wrong Fix&rdquo; to see BLACKBOX catch
                    the failure and try again.
                  </p>
                </div>
                <div className="rounded-lg border border-emerald-400/35 bg-emerald-500/10 p-3">
                  <div className="text-xs font-bold text-emerald-200">
                    3. Plain-English Report
                  </div>
                  <p className="mt-1 text-xs leading-relaxed text-slate-200">
                    Writes an Executive Brief (revenue saved) plus a full
                    engineering timeline.
                  </p>
                </div>
              </div>
            </div>
          ) : (
            events.map((ev) => {
              const isOpen = expandedTools[ev.id] ?? true;
              const border =
                ev.status === "rejected"
                  ? "border-rose-400/60 bg-rose-950/30"
                  : ev.status === "warning"
                    ? "border-amber-400/60 bg-amber-950/30"
                    : ev.status === "running"
                      ? "border-sky-400 bg-sky-950/30"
                      : "border-slate-700/80 bg-[#1c2333]";

              return (
                <div key={ev.id} className={`rounded-xl border p-3.5 ${border}`}>
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      {ev.status === "rejected" ? (
                        <XCircle className="h-4 w-4 text-rose-400" />
                      ) : ev.status === "warning" ? (
                        <ShieldAlert className="h-4 w-4 text-amber-400" />
                      ) : ev.status === "running" ? (
                        <span className="h-2.5 w-2.5 rounded-full bg-sky-400 animate-ping" />
                      ) : (
                        <CheckCircle2 className="h-4 w-4 text-emerald-400" />
                      )}
                      <span className="text-xs font-bold text-white">
                        {ev.agentName}
                      </span>
                      {ev.round && (
                        <span className="rounded bg-slate-800 px-1.5 py-0.5 font-mono text-[11px] font-semibold text-slate-200">
                          Round {ev.round}
                        </span>
                      )}
                      {ev.model && (
                        <span className="rounded border border-slate-600 bg-slate-900 px-1.5 py-0.5 font-mono text-[11px] text-sky-300">
                          {ev.model}
                        </span>
                      )}
                    </div>
                    <span className="font-mono text-[11px] tabular-nums text-slate-400">
                      {ev.timestamp}
                    </span>
                  </div>

                  <div className="mt-1.5 text-[13px] font-bold text-white">
                    {ev.title}
                  </div>
                  <p className="mt-1 text-xs leading-relaxed text-slate-200">
                    {ev.detail}
                  </p>

                  {ev.toolCalls && ev.toolCalls.length > 0 && (
                    <div className="mt-2.5">
                      <button
                        type="button"
                        onClick={() => toggleTool(ev.id)}
                        className="flex items-center gap-1.5 text-xs font-semibold text-sky-300 hover:text-sky-200"
                      >
                        {isOpen ? (
                          <ChevronDown className="h-3.5 w-3.5" />
                        ) : (
                          <ChevronRight className="h-3.5 w-3.5" />
                        )}
                        <Wrench className="h-3.5 w-3.5" />
                        {ev.toolCalls.length} Live Diagnostic Check
                        {ev.toolCalls.length > 1 ? "s" : ""}
                      </button>
                      {isOpen && (
                        <div className="mt-1.5 space-y-1.5">
                          {ev.toolCalls.map((tc, i) => (
                            <div
                              key={`${ev.id}-tc-${i}`}
                              className="rounded-lg border border-slate-700 bg-[#0f131c] px-3 py-2 font-mono text-[11px]"
                            >
                              <div className="font-semibold text-sky-300">
                                {tc.tool}({JSON.stringify(tc.args)})
                              </div>
                              <div className="mt-1 flex items-start gap-1.5 text-slate-200">
                                <ArrowRight className="mt-0.5 h-3 w-3 shrink-0 text-slate-400" />
                                <span>{tc.resultPreview}</span>
                              </div>
                            </div>
                          ))}
                        </div>
                      )}
                    </div>
                  )}
                </div>
              );
            })
          )}
        </div>
      )}

      {activeTab === "evidence" && (
        <div className="max-h-[360px] space-y-2.5 overflow-y-auto pr-1">
          {evidence.length === 0 ? (
            <p className="py-8 text-center text-xs text-slate-300">
              Evidence collected by the AI agents will appear here once you
              start a demo.
            </p>
          ) : (
            evidence.map((item) => (
              <div
                key={item.id}
                className="rounded-xl border border-slate-700/80 bg-[#1c2333] p-3 text-xs"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <Database className="h-3.5 w-3.5 text-sky-400" />
                    <span className="font-mono text-xs font-bold text-white">
                      {item.id}
                    </span>
                    <span className="rounded bg-slate-800 px-2 py-0.5 text-[11px] font-medium text-slate-200">
                      {item.sourceAgent}
                    </span>
                    <span className="font-mono text-[11px] text-sky-300">
                      {item.tool}
                    </span>
                  </div>
                  <span
                    className={`rounded px-2 py-0.5 font-mono text-[11px] font-bold uppercase ${
                      item.severity === "critical"
                        ? "bg-rose-500/20 text-rose-200"
                        : item.severity === "warning"
                          ? "bg-amber-500/20 text-amber-200"
                          : "bg-slate-800 text-slate-200"
                    }`}
                  >
                    R{item.round} · {item.severity}
                  </span>
                </div>
                <p className="mt-1.5 text-xs leading-relaxed text-slate-200">
                  {item.finding}
                </p>
              </div>
            ))
          )}
        </div>
      )}

      {activeTab === "hypotheses" && (
        <div className="max-h-[360px] space-y-2.5 overflow-y-auto pr-1">
          {hypotheses.length === 0 ? (
            <p className="py-8 text-center text-xs text-slate-300">
              Root-cause guesses will appear here once the Investigation Agent
              runs.
            </p>
          ) : (
            <>
              {hypotheses.map((h) => (
                <div
                  key={h.id}
                  className={`rounded-xl border p-3.5 text-xs ${
                    h.isPrimary
                      ? "border-sky-400/60 bg-sky-950/25"
                      : "border-slate-700/80 bg-[#1c2333]"
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[13px] font-bold text-white">
                      {h.title}
                    </span>
                    <span className="rounded-md bg-sky-400/20 px-2 py-0.5 font-mono text-xs font-bold text-sky-200">
                      {h.confidence}% confident
                    </span>
                  </div>
                  <div className="mt-1 font-mono text-[11px] text-slate-300">
                    Suspected Service: {h.targetService} · Evidence:{" "}
                    {h.supportingEvidenceIds.join(", ")}
                  </div>
                  <p className="mt-1.5 text-xs leading-relaxed text-slate-200">
                    {h.reasoning}
                  </p>
                </div>
              ))}

              {criticVerdicts.length > 0 && (
                <div className="space-y-2 border-t border-slate-700/80 pt-3">
                  <div className="text-xs font-bold uppercase tracking-wider text-amber-300">
                    Critic Agent Cross-Examination
                  </div>
                  {criticVerdicts.map((cv, idx) => (
                    <div
                      key={idx}
                      className={`rounded-xl border p-3 text-xs ${
                        cv.verdict === "HYPOTHESIS_VERIFIED"
                          ? "border-emerald-400/50 bg-emerald-950/25"
                          : "border-amber-400/50 bg-amber-950/30"
                      }`}
                    >
                      <div className="flex items-center justify-between">
                        <span className="font-bold text-white">
                          Round {idx + 1}: {cv.verdict}
                        </span>
                        <span className="font-mono text-xs font-semibold text-slate-200">
                          Confidence: {cv.confidenceScore}%
                        </span>
                      </div>
                      <p className="mt-1 text-xs leading-relaxed text-slate-200">
                        {cv.critiqueSummary}
                      </p>
                      {cv.decoyTrapsFlagged.length > 0 && (
                        <div className="mt-2 flex flex-wrap gap-1.5">
                          {cv.decoyTrapsFlagged.map((trap, i) => (
                            <span
                              key={i}
                              className="inline-flex items-center gap-1 rounded bg-amber-500/20 px-2 py-0.5 text-[11px] font-semibold text-amber-200"
                            >
                              <AlertTriangle className="h-3 w-3" />
                              False Alarm Flagged: {trap}
                            </span>
                          ))}
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </>
          )}
        </div>
      )}
    </div>
  );
}
