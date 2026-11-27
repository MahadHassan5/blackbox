"use client";

import {
  Activity,
  Bot,
  Clock,
  DollarSign,
  Info,
  RotateCcw,
  ShieldCheck,
  Users,
  Zap,
} from "lucide-react";

interface ImpactHeaderProps {
  status: "idle" | "running" | "awaiting_approval" | "resolved" | "error";
  severity?: string;
  revenueLossPerSec: number;
  totalRevenueLost: number;
  affectedUsers: number;
  elapsedSec: number;
  autopilot: boolean;
  onToggleAutopilot: (next: boolean) => void;
  onReset: () => void;
  onOpenGuide: () => void;
  totalTokens: number;
}

export function ImpactHeader({
  status,
  severity,
  revenueLossPerSec,
  totalRevenueLost,
  affectedUsers,
  elapsedSec,
  autopilot,
  onToggleAutopilot,
  onReset,
  onOpenGuide,
  totalTokens,
}: ImpactHeaderProps) {
  const formatMoney = (val: number) =>
    "$" + Math.round(val).toLocaleString("en-US");

  const formatTime = (sec: number) => {
    const m = Math.floor(sec / 60);
    const s = sec % 60;
    return `${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}`;
  };

  const statusConfig = {
    idle: {
      label: "SYSTEM NOMINAL",
      dot: "bg-emerald-400",
      pill: "bg-emerald-500/10 border-emerald-500/30 text-emerald-300",
    },
    running: {
      label: `${severity || "SEV-1"} · AGENTS ACTIVE`,
      dot: "bg-rose-500 animate-ping",
      pill: "bg-rose-500/15 border-rose-500/40 text-rose-300",
    },
    awaiting_approval: {
      label: `${severity || "SEV-1"} · AWAITING APPROVAL`,
      dot: "bg-amber-400 animate-pulse",
      pill: "bg-amber-500/15 border-amber-500/40 text-amber-300",
    },
    resolved: {
      label: "VERIFIED RESOLVED",
      dot: "bg-emerald-400",
      pill: "bg-emerald-500/15 border-emerald-400/50 text-emerald-300",
    },
    error: {
      label: "ERROR",
      dot: "bg-rose-500",
      pill: "bg-rose-500/15 border-rose-500/40 text-rose-300",
    },
  }[status];

  const isOutageActive = status === "running" || status === "awaiting_approval";

  return (
    <header className="sticky top-0 z-30 border-b border-slate-800/80 bg-[#070b14]/95 backdrop-blur-md">
      <div className="mx-auto max-w-[1640px] px-4 py-3">
        <div className="flex flex-wrap items-center justify-between gap-3">
          {/* Brand */}
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl border border-cyan-500/40 bg-gradient-to-br from-cyan-500/20 to-blue-600/20 shadow-lg shadow-cyan-500/10">
              <ShieldCheck className="h-5 w-5 text-cyan-400" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h1 className="text-base font-bold tracking-wider text-white">
                  BLACKBOX
                </h1>
                <span className="rounded bg-cyan-500/15 px-1.5 py-0.5 text-[10px] font-semibold tracking-wide text-cyan-300 border border-cyan-500/30">
                  CLOSED-LOOP AI SRE
                </span>
              </div>
              <p className="text-xs text-slate-400">
                Autonomous Incident Intelligence · Detect. Investigate. Challenge. Verify.
              </p>
            </div>
          </div>

          {/* Executive Business Impact Bar */}
          <div className="flex flex-wrap items-center gap-2.5">
            {/* Status Pill */}
            <div
              className={`flex items-center gap-2 rounded-lg border px-3 py-1.5 text-xs font-semibold tracking-wide ${statusConfig.pill}`}
            >
              <span className={`h-2 w-2 rounded-full ${statusConfig.dot}`} />
              {statusConfig.label}
            </div>

            {/* Revenue Impact */}
            <div
              className={`flex items-center gap-2 rounded-lg border px-3 py-1.5 ${
                isOutageActive
                  ? "border-rose-500/40 bg-rose-950/30"
                  : status === "resolved"
                    ? "border-emerald-500/40 bg-emerald-950/25"
                    : "border-slate-800 bg-slate-900/60"
              }`}
            >
              <DollarSign
                className={`h-4 w-4 ${
                  isOutageActive
                    ? "text-rose-400"
                    : status === "resolved"
                      ? "text-emerald-400"
                      : "text-slate-400"
                }`}
              />
              <div>
                <div className="text-[10px] uppercase tracking-wider text-slate-400">
                  {status === "resolved" ? "Loss Halted At" : "Est. Revenue Impact"}
                </div>
                <div className="flex items-baseline gap-1.5">
                  <span
                    className={`font-mono text-sm font-bold ${
                      isOutageActive
                        ? "text-rose-300"
                        : status === "resolved"
                          ? "text-emerald-300"
                          : "text-slate-200"
                    }`}
                  >
                    {formatMoney(totalRevenueLost)}
                  </span>
                  {isOutageActive && revenueLossPerSec > 0 && (
                    <span className="font-mono text-[10px] text-rose-400">
                      +${revenueLossPerSec}/s
                    </span>
                  )}
                </div>
              </div>
            </div>

            {/* Affected Users */}
            <div className="flex items-center gap-2 rounded-lg border border-slate-800 bg-slate-900/60 px-3 py-1.5">
              <Users
                className={`h-4 w-4 ${
                  isOutageActive ? "text-amber-400" : "text-slate-400"
                }`}
              />
              <div>
                <div className="text-[10px] uppercase tracking-wider text-slate-400">
                  Impacted Users
                </div>
                <div className="font-mono text-sm font-bold text-slate-100">
                  {status === "resolved" ? "0" : affectedUsers.toLocaleString()}
                </div>
              </div>
            </div>

            {/* Timer */}
            <div className="hidden sm:flex items-center gap-2 rounded-lg border border-slate-800 bg-slate-900/60 px-3 py-1.5">
              <Clock className="h-4 w-4 text-cyan-400" />
              <div>
                <div className="text-[10px] uppercase tracking-wider text-slate-400">
                  MTTR Clock
                </div>
                <div className="font-mono text-sm font-bold text-slate-100">
                  {formatTime(elapsedSec)}
                </div>
              </div>
            </div>
          </div>

          {/* Controls */}
          <div className="flex items-center gap-2">
            {/* Mode Toggle */}
            <div className="flex items-center rounded-lg border border-slate-800 bg-slate-900/80 p-0.5 text-xs">
              <button
                type="button"
                onClick={() => onToggleAutopilot(false)}
                className={`flex items-center gap-1 rounded-md px-2.5 py-1 font-medium transition ${
                  !autopilot
                    ? "bg-cyan-500/20 text-cyan-200 border border-cyan-500/40"
                    : "text-slate-400 hover:text-slate-200"
                }`}
                title="Pause at Recovery Planner so you can approve Recommended Fix or test a Wrong Fix"
              >
                <Activity className="h-3.5 w-3.5" />
                Human-in-Loop
              </button>
              <button
                type="button"
                onClick={() => onToggleAutopilot(true)}
                className={`flex items-center gap-1 rounded-md px-2.5 py-1 font-medium transition ${
                  autopilot
                    ? "bg-emerald-500/20 text-emerald-200 border border-emerald-500/40"
                    : "text-slate-400 hover:text-slate-200"
                }`}
                title="Run full closed loop automatically from Detection to Postmortem"
              >
                <Zap className="h-3.5 w-3.5" />
                Autopilot
              </button>
            </div>

            {totalTokens > 0 && (
              <div
                className="hidden xl:flex items-center gap-1.5 rounded-lg border border-slate-800 bg-slate-900/60 px-2.5 py-1.5 text-[11px] font-mono text-slate-400"
                title="Total LiteLLM tokens used in current session"
              >
                <Bot className="h-3.5 w-3.5 text-cyan-400" />
                {(totalTokens / 1000).toFixed(1)}k tok
              </div>
            )}

            <button
              type="button"
              onClick={onOpenGuide}
              className="flex items-center gap-1 rounded-lg border border-slate-700/80 bg-slate-900/80 px-2.5 py-1.5 text-xs font-medium text-slate-300 hover:border-cyan-500/40 hover:text-white transition"
            >
              <Info className="h-3.5 w-3.5 text-cyan-400" />
              <span className="hidden md:inline">How It Works</span>
            </button>

            <button
              type="button"
              onClick={onReset}
              className="flex items-center gap-1 rounded-lg border border-slate-700/80 bg-slate-900/80 px-2.5 py-1.5 text-xs font-medium text-slate-300 hover:border-slate-500 hover:text-white transition"
              title="Reset to healthy baseline"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              <span className="hidden md:inline">Reset</span>
            </button>
          </div>
        </div>
      </div>
    </header>
  );
}
