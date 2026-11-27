"use client";

import { useState } from "react";
import {
  ArrowRight,
  ChevronDown,
  ChevronUp,
  Play,
  Sliders,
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
    <aside className="flex h-full flex-col gap-3">
      {/* Incident Scenarios Panel */}
      <div className="flex flex-1 flex-col rounded-xl border border-white/[0.08] bg-[#111114] p-4">
        <div className="mb-3 flex items-center justify-between">
          <div>
            <h2 className="text-xs font-semibold tracking-wide text-zinc-100">
              Incident Scenarios
            </h2>
            <p className="mt-0.5 text-[11px] text-zinc-500">
              One-click synthetic outages with real decoy traps
            </p>
          </div>
          <span className="shrink-0 whitespace-nowrap rounded-md border border-white/[0.08] bg-zinc-900 px-2 py-0.5 font-mono text-[10px] text-zinc-400">
            4 presets
          </span>
        </div>

        <div className="space-y-2">
          {SCENARIO_LIST.map((sc, idx) => {
            const isSelected = simState.scenarioId === sc.id;
            const isSev1 = sc.badge.startsWith("SEV-1");

            return (
              <button
                key={sc.id}
                type="button"
                disabled={isBusy}
                onClick={() => onLaunchScenario(sc.id)}
                className={`group relative w-full overflow-hidden rounded-lg border p-3 text-left transition ${
                  isSelected
                    ? "border-white/25 bg-zinc-900 shadow-sm"
                    : "border-white/[0.06] bg-zinc-950/60 hover:border-white/15 hover:bg-zinc-900/70"
                } disabled:cursor-not-allowed disabled:opacity-50`}
              >
                {/* Left severity accent rail */}
                <span
                  className={`absolute inset-y-0 left-0 w-[3px] transition-opacity ${
                    isSelected
                      ? "bg-white opacity-100"
                      : isSev1
                        ? "bg-rose-500/70 opacity-70 group-hover:opacity-100"
                        : "bg-amber-500/70 opacity-70 group-hover:opacity-100"
                  }`}
                />

                <div className="pl-1.5">
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <div className="flex items-center gap-1.5">
                        <span className="text-xs font-semibold text-zinc-100 group-hover:text-white">
                          {sc.title}
                        </span>
                        {idx === 0 && (
                          <span className="rounded bg-white/10 px-1.5 py-0.5 text-[9px] font-semibold uppercase tracking-wider text-zinc-200">
                            Flagship
                          </span>
                        )}
                      </div>
                      <div className="mt-0.5 text-[11px] text-zinc-400">
                        {sc.subtitle}
                      </div>
                    </div>
                    <div className="flex h-6 w-6 shrink-0 items-center justify-center rounded-md border border-white/[0.08] bg-zinc-900 text-zinc-300 group-hover:border-white/30 group-hover:bg-white group-hover:text-zinc-950 transition">
                      <Play className="h-2.5 w-2.5 fill-current" />
                    </div>
                  </div>

                  <p className="mt-2 line-clamp-2 text-[11px] leading-relaxed text-zinc-500">
                    {sc.symptomSummary}
                  </p>

                  <div className="mt-2.5 flex items-center justify-between border-t border-white/[0.05] pt-2 font-mono text-[10px]">
                    <span
                      className={
                        isSev1 ? "text-rose-400 font-medium" : "text-amber-400 font-medium"
                      }
                    >
                      {sc.badge}
                    </span>
                    <span className="tabular-nums text-zinc-400">
                      -${sc.revenueLossPerSec}/sec
                    </span>
                  </div>
                </div>
              </button>
            );
          })}
        </div>

        {/* Custom Chaos Drawer */}
        <div className="mt-3 border-t border-white/[0.07] pt-3">
          <button
            type="button"
            disabled={isBusy}
            onClick={() => setShowChaos((prev) => !prev)}
            className="flex w-full items-center justify-between rounded-lg border border-white/[0.1] bg-zinc-900/70 px-3 py-2 text-xs font-medium text-zinc-200 hover:border-white/25 hover:bg-zinc-900 transition disabled:opacity-50"
          >
            <span className="flex items-center gap-2">
              <Sliders className="h-3.5 w-3.5 text-amber-400" />
              Custom Chaos Injector
            </span>
            {showChaos ? (
              <ChevronUp className="h-3.5 w-3.5 text-zinc-400" />
            ) : (
              <ChevronDown className="h-3.5 w-3.5 text-zinc-400" />
            )}
          </button>

          {showChaos && (
            <div className="mt-2.5 space-y-2.5 rounded-lg border border-white/[0.08] bg-zinc-950 p-3 text-xs">
              <div>
                <label className="mb-1 block text-[10px] font-medium uppercase tracking-wider text-zinc-500">
                  Target Microservice
                </label>
                <select
                  value={chaosTarget}
                  onChange={(e) => setChaosTarget(e.target.value as ServiceId)}
                  className="w-full rounded-md border border-white/10 bg-zinc-900 px-2.5 py-1.5 text-xs text-zinc-100 focus:border-white/30 focus:outline-none"
                >
                  {SERVICE_IDS.map((id) => (
                    <option key={id} value={id}>
                      {simState.services[id].name}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="mb-1 block text-[10px] font-medium uppercase tracking-wider text-zinc-500">
                  Synthetic Fault Mode
                </label>
                <select
                  value={chaosFault}
                  onChange={(e) => setChaosFault(e.target.value as FaultType)}
                  className="w-full rounded-md border border-white/10 bg-zinc-900 px-2.5 py-1.5 text-xs text-zinc-100 focus:border-white/30 focus:outline-none"
                >
                  {FAULT_OPTIONS.map((f) => (
                    <option key={f.value} value={f.value}>
                      {f.label}
                    </option>
                  ))}
                </select>
              </div>

              <div className="flex items-center justify-between gap-2 pt-0.5">
                <div className="flex gap-1">
                  {(["high", "critical"] as const).map((sev) => (
                    <button
                      key={sev}
                      type="button"
                      onClick={() => setChaosSeverity(sev)}
                      className={`rounded-md px-2 py-1 text-[10px] font-semibold uppercase tracking-wide transition ${
                        chaosSeverity === sev
                          ? "bg-rose-500/20 text-rose-300 border border-rose-500/35"
                          : "bg-zinc-900 text-zinc-500 border border-white/[0.06]"
                      }`}
                    >
                      {sev}
                    </button>
                  ))}
                </div>
                <label className="flex items-center gap-1.5 text-[11px] text-zinc-300 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={includeDecoy}
                    onChange={(e) => setIncludeDecoy(e.target.checked)}
                    className="rounded border-zinc-600 bg-zinc-900 accent-white"
                  />
                  Decoy deploy
                </label>
              </div>

              <button
                type="button"
                onClick={handleLaunchCustom}
                className="flex w-full items-center justify-center gap-1.5 rounded-md bg-white py-2 text-xs font-semibold text-zinc-950 hover:bg-zinc-200 transition"
              >
                Inject Fault &amp; Launch
                <ArrowRight className="h-3.5 w-3.5" />
              </button>
            </div>
          )}
        </div>

        {/* Subtle Synthetic Data Footnote */}
        <div className="mt-auto pt-3">
          <div className="rounded-lg border border-white/[0.05] bg-zinc-950/70 px-3 py-2 text-[10px] leading-relaxed text-zinc-500">
            <span className="font-medium text-zinc-400">Synthetic Sandbox:</span>{" "}
            All metrics, logs, and deployments belong to the fictional ShopNova
            simulator. Zero real or internal data.
          </div>
        </div>
      </div>
    </aside>
  );
}
