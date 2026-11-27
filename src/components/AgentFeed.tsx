"use client";

import { useState } from "react";
import {
  AlertTriangle,
  Bot,
  CheckCircle2,
  ChevronDown,
  ChevronRight,
  Database,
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
}

export function AgentFeed({
  events,
  evidence,
  hypotheses,
  criticVerdicts,
  verificationHistory,
}: AgentFeedProps) {
  const [activeTab, setActiveTab] = useState<"timeline" | "evidence" | "hypotheses">(
    "timeline"
  );
  const [expandedTools, setExpandedTools] = useState<Record<string, boolean>>({});

  const toggleTool = (id: string) =>
    setExpandedTools((prev) => ({ ...prev, [id]: !prev[id] }));

  return (
    <div className="rounded-2xl border border-slate-800/90 bg-[#0d1322]/90 p-4 shadow-xl">
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <Bot className="h-4 w-4 text-cyan-400" />
          <h2 className="text-xs font-bold uppercase tracking-wider text-slate-200">
            Agent Reasoning &amp; Evidence Stream
          </h2>
        </div>

        <div className="flex rounded-lg border border-slate-800 bg-slate-950/70 p-0.5 text-[11px]">
          <button
            type="button"
            onClick={() => setActiveTab("timeline")}
            className={`rounded-md px-2.5 py-1 font-medium transition ${
              activeTab === "timeline"
                ? "bg-cyan-500/20 text-cyan-200"
                : "text-slate-400 hover:text-slate-200"
            }`}
          >
            Agent Steps ({events.length})
          </button>
          <button
            type="button"
            onClick={() => setActiveTab("evidence")}
            className={`rounded-md px-2.5 py-1 font-medium transition ${
              activeTab === "evidence"
                ? "bg-cyan-500/20 text-cyan-200"
                : "text-slate-400 hover:text-slate-200"
            }`}
          >
            Evidence ({evidence.length})
          </button>
          <button
            type="button"
            onClick={() => setActiveTab("hypotheses")}
            className={`rounded-md px-2.5 py-1 font-medium transition ${
              activeTab === "hypotheses"
                ? "bg-cyan-500/20 text-cyan-200"
                : "text-slate-400 hover:text-slate-200"
            }`}
          >
            Hypotheses ({hypotheses.length})
          </button>
        </div>
      </div>

      {/* Latest Critic or Verification Callout */}
      {verificationHistory.length > 0 && (
        <div className="mb-3 space-y-2">
          {verificationHistory.map((v, idx) => (
            <div
              key={`${v.executedActionId}-${idx}`}
              className={`rounded-xl border p-3 text-xs ${
                v.verdict === "RESOLVED"
                  ? "border-emerald-500/40 bg-emerald-950/20"
                  : "border-rose-500/50 bg-rose-950/25"
              }`}
            >
              <div className="flex items-center justify-between gap-2">
                <span className="flex items-center gap-1.5 font-bold">
                  {v.verdict === "RESOLVED" ? (
                    <CheckCircle2 className="h-4 w-4 text-emerald-400" />
                  ) : (
                    <XCircle className="h-4 w-4 text-rose-400" />
                  )}
                  Verification #{idx + 1}: {v.verdict}
                </span>
                <span className="font-mono text-[10px] text-slate-300">
                  Err {v.metricsComparison.beforeErrorPct}% →{" "}
                  {v.metricsComparison.afterErrorPct}% | P95{" "}
                  {v.metricsComparison.beforeLatencyMs}ms →{" "}
                  {v.metricsComparison.afterLatencyMs}ms
                </span>
              </div>
              <p className="mt-1 text-[11px] text-slate-300">{v.summary}</p>
              {v.reasonIfNotResolved && (
                <p className="mt-1 text-[11px] font-medium text-rose-300">
                  Loop-Back Reason: {v.reasonIfNotResolved}
                </p>
              )}
            </div>
          ))}
        </div>
      )}

      {activeTab === "timeline" && (
        <div className="max-h-[430px] space-y-2.5 overflow-y-auto pr-1">
          {events.length === 0 ? (
            <div className="rounded-xl border border-dashed border-slate-800 bg-slate-950/40 p-6 text-center text-xs text-slate-400">
              Launch any synthetic scenario on the left to watch BLACKBOX&apos;s
              multi-agent team detect, investigate, challenge, act, and verify
              recovery live.
            </div>
          ) : (
            events.map((ev) => {
              const isOpen = expandedTools[ev.id] ?? true;
              const border =
                ev.status === "rejected"
                  ? "border-rose-500/45 bg-rose-950/15"
                  : ev.status === "warning"
                    ? "border-amber-500/45 bg-amber-950/15"
                    : ev.status === "running"
                      ? "border-cyan-500/50 bg-cyan-950/20"
                      : "border-slate-800 bg-slate-900/55";

              return (
                <div key={ev.id} className={`rounded-xl border p-3 ${border}`}>
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      {ev.status === "rejected" ? (
                        <XCircle className="h-3.5 w-3.5 text-rose-400" />
                      ) : ev.status === "warning" ? (
                        <ShieldAlert className="h-3.5 w-3.5 text-amber-400" />
                      ) : ev.status === "running" ? (
                        <span className="h-2.5 w-2.5 rounded-full bg-cyan-400 animate-ping" />
                      ) : (
                        <CheckCircle2 className="h-3.5 w-3.5 text-emerald-400" />
                      )}
                      <span className="text-xs font-bold text-slate-100">
                        {ev.agentName}
                      </span>
                      {ev.round && (
                        <span className="rounded bg-slate-800 px-1.5 py-0.5 font-mono text-[10px] text-slate-300">
                          Round {ev.round}
                        </span>
                      )}
                      {ev.model && (
                        <span className="rounded border border-cyan-500/20 bg-cyan-500/10 px-1.5 py-0.5 font-mono text-[10px] text-cyan-300">
                          {ev.model}
                        </span>
                      )}
                    </div>
                    <span className="font-mono text-[10px] text-slate-500">
                      {ev.timestamp}
                    </span>
                  </div>

                  <div className="mt-1 text-xs font-semibold text-slate-200">
                    {ev.title}
                  </div>
                  <p className="mt-0.5 text-[11px] leading-relaxed text-slate-400">
                    {ev.detail}
                  </p>

                  {ev.toolCalls && ev.toolCalls.length > 0 && (
                    <div className="mt-2">
                      <button
                        type="button"
                        onClick={() => toggleTool(ev.id)}
                        className="flex items-center gap-1 text-[10px] font-semibold text-cyan-300 hover:text-cyan-200"
                      >
                        {isOpen ? (
                          <ChevronDown className="h-3 w-3" />
                        ) : (
                          <ChevronRight className="h-3 w-3" />
                        )}
                        <Wrench className="h-3 w-3" />
                        {ev.toolCalls.length} Tool Call
                        {ev.toolCalls.length > 1 ? "s" : ""} Executed
                      </button>
                      {isOpen && (
                        <div className="mt-1.5 space-y-1">
                          {ev.toolCalls.map((tc, i) => (
                            <div
                              key={`${ev.id}-tc-${i}`}
                              className="rounded-lg border border-slate-800 bg-slate-950/80 px-2.5 py-1.5 font-mono text-[10px]"
                            >
                              <div className="text-cyan-300">
                                {tc.tool}({JSON.stringify(tc.args)})
                              </div>
                              <div className="mt-0.5 text-slate-400">
                                → {tc.resultPreview}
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
        <div className="max-h-[430px] space-y-2 overflow-y-auto pr-1">
          {evidence.length === 0 ? (
            <p className="py-6 text-center text-xs text-slate-400">
              Evidence Store is empty until Investigation &amp; Dependency Agents run.
            </p>
          ) : (
            evidence.map((item) => (
              <div
                key={item.id}
                className="rounded-xl border border-slate-800 bg-slate-900/60 p-3 text-xs"
              >
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-1.5">
                    <Database className="h-3.5 w-3.5 text-cyan-400" />
                    <span className="font-mono text-[10px] font-bold text-cyan-300">
                      {item.id}
                    </span>
                    <span className="rounded bg-slate-800 px-1.5 py-0.5 text-[10px] text-slate-300">
                      {item.sourceAgent}
                    </span>
                    <span className="font-mono text-[10px] text-slate-400">
                      via {item.tool}
                    </span>
                  </div>
                  <span
                    className={`rounded px-1.5 py-0.5 font-mono text-[10px] uppercase ${
                      item.severity === "critical"
                        ? "bg-rose-500/15 text-rose-300"
                        : item.severity === "warning"
                          ? "bg-amber-500/15 text-amber-300"
                          : "bg-slate-800 text-slate-300"
                    }`}
                  >
                    R{item.round} · {item.severity}
                  </span>
                </div>
                <p className="mt-1.5 text-[11px] leading-relaxed text-slate-300">
                  {item.finding}
                </p>
              </div>
            ))
          )}
        </div>
      )}

      {activeTab === "hypotheses" && (
        <div className="max-h-[430px] space-y-3 overflow-y-auto pr-1">
          {hypotheses.length === 0 ? (
            <p className="py-6 text-center text-xs text-slate-400">
              No hypotheses formed yet.
            </p>
          ) : (
            <>
              {hypotheses.map((h) => (
                <div
                  key={h.id}
                  className={`rounded-xl border p-3 text-xs ${
                    h.isPrimary
                      ? "border-cyan-500/40 bg-cyan-950/20"
                      : "border-slate-800 bg-slate-900/60"
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-bold text-slate-100">{h.title}</span>
                    <span className="rounded-full bg-cyan-500/20 px-2 py-0.5 font-mono text-[10px] font-bold text-cyan-300">
                      {h.confidence}% conf
                    </span>
                  </div>
                  <div className="mt-1 font-mono text-[10px] text-slate-400">
                    Suspect: {h.targetService} · Evidence:{" "}
                    {h.supportingEvidenceIds.join(", ")}
                  </div>
                  <p className="mt-1.5 text-[11px] leading-relaxed text-slate-300">
                    {h.reasoning}
                  </p>
                </div>
              ))}

              {criticVerdicts.length > 0 && (
                <div className="space-y-2 border-t border-slate-800 pt-2.5">
                  <div className="text-[10px] font-bold uppercase tracking-wider text-amber-300">
                    Adversarial Critic Review History
                  </div>
                  {criticVerdicts.map((cv, idx) => (
                    <div
                      key={idx}
                      className={`rounded-xl border p-3 text-xs ${
                        cv.verdict === "HYPOTHESIS_VERIFIED"
                          ? "border-emerald-500/40 bg-emerald-950/15"
                          : "border-amber-500/40 bg-amber-950/20"
                      }`}
                    >
                      <div className="flex items-center justify-between">
                        <span className="font-bold">
                          Round {idx + 1}: {cv.verdict}
                        </span>
                        <span className="font-mono text-[10px]">
                          Score: {cv.confidenceScore}%
                        </span>
                      </div>
                      <p className="mt-1 text-[11px] text-slate-300">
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
