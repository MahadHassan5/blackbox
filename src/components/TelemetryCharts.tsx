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

  const errColor = errBreach ? "#fb7185" : "#34d399";
  const latColor = latBreach ? "#fbbf24" : "#34d399";

  return (
    <div className="rounded-xl border border-slate-700/80 bg-[#161c2a] p-4 shadow-md">
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <Activity className="h-4 w-4 text-sky-400" />
          <div>
            <h2 className="text-sm font-bold text-white">
              Live Store Health Charts
            </h2>
            <p className="text-xs text-slate-300">
              Real numbers that spike on outage and drop only when the right fix
              runs
            </p>
          </div>
        </div>

        {latest && (
          <div className="flex items-center gap-1.5 font-mono text-xs tabular-nums">
            <span
              className={`rounded-md border px-2 py-0.5 font-semibold ${
                errBreach
                  ? "border-rose-400/50 bg-rose-500/20 text-rose-200"
                  : "border-emerald-400/40 bg-emerald-500/15 text-emerald-200"
              }`}
            >
              Errors {latest.errorRatePct}%
            </span>
            <span
              className={`rounded-md border px-2 py-0.5 font-semibold ${
                latBreach
                  ? "border-amber-400/50 bg-amber-500/20 text-amber-200"
                  : "border-emerald-400/40 bg-emerald-500/15 text-emerald-200"
              }`}
            >
              Speed {latest.latencyMs}ms
            </span>
            <span
              className={`rounded-md border px-2 py-0.5 font-bold ${
                resolved
                  ? "border-emerald-400/50 bg-emerald-500/20 text-emerald-100"
                  : "border-rose-400/50 bg-rose-500/20 text-rose-100"
              }`}
            >
              {resolved ? "HEALTHY" : "OUTAGE"}
            </span>
          </div>
        )}
      </div>

      <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
        {/* Error Rate Chart */}
        <div className="rounded-xl border border-slate-700/80 bg-[#111622] p-3">
          <div className="mb-2 flex items-center justify-between gap-2 text-xs">
            <span className="font-semibold text-white whitespace-nowrap">Failed Orders (%)</span>
            <span className="shrink-0 whitespace-nowrap font-mono text-[11px] font-semibold text-emerald-300">
              Goal &lt; 2%
            </span>
          </div>
          <div className="h-36 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart
                data={history}
                margin={{ top: 6, right: 6, left: -20, bottom: 0 }}
              >
                <defs>
                  <linearGradient id="bbErrGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor={errColor} stopOpacity={0.35} />
                    <stop offset="95%" stopColor={errColor} stopOpacity={0.03} />
                  </linearGradient>
                </defs>
                <CartesianGrid
                  strokeDasharray="3 3"
                  stroke="rgba(148,163,184,0.14)"
                  vertical={false}
                />
                <XAxis
                  dataKey="label"
                  tick={{ fill: "#cbd5e1", fontSize: 11 }}
                  axisLine={{ stroke: "rgba(148,163,184,0.25)" }}
                  tickLine={false}
                />
                <YAxis
                  domain={[0, (dataMax: number) => Math.max(5, Math.ceil(dataMax * 1.15))]}
                  tick={{ fill: "#cbd5e1", fontSize: 11 }}
                  axisLine={false}
                  tickLine={false}
                />
                <Tooltip
                  contentStyle={{
                    backgroundColor: "#161c2a",
                    borderColor: "#475569",
                    borderRadius: "8px",
                    fontSize: "12px",
                    color: "#f8fafc",
                  }}
                />
                <ReferenceLine
                  y={2}
                  stroke="#34d399"
                  strokeDasharray="4 4"
                  strokeOpacity={0.85}
                  strokeWidth={1.3}
                />
                <Area
                  type="monotone"
                  dataKey="errorRatePct"
                  name="Error Rate %"
                  stroke={errColor}
                  strokeWidth={2.2}
                  fill="url(#bbErrGrad)"
                  isAnimationActive={false}
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* P95 Latency Chart */}
        <div className="rounded-xl border border-slate-700/80 bg-[#111622] p-3">
          <div className="mb-2 flex items-center justify-between gap-2 text-xs">
            <span className="font-semibold text-white whitespace-nowrap">Page Speed (ms)</span>
            <span className="shrink-0 whitespace-nowrap font-mono text-[11px] font-semibold text-emerald-300">
              Goal &lt; 400ms
            </span>
          </div>
          <div className="h-36 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart
                data={history}
                margin={{ top: 6, right: 6, left: -10, bottom: 0 }}
              >
                <defs>
                  <linearGradient id="bbLatGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor={latColor} stopOpacity={0.35} />
                    <stop offset="95%" stopColor={latColor} stopOpacity={0.03} />
                  </linearGradient>
                </defs>
                <CartesianGrid
                  strokeDasharray="3 3"
                  stroke="rgba(148,163,184,0.14)"
                  vertical={false}
                />
                <XAxis
                  dataKey="label"
                  tick={{ fill: "#cbd5e1", fontSize: 11 }}
                  axisLine={{ stroke: "rgba(148,163,184,0.25)" }}
                  tickLine={false}
                />
                <YAxis
                  domain={[0, (dataMax: number) => Math.max(600, Math.ceil(dataMax * 1.15))]}
                  tick={{ fill: "#cbd5e1", fontSize: 11 }}
                  axisLine={false}
                  tickLine={false}
                />
                <Tooltip
                  contentStyle={{
                    backgroundColor: "#161c2a",
                    borderColor: "#475569",
                    borderRadius: "8px",
                    fontSize: "12px",
                    color: "#f8fafc",
                  }}
                />
                <ReferenceLine
                  y={400}
                  stroke="#34d399"
                  strokeDasharray="4 4"
                  strokeOpacity={0.85}
                  strokeWidth={1.3}
                />
                <Area
                  type="monotone"
                  dataKey="latencyMs"
                  name="Response Time ms"
                  stroke={latColor}
                  strokeWidth={2.2}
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
              className="rounded-md border border-slate-600/80 bg-[#111622] px-2.5 py-1 font-mono text-[11px] font-medium text-slate-200"
            >
              <span className="font-bold text-sky-300">{pt.label}</span> · {pt.eventTag}
            </span>
          ))}
      </div>
    </div>
  );
}
