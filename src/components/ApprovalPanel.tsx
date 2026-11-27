"use client";

import {
  AlertOctagon,
  CheckCircle2,
  FlaskConical,
  Play,
  ShieldAlert,
  Terminal,
} from "lucide-react";
import type { RecoveryPlan } from "@/lib/types";

interface ApprovalPanelProps {
  plan: RecoveryPlan;
  executedActionIds: string[];
  isExecuting: boolean;
  onExecute: (actionId: string) => void;
}

export function ApprovalPanel({
  plan,
  executedActionIds,
  isExecuting,
  onExecute,
}: ApprovalPanelProps) {
  const executedSet = new Set(executedActionIds);

  return (
    <div className="rounded-2xl border-2 border-amber-500/50 bg-gradient-to-b from-amber-950/25 to-[#0d1322] p-4 shadow-xl shadow-amber-500/10">
      <div className="mb-3 flex flex-wrap items-start justify-between gap-2">
        <div>
          <div className="flex items-center gap-2">
            <ShieldAlert className="h-4 w-4 text-amber-400" />
            <h2 className="text-xs font-bold uppercase tracking-wider text-amber-200">
              Human Approval Gate · Choose Remediation Action
            </h2>
          </div>
          <p className="mt-1 text-xs text-slate-300">{plan.summary}</p>
        </div>
        <span className="rounded-full border border-cyan-500/40 bg-cyan-500/15 px-2.5 py-1 text-[10px] font-semibold text-cyan-200">
          Tip: Try a Naive Fix to watch Verification catch &amp; loop back!
        </span>
      </div>

      <div className="space-y-2.5">
        {plan.options.map((opt) => {
          const alreadyFailed = executedSet.has(opt.actionId);
          const isRec = opt.isRecommended;
          const isNaive = opt.categoryHint === "naive";

          return (
            <div
              key={opt.actionId}
              className={`rounded-xl border p-3 transition ${
                alreadyFailed
                  ? "border-rose-500/40 bg-rose-950/20 opacity-75"
                  : isRec
                    ? "border-emerald-500/60 bg-emerald-950/20"
                    : "border-slate-800 bg-slate-900/70"
              }`}
            >
              <div className="flex flex-wrap items-start justify-between gap-2">
                <div className="flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-mono text-[10px] font-bold text-slate-400">
                      RANK #{opt.rank}
                    </span>
                    <span className="text-xs font-bold text-slate-100">
                      {opt.title}
                    </span>
                    {isRec && !alreadyFailed && (
                      <span className="inline-flex items-center gap-1 rounded-full bg-emerald-500/20 px-2 py-0.5 text-[10px] font-bold text-emerald-300 border border-emerald-500/40">
                        <CheckCircle2 className="h-3 w-3" />
                        RECOMMENDED FIX
                      </span>
                    )}
                    {isNaive && !alreadyFailed && (
                      <span className="inline-flex items-center gap-1 rounded-full bg-amber-500/15 px-2 py-0.5 text-[10px] font-semibold text-amber-300 border border-amber-500/30">
                        <FlaskConical className="h-3 w-3" />
                        Test Wrong Fix (Triggers Loop-Back)
                      </span>
                    )}
                    {alreadyFailed && (
                      <span className="inline-flex items-center gap-1 rounded-full bg-rose-500/20 px-2 py-0.5 text-[10px] font-bold text-rose-300 border border-rose-500/40">
                        <AlertOctagon className="h-3 w-3" />
                        FAILED VERIFICATION
                      </span>
                    )}
                  </div>

                  <p className="mt-1 text-[11px] leading-relaxed text-slate-300">
                    {opt.rationale}
                  </p>

                  <div className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-[10px] text-slate-400">
                    <span>
                      Target: <strong className="text-slate-200">{opt.targetService}</strong>
                    </span>
                    <span>
                      Risk:{" "}
                      <strong
                        className={
                          opt.riskLevel === "low"
                            ? "text-emerald-300"
                            : opt.riskLevel === "medium"
                              ? "text-amber-300"
                              : "text-rose-300"
                        }
                      >
                        {opt.riskLevel.toUpperCase()}
                      </strong>
                    </span>
                    <span>
                      Blast Radius: <strong className="text-slate-200">{opt.blastRadius}</strong>
                    </span>
                  </div>

                  <div className="mt-2 flex items-center gap-1.5 rounded-lg border border-slate-800 bg-slate-950/80 px-2.5 py-1.5 font-mono text-[10px] text-cyan-300 overflow-x-auto">
                    <Terminal className="h-3 w-3 shrink-0 text-slate-500" />
                    <code className="whitespace-nowrap">{opt.commandPreview}</code>
                  </div>

                  <div className="mt-1.5 text-[10px] text-slate-400">
                    <span className="font-semibold text-slate-300">Rollback Plan:</span>{" "}
                    {opt.rollbackPlan}
                  </div>
                </div>

                <button
                  type="button"
                  disabled={isExecuting}
                  onClick={() => onExecute(opt.actionId)}
                  className={`shrink-0 flex items-center gap-1.5 rounded-lg px-3 py-2 text-xs font-bold transition disabled:opacity-50 ${
                    isRec
                      ? "bg-emerald-500 text-slate-950 hover:bg-emerald-400 shadow-lg shadow-emerald-500/20"
                      : "border border-slate-600 bg-slate-800 text-slate-100 hover:border-amber-400 hover:text-amber-200"
                  }`}
                >
                  <Play className="h-3.5 w-3.5 fill-current" />
                  {isRec ? "Approve & Execute" : "Test Action"}
                </button>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
