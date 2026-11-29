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
  { value: "db_lock", label: "Database Table Lock Contention" },
  { value: "cache_stampede", label: "Redis Cache Stampede (TTL=0)" },
  { value: "memory_leak", label: "Unbounded Heap Memory Leak" },
  { value: "third_party_storm", label: "3rd-Party Payment Retry Storm" },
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
      <div className="flex flex-1 flex-col rounded-xl border border-slate-700/80 bg-[#161c2a] p-4 shadow-md">
        <div className="mb-3.5 flex items-start justify-between gap-2">
          <div>
            <h2 className="text-sm font-bold text-white">
              Step 1 · Pick a Simulated Outage
            </h2>
            <p className="mt-1 text-xs leading-relaxed text-slate-300">
              Click any scenario below to trigger a live fake outage and watch
              the AI team solve it.
            </p>
          </div>
          <span className="shrink-0 whitespace-nowrap rounded-md border border-slate-600 bg-slate-800 px-2 py-0.5 font-mono text-[11px] font-semibold text-slate-200">
            4 demos
          </span>
        </div>

        <div className="space-y-2.5">
          {SCENARIO_LIST.map((sc, idx) => {
            const isSelected = simState.scenarioId === sc.id;
            const isSev1 = sc.badge.startsWith("SEV-1");

            return (
              <button
                key={sc.id}
                type="button"
                disabled={isBusy}
                onClick={() => onLaunchScenario(sc.id)}
                className={`group relative w-full overflow-hidden rounded-xl border p-3.5 text-left transition ${
                  isSelected
                    ? "border-sky-400 bg-slate-800/95 shadow-md shadow-sky-500/10"
                    : "border-slate-700/80 bg-[#1c2333] hover:border-slate-400 hover:bg-slate-800"
                } disabled:cursor-not-allowed disabled:opacity-55`}
              >
                {/* Left severity accent rail */}
                <span
                  className={`absolute inset-y-0 left-0 w-1 ${
                    isSelected
                      ? "bg-sky-400"
                      : isSev1
                        ? "bg-rose-500"
                        : "bg-amber-400"
                  }`}
                />

                <div className="pl-1.5">
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <span className="text-[13px] font-bold text-white">
                          {sc.title}
                        </span>
                        {idx === 0 && (
                          <span className="rounded bg-sky-400/20 px-1.5 py-0.5 text-[10px] font-bold uppercase tracking-wide text-sky-200 border border-sky-400/30">
                            Start Here
                          </span>
                        )}
                      </div>
                      <div className="mt-0.5 text-xs font-medium text-sky-300">
                        {sc.subtitle}
                      </div>
                    </div>
                    <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg border border-slate-600 bg-slate-900 text-white group-hover:border-white group-hover:bg-white group-hover:text-slate-950 transition">
                      <Play className="h-3 w-3 fill-current" />
                    </div>
                  </div>

                  <p className="mt-2 text-xs leading-relaxed text-slate-300">
                    {sc.symptomSummary}
                  </p>

                  <div className="mt-2.5 flex items-center justify-between border-t border-slate-700/70 pt-2 font-mono text-[11px]">
                    <span
                      className={
                        isSev1
                          ? "font-semibold text-rose-300"
                          : "font-semibold text-amber-300"
                      }
                    >
                      {sc.badge}
                    </span>
                    <span className="font-semibold tabular-nums text-slate-200">
                      -${sc.revenueLossPerSec}/sec
                    </span>
                  </div>
                </div>
              </button>
            );
          })}
        </div>

        {/* Custom Chaos Injector */}
        <div className="mt-3.5 border-t border-slate-700/70 pt-3.5">
          <button
            type="button"
            disabled={isBusy}
            onClick={() => setShowChaos((prev) => !prev)}
            className="flex w-full items-center justify-between rounded-lg border border-slate-600 bg-slate-800/90 px-3.5 py-2.5 text-xs font-semibold text-white hover:border-amber-400/70 hover:bg-slate-800 transition disabled:opacity-50"
          >
            <span className="flex items-center gap-2">
              <Sliders className="h-4 w-4 text-amber-300" />
              Build Your Own Custom Outage
            </span>
            {showChaos ? (
              <ChevronUp className="h-4 w-4 text-slate-300" />
            ) : (
              <ChevronDown className="h-4 w-4 text-slate-300" />
            )}
          </button>

          {showChaos && (
            <div className="mt-2.5 space-y-3 rounded-xl border border-slate-600 bg-[#121723] p-3.5 text-xs">
              <div>
                <label className="mb-1 block text-[11px] font-semibold uppercase tracking-wider text-slate-300">
                  Target Service
                </label>
                <select
                  value={chaosTarget}
                  onChange={(e) => setChaosTarget(e.target.value as ServiceId)}
                  className="w-full rounded-lg border border-slate-600 bg-slate-900 px-3 py-2 text-xs font-medium text-white focus:border-sky-400 focus:outline-none"
                >
                  {SERVICE_IDS.map((id) => (
                    <option key={id} value={id}>
                      {simState.services[id].name}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="mb-1 block text-[11px] font-semibold uppercase tracking-wider text-slate-300">
                  Simulated Fault Type
                </label>
                <select
                  value={chaosFault}
                  onChange={(e) => setChaosFault(e.target.value as FaultType)}
                  className="w-full rounded-lg border border-slate-600 bg-slate-900 px-3 py-2 text-xs font-medium text-white focus:border-sky-400 focus:outline-none"
                >
                  {FAULT_OPTIONS.map((f) => (
                    <option key={f.value} value={f.value}>
                      {f.label}
                    </option>
                  ))}
                </select>
              </div>

              <div className="flex items-center justify-between gap-2 pt-0.5">
                <div className="flex gap-1.5">
                  {(["high", "critical"] as const).map((sev) => (
                    <button
                      key={sev}
                      type="button"
                      onClick={() => setChaosSeverity(sev)}
                      className={`rounded-md px-2.5 py-1 text-[11px] font-bold uppercase tracking-wide transition ${
                        chaosSeverity === sev
                          ? "bg-rose-500/25 text-rose-200 border border-rose-400/50"
                          : "bg-slate-800 text-slate-300 border border-slate-700"
                      }`}
                    >
                      {sev}
                    </button>
                  ))}
                </div>
                <label className="flex items-center gap-2 text-xs font-medium text-slate-200 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={includeDecoy}
                    onChange={(e) => setIncludeDecoy(e.target.checked)}
                    className="h-3.5 w-3.5 rounded border-slate-500 bg-slate-900 accent-sky-400"
                  />
                  Include Decoy
                </label>
              </div>

              <button
                type="button"
                onClick={handleLaunchCustom}
                className="flex w-full items-center justify-center gap-1.5 rounded-lg bg-sky-400 py-2 text-xs font-bold text-slate-950 hover:bg-sky-300 transition"
              >
                Trigger Custom Outage
                <ArrowRight className="h-3.5 w-3.5" />
              </button>
            </div>
          )}
        </div>

        <div className="mt-auto pt-3.5">
          <div className="rounded-lg border border-slate-700/80 bg-[#121723] px-3 py-2.5 text-xs leading-relaxed text-slate-300">
            <strong className="text-white">100% Safe Synthetic Sandbox:</strong>{" "}
            ShopNova is a fictional online store. No real customer or company
            data is ever used.
          </div>
        </div>
      </div>
    </aside>
  );
}
