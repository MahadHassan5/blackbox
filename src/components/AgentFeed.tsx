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
    <div className="rounded-xl border border-white/[0.08] bg-[#111114] p-4">
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <Bot className="h-3.5 w-3.5 text-zinc-400" />
          <h2 className="text-xs font-semibold tracking-wide text-zinc-100">
            Agent Reasoning &amp; Evidence Stream
          </h2>
        </div>

        <div className="flex rounded-lg border border-white/[0.08] bg-zinc-950 p-0.5 text-[11px]">
          <button
            type="button"
            onClick={() => setActiveTab("timeline")}
            className={`rounded-md px-2.5 py-1 font-medium transition ${
              activeTab === "timeline"
                ? "bg-zinc-800 text-white"
                : "text-zinc-500 hover:text-zinc-300"
            }`}
          >
            Steps ({events.length})
          </button>
          <button
            type="button"
            onClick={() => setActiveTab("evidence")}
            className={`rounded-md px-2.5 py-1 font-medium transition ${
              activeTab === "evidence"
                ? "bg-zinc-800 text-white"
                : "text-zinc-500 hover:text-zinc-300"
            }`}
          >
            Evidence ({evidence.length})
          </button>
          <button
            type="button"
            onClick={() => setActiveTab("hypotheses")}
            className={`rounded-md px-2.5 py-1 font-medium transition ${
              activeTab === "hypotheses"
                ? "bg-zinc-800 text-white"
                : "text-zinc-500 hover:text-zinc-300"
            }`}
          >
            Hypotheses ({hypotheses.length})
          </button>
        </div>
      </div>

      {/* Verification Callout Strip */}
      {verificationHistory.length > 0 && (
        <div className="mb-3 space-y-2">
          {verificationHistory.map((v, idx) => (
            <div
              key={`${v.executedActionId}-${idx}`}
              className={`rounded-lg border p-3 text-xs ${
                v.verdict === "RESOLVED"
                  ? "border-emerald-500/35 bg-emerald-500/[0.06]"
                  : "border-rose-500/40 bg-rose-500/[0.07]"
              }`}
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="flex items-center gap-1.5 font-semibold text-zinc-100">
                  {v.verdict === "RESOLVED" ? (
                    <CheckCircle2 className="h-3.5 w-3.5 text-emerald-400" />
                  ) : (
                    <XCircle className="h-3.5 w-3.5 text-rose-400" />
                  )}
                  Verification #{idx + 1}: {v.verdict}
                </span>
                <span className="font-mono text-[10px] tabular-nums text-zinc-300">
                  Err {v.metricsComparison.beforeErrorPct}% →{" "}
                  {v.metricsComparison.afterErrorPct}% · P95{" "}
                  {v.metricsComparison.beforeLatencyMs}ms →{" "}
                  {v.metricsComparison.afterLatencyMs}ms
                </span>
              </div>
              <p className="mt-1 text-[11px] leading-relaxed text-zinc-300">
                {v.summary}
              </p>
              {v.reasonIfNotResolved && (
                <p className="mt-1 text-[11px] font-medium text-rose-300">
                  Loop-Back: {v.reasonIfNotResolved}
                </p>
              )}
            </div>
          ))}
        </div>
      )}

      {activeTab === "timeline" && (
        <div className="max-h-[340px] space-y-2 overflow-y-auto pr-1">
          {events.length === 0 ? (
            <div className="rounded-lg border border-white/[0.06] bg-zinc-950/70 p-4">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <div className="text-xs font-semibold text-zinc-100">
                    Ready for Closed-Loop Incident Response
                  </div>
                  <p className="mt-1 max-w-md text-[11px] leading-relaxed text-zinc-400">
                    Unlike chat assistants that guess a fix and stop, BLACKBOX
                    runs a real 6-stage loop against live simulated telemetry.
                  </p>
                </div>
                {onRunFlagship && (
                  <button
                    type="button"
                    disabled={isBusy}
                    onClick={onRunFlagship}
                    className="inline-flex shrink-0 items-center gap-1.5 rounded-lg bg-white px-3 py-1.5 text-xs font-semibold text-zinc-950 hover:bg-zinc-200 transition disabled:opacity-50"
                  >
                    <Play className="h-3 w-3 fill-current" />
                    Run Flagship Demo
                  </button>
                )}
              </div>

              <div className="mt-3.5 grid grid-cols-1 gap-2 sm:grid-cols-3">
                <div className="rounded-md border border-white/[0.06] bg-zinc-900/50 p-2.5">
                  <div className="font-mono text-[10px] font-semibold text-amber-400">
                    01 · CRITIC LOOP
                  </div>
                  <p className="mt-1 text-[11px] leading-snug text-zinc-400">
                    Challenges shallow decoy deploys and demands deep DB/cache
                    proof.
                  </p>
                </div>
                <div className="rounded-md border border-white/[0.06] bg-zinc-900/50 p-2.5">
                  <div className="font-mono text-[10px] font-semibold text-rose-400">
                    02 · WRONG-FIX TEST
                  </div>
                  <p className="mt-1 text-[11px] leading-snug text-zinc-400">
                    Try a naive fix at Approval to watch Verification catch the
                    relapse.
                  </p>
                </div>
                <div className="rounded-md border border-white/[0.06] bg-zinc-900/50 p-2.5">
                  <div className="font-mono text-[10px] font-semibold text-emerald-400">
                    03 · EXEC BRIEF
                  </div>
                  <p className="mt-1 text-[11px] leading-snug text-zinc-400">
                    Generates plain-English revenue impact + full SRE
                    postmortem.
                  </p>
                </div>
              </div>
            </div>
          ) : (
            events.map((ev) => {
              const isOpen = expandedTools[ev.id] ?? true;
              const border =
                ev.status === "rejected"
                  ? "border-rose-500/40 bg-rose-500/[0.05]"
                  : ev.status === "warning"
                    ? "border-amber-500/40 bg-amber-500/[0.05]"
                    : ev.status === "running"
                      ? "border-white/25 bg-zinc-900"
                      : "border-white/[0.06] bg-zinc-950/60";

              return (
                <div key={ev.id} className={`rounded-lg border p-3 ${border}`}>
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      {ev.status === "rejected" ? (
                        <XCircle className="h-3.5 w-3.5 text-rose-400" />
                      ) : ev.status === "warning" ? (
                        <ShieldAlert className="h-3.5 w-3.5 text-amber-400" />
                      ) : ev.status === "running" ? (
                        <span className="h-2 w-2 rounded-full bg-white animate-ping" />
                      ) : (
                        <CheckCircle2 className="h-3.5 w-3.5 text-emerald-400" />
                      )}
                      <span className="text-xs font-semibold text-zinc-100">
                        {ev.agentName}
                      </span>
                      {ev.round && (
                        <span className="rounded bg-zinc-800 px-1.5 py-0.5 font-mono text-[10px] text-zinc-300">
                          R{ev.round}
                        </span>
                      )}
                      {ev.model && (
                        <span className="rounded border border-white/[0.08] bg-zinc-900 px-1.5 py-0.5 font-mono text-[10px] text-zinc-400">
                          {ev.model}
                        </span>
                      )}
                    </div>
                    <span className="font-mono text-[10px] tabular-nums text-zinc-500">
                      {ev.timestamp}
                    </span>
                  </div>

                  <div className="mt-1 text-xs font-medium text-zinc-200">
                    {ev.title}
                  </div>
                  <p className="mt-0.5 text-[11px] leading-relaxed text-zinc-400">
                    {ev.detail}
                  </p>

                  {ev.toolCalls && ev.toolCalls.length > 0 && (
                    <div className="mt-2">
                      <button
                        type="button"
                        onClick={() => toggleTool(ev.id)}
                        className="flex items-center gap-1 text-[10px] font-medium text-zinc-300 hover:text-white"
                      >
                        {isOpen ? (
                          <ChevronDown className="h-3 w-3" />
                        ) : (
                          <ChevronRight className="h-3 w-3" />
                        )}
                        <Wrench className="h-3 w-3 text-zinc-500" />
                        {ev.toolCalls.length} tool call
                        {ev.toolCalls.length > 1 ? "s" : ""}
                      </button>
                      {isOpen && (
                        <div className="mt-1.5 space-y-1">
                          {ev.toolCalls.map((tc, i) => (
                            <div
                              key={`${ev.id}-tc-${i}`}
                              className="rounded-md border border-white/[0.06] bg-black/50 px-2.5 py-1.5 font-mono text-[10px]"
                            >
                              <div className="text-zinc-200">
                                {tc.tool}({JSON.stringify(tc.args)})
                              </div>
                              <div className="mt-0.5 flex items-start gap-1 text-zinc-500">
                                <ArrowRight className="mt-0.5 h-2.5 w-2.5 shrink-0" />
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
        <div className="max-h-[340px] space-y-2 overflow-y-auto pr-1">
          {evidence.length === 0 ? (
            <p className="py-8 text-center text-xs text-zinc-500">
              Evidence Store populates automatically once Investigation &amp;
              Dependency Agents run.
            </p>
          ) : (
            evidence.map((item) => (
              <div
                key={item.id}
                className="rounded-lg border border-white/[0.06] bg-zinc-950/60 p-3 text-xs"
              >
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-1.5">
                    <Database className="h-3 w-3 text-zinc-400" />
                    <span className="font-mono text-[10px] font-semibold text-zinc-200">
                      {item.id}
                    </span>
                    <span className="rounded bg-zinc-800 px-1.5 py-0.5 text-[10px] text-zinc-300">
                      {item.sourceAgent}
                    </span>
                    <span className="font-mono text-[10px] text-zinc-500">
                      {item.tool}
                    </span>
                  </div>
                  <span
                    className={`rounded px-1.5 py-0.5 font-mono text-[10px] uppercase ${
                      item.severity === "critical"
                        ? "bg-rose-500/15 text-rose-300"
                        : item.severity === "warning"
                          ? "bg-amber-500/15 text-amber-300"
                          : "bg-zinc-800 text-zinc-400"
                    }`}
                  >
                    R{item.round} · {item.severity}
                  </span>
                </div>
                <p className="mt-1.5 text-[11px] leading-relaxed text-zinc-300">
                  {item.finding}
                </p>
              </div>
            ))
          )}
        </div>
      )}

      {activeTab === "hypotheses" && (
        <div className="max-h-[340px] space-y-2.5 overflow-y-auto pr-1">
          {hypotheses.length === 0 ? (
            <p className="py-8 text-center text-xs text-zinc-500">
              No root-cause hypotheses formed yet.
            </p>
          ) : (
            <>
              {hypotheses.map((h) => (
                <div
                  key={h.id}
                  className={`rounded-lg border p-3 text-xs ${
                    h.isPrimary
                      ? "border-white/20 bg-zinc-900/90"
                      : "border-white/[0.06] bg-zinc-950/60"
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-semibold text-zinc-100">{h.title}</span>
                    <span className="rounded-md bg-white/10 px-2 py-0.5 font-mono text-[10px] font-semibold text-zinc-100">
                      {h.confidence}% conf
                    </span>
                  </div>
                  <div className="mt-1 font-mono text-[10px] text-zinc-500">
                    Suspect: {h.targetService} · Evidence:{" "}
                    {h.supportingEvidenceIds.join(", ")}
                  </div>
                  <p className="mt-1.5 text-[11px] leading-relaxed text-zinc-300">
                    {h.reasoning}
                  </p>
                </div>
              ))}

              {criticVerdicts.length > 0 && (
                <div className="space-y-2 border-t border-white/[0.08] pt-2.5">
                  <div className="text-[10px] font-semibold uppercase tracking-wider text-zinc-400">
                    Adversarial Critic History
                  </div>
                  {criticVerdicts.map((cv, idx) => (
                    <div
                      key={idx}
                      className={`rounded-lg border p-3 text-xs ${
                        cv.verdict === "HYPOTHESIS_VERIFIED"
                          ? "border-emerald-500/35 bg-emerald-500/[0.05]"
                          : "border-amber-500/35 bg-amber-500/[0.06]"
                      }`}
                    >
                      <div className="flex items-center justify-between">
                        <span className="font-semibold text-zinc-100">
                          Round {idx + 1}: {cv.verdict}
                        </span>
                        <span className="font-mono text-[10px] text-zinc-300">
                          Score: {cv.confidenceScore}%
                        </span>
                      </div>
                      <p className="mt-1 text-[11px] text-zinc-300">
                        {cv.critiqueSummary}
                      </p>
                      {cv.decoyTrapsFlagged.length > 0 && (
                        <div className="mt-1.5 flex flex-wrap gap-1">
                          {cv.decoyTrapsFlagged.map((trap, i) => (
                            <span
                              key={i}
                              className="inline-flex items-center gap-1 rounded bg-amber-500/15 px-1.5 py-0.5 text-[10px] text-amber-200"
                            >
                              <AlertTriangle className="h-2.5 w-2.5" />
                              Decoy: {trap}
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
