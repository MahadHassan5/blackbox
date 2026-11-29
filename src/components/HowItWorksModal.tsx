"use client";

import { Cpu, X } from "lucide-react";

interface HowItWorksModalProps {
  open: boolean;
  onClose: () => void;
}

export function HowItWorksModal({ open, onClose }: HowItWorksModalProps) {
  if (!open) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4 backdrop-blur-sm">
      <div className="w-full max-w-2xl rounded-2xl border border-slate-600 bg-[#161c2a] p-6 shadow-2xl">
        <div className="flex items-center justify-between border-b border-slate-700 pb-4">
          <div>
            <h2 className="text-base font-bold text-white">
              How BLACKBOX Solves Production Outages
            </h2>
            <p className="mt-0.5 text-xs text-slate-300">
              Detect → Investigate → Challenge → Decide → Act → Verify
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1.5 text-slate-300 hover:bg-slate-800 hover:text-white"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="mt-4 space-y-3.5 text-sm leading-relaxed text-slate-200">
          <p>
            When an online business crashes, teams often waste 30–60 minutes
            chasing misleading symptoms and losing thousands of dollars per
            minute. <strong className="text-white">BLACKBOX</strong> coordinates
            a team of specialized AI agents that diagnose the true root cause,
            challenge weak guesses, test the repair in a live simulated store,
            and verify real recovery.
          </p>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div className="rounded-xl border border-amber-400/35 bg-amber-500/10 p-3.5">
              <div className="text-xs font-bold text-amber-200">
                1. Adversarial Critic Loop
              </div>
              <p className="mt-1 text-xs leading-relaxed text-slate-200">
                Before recommending any repair, the Critic Agent checks for
                decoy clues (like harmless UI updates or noisy error logs) and
                forces deeper database/cache inspection when proof is missing.
              </p>
            </div>
            <div className="rounded-xl border border-rose-400/35 bg-rose-500/10 p-3.5">
              <div className="text-xs font-bold text-rose-200">
                2. Real Closed-Loop Verification
              </div>
              <p className="mt-1 text-xs leading-relaxed text-slate-200">
                In Human-in-Loop mode, try clicking a{" "}
                <strong className="text-white">Wrong Fix</strong>. The live
                metrics stay red, and the Verification Agent catches{" "}
                <code>NOT_RESOLVED</code> and loops back until the real cause is
                cured.
              </p>
            </div>
          </div>

          <div className="rounded-xl border border-slate-700 bg-[#111622] p-3.5">
            <div className="flex items-center gap-2 text-xs font-bold text-white">
              <Cpu className="h-4 w-4 text-sky-400" />
              Smart Model Routing (Claude via SSI LiteLLM)
            </div>
            <ul className="mt-2 list-disc space-y-1.5 pl-4 text-xs text-slate-200">
              <li>
                <strong className="text-white">claude-sonnet-5-5:</strong> Deep
                tool-calling Investigation Agent, Adversarial Critic Agent, and
                Recovery Planner.
              </li>
              <li>
                <strong className="text-white">claude-haiku:</strong> Fast
                Monitoring Agent, Parallel Dependency Agent, Verification Agent,
                and Executive/Technical Report Writer.
              </li>
              <li>
                <strong className="text-white">100% Synthetic Data:</strong>{" "}
                Fictional ShopNova store only; capped retry loops keep operation
                fast and cost-efficient.
              </li>
            </ul>
          </div>
        </div>

        <div className="mt-5 flex justify-end">
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg bg-sky-400 px-4 py-2 text-xs font-bold text-slate-950 hover:bg-sky-300 transition"
          >
            Back to BLACKBOX
          </button>
        </div>
      </div>
    </div>
  );
}
