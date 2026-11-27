"use client";

import { Cpu, ShieldCheck, X } from "lucide-react";

interface HowItWorksModalProps {
  open: boolean;
  onClose: () => void;
}

export function HowItWorksModal({ open, onClose }: HowItWorksModalProps) {
  if (!open) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm">
      <div className="w-full max-w-2xl rounded-2xl border border-slate-700 bg-[#0d1322] p-6 shadow-2xl">
        <div className="flex items-center justify-between border-b border-slate-800 pb-3">
          <div className="flex items-center gap-2">
            <ShieldCheck className="h-5 w-5 text-cyan-400" />
            <h2 className="text-base font-bold text-white">
              How BLACKBOX Closed-Loop Multi-Agent SRE Works
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1 text-slate-400 hover:bg-slate-800 hover:text-white"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="mt-4 space-y-3 text-xs leading-relaxed text-slate-300">
          <p>
            Most AI demos stop at explaining an outage.{" "}
            <strong className="text-white">BLACKBOX</strong> demonstrates a true{" "}
            <strong className="text-cyan-300">
              Detect → Investigate → Challenge → Decide → Act → Verify
            </strong>{" "}
            closed loop against a live deterministic synthetic environment
            (ShopNova e-commerce platform, 6 microservices).
          </p>

          <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
            <div className="rounded-xl border border-slate-800 bg-slate-900/70 p-3">
              <div className="font-bold text-amber-300">
                1. Adversarial Critic Loop
              </div>
              <p className="mt-1 text-[11px] text-slate-400">
                The Critic Agent cross-examines the Investigation Agent&apos;s
                evidence for decoy traps (like cosmetic UI deploys or noisy
                downstream logs). If deep subsystem proof is missing, it loops
                back for deeper tool inspection.
              </p>
            </div>
            <div className="rounded-xl border border-slate-800 bg-slate-900/70 p-3">
              <div className="font-bold text-rose-300">
                2. Real Closed-Loop Verification
              </div>
              <p className="mt-1 text-[11px] text-slate-400">
                Try clicking a <strong>Naive / Wrong Fix</strong> in Human-in-the-Loop
                mode! The Simulation Engine mutates real metrics, metrics relapse,
                and the Verification Agent catches <code>NOT_RESOLVED</code> and
                loops back to the Orchestrator.
              </p>
            </div>
          </div>

          <div className="rounded-xl border border-cyan-500/30 bg-cyan-950/20 p-3">
            <div className="flex items-center gap-1.5 font-bold text-cyan-200">
              <Cpu className="h-3.5 w-3.5" />
              Multi-Model Routing (Claude via SSI LiteLLM)
            </div>
            <ul className="mt-1.5 list-disc space-y-1 pl-4 text-[11px] text-slate-300">
              <li>
                <strong>claude-sonnet-5-5:</strong> Tool-calling Investigation Agent,
                Adversarial Critic Agent, and Recovery Planner.
              </li>
              <li>
                <strong>claude-haiku:</strong> Monitoring Agent, Parallel Dependency
                Agent, Verification Agent, and Executive/Technical Postmortem Writer.
              </li>
              <li>
                <strong>Safety &amp; Synthetic Data:</strong> 100% fictional ShopNova
                data; bounded retry loops (max 2 rounds each).
              </li>
            </ul>
          </div>
        </div>

        <div className="mt-5 flex justify-end">
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg bg-cyan-500 px-4 py-2 text-xs font-bold text-slate-950 hover:bg-cyan-400 transition"
          >
            Back to Mission Control
          </button>
        </div>
      </div>
    </div>
  );
}
