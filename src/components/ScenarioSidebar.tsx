"use client";

import { useState } from "react";
import {
  AlertTriangle,
  Database,
  Flame,
  Layers,
  Play,
  Server,
  Sliders,
  Sparkles,
} from "lucide-react";
import { SCENARIO_LIST, SERVICE_IDS } from "@/lib/simulation/scenarios";
import type {
  CustomChaosConfig,
  FaultType,
  ServiceId,
  SimulationState,
} from "@/lib/types";

interface ScenarioSidebarProps {
  simState: SimulationState;
  isBusy: boolean;
  onLaunchScenario: (scenarioId: string) => void;
  onLaunchCustomChaos: (config: CustomChaosConfig) => void;
}

const FAULT_OPTIONS: Array<{ value: FaultType; label: string }> = [
  { value: "db_lock", label: "DB Table Lock Contention" },
  { value: "cache_stampede", label: "Redis Cache Stampede (TTL=0)" },
  { value: "memory_leak", label: "Unbounded Heap Memory Leak" },
  { value: "third_party_storm", label: "3rd-Party Retry Storm" },
  { value: "error_spike", label: "Bad Release Error Spike" },
];

export function ScenarioSidebar({
  simState,
  isBusy,
  onLaunchScenario,
  onLaunchCustomChaos,
}: ScenarioSidebarProps) {
  const [showChaos, setShowChaos] = useState(false);
  const [chaosTarget, setChaosTarget] = useState<ServiceId>("checkout-service");
  const [chaosFault, setChaosFault] = useState<FaultType>("db_lock");
  const [chaosSeverity, setChaosSeverity] = useState<"high" | "critical">("critical");
  const [includeDecoy, setIncludeDecoy] = useState(true);

  const handleLaunchCustom = () => {
    setShowChaos(false);
    onLaunchCustomChaos({
      targetService: chaosTarget,
      faultType: chaosFault,
      severity: chaosSeverity,
      includeDecoyDeploy: includeDecoy,
    });
  };

  return (
    <aside className="flex flex-col gap-4">
      {/* One-Click Incident Launcher */}
      <div className="rounded-2xl border border-slate-800/90 bg-[#0d1322]/90 p-4 shadow-xl">
        <div className="mb-3 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Flame className="h-4 w-4 text-rose-400" />
            <h2 className="text-xs font-bold uppercase tracking-wider text-slate-200">
              1-Click Synthetic Incidents
            </h2>
          </div>
          <span className="rounded bg-slate-800 px-1.5 py-0.5 text-[10px] font-mono text-slate-400">
            ShopNova Sim
          </span>
        </div>

        <div className="space-y-2">
          {SCENARIO_LIST.map((sc) => {
            const isSelected = simState.scenarioId === sc.id;
            return (
              <button
                key={sc.id}
                type="button"
                disabled={isBusy}
                onClick={() => onLaunchScenario(sc.id)}
                className={`group w-full rounded-xl border p-3 text-left transition ${
                  isSelected
                    ? "border-cyan-500/60 bg-cyan-950/30 shadow-md shadow-cyan-500/10"
                    : "border-slate-800 bg-slate-900/50 hover:border-slate-600 hover:bg-slate-900/90"
                } disabled:cursor-not-allowed disabled:opacity-55`}
              >
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <div className="text-xs font-bold text-slate-100 group-hover:text-cyan-300 transition">
                      {sc.title}
                    </div>
                    <div className="mt-0.5 text-[11px] font-medium text-cyan-400/90">
                      {sc.subtitle}
                    </div>
                  </div>
                  <div className="flex h-6 w-6 shrink-0 items-center justify-center rounded-lg bg-cyan-500/15 text-cyan-300 group-hover:bg-cyan-500 group-hover:text-slate-950 transition">
                    <Play className="h-3 w-3 fill-current" />
                  </div>
                </div>
                <p className="mt-1.5 text-[11px] leading-relaxed text-slate-400">
                  {sc.symptomSummary}
                </p>
                <div className="mt-2 flex items-center justify-between text-[10px] font-mono">
                  <span className="rounded bg-rose-500/10 px-1.5 py-0.5 text-rose-300 border border-rose-500/20">
                    {sc.badge}
                  </span>
                  <span className="text-slate-400">-${sc.revenueLossPerSec}/sec</span>
                </div>
              </button>
            );
          })}
        </div>

        {/* Custom Chaos Injector */}
        <div className="mt-3 border-t border-slate-800/80 pt-3">
          <button
            type="button"
            disabled={isBusy}
            onClick={() => setShowChaos((prev) => !prev)}
            className="flex w-full items-center justify-between rounded-xl border border-dashed border-amber-500/40 bg-amber-500/5 px-3 py-2 text-xs font-semibold text-amber-300 hover:bg-amber-500/15 transition disabled:opacity-50"
          >
            <span className="flex items-center gap-2">
              <Sliders className="h-3.5 w-3.5" />
              Custom Chaos Injector
            </span>
            <Sparkles className="h-3.5 w-3.5" />
          </button>

          {showChaos && (
            <div className="mt-2.5 space-y-2.5 rounded-xl border border-amber-500/30 bg-slate-950/80 p-3 text-xs">
              <div>
                <label className="mb-1 block text-[10px] font-semibold uppercase tracking-wider text-slate-400">
                  Target Microservice
                </label>
                <select
                  value={chaosTarget}
                  onChange={(e) => setChaosTarget(e.target.value as ServiceId)}
                  className="w-full rounded-lg border border-slate-700 bg-slate-900 px-2.5 py-1.5 text-xs text-slate-100 focus:border-cyan-500 focus:outline-none"
                >
                  {SERVICE_IDS.map((id) => (
                    <option key={id} value={id}>
                      {simState.services[id].name} ({id})
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="mb-1 block text-[10px] font-semibold uppercase tracking-wider text-slate-400">
                  Synthetic Fault Mode
                </label>
                <select
                  value={chaosFault}
                  onChange={(e) => setChaosFault(e.target.value as FaultType)}
                  className="w-full rounded-lg border border-slate-700 bg-slate-900 px-2.5 py-1.5 text-xs text-slate-100 focus:border-cyan-500 focus:outline-none"
                >
                  {FAULT_OPTIONS.map((f) => (
                    <option key={f.value} value={f.value}>
                      {f.label}
                    </option>
                  ))}
                </select>
              </div>

              <div className="flex items-center justify-between gap-2">
                <div className="flex gap-1.5">
                  {(["high", "critical"] as const).map((sev) => (
                    <button
                      key={sev}
                      type="button"
                      onClick={() => setChaosSeverity(sev)}
                      className={`rounded-md px-2 py-1 text-[11px] font-semibold uppercase ${
                        chaosSeverity === sev
                          ? "bg-rose-500/20 text-rose-300 border border-rose-500/40"
                          : "bg-slate-900 text-slate-400 border border-slate-800"
                      }`}
                    >
                      {sev}
                    </button>
                  ))}
                </div>
                <label className="flex items-center gap-1.5 text-[11px] text-slate-300 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={includeDecoy}
                    onChange={(e) => setIncludeDecoy(e.target.checked)}
                    className="rounded border-slate-600 bg-slate-800 accent-cyan-400"
                  />
                  Decoy Deploy
                </label>
              </div>

              <button
                type="button"
                onClick={handleLaunchCustom}
                className="w-full rounded-lg bg-amber-500 py-1.5 text-xs font-bold text-slate-950 hover:bg-amber-400 transition"
              >
                Inject Fault & Launch BLACKBOX
              </button>
            </div>
          )}
        </div>
      </div>

      {/* Live Synthetic Service Topology */}
      <div className="rounded-2xl border border-slate-800/90 bg-[#0d1322]/90 p-4 shadow-xl">
        <div className="mb-3 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Layers className="h-4 w-4 text-cyan-400" />
            <h2 className="text-xs font-bold uppercase tracking-wider text-slate-200">
              ShopNova Live Topology
            </h2>
          </div>
          <span className="text-[10px] font-mono text-slate-500">
            Tick #{simState.tick}
          </span>
        </div>

        <div className="space-y-2">
          {SERVICE_IDS.map((id) => {
            const svc = simState.services[id];
            const st = svc.metrics.status;
            const ring =
              st === "critical"
                ? "border-rose-500/50 bg-rose-950/20"
                : st === "degraded"
                  ? "border-amber-500/40 bg-amber-950/15"
                  : "border-slate-800 bg-slate-900/50";
            const dot =
              st === "critical"
                ? "bg-rose-500 animate-pulse"
                : st === "degraded"
                  ? "bg-amber-400"
                  : "bg-emerald-400";
            const Icon =
              id === "postgres-primary" || id === "redis-cache"
                ? Database
                : Server;

            return (
              <div
                key={id}
                className={`rounded-xl border px-3 py-2 transition-all duration-300 ${ring}`}
              >
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <span className={`h-2 w-2 rounded-full ${dot}`} />
                    <Icon className="h-3.5 w-3.5 text-slate-400" />
                    <span className="text-xs font-semibold text-slate-100">
                      {svc.name}
                    </span>
                  </div>
                  <span className="font-mono text-[10px] text-slate-400">
                    {svc.version}
                  </span>
                </div>

                <div className="mt-1.5 grid grid-cols-3 gap-1.5 font-mono text-[10px]">
                  <div className="rounded bg-slate-950/60 px-1.5 py-0.5 text-slate-300">
                    err:{" "}
                    <span
                      className={
                        svc.metrics.errorRatePct >= 5
                          ? "font-bold text-rose-400"
                          : "text-emerald-400"
                      }
                    >
                      {svc.metrics.errorRatePct}%
                    </span>
                  </div>
                  <div className="rounded bg-slate-950/60 px-1.5 py-0.5 text-slate-300">
                    p95:{" "}
                    <span
                      className={
                        svc.metrics.latencyMs >= 500
                          ? "font-bold text-amber-300"
                          : "text-emerald-400"
                      }
                    >
                      {svc.metrics.latencyMs}ms
                    </span>
                  </div>
                  <div className="rounded bg-slate-950/60 px-1.5 py-0.5 text-slate-300">
                    {id === "postgres-primary" ? (
                      <>
                        pool:{" "}
                        <span
                          className={
                            svc.metrics.dbPoolPct >= 80
                              ? "font-bold text-rose-400"
                              : "text-cyan-300"
                          }
                        >
                          {svc.metrics.dbPoolPct}%
                        </span>
                      </>
                    ) : id === "redis-cache" ? (
                      <>
                        hit:{" "}
                        <span
                          className={
                            svc.metrics.cacheHitPct < 50
                              ? "font-bold text-rose-400"
                              : "text-emerald-400"
                          }
                        >
                          {svc.metrics.cacheHitPct}%
                        </span>
                      </>
                    ) : (
                      <>
                        mem:{" "}
                        <span
                          className={
                            svc.metrics.memoryPct >= 80
                              ? "font-bold text-rose-400"
                              : "text-cyan-300"
                          }
                        >
                          {svc.metrics.memoryPct}%
                        </span>
                      </>
                    )}
                  </div>
                </div>
              </div>
            );
          })}
        </div>

        <div className="mt-3 flex items-center gap-1.5 rounded-lg border border-slate-800 bg-slate-950/60 px-2.5 py-1.5 text-[10px] text-slate-400">
          <AlertTriangle className="h-3 w-3 shrink-0 text-cyan-400" />
          <span>100% synthetic telemetry — zero real or internal data.</span>
        </div>
      </div>
    </aside>
  );
}
