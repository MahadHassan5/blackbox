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
      <div className="w-full max-w-2xl rounded-xl border border-white/15 bg-[#111114] p-6 shadow-2xl">
        <div className="flex items-center justify-between border-b border-white/[0.08] pb-3.5">
          <div>
            <h2 className="text-sm font-semibold text-white">
              BLACKBOX · Closed-Loop Multi-Agent Architecture
            </h2>
            <p className="mt-0.5 text-[11px] text-zinc-500">
              Detect → Investigate → Challenge → Decide → Act → Verify
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1 text-zinc-400 hover:bg-zinc-800 hover:text-white"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="mt-4 space-y-3 text-xs leading-relaxed text-zinc-300">
          <p>
            Most AI incident tools stop at explaining logs.{" "}
            <strong className="text-white">BLACKBOX</strong> executes a verified
            closed loop against a deterministic synthetic microservice
            environment (<strong className="text-zinc-100">ShopNova</strong>, 6
            services).
          </p>

          <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
            <div className="rounded-lg border border-white/[0.08] bg-zinc-950/70 p-3">
              <div className="font-semibold text-amber-300">
                1. Adversarial Critic Loop
              </div>
              <p className="mt-1 text-[11px] text-zinc-400">
                The Critic Agent cross-examines evidence for decoy traps (cosmetic
                UI deploys, noisy downstream 504s). If deep subsystem telemetry is
                missing, it forces a deeper tool-calling round.
              </p>
            </div>
            <div className="rounded-lg border border-white/[0.08] bg-zinc-950/70 p-3">
              <div className="font-semibold text-rose-300">
                2. Real Closed-Loop Verification
              </div>
              <p className="mt-1 text-[11px] text-zinc-400">
                In Human-in-Loop mode, try clicking a{" "}
                <strong className="text-zinc-200">Naive / Wrong Fix</strong>.
                Metrics visibly relapse across 3 ticks, and the Verification Agent
                catches <code>NOT_RESOLVED</code> and loops back to the
                Orchestrator.
              </p>
            </div>
          </div>

          <div className="rounded-lg border border-white/[0.08] bg-zinc-950/70 p-3">
            <div className="flex items-center gap-1.5 font-semibold text-zinc-100">
              <Cpu className="h-3.5 w-3.5 text-zinc-400" />
              Multi-Model Routing (Claude via SSI LiteLLM)
            </div>
            <ul className="mt-1.5 list-disc space-y-1 pl-4 text-[11px] text-zinc-400">
              <li>
                <strong className="text-zinc-200">claude-sonnet-5-5:</strong>{" "}
                Tool-calling Investigation Agent, Adversarial Critic Agent, and
                Recovery Planner.
              </li>
              <li>
                <strong className="text-zinc-200">claude-haiku:</strong>{" "}
                Monitoring Agent, Parallel Dependency Agent, Verification Agent,
                and Executive/Technical Postmortem Writer.
              </li>
              <li>
                <strong className="text-zinc-200">100% Synthetic Data:</strong>{" "}
                Fictional ShopNova telemetry only; bounded retry loops (max 2
                rounds each).
              </li>
            </ul>
          </div>
        </div>

        <div className="mt-5 flex justify-end">
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg bg-white px-4 py-2 text-xs font-semibold text-zinc-950 hover:bg-zinc-200 transition"
          >
            Back to Console
          </button>
        </div>
      </div>
    </div>
  );
}
