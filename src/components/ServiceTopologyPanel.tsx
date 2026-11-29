"use client";

import { Database, Layers, Server } from "lucide-react";
import { SERVICE_IDS } from "@/lib/simulation/scenarios";
import type { SimulationState } from "@/lib/types";

interface ServiceTopologyPanelProps {
  simState: SimulationState;
}

export function ServiceTopologyPanel({ simState }: ServiceTopologyPanelProps) {
  const unhealthyCount = SERVICE_IDS.filter(
    (id) => simState.services[id].metrics.status !== "healthy"
  ).length;

  return (
    <div className="rounded-xl border border-slate-700/80 bg-[#161c2a] p-4 shadow-md">
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <Layers className="h-4 w-4 text-sky-400" />
          <div>
            <h2 className="text-sm font-bold text-white">
              Simulated Store Systems (ShopNova)
            </h2>
            <p className="text-xs text-slate-300">
              Live health of the 6 services the AI agents inspect and repair
            </p>
          </div>
        </div>
        <div className="flex items-center gap-2 font-mono text-xs">
          <span
            className={`rounded-md border px-2 py-0.5 font-semibold ${
              unhealthyCount > 0
                ? "border-rose-400/50 bg-rose-500/20 text-rose-200"
                : "border-emerald-400/40 bg-emerald-500/15 text-emerald-200"
            }`}
          >
            {unhealthyCount > 0
              ? `${unhealthyCount} of 6 Failing`
              : "All 6 Healthy"}
          </span>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
        {SERVICE_IDS.map((id) => {
          const svc = simState.services[id];
          const st = svc.metrics.status;
          const isDb = id === "postgres-primary" || id === "redis-cache";
          const Icon = isDb ? Database : Server;

          const cardTone =
            st === "critical"
              ? "border-rose-400/60 bg-rose-950/35"
              : st === "degraded"
                ? "border-amber-400/60 bg-amber-950/30"
                : "border-slate-700/80 bg-[#1c2333]";

          const dotTone =
            st === "critical"
              ? "bg-rose-400 animate-pulse"
              : st === "degraded"
                ? "bg-amber-400"
                : "bg-emerald-400";

          return (
            <div
              key={id}
              className={`rounded-xl border p-3 transition-colors duration-300 ${cardTone}`}
            >
              <div className="flex items-center justify-between gap-1.5">
                <div className="flex items-center gap-1.5 min-w-0">
                  <span className={`h-2.5 w-2.5 shrink-0 rounded-full ${dotTone}`} />
                  <Icon className="h-3.5 w-3.5 shrink-0 text-slate-300" />
                  <span className="truncate text-xs font-bold text-white">
                    {id === "postgres-primary" ? "PostgreSQL DB" : svc.name}
                  </span>
                </div>
                <span className="shrink-0 font-mono text-[11px] text-slate-400">
                  {svc.version}
                </span>
              </div>

              <div className="mt-2.5 grid grid-cols-3 gap-1.5 font-mono text-xs tabular-nums">
                <div className="rounded-lg bg-[#111622] px-2 py-1.5">
                  <div className="text-[10px] font-semibold uppercase text-slate-400">
                    Errors
                  </div>
                  <div
                    className={
                      svc.metrics.errorRatePct >= 5
                        ? "font-bold text-rose-300"
                        : "font-semibold text-emerald-300"
                    }
                  >
                    {svc.metrics.errorRatePct}%
                  </div>
                </div>
                <div className="rounded-lg bg-[#111622] px-2 py-1.5">
                  <div className="text-[10px] font-semibold uppercase text-slate-400">
                    Speed
                  </div>
                  <div
                    className={
                      svc.metrics.latencyMs >= 500
                        ? "font-bold text-amber-300"
                        : "font-semibold text-white"
                    }
                  >
                    {svc.metrics.latencyMs}ms
                  </div>
                </div>
                <div className="rounded-lg bg-[#111622] px-2 py-1.5">
                  <div className="text-[10px] font-semibold uppercase text-slate-400">
                    {id === "postgres-primary"
                      ? "DB Pool"
                      : id === "redis-cache"
                        ? "Cache Hit"
                        : "Memory"}
                  </div>
                  <div
                    className={
                      (id === "postgres-primary" && svc.metrics.dbPoolPct >= 80) ||
                      (id === "redis-cache" && svc.metrics.cacheHitPct < 50) ||
                      (id !== "postgres-primary" &&
                        id !== "redis-cache" &&
                        svc.metrics.memoryPct >= 80)
                        ? "font-bold text-rose-300"
                        : "font-semibold text-sky-200"
                    }
                  >
                    {id === "postgres-primary"
                      ? `${svc.metrics.dbPoolPct}%`
                      : id === "redis-cache"
                        ? `${svc.metrics.cacheHitPct}%`
                        : `${svc.metrics.memoryPct}%`}
                  </div>
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
