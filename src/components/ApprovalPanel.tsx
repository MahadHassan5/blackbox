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
    <div className="rounded-xl border-2 border-amber-400/70 bg-[#1f1a12] p-5 shadow-xl">
      <div className="mb-4 flex flex-wrap items-start justify-between gap-3 border-b border-amber-400/25 pb-3.5">
        <div>
          <div className="flex items-center gap-2">
            <ShieldAlert className="h-5 w-5 text-amber-300" />
            <h2 className="text-sm font-extrabold uppercase tracking-wide text-amber-200">
              Your Turn · Choose Which Fix to Run
            </h2>
          </div>
          <p className="mt-1 text-sm text-slate-100">{plan.summary}</p>
        </div>
        <span className="rounded-lg border border-sky-400/50 bg-sky-500/20 px-3 py-1.5 text-xs font-semibold text-sky-100">
          Pro Tip: Click &ldquo;Test Wrong Fix&rdquo; first to watch BLACKBOX
          catch the failure &amp; loop back!
        </span>
      </div>

      <div className="space-y-3">
        {plan.options.map((opt) => {
          const alreadyFailed = executedSet.has(opt.actionId);
          const isRec = opt.isRecommended;
          const isNaive = opt.categoryHint === "naive";

          return (
            <div
              key={opt.actionId}
              className={`rounded-xl border p-4 transition ${
                alreadyFailed
                  ? "border-rose-400/50 bg-rose-950/30 opacity-85"
                  : isRec
                    ? "border-emerald-400/70 bg-emerald-950/30"
                    : "border-slate-600/80 bg-[#161c2a]"
              }`}
            >
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div className="flex-1 min-w-[260px]">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="rounded bg-slate-800 px-2 py-0.5 font-mono text-xs font-bold text-slate-200">
                      Option #{opt.rank}
                    </span>
                    <span className="text-sm font-bold text-white">
                      {opt.title}
                    </span>
                    {isRec && !alreadyFailed && (
                      <span className="inline-flex items-center gap-1 rounded-md border border-emerald-400/50 bg-emerald-500/20 px-2 py-0.5 text-xs font-bold text-emerald-200">
                        <CheckCircle2 className="h-3.5 w-3.5" />
                        AI Recommended Fix
                      </span>
                    )}
                    {isNaive && !alreadyFailed && (
                      <span className="inline-flex items-center gap-1 rounded-md border border-amber-400/50 bg-amber-500/20 px-2 py-0.5 text-xs font-bold text-amber-200">
                        <FlaskConical className="h-3.5 w-3.5" />
                        Test Wrong Fix (Proves Loop-Back)
                      </span>
                    )}
                    {alreadyFailed && (
                      <span className="inline-flex items-center gap-1 rounded-md border border-rose-400/50 bg-rose-500/20 px-2 py-0.5 text-xs font-bold text-rose-200">
                        <AlertOctagon className="h-3.5 w-3.5" />
                        Tried &amp; Failed Verification
                      </span>
                    )}
                  </div>

                  <p className="mt-2 text-xs leading-relaxed text-slate-200">
                    {opt.rationale}
                  </p>

                  <div className="mt-2.5 flex flex-wrap gap-x-5 gap-y-1 text-xs text-slate-300">
                    <span>
                      Target: <strong className="text-white">{opt.targetService}</strong>
                    </span>
                    <span>
                      Risk Level:{" "}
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
                      Impact Scope: <strong className="text-white">{opt.blastRadius}</strong>
                    </span>
                  </div>

                  <div className="mt-2.5 flex items-center gap-2 overflow-x-auto rounded-lg border border-slate-700 bg-[#0f131c] px-3 py-2 font-mono text-xs text-sky-300">
                    <Terminal className="h-3.5 w-3.5 shrink-0 text-slate-400" />
                    <code className="whitespace-nowrap">{opt.commandPreview}</code>
                  </div>

                  <div className="mt-2 text-xs text-slate-300">
                    <strong className="text-white">Safety Rollback:</strong>{" "}
                    {opt.rollbackPlan}
                  </div>
                </div>

                <button
                  type="button"
                  disabled={isExecuting}
                  onClick={() => onExecute(opt.actionId)}
                  className={`shrink-0 flex items-center gap-2 rounded-lg px-4 py-2.5 text-xs font-bold transition disabled:opacity-50 ${
                    isRec
                      ? "bg-emerald-400 text-slate-950 hover:bg-emerald-300 shadow-md"
                      : "border border-amber-400/60 bg-slate-800 text-white hover:bg-amber-500/20"
                  }`}
                >
                  <Play className="h-3.5 w-3.5 fill-current" />
                  {isRec ? "Approve & Run Fix" : "Test This Fix"}
                </button>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
