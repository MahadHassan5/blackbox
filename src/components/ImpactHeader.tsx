"use client";

import {
  Activity,
  Bot,
  Clock,
  DollarSign,
  Info,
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
      label: "Nominal · All Systems Healthy",
      dot: "bg-emerald-400",
      pill: "bg-emerald-500/10 border-emerald-500/25 text-emerald-300",
    },
    running: {
      label: `${severity || "SEV-1"} · Autonomous Response Active`,
      dot: "bg-rose-500 animate-ping",
      pill: "bg-rose-500/10 border-rose-500/30 text-rose-300",
    },
    awaiting_approval: {
      label: `${severity || "SEV-1"} · Awaiting Human Approval`,
      dot: "bg-amber-400 animate-pulse",
      pill: "bg-amber-500/10 border-amber-500/30 text-amber-300",
    },
    resolved: {
      label: "Verified Resolved · SLA Restored",
      dot: "bg-emerald-400",
      pill: "bg-emerald-500/10 border-emerald-500/30 text-emerald-300",
    },
    error: {
      label: "Pipeline Interrupted",
      dot: "bg-rose-500",
      pill: "bg-rose-500/10 border-rose-500/30 text-rose-300",
    },
  }[status];

  const isOutageActive = status === "running" || status === "awaiting_approval";

  return (
    <header className="sticky top-0 z-30 border-b border-white/[0.08] bg-[#09090b]/95 backdrop-blur-md">
      {/* Row 1: Razor-sharp single-line command bar */}
      <div className="mx-auto flex h-14 max-w-[1600px] items-center justify-between gap-4 px-5">
        <div className="flex items-center gap-3 min-w-0">
          {/* Custom minimal geometric BLACKBOX emblem */}
          <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-white/15 bg-zinc-900 shadow-inner">
            <svg viewBox="0 0 20 20" className="h-4 w-4" fill="none">
              <rect
                x="2.5"
                y="2.5"
                width="15"
                height="15"
                rx="3"
                stroke="#fafafa"
                strokeWidth="1.6"
              />
              <rect x="6.5" y="6.5" width="7" height="7" rx="1.2" fill="#fafafa" />
            </svg>
          </div>
          <div className="flex items-center gap-2.5 truncate">
            <span className="text-sm font-semibold tracking-[0.14em] text-white">
              BLACKBOX
            </span>
            <span className="hidden sm:inline text-zinc-700">/</span>
            <span className="hidden sm:inline truncate text-xs text-zinc-400">
              Autonomous Incident Intelligence
            </span>
          </div>
        </div>

        {/* Center Status Pill */}
        <div
          className={`hidden md:flex items-center gap-2 rounded-full border px-3 py-1 text-[11px] font-medium ${statusConfig.pill}`}
        >
          <span className={`h-1.5 w-1.5 rounded-full ${statusConfig.dot}`} />
          <span>{statusConfig.label}</span>
        </div>

        {/* Right Controls — strictly single line */}
        <div className="flex items-center gap-2 shrink-0">
          <div className="flex items-center rounded-lg border border-white/[0.08] bg-zinc-900/90 p-0.5 text-[11px]">
            <button
              type="button"
              onClick={() => onToggleAutopilot(false)}
              className={`flex items-center gap-1.5 rounded-md px-2.5 py-1 font-medium transition ${
                !autopilot
                  ? "bg-zinc-100 text-zinc-950 shadow-sm"
                  : "text-zinc-400 hover:text-zinc-200"
              }`}
              title="Pause at Approval Gate so you can choose Recommended Fix or test a Wrong Fix"
            >
              <Activity className="h-3 w-3" />
              Human-in-Loop
            </button>
            <button
              type="button"
              onClick={() => onToggleAutopilot(true)}
              className={`flex items-center gap-1.5 rounded-md px-2.5 py-1 font-medium transition ${
                autopilot
                  ? "bg-emerald-500 text-zinc-950 shadow-sm"
                  : "text-zinc-400 hover:text-zinc-200"
              }`}
              title="Execute full closed loop automatically from detection to postmortem"
            >
              <Zap className="h-3 w-3" />
              Autopilot
            </button>
          </div>

          <button
            type="button"
            onClick={onOpenGuide}
            className="flex items-center gap-1.5 rounded-lg border border-white/[0.08] bg-zinc-900/70 px-2.5 py-1.5 text-[11px] font-medium text-zinc-300 hover:border-white/20 hover:text-white transition"
          >
            <Info className="h-3.5 w-3.5 text-zinc-400" />
            <span className="hidden lg:inline">Architecture</span>
          </button>

          <button
            type="button"
            onClick={onReset}
            className="flex items-center gap-1.5 rounded-lg border border-white/[0.08] bg-zinc-900/70 px-2.5 py-1.5 text-[11px] font-medium text-zinc-300 hover:border-white/20 hover:text-white transition"
            title="Reset simulation to healthy baseline"
          >
            <RotateCcw className="h-3.5 w-3.5 text-zinc-400" />
            <span className="hidden lg:inline">Reset</span>
          </button>
        </div>
      </div>

      {/* Row 2: Clean Executive Impact Ribbon */}
      <div className="border-t border-white/[0.06] bg-[#0c0c0f]">
        <div className="mx-auto grid max-w-[1600px] grid-cols-2 divide-x divide-white/[0.06] px-5 sm:grid-cols-4">
          {/* Active Context */}
          <div className="flex items-center justify-between py-2.5 pr-4">
            <div className="min-w-0">
              <div className="text-[10px] font-medium uppercase tracking-wider text-zinc-500">
                Active Environment
              </div>
              <div className="mt-0.5 truncate text-xs font-medium text-zinc-200">
                {scenarioTitle}
              </div>
            </div>
          </div>

          {/* Revenue Impact */}
          <div className="flex items-center gap-2.5 py-2.5 px-4">
            <DollarSign
              className={`h-4 w-4 shrink-0 ${
                isOutageActive
                  ? "text-rose-400"
                  : status === "resolved"
                    ? "text-emerald-400"
                    : "text-zinc-500"
              }`}
            />
            <div>
              <div className="text-[10px] font-medium uppercase tracking-wider text-zinc-500">
                {status === "resolved" ? "Revenue Loss Halted" : "Est. Revenue Impact"}
              </div>
              <div className="mt-0.5 flex items-baseline gap-2 tabular-nums">
                <span
                  className={`font-mono text-sm font-semibold ${
                    isOutageActive
                      ? "text-rose-300"
                      : status === "resolved"
                        ? "text-emerald-300"
                        : "text-zinc-100"
                  }`}
                >
                  {formatMoney(totalRevenueLost)}
                </span>
                {isOutageActive && revenueLossPerSec > 0 && (
                  <span className="font-mono text-[10px] text-rose-400/90">
                    +${revenueLossPerSec}/sec
                  </span>
                )}
                {status === "resolved" && (
                  <span className="rounded bg-emerald-500/15 px-1.5 py-0.5 text-[9px] font-semibold uppercase tracking-wide text-emerald-300">
                    Protected
                  </span>
                )}
              </div>
            </div>
          </div>

          {/* Impacted Users */}
          <div className="flex items-center gap-2.5 py-2.5 px-4">
            <Users
              className={`h-4 w-4 shrink-0 ${
                isOutageActive ? "text-amber-400" : "text-zinc-500"
              }`}
            />
            <div>
              <div className="text-[10px] font-medium uppercase tracking-wider text-zinc-500">
                Impacted Shoppers
              </div>
              <div className="mt-0.5 font-mono text-sm font-semibold tabular-nums text-zinc-100">
                {status === "resolved" ? "0" : affectedUsers.toLocaleString()}
              </div>
            </div>
          </div>

          {/* MTTR + Token Meter */}
          <div className="flex items-center justify-between py-2.5 pl-4">
            <div className="flex items-center gap-2.5">
              <Clock className="h-4 w-4 shrink-0 text-zinc-500" />
              <div>
                <div className="text-[10px] font-medium uppercase tracking-wider text-zinc-500">
                  MTTR Elapsed
                </div>
                <div className="mt-0.5 font-mono text-sm font-semibold tabular-nums text-zinc-100">
                  {formatTime(elapsedSec)}
                </div>
              </div>
            </div>
            {totalTokens > 0 && (
              <div
                className="hidden xl:flex items-center gap-1 rounded-md border border-white/[0.08] bg-zinc-900 px-2 py-1 font-mono text-[10px] text-zinc-400"
                title="LiteLLM tokens used this session"
              >
                <Bot className="h-3 w-3 text-zinc-400" />
                {(totalTokens / 1000).toFixed(1)}k tok
              </div>
            )}
          </div>
        </div>
      </div>
    </header>
  );
}
