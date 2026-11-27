"use client";

import { Activity } from "lucide-react";
import {
  Area,
  AreaChart,
  CartesianGrid,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import type { TelemetryPoint } from "@/lib/types";

interface TelemetryChartsProps {
  history: TelemetryPoint[];
  resolved: boolean;
}

export function TelemetryCharts({ history, resolved }: TelemetryChartsProps) {
  const latest = history[history.length - 1];

  return (
    <div className="rounded-2xl border border-slate-800/90 bg-[#0d1322]/90 p-4 shadow-xl">
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <Activity className="h-4 w-4 text-cyan-400" />
          <h2 className="text-xs font-bold uppercase tracking-wider text-slate-200">
            Live Environment Telemetry
          </h2>
        </div>
        {latest && (
          <div className="flex items-center gap-2 font-mono text-[11px]">
            <span
              className={`rounded px-2 py-0.5 border ${
                latest.errorRatePct >= 2
                  ? "border-rose-500/40 bg-rose-500/15 text-rose-300"
                  : "border-emerald-500/40 bg-emerald-500/15 text-emerald-300"
              }`}
            >
              Err: {latest.errorRatePct}%
            </span>
            <span
              className={`rounded px-2 py-0.5 border ${
                latest.latencyMs >= 400
                  ? "border-amber-500/40 bg-amber-500/15 text-amber-300"
                  : "border-emerald-500/40 bg-emerald-500/15 text-emerald-300"
              }`}
            >
              P95: {latest.latencyMs}ms
            </span>
            <span className="hidden sm:inline rounded border border-slate-700 bg-slate-900 px-2 py-0.5 text-slate-300">
              {resolved ? "SLA PASS" : "SLA BREACH"}
            </span>
          </div>
        )}
      </div>

      <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
        {/* Error Rate Chart */}
        <div className="rounded-xl border border-slate-800/80 bg-slate-950/60 p-3">
          <div className="mb-1.5 flex items-center justify-between text-[11px]">
            <span className="font-semibold text-slate-300">Error Rate (%)</span>
            <span className="font-mono text-[10px] text-emerald-400">
              SLA &lt; 2.0%
            </span>
          </div>
          <div className="h-36 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={history} margin={{ top: 6, right: 6, left: -24, bottom: 0 }}>
                <defs>
                  <linearGradient id="errGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#f43f5e" stopOpacity={0.45} />
                    <stop offset="95%" stopColor="#f43f5e" stopOpacity={0.02} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" />
                <XAxis
                  dataKey="label"
                  tick={{ fill: "#94a3b8", fontSize: 10 }}
                  axisLine={{ stroke: "#334155" }}
                  tickLine={false}
                />
                <YAxis
                  tick={{ fill: "#94a3b8", fontSize: 10 }}
                  axisLine={{ stroke: "#334155" }}
                  tickLine={false}
                />
                <Tooltip
                  contentStyle={{
                    backgroundColor: "#0f172a",
                    borderColor: "#334155",
                    borderRadius: "10px",
                    fontSize: "11px",
                    color: "#f1f5f9",
                  }}
                />
                <ReferenceLine
                  y={2}
                  stroke="#10b981"
                  strokeDasharray="4 4"
                  strokeWidth={1.2}
                />
                <Area
                  type="monotone"
                  dataKey="errorRatePct"
                  name="Error Rate %"
                  stroke="#f43f5e"
                  strokeWidth={2}
                  fill="url(#errGrad)"
                  isAnimationActive={false}
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* P95 Latency Chart */}
        <div className="rounded-xl border border-slate-800/80 bg-slate-950/60 p-3">
          <div className="mb-1.5 flex items-center justify-between text-[11px]">
            <span className="font-semibold text-slate-300">P95 Latency (ms)</span>
            <span className="font-mono text-[10px] text-emerald-400">
              SLA &lt; 400ms
            </span>
          </div>
          <div className="h-36 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={history} margin={{ top: 6, right: 6, left: -12, bottom: 0 }}>
                <defs>
                  <linearGradient id="latGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#f59e0b" stopOpacity={0.45} />
                    <stop offset="95%" stopColor="#f59e0b" stopOpacity={0.02} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" />
                <XAxis
                  dataKey="label"
                  tick={{ fill: "#94a3b8", fontSize: 10 }}
                  axisLine={{ stroke: "#334155" }}
                  tickLine={false}
                />
                <YAxis
                  tick={{ fill: "#94a3b8", fontSize: 10 }}
                  axisLine={{ stroke: "#334155" }}
                  tickLine={false}
                />
                <Tooltip
                  contentStyle={{
                    backgroundColor: "#0f172a",
                    borderColor: "#334155",
                    borderRadius: "10px",
                    fontSize: "11px",
                    color: "#f1f5f9",
                  }}
                />
                <ReferenceLine
                  y={400}
                  stroke="#10b981"
                  strokeDasharray="4 4"
                  strokeWidth={1.2}
                />
                <Area
                  type="monotone"
                  dataKey="latencyMs"
                  name="P95 Latency ms"
                  stroke="#f59e0b"
                  strokeWidth={2}
                  fill="url(#latGrad)"
                  isAnimationActive={false}
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {/* Event Milestone Pills */}
      <div className="mt-2.5 flex flex-wrap gap-1.5">
        {history
          .filter((pt) => Boolean(pt.eventTag))
          .map((pt, i) => (
            <span
              key={`${pt.tick}-${i}`}
              className="rounded-md border border-slate-800 bg-slate-900/90 px-2 py-0.5 font-mono text-[10px] text-slate-300"
            >
              <span className="text-cyan-400">{pt.label}</span> · {pt.eventTag}
            </span>
          ))}
      </div>
    </div>
  );
}
