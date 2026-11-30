"use client";

import Link from "next/link";
import {
  Activity,
  Bot,
  Clock,
  DollarSign,
  Info,
  Layers,
  Radio,
  RotateCcw,
  Users,
  Zap,
} from "lucide-react";

interface ImpactHeaderProps {
  status: "idle" | "running" | "awaiting_approval" | "resolved" | "error";
  severity?: string;
  scenarioTitle: string;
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
  scenarioTitle,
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
      label: "All Systems Healthy",
      dot: "bg-emerald-400",
      pill: "bg-emerald-500/15 border-emerald-400/40 text-emerald-200",
    },
    running: {
      label: `${severity || "SEV-1"} · AI Team Investigating`,
      dot: "bg-rose-400 animate-ping",
      pill: "bg-rose-500/20 border-rose-400/50 text-rose-100",
    },
    awaiting_approval: {
      label: `${severity || "SEV-1"} · Waiting for Your Approval`,
      dot: "bg-amber-400 animate-pulse",
      pill: "bg-amber-500/20 border-amber-400/50 text-amber-100",
    },
    resolved: {
      label: "Verified Recovered · Outage Closed",
      dot: "bg-emerald-400",
      pill: "bg-emerald-500/20 border-emerald-400/50 text-emerald-100",
    },
    error: {
      label: "Pipeline Interrupted",
      dot: "bg-rose-400",
      pill: "bg-rose-500/20 border-rose-400/50 text-rose-100",
    },
  }[status];

  const isOutageActive = status === "running" || status === "awaiting_approval";

  return (
    <header className="sticky top-0 z-30 border-b border-slate-700/70 bg-[#121723]/95 backdrop-blur-md">
      {/* Row 1: Crisp single-line command bar */}
      <div className="mx-auto flex h-16 max-w-[1600px] items-center justify-between gap-4 px-5">
        <div className="flex items-center gap-3 min-w-0">
          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-slate-500/60 bg-slate-800 shadow-sm">
            <svg viewBox="0 0 20 20" className="h-4.5 w-4.5" fill="none">
              <rect
                x="2.5"
                y="2.5"
                width="15"
                height="15"
                rx="3"
                stroke="#f8fafc"
                strokeWidth="1.8"
              />
              <rect x="6.5" y="6.5" width="7" height="7" rx="1.2" fill="#38bdf8" />
            </svg>
          </div>
          <div className="flex items-center gap-2.5 truncate">
            <span className="text-base font-extrabold tracking-[0.12em] text-white">
              BLACKBOX
            </span>
            <nav className="ml-2 hidden sm:flex items-center rounded-lg border border-slate-600/80 bg-slate-900 p-0.5 text-xs">
              <Link
                href="/"
                className="flex items-center gap-1.5 rounded-md bg-sky-400 px-2.5 py-1 font-bold text-slate-950 shadow-sm"
              >
                <Layers className="h-3.5 w-3.5" />
                AI Command Center
              </Link>
              <Link
                href="/stream"
                className="flex items-center gap-1.5 rounded-md px-2.5 py-1 font-semibold text-slate-200 hover:bg-slate-800 hover:text-white transition"
              >
                <Radio className="h-3.5 w-3.5 text-emerald-400" />
                Live Data Stream
              </Link>
            </nav>
          </div>
        </div>

        {/* Center Status Pill */}
        <div
          className={`hidden md:flex items-center gap-2 rounded-full border px-3.5 py-1.5 text-xs font-semibold ${statusConfig.pill}`}
        >
          <span className={`h-2 w-2 rounded-full ${statusConfig.dot}`} />
          <span>{statusConfig.label}</span>
        </div>

        {/* Right Controls */}
        <div className="flex items-center gap-2 shrink-0">
          <div className="flex items-center rounded-lg border border-slate-600/80 bg-slate-900 p-0.5 text-xs">
            <button
              type="button"
              onClick={() => onToggleAutopilot(false)}
              className={`flex items-center gap-1.5 rounded-md px-3 py-1.5 font-semibold transition ${
                !autopilot
                  ? "bg-white text-slate-950 shadow-sm"
                  : "text-slate-300 hover:text-white"
              }`}
              title="Pause before applying fix so you can approve the Recommended Fix or test a Wrong Fix"
            >
              <Activity className="h-3.5 w-3.5" />
              Human-in-Loop
            </button>
            <button
              type="button"
              onClick={() => onToggleAutopilot(true)}
              className={`flex items-center gap-1.5 rounded-md px-3 py-1.5 font-semibold transition ${
                autopilot
                  ? "bg-emerald-400 text-slate-950 shadow-sm"
                  : "text-slate-300 hover:text-white"
              }`}
              title="Run the full closed loop automatically from outage to final report"
            >
              <Zap className="h-3.5 w-3.5" />
              Autopilot
            </button>
          </div>

          <button
            type="button"
            onClick={onOpenGuide}
            className="flex items-center gap-1.5 rounded-lg border border-slate-600/80 bg-slate-800/90 px-3 py-1.5 text-xs font-semibold text-slate-100 hover:border-slate-400 hover:bg-slate-700 transition"
          >
            <Info className="h-3.5 w-3.5 text-sky-400" />
            <span className="hidden lg:inline">How It Works</span>
          </button>

          <button
            type="button"
            onClick={onReset}
            className="flex items-center gap-1.5 rounded-lg border border-slate-600/80 bg-slate-800/90 px-3 py-1.5 text-xs font-semibold text-slate-100 hover:border-slate-400 hover:bg-slate-700 transition"
            title="Reset simulation back to healthy state"
          >
            <RotateCcw className="h-3.5 w-3.5 text-slate-300" />
            <span className="hidden lg:inline">Reset</span>
          </button>
        </div>
      </div>

      {/* Row 2: High-Visibility Executive Impact Strip */}
      <div className="border-t border-slate-700/60 bg-[#161c2a]">
        <div className="mx-auto grid max-w-[1600px] grid-cols-2 divide-x divide-slate-700/60 px-5 sm:grid-cols-4">
          {/* Active Simulation */}
          <div className="flex items-center py-2.5 pr-4">
            <div className="min-w-0">
              <div className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                Simulated Storefront
              </div>
              <div className="mt-0.5 truncate text-sm font-semibold text-white">
                {scenarioTitle}
              </div>
            </div>
          </div>

          {/* Revenue Impact */}
          <div className="flex items-center gap-3 py-2.5 px-4">
            <div
              className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-lg ${
                isOutageActive
                  ? "bg-rose-500/20 text-rose-300"
                  : status === "resolved"
                    ? "bg-emerald-500/20 text-emerald-300"
                    : "bg-slate-800 text-slate-300"
              }`}
            >
              <DollarSign className="h-4 w-4" />
            </div>
            <div>
              <div className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                {status === "resolved" ? "Revenue Loss Stopped" : "Live Revenue Loss"}
              </div>
              <div className="mt-0.5 flex items-baseline gap-2 tabular-nums">
                <span
                  className={`font-mono text-base font-bold ${
                    isOutageActive
                      ? "text-rose-300"
                      : status === "resolved"
                        ? "text-emerald-300"
                        : "text-white"
                  }`}
                >
                  {formatMoney(totalRevenueLost)}
                </span>
                {isOutageActive && revenueLossPerSec > 0 && (
                  <span className="font-mono text-xs font-semibold text-rose-300">
                    +${revenueLossPerSec}/sec
                  </span>
                )}
                {status === "resolved" && (
                  <span className="rounded bg-emerald-500/20 px-1.5 py-0.5 text-[10px] font-bold uppercase text-emerald-200">
                    Saved
                  </span>
                )}
              </div>
            </div>
          </div>

          {/* Impacted Users */}
          <div className="flex items-center gap-3 py-2.5 px-4">
            <div
              className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-lg ${
                isOutageActive
                  ? "bg-amber-500/20 text-amber-300"
                  : "bg-slate-800 text-slate-300"
              }`}
            >
              <Users className="h-4 w-4" />
            </div>
            <div>
              <div className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                Customers Affected
              </div>
              <div className="mt-0.5 font-mono text-base font-bold tabular-nums text-white">
                {status === "resolved" ? "0" : affectedUsers.toLocaleString()}
              </div>
            </div>
          </div>

          {/* MTTR + Tokens */}
          <div className="flex items-center justify-between py-2.5 pl-4">
            <div className="flex items-center gap-3">
              <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-slate-800 text-sky-300">
                <Clock className="h-4 w-4" />
              </div>
              <div>
                <div className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                  Recovery Time
                </div>
                <div className="mt-0.5 font-mono text-base font-bold tabular-nums text-white">
                  {formatTime(elapsedSec)}
                </div>
              </div>
            </div>
            {totalTokens > 0 && (
              <div
                className="hidden xl:flex items-center gap-1.5 rounded-md border border-slate-600/80 bg-slate-800 px-2.5 py-1 font-mono text-xs font-medium text-slate-200"
                title="LiteLLM tokens used this session"
              >
                <Bot className="h-3.5 w-3.5 text-sky-400" />
                {(totalTokens / 1000).toFixed(1)}k
              </div>
            )}
          </div>
        </div>
      </div>
    </header>
  );
}
