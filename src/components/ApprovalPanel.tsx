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
    <div className="rounded-xl border border-amber-500/40 bg-[#141210] p-4 shadow-lg">
      <div className="mb-3 flex flex-wrap items-start justify-between gap-2 border-b border-white/[0.06] pb-3">
        <div>
          <div className="flex items-center gap-2">
            <ShieldAlert className="h-4 w-4 text-amber-400" />
            <h2 className="text-xs font-semibold uppercase tracking-wider text-amber-200">
              Human Approval Gate · Select Remediation
            </h2>
          </div>
          <p className="mt-1 text-xs text-zinc-300">{plan.summary}</p>
        </div>
        <span className="rounded-md border border-amber-500/30 bg-amber-500/10 px-2.5 py-1 text-[10px] font-medium text-amber-200">
          Tip: Test a Naive Fix to watch Verification catch &amp; loop back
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
              className={`rounded-lg border p-3.5 transition ${
                alreadyFailed
                  ? "border-rose-500/35 bg-rose-500/[0.05] opacity-75"
                  : isRec
                    ? "border-emerald-500/45 bg-emerald-500/[0.06]"
                    : "border-white/[0.08] bg-zinc-950/70"
              }`}
            >
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div className="flex-1 min-w-[260px]">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-mono text-[10px] font-semibold text-zinc-500">
                      #{opt.rank}
                    </span>
                    <span className="text-xs font-semibold text-zinc-100">
                      {opt.title}
                    </span>
                    {isRec && !alreadyFailed && (
                      <span className="inline-flex items-center gap-1 rounded-md border border-emerald-500/35 bg-emerald-500/15 px-2 py-0.5 text-[10px] font-semibold text-emerald-300">
                        <CheckCircle2 className="h-3 w-3" />
                        Recommended
                      </span>
                    )}
                    {isNaive && !alreadyFailed && (
                      <span className="inline-flex items-center gap-1 rounded-md border border-amber-500/30 bg-amber-500/10 px-2 py-0.5 text-[10px] font-medium text-amber-300">
                        <FlaskConical className="h-3 w-3" />
                        Test Wrong Fix (Triggers Loop-Back)
                      </span>
                    )}
                    {alreadyFailed && (
                      <span className="inline-flex items-center gap-1 rounded-md border border-rose-500/35 bg-rose-500/15 px-2 py-0.5 text-[10px] font-semibold text-rose-300">
                        <AlertOctagon className="h-3 w-3" />
                        Failed Verification
                      </span>
                    )}
                  </div>

                  <p className="mt-1.5 text-[11px] leading-relaxed text-zinc-300">
                    {opt.rationale}
                  </p>

                  <div className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-[10px] text-zinc-500">
                    <span>
                      Target: <strong className="text-zinc-300">{opt.targetService}</strong>
                    </span>
                    <span>
                      Risk:{" "}
                      <strong
                        className={
                          opt.riskLevel === "low"
                            ? "text-emerald-400"
                            : opt.riskLevel === "medium"
                              ? "text-amber-300"
                              : "text-rose-400"
                        }
                      >
                        {opt.riskLevel.toUpperCase()}
                      </strong>
                    </span>
                    <span>
                      Blast Radius:{" "}
                      <strong className="text-zinc-300">{opt.blastRadius}</strong>
                    </span>
                  </div>

                  <div className="mt-2 flex items-center gap-1.5 overflow-x-auto rounded-md border border-white/[0.06] bg-black/60 px-2.5 py-1.5 font-mono text-[10px] text-zinc-200">
                    <Terminal className="h-3 w-3 shrink-0 text-zinc-500" />
                    <code className="whitespace-nowrap">{opt.commandPreview}</code>
                  </div>

                  <div className="mt-1.5 text-[10px] text-zinc-500">
                    <span className="font-medium text-zinc-400">Rollback:</span>{" "}
                    {opt.rollbackPlan}
                  </div>
                </div>

                <button
                  type="button"
                  disabled={isExecuting}
                  onClick={() => onExecute(opt.actionId)}
                  className={`shrink-0 flex items-center gap-1.5 rounded-lg px-3.5 py-2 text-xs font-semibold transition disabled:opacity-50 ${
                    isRec
                      ? "bg-emerald-500 text-zinc-950 hover:bg-emerald-400"
                      : "border border-white/15 bg-zinc-900 text-zinc-200 hover:border-amber-400/60 hover:text-amber-200"
                  }`}
                >
                  <Play className="h-3 w-3 fill-current" />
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
