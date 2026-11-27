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
  const errBreach = (latest?.errorRatePct ?? 0) >= 2.0;
  const latBreach = (latest?.latencyMs ?? 0) >= 400;

  const errColor = errBreach ? "#f43f5e" : "#10b981";
  const latColor = latBreach ? "#f59e0b" : "#10b981";

  return (
    <div className="rounded-xl border border-white/[0.08] bg-[#111114] p-4">
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <Activity className="h-3.5 w-3.5 text-zinc-400" />
          <h2 className="text-xs font-semibold tracking-wide text-zinc-100">
            Live Environment Telemetry
          </h2>
        </div>

        {latest && (
          <div className="flex items-center gap-1.5 font-mono text-[10px] tabular-nums">
            <span
              className={`rounded-md border px-2 py-0.5 ${
                errBreach
                  ? "border-rose-500/35 bg-rose-500/10 text-rose-300"
                  : "border-emerald-500/30 bg-emerald-500/10 text-emerald-300"
              }`}
            >
              Err {latest.errorRatePct}%
            </span>
            <span
              className={`rounded-md border px-2 py-0.5 ${
                latBreach
                  ? "border-amber-500/35 bg-amber-500/10 text-amber-300"
                  : "border-emerald-500/30 bg-emerald-500/10 text-emerald-300"
              }`}
            >
              P95 {latest.latencyMs}ms
            </span>
            <span
              className={`rounded-md border px-2 py-0.5 font-semibold ${
                resolved
                  ? "border-emerald-500/30 bg-emerald-500/10 text-emerald-300"
                  : "border-rose-500/35 bg-rose-500/10 text-rose-300"
              }`}
            >
              {resolved ? "SLA PASS" : "SLA BREACH"}
            </span>
          </div>
        )}
      </div>

      <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
        {/* Error Rate Chart */}
        <div className="rounded-lg border border-white/[0.06] bg-zinc-950/70 p-3">
          <div className="mb-2 flex items-center justify-between text-[11px]">
            <span className="font-medium text-zinc-300">Error Rate (%)</span>
            <span className="font-mono text-[10px] text-zinc-500">
              SLA &lt; 2.0%
            </span>
          </div>
          <div className="h-36 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart
                data={history}
                margin={{ top: 6, right: 6, left: -24, bottom: 0 }}
              >
                <defs>
                  <linearGradient id="bbErrGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor={errColor} stopOpacity={0.32} />
                    <stop offset="95%" stopColor={errColor} stopOpacity={0.01} />
                  </linearGradient>
                </defs>
                <CartesianGrid
                  strokeDasharray="3 3"
                  stroke="rgba(255,255,255,0.05)"
                  vertical={false}
                />
                <XAxis
                  dataKey="label"
                  tick={{ fill: "#71717a", fontSize: 10 }}
                  axisLine={{ stroke: "rgba(255,255,255,0.08)" }}
                  tickLine={false}
                />
                <YAxis
                  domain={[0, (dataMax: number) => Math.max(5, Math.ceil(dataMax * 1.15))]}
                  tick={{ fill: "#71717a", fontSize: 10 }}
                  axisLine={false}
                  tickLine={false}
                />
                <Tooltip
                  contentStyle={{
                    backgroundColor: "#111114",
                    borderColor: "rgba(255,255,255,0.12)",
                    borderRadius: "8px",
                    fontSize: "11px",
                    color: "#fafafa",
                  }}
                />
                <ReferenceLine
                  y={2}
                  stroke="#10b981"
                  strokeDasharray="4 4"
                  strokeOpacity={0.65}
                  strokeWidth={1.1}
                />
                <Area
                  type="monotone"
                  dataKey="errorRatePct"
                  name="Error Rate %"
                  stroke={errColor}
                  strokeWidth={1.8}
                  fill="url(#bbErrGrad)"
                  isAnimationActive={false}
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* P95 Latency Chart */}
        <div className="rounded-lg border border-white/[0.06] bg-zinc-950/70 p-3">
          <div className="mb-2 flex items-center justify-between text-[11px]">
            <span className="font-medium text-zinc-300">P95 Latency (ms)</span>
            <span className="font-mono text-[10px] text-zinc-500">
              SLA &lt; 400ms
            </span>
          </div>
          <div className="h-36 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart
                data={history}
                margin={{ top: 6, right: 6, left: -12, bottom: 0 }}
              >
                <defs>
                  <linearGradient id="bbLatGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor={latColor} stopOpacity={0.32} />
                    <stop offset="95%" stopColor={latColor} stopOpacity={0.01} />
                  </linearGradient>
                </defs>
                <CartesianGrid
                  strokeDasharray="3 3"
                  stroke="rgba(255,255,255,0.05)"
                  vertical={false}
                />
                <XAxis
                  dataKey="label"
                  tick={{ fill: "#71717a", fontSize: 10 }}
                  axisLine={{ stroke: "rgba(255,255,255,0.08)" }}
                  tickLine={false}
                />
                <YAxis
                  domain={[0, (dataMax: number) => Math.max(600, Math.ceil(dataMax * 1.15))]}
                  tick={{ fill: "#71717a", fontSize: 10 }}
                  axisLine={false}
                  tickLine={false}
                />
                <Tooltip
                  contentStyle={{
                    backgroundColor: "#111114",
                    borderColor: "rgba(255,255,255,0.12)",
                    borderRadius: "8px",
                    fontSize: "11px",
                    color: "#fafafa",
                  }}
                />
                <ReferenceLine
                  y={400}
                  stroke="#10b981"
                  strokeDasharray="4 4"
                  strokeOpacity={0.65}
                  strokeWidth={1.1}
                />
                <Area
                  type="monotone"
                  dataKey="latencyMs"
                  name="P95 Latency ms"
                  stroke={latColor}
                  strokeWidth={1.8}
                  fill="url(#bbLatGrad)"
                  isAnimationActive={false}
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {/* Milestone Strip */}
      <div className="mt-2.5 flex flex-wrap gap-1.5">
        {history
          .filter((pt) => Boolean(pt.eventTag))
          .map((pt, i) => (
            <span
              key={`${pt.tick}-${i}`}
              className="rounded-md border border-white/[0.06] bg-zinc-950 px-2 py-0.5 font-mono text-[10px] text-zinc-400"
            >
              <span className="text-zinc-200">{pt.label}</span> · {pt.eventTag}
            </span>
          ))}
      </div>
    </div>
  );
}
