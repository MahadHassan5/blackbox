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
    <div className="rounded-xl border border-white/[0.08] bg-[#111114] p-4">
      <div className="mb-3 flex items-center justify-between">
        <div className="flex items-center gap-2">
          <Layers className="h-3.5 w-3.5 text-zinc-400" />
          <h2 className="text-xs font-semibold tracking-wide text-zinc-100">
            ShopNova Microservice Topology
          </h2>
        </div>
        <div className="flex items-center gap-2 font-mono text-[10px]">
          <span
            className={
              unhealthyCount > 0 ? "text-rose-400 font-medium" : "text-emerald-400"
            }
          >
            {unhealthyCount > 0
              ? `${unhealthyCount}/6 impacted`
              : "6/6 healthy"}
          </span>
          <span className="text-zinc-600">·</span>
          <span className="text-zinc-500">Tick #{simState.tick}</span>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
        {SERVICE_IDS.map((id) => {
          const svc = simState.services[id];
          const st = svc.metrics.status;
          const isDb = id === "postgres-primary" || id === "redis-cache";
          const Icon = isDb ? Database : Server;

          const cardTone =
            st === "critical"
              ? "border-rose-500/40 bg-rose-500/[0.06]"
              : st === "degraded"
                ? "border-amber-500/35 bg-amber-500/[0.05]"
                : "border-white/[0.06] bg-zinc-950/60";

          const dotTone =
            st === "critical"
              ? "bg-rose-500 animate-pulse"
              : st === "degraded"
                ? "bg-amber-400"
                : "bg-emerald-400";

          return (
            <div
              key={id}
              className={`rounded-lg border p-2.5 transition-colors duration-300 ${cardTone}`}
            >
              <div className="flex items-center justify-between gap-1.5">
                <div className="flex items-center gap-1.5 min-w-0">
                  <span className={`h-1.5 w-1.5 shrink-0 rounded-full ${dotTone}`} />
                  <Icon className="h-3 w-3 shrink-0 text-zinc-500" />
                  <span className="truncate text-[11px] font-semibold text-zinc-100">
                    {svc.name}
                  </span>
                </div>
                <span className="shrink-0 font-mono text-[9px] text-zinc-500">
                  {svc.version}
                </span>
              </div>

              <div className="mt-2 grid grid-cols-3 gap-1 font-mono text-[10px] tabular-nums">
                <div className="rounded bg-black/40 px-1.5 py-1 text-zinc-400">
                  <div className="text-[8px] uppercase text-zinc-600">ERR</div>
                  <div
                    className={
                      svc.metrics.errorRatePct >= 5
                        ? "font-semibold text-rose-400"
                        : "text-zinc-200"
                    }
                  >
                    {svc.metrics.errorRatePct}%
                  </div>
                </div>
                <div className="rounded bg-black/40 px-1.5 py-1 text-zinc-400">
                  <div className="text-[8px] uppercase text-zinc-600">P95</div>
                  <div
                    className={
                      svc.metrics.latencyMs >= 500
                        ? "font-semibold text-amber-300"
                        : "text-zinc-200"
                    }
                  >
                    {svc.metrics.latencyMs}ms
                  </div>
                </div>
                <div className="rounded bg-black/40 px-1.5 py-1 text-zinc-400">
                  <div className="text-[8px] uppercase text-zinc-600">
                    {id === "postgres-primary"
                      ? "POOL"
                      : id === "redis-cache"
                        ? "HIT"
                        : "MEM"}
                  </div>
                  <div
                    className={
                      (id === "postgres-primary" && svc.metrics.dbPoolPct >= 80) ||
                      (id === "redis-cache" && svc.metrics.cacheHitPct < 50) ||
                      (id !== "postgres-primary" &&
                        id !== "redis-cache" &&
                        svc.metrics.memoryPct >= 80)
                        ? "font-semibold text-rose-400"
                        : "text-zinc-200"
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
