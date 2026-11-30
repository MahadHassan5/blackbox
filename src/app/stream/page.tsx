"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import {
  Activity,
  AlertTriangle,
  ArrowRight,
  CheckCircle2,
  Cpu,
  Database,
  Flame,
  Layers,
  Pause,
  Play,
  Radio,
  Server,
  ShieldAlert,
  Sparkles,
  Terminal,
  Zap,
} from "lucide-react";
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
import {
  SCENARIO_LIST,
  SERVICE_IDS,
  createHealthyBaselineState,
  createScenarioState,
} from "@/lib/simulation/scenarios";
import type { ServiceId, SimulationState } from "@/lib/types";

interface StreamPacket {
  id: string;
  seq: number;
  time: string;
  service: ServiceId;
  kind: "HTTP" | "LOG" | "DB_METRIC" | "CACHE" | "DEPLOY";
  level: "INFO" | "WARN" | "ERROR" | "FATAL";
  message: string;
  latencyMs: number;
  statusCode: number;
  processedStatus: "NORMAL" | "ANOMALY" | "EVIDENCE_QUEUED";
}

interface ChartTick {
  time: string;
  errorPct: number;
  latencyMs: number;
  rps: number;
}

function formatClock(d: Date) {
  return d.toLocaleTimeString("en-US", {
    hour12: false,
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
  });
}

function jitter(base: number, pct = 0.08, deterministic = false) {
  if (deterministic) return Number(base.toFixed(1));
  const delta = base * pct * (Math.random() * 2 - 1);
  return Math.max(0, Number((base + delta).toFixed(1)));
}

function generateLivePacket(
  state: SimulationState,
  seq: number,
  fixedTime?: string
): StreamPacket {
  const deterministic = Boolean(fixedTime);
  const now = fixedTime ?? formatClock(new Date());
  const uid = fixedTime ? `init-${seq}` : `pkt-${seq}-${Date.now()}`;
  const isOutage = state.scenario.id !== "healthy-baseline" && state.scenario.id !== "nominal";

  // Pull real logs from the simulation state when an outage is active, or realistic traffic when healthy
  if (isOutage && state.logs.length > 0 && seq % 2 === 0) {
    const log = state.logs[seq % state.logs.length];
    const svc = state.services[log.service];
    const isErr = log.level === "ERROR" || log.level === "FATAL";
    return {
      id: uid,
      seq,
      time: now,
      service: log.service,
      kind: "LOG",
      level: log.level,
      message: log.message,
      latencyMs: Math.round(jitter(svc.metrics.latencyMs, 0.12, deterministic)),
      statusCode: isErr ? 504 : log.level === "WARN" ? 429 : 200,
      processedStatus: isErr ? "EVIDENCE_QUEUED" : log.level === "WARN" ? "ANOMALY" : "NORMAL",
    };
  }

  // Emit subsystem telemetry packets (DB locks / Cache stats / Deploy events)
  if (isOutage && seq % 5 === 1 && state.dbLocks.length > 0) {
    const lock = state.dbLocks[0];
    return {
      id: uid,
      seq,
      time: now,
      service: "postgres-primary",
      kind: "DB_METRIC",
      level: "FATAL",
      message: `LOCK ${lock.lockMode} on "${lock.table}" · ${lock.waitingQueries} queries blocked (${lock.durationSec}s)`,
      latencyMs: Math.round(
        jitter(state.services["postgres-primary"].metrics.latencyMs, 0.1, deterministic)
      ),
      statusCode: 503,
      processedStatus: "EVIDENCE_QUEUED",
    };
  }

  if (isOutage && seq % 5 === 3 && state.cacheStats.hitRatePct < 60) {
    return {
      id: uid,
      seq,
      time: now,
      service: "redis-cache",
      kind: "CACHE",
      level: "ERROR",
      message: `Cache hit rate collapsed to ${state.cacheStats.hitRatePct}% · ${state.cacheStats.evictionsPerSec}/s evictions (TTL=${state.cacheStats.defaultTtlSec}s)`,
      latencyMs: Math.round(
        jitter(state.services["redis-cache"].metrics.latencyMs, 0.15, deterministic)
      ),
      statusCode: 500,
      processedStatus: "EVIDENCE_QUEUED",
    };
  }

  // Standard service traffic / telemetry heartbeat
  const svcId = SERVICE_IDS[seq % SERVICE_IDS.length];
  const svc = state.services[svcId];
  const isFailing = svc.metrics.status !== "healthy";
  const lat = Math.round(jitter(svc.metrics.latencyMs, 0.1, deterministic));

  const healthyMessages: Record<ServiceId, string> = {
    "api-gateway": `GET /api/v2/catalog 200 OK · ${svc.metrics.rps} req/s edge routing`,
    "checkout-service": `POST /api/v2/checkout 200 OK · order confirmed in ${lat}ms`,
    "payment-worker": `POST /webhooks/stripe-auth 200 OK · card authorized`,
    "inventory-service": `GET /api/v2/stock/sku-4821 200 OK · pool healthy`,
    "postgres-primary": `SELECT orders_idx · DB pool ${svc.metrics.dbPoolPct}% · 0 locks`,
    "redis-cache": `MGET product:hot:* · hit rate ${svc.metrics.cacheHitPct}%`,
  };

  const failingMessages: Record<ServiceId, string> = {
    "api-gateway": `POST /api/v2/checkout 504 Gateway Timeout · error rate ${svc.metrics.errorRatePct}%`,
    "checkout-service": `Checkout pipeline stalled (${lat}ms) · upstream timeout spike`,
    "payment-worker": `Payment authorization backlog · error rate ${svc.metrics.errorRatePct}%`,
    "inventory-service": `Inventory container pressure · memory ${svc.metrics.memoryPct}%`,
    "postgres-primary": `Connection pool saturated (${svc.metrics.dbPoolPct}%) · query queue backing up`,
    "redis-cache": `Cache miss storm · hit rate dropped to ${svc.metrics.cacheHitPct}%`,
  };

  return {
    id: uid,
    seq,
    time: now,
    service: svcId,
    kind: svcId === "postgres-primary" ? "DB_METRIC" : svcId === "redis-cache" ? "CACHE" : "HTTP",
    level:
      svc.metrics.status === "critical"
        ? "ERROR"
        : svc.metrics.status === "degraded"
          ? "WARN"
          : "INFO",
    message: isFailing ? failingMessages[svcId] : healthyMessages[svcId],
    latencyMs: lat,
    statusCode:
      svc.metrics.status === "critical"
        ? 504
        : svc.metrics.status === "degraded"
          ? 503
          : 200,
    processedStatus:
      svc.metrics.status === "critical"
        ? "EVIDENCE_QUEUED"
        : svc.metrics.status === "degraded"
          ? "ANOMALY"
          : "NORMAL",
  };
}

export default function LiveDataStreamPage() {
  const [selectedId, setSelectedId] = useState<string>("nominal");
  const [streaming, setStreaming] = useState(true);
  const [seq, setSeq] = useState(8);
  const [activeStage, setActiveStage] = useState<number>(1);

  const simState = useMemo<SimulationState>(() => {
    if (selectedId === "nominal") return createHealthyBaselineState();
    return createScenarioState(selectedId);
  }, [selectedId]);

  const isOutage = selectedId !== "nominal";

  const [packets, setPackets] = useState<StreamPacket[]>(() => {
    const initial = createHealthyBaselineState();
    return [6, 5, 4, 3, 2, 1].map((n) =>
      generateLivePacket(initial, n, `T-${7 - n}s`)
    );
  });

  const [chartTicks, setChartTicks] = useState<ChartTick[]>(() => {
    return [5, 4, 3, 2, 1, 0].map((offset) => ({
      time: offset === 0 ? "Now" : `T-${offset * 2}s`,
      errorPct: Number((0.2 + (offset % 2) * 0.1).toFixed(1)),
      latencyMs: 118 + (offset % 3) * 8,
      rps: 1440 + (offset % 3) * 18,
    }));
  });

  // Switch data source cleanly when user selects a different scenario or healthy baseline
  const handleSelectSource = (nextId: string) => {
    setSelectedId(nextId);
    const nextState =
      nextId === "nominal"
        ? createHealthyBaselineState()
        : createScenarioState(nextId);

    const burst: StreamPacket[] = [3, 2, 1].map((offset) =>
      generateLivePacket(nextState, seq + offset)
    );
    setSeq((s) => s + 4);
    setPackets((prev) => [...burst, ...prev].slice(0, 24));

    const maxErr = Math.max(
      ...SERVICE_IDS.map((id) => nextState.services[id].metrics.errorRatePct)
    );
    const maxLat = Math.max(
      ...SERVICE_IDS.map((id) => nextState.services[id].metrics.latencyMs)
    );
    setChartTicks((prev) =>
      [
        ...prev,
        {
          time: formatClock(new Date()),
          errorPct: Number(maxErr.toFixed(1)),
          latencyMs: Math.round(maxLat),
          rps: nextState.services["api-gateway"].metrics.rps,
        },
      ].slice(-14)
    );
  };

  // Continuous live simulation ticker (100% deterministic client stream — $0 LLM spend)
  useEffect(() => {
    if (!streaming) return;
    const timer = setInterval(() => {
      setSeq((currentSeq) => {
        const nextSeq = currentSeq + 1;
        const pkt = generateLivePacket(simState, nextSeq);
        setPackets((prev) => [pkt, ...prev].slice(0, 24));
        return nextSeq;
      });

      setActiveStage((s) => (s % 4) + 1);

      const maxErr = Math.max(
        ...SERVICE_IDS.map((id) => simState.services[id].metrics.errorRatePct)
      );
      const maxLat = Math.max(
        ...SERVICE_IDS.map((id) => simState.services[id].metrics.latencyMs)
      );
      const rps = Math.round(
        jitter(simState.services["api-gateway"].metrics.rps, 0.04)
      );

      setChartTicks((prev) =>
        [
          ...prev,
          {
            time: formatClock(new Date()),
            errorPct: jitter(maxErr, maxErr > 2 ? 0.06 : 0.15),
            latencyMs: Math.round(jitter(maxLat, 0.06)),
            rps,
          },
        ].slice(-14)
      );
    }, 1200);

    return () => clearInterval(timer);
  }, [streaming, simState]);

  const latestTick = chartTicks[chartTicks.length - 1];
  const unhealthyServices = SERVICE_IDS.filter(
    (id) => simState.services[id].metrics.status !== "healthy"
  );
  const queuedEvidencePackets = packets.filter(
    (p) => p.processedStatus === "EVIDENCE_QUEUED"
  );

  // Live SLA rule evaluations shown in Stage 2 (Processing Engine)
  const slaChecks = [
    {
      name: "Checkout Error Rate",
      current: `${simState.services["checkout-service"].metrics.errorRatePct}%`,
      rule: "< 2.0%",
      breached: simState.services["checkout-service"].metrics.errorRatePct >= 2,
    },
    {
      name: "Gateway P95 Speed",
      current: `${simState.services["api-gateway"].metrics.latencyMs}ms`,
      rule: "< 400ms",
      breached: simState.services["api-gateway"].metrics.latencyMs >= 400,
    },
    {
      name: "PostgreSQL Active Locks",
      current: `${simState.dbLocks.length} lock${simState.dbLocks.length === 1 ? "" : "s"}`,
      rule: "0 locks",
      breached: simState.dbLocks.length > 0,
    },
    {
      name: "PostgreSQL Pool Usage",
      current: `${simState.services["postgres-primary"].metrics.dbPoolPct}%`,
      rule: "< 80%",
      breached: simState.services["postgres-primary"].metrics.dbPoolPct >= 80,
    },
    {
      name: "Redis Cache Hit Rate",
      current: `${simState.cacheStats.hitRatePct}%`,
      rule: "> 80%",
      breached: simState.cacheStats.hitRatePct < 80,
    },
    {
      name: "Inventory Memory",
      current: `${simState.services["inventory-service"].metrics.memoryPct}%`,
      rule: "< 80%",
      breached: simState.services["inventory-service"].metrics.memoryPct >= 80,
    },
  ];

  const breachedCount = slaChecks.filter((c) => c.breached).length;

  // Structured payload that BLACKBOX's AI agents actually receive after processing
  const processedPayload = {
    source: "shopnova-telemetry-collector",
    stream_status: isOutage ? "ALERT_TRIGGERED" : "NOMINAL_HEARTBEAT",
    scenario: simState.scenario.title,
    events_ingested: seq,
    sla_breaches: breachedCount,
    unhealthy_services: unhealthyServices,
    est_revenue_loss_per_sec: simState.scenario.revenueLossPerSec,
    next_agent_handoff: isOutage
      ? "MonitoringAgent (Haiku) → InvestigationAgent + DependencyAgent (Parallel)"
      : "Standby (Watching live baseline stream)",
  };

  return (
    <div className="min-h-screen flex flex-col bg-[#0f131c]">
      {/* Top Navigation Bar */}
      <header className="sticky top-0 z-30 border-b border-slate-700/70 bg-[#121723]/95 backdrop-blur-md">
        <div className="mx-auto flex h-16 max-w-[1600px] items-center justify-between gap-4 px-5">
          <div className="flex items-center gap-3 min-w-0">
            <Link href="/" className="flex items-center gap-2.5">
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
              <span className="text-base font-extrabold tracking-[0.12em] text-white">
                BLACKBOX
              </span>
            </Link>

            {/* Primary Page Switcher */}
            <nav className="ml-2 flex items-center rounded-lg border border-slate-600/80 bg-slate-900 p-0.5 text-xs">
              <Link
                href="/"
                className="flex items-center gap-1.5 rounded-md px-3 py-1.5 font-semibold text-slate-300 hover:text-white transition"
              >
                <Layers className="h-3.5 w-3.5" />
                AI Command Center
              </Link>
              <Link
                href="/stream"
                className="flex items-center gap-1.5 rounded-md bg-sky-400 px-3 py-1.5 font-bold text-slate-950 shadow-sm"
              >
                <Radio className="h-3.5 w-3.5" />
                Live Data Stream
              </Link>
            </nav>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setStreaming((s) => !s)}
              className="flex items-center gap-1.5 rounded-lg border border-slate-600 bg-slate-800 px-3 py-1.5 text-xs font-semibold text-white hover:bg-slate-700 transition"
            >
              {streaming ? (
                <>
                  <Pause className="h-3.5 w-3.5 text-amber-300" />
                  Pause Stream
                </>
              ) : (
                <>
                  <Play className="h-3.5 w-3.5 text-emerald-300" />
                  Resume Stream
                </>
              )}
            </button>

            <Link
              href={`/?scenario=${isOutage ? selectedId : "checkout-meltdown"}`}
              className="flex items-center gap-1.5 rounded-lg bg-sky-400 px-3.5 py-1.5 text-xs font-extrabold text-slate-950 shadow-md shadow-sky-500/20 hover:bg-sky-300 transition"
            >
              <Zap className="h-3.5 w-3.5" />
              {isOutage ? "Run AI Team on This Outage" : "Launch AI Demo"}
              <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>
        </div>
      </header>

      <main className="mx-auto w-full max-w-[1600px] flex-1 px-5 py-5">
        {/* Top Explainer + 4-Stage Live Processing Flow */}
        <section className="mb-4 rounded-xl border border-slate-700/80 bg-gradient-to-r from-[#172033] via-[#161c2a] to-[#172033] p-4 shadow-md">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div className="max-w-3xl">
              <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-sky-300">
                <Radio className="h-3.5 w-3.5 animate-pulse" />
                Real-Time Simulation Data Ingestion &amp; Processing Pipeline
              </div>
              <p className="mt-1 text-sm font-medium leading-relaxed text-white">
                See how <strong className="text-sky-300">BLACKBOX</strong> receives live synthetic
                traffic, logs, and database metrics from the{" "}
                <strong className="text-white">ShopNova</strong> storefront, processes every event
                against SLA rules, and hands structured evidence to the AI agent team.
              </p>
            </div>

            <div className="flex items-center gap-3 font-mono text-xs tabular-nums">
              <div className="rounded-lg border border-slate-700 bg-[#111622] px-3 py-2 text-center">
                <div className="text-[10px] font-semibold uppercase text-slate-400">
                  Packets Processed
                </div>
                <div className="text-base font-extrabold text-sky-300">{seq}</div>
              </div>
              <div className="rounded-lg border border-slate-700 bg-[#111622] px-3 py-2 text-center">
                <div className="text-[10px] font-semibold uppercase text-slate-400">
                  Live Traffic
                </div>
                <div className="text-base font-extrabold text-white">
                  {latestTick?.rps ?? 1450}/s
                </div>
              </div>
              <div
                className={`rounded-lg border px-3 py-2 text-center ${
                  breachedCount > 0
                    ? "border-rose-400/50 bg-rose-950/40"
                    : "border-emerald-400/40 bg-emerald-950/30"
                }`}
              >
                <div className="text-[10px] font-semibold uppercase text-slate-300">
                  SLA Breaches
                </div>
                <div
                  className={`text-base font-extrabold ${
                    breachedCount > 0 ? "text-rose-300" : "text-emerald-300"
                  }`}
                >
                  {breachedCount} / 6
                </div>
              </div>
            </div>
          </div>

          {/* 4-Stage Visual Data Flow Bar */}
          <div className="mt-4 grid grid-cols-1 gap-2.5 border-t border-slate-700/70 pt-3.5 sm:grid-cols-2 lg:grid-cols-4">
            {[
              {
                num: 1,
                title: "1. Raw Simulation Feed",
                desc: "HTTP traces, logs, DB locks & Redis stats streaming in",
                icon: Terminal,
              },
              {
                num: 2,
                title: "2. Parse & Normalize",
                desc: "Extracts service ID, latency, error rate & status code",
                icon: Cpu,
              },
              {
                num: 3,
                title: "3. SLA Anomaly Gate",
                desc: "Checks every metric against safe production limits",
                icon: Activity,
              },
              {
                num: 4,
                title: "4. AI Agent Handoff",
                desc: "Builds structured evidence packet for 7 AI specialists",
                icon: Sparkles,
              },
            ].map((stage) => {
              const Icon = stage.icon;
              const isPulsing = streaming && activeStage === stage.num;
              const isAlert = isOutage && stage.num >= 3;
              return (
                <div
                  key={stage.num}
                  className={`rounded-lg border px-3.5 py-2.5 transition-all duration-300 ${
                    isAlert
                      ? "border-rose-400/60 bg-rose-950/30"
                      : isPulsing
                        ? "border-sky-400/70 bg-sky-500/15 shadow-sm shadow-sky-500/15"
                        : "border-slate-700/80 bg-[#111622]"
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="flex items-center gap-1.5 text-xs font-bold text-white">
                      <Icon
                        className={`h-3.5 w-3.5 ${
                          isAlert
                            ? "text-rose-300"
                            : isPulsing
                              ? "text-sky-300"
                              : "text-slate-400"
                        }`}
                      />
                      {stage.title}
                    </span>
                    <span
                      className={`h-2 w-2 rounded-full ${
                        isAlert
                          ? "bg-rose-400 animate-ping"
                          : isPulsing
                            ? "bg-sky-400 animate-pulse"
                            : "bg-emerald-400/70"
                      }`}
                    />
                  </div>
                  <p className="mt-1 text-[11px] leading-snug text-slate-300">
                    {stage.desc}
                  </p>
                </div>
              );
            })}
          </div>
        </section>

        {/* Source Switcher Strip: Test Healthy vs Inject Live Fault (Zero LLM Cost) */}
        <section className="mb-4 flex flex-wrap items-center gap-2 rounded-xl border border-slate-700/80 bg-[#161c2a] p-3">
          <span className="mr-1 text-xs font-bold text-slate-200">
            Simulation Data Source:
          </span>

          <button
            type="button"
            onClick={() => handleSelectSource("nominal")}
            className={`flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-semibold transition ${
              selectedId === "nominal"
                ? "border-emerald-400/70 bg-emerald-500/20 text-emerald-100"
                : "border-slate-700 bg-[#111622] text-slate-300 hover:border-slate-500 hover:text-white"
            }`}
          >
            <CheckCircle2 className="h-3.5 w-3.5 text-emerald-400" />
            Healthy Baseline Traffic
          </button>

          {SCENARIO_LIST.map((sc) => (
            <button
              key={sc.id}
              type="button"
              onClick={() => handleSelectSource(sc.id)}
              className={`flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-semibold transition ${
                selectedId === sc.id
                  ? "border-rose-400/70 bg-rose-500/20 text-rose-100"
                  : "border-slate-700 bg-[#111622] text-slate-300 hover:border-rose-400/50 hover:text-white"
              }`}
            >
              <Flame className="h-3.5 w-3.5 text-rose-400" />
              Inject: {sc.title}
            </button>
          ))}
        </section>

        {/* Main 3-Column Real-Time Ingestion -> Processing -> AI Handoff Grid */}
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
          {/* COL 1: Raw Incoming Simulation Data Stream */}
          <section className="lg:col-span-5 flex flex-col rounded-xl border border-slate-700/80 bg-[#161c2a] shadow-md">
            <div className="flex items-center justify-between border-b border-slate-700/70 px-4 py-3">
              <div>
                <h2 className="flex items-center gap-2 text-sm font-bold text-white">
                  <Terminal className="h-4 w-4 text-sky-400" />
                  1. Incoming Raw Simulation Stream
                </h2>
                <p className="mt-0.5 text-xs text-slate-300">
                  Live synthetic logs, requests &amp; DB metrics arriving every 1.2s
                </p>
              </div>
              <span
                className={`flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 font-mono text-[11px] font-bold ${
                  streaming
                    ? "border-emerald-400/50 bg-emerald-500/15 text-emerald-200"
                    : "border-amber-400/50 bg-amber-500/15 text-amber-200"
                }`}
              >
                <span
                  className={`h-2 w-2 rounded-full ${
                    streaming ? "bg-emerald-400 animate-pulse" : "bg-amber-400"
                  }`}
                />
                {streaming ? "LIVE" : "PAUSED"}
              </span>
            </div>

            <div className="flex-1 divide-y divide-slate-800/90 overflow-y-auto max-h-[650px] p-2">
              {packets.map((pkt) => {
                const levelStyle =
                  pkt.level === "FATAL" || pkt.level === "ERROR"
                    ? "border-rose-400/50 bg-rose-500/20 text-rose-200"
                    : pkt.level === "WARN"
                      ? "border-amber-400/50 bg-amber-500/20 text-amber-200"
                      : "border-emerald-400/40 bg-emerald-500/15 text-emerald-200";

                const statusTag =
                  pkt.processedStatus === "EVIDENCE_QUEUED"
                    ? "bg-rose-500/20 text-rose-200 border-rose-400/40"
                    : pkt.processedStatus === "ANOMALY"
                      ? "bg-amber-500/20 text-amber-200 border-amber-400/40"
                      : "bg-slate-800 text-slate-300 border-slate-700";

                return (
                  <div
                    key={pkt.id}
                    className="rounded-lg px-2.5 py-2.5 hover:bg-[#1c2333] transition"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2 font-mono text-[11px]">
                      <div className="flex items-center gap-1.5">
                        <span className="text-slate-400">{pkt.time}</span>
                        <span
                          className={`rounded border px-1.5 py-0.2 font-bold ${levelStyle}`}
                        >
                          {pkt.level}
                        </span>
                        <span className="rounded bg-slate-800 px-1.5 py-0.2 font-semibold text-sky-300">
                          {pkt.service}
                        </span>
                        <span className="text-slate-400">{pkt.kind}</span>
                      </div>

                      <div className="flex items-center gap-1.5">
                        <span className="text-slate-300">{pkt.latencyMs}ms</span>
                        <span
                          className={`rounded border px-1.5 py-0.2 text-[10px] font-bold ${statusTag}`}
                        >
                          {pkt.processedStatus === "EVIDENCE_QUEUED"
                            ? "QUEUED FOR AI"
                            : pkt.processedStatus === "ANOMALY"
                              ? "ANOMALY"
                              : "OK"}
                        </span>
                      </div>
                    </div>

                    <p className="mt-1.5 font-mono text-xs leading-relaxed text-slate-100">
                      {pkt.message}
                    </p>
                  </div>
                );
              })}
            </div>
          </section>

          {/* COL 2: Live Normalization, Charts & SLA Processing Engine */}
          <section className="lg:col-span-4 flex flex-col gap-4">
            {/* Live Rolling Chart */}
            <div className="rounded-xl border border-slate-700/80 bg-[#161c2a] p-4 shadow-md">
              <div className="mb-3 flex items-center justify-between">
                <div>
                  <h2 className="flex items-center gap-2 text-sm font-bold text-white">
                    <Activity className="h-4 w-4 text-sky-400" />
                    2. Live Metric Aggregation
                  </h2>
                  <p className="text-xs text-slate-300">
                    Real-time error % computed from incoming stream
                  </p>
                </div>
                <span
                  className={`rounded-md border px-2 py-0.5 font-mono text-xs font-bold ${
                    isOutage
                      ? "border-rose-400/50 bg-rose-500/20 text-rose-200"
                      : "border-emerald-400/40 bg-emerald-500/15 text-emerald-200"
                  }`}
                >
                  {latestTick?.errorPct ?? 0.2}% err
                </span>
              </div>

              <div className="h-40 w-full rounded-lg border border-slate-700/70 bg-[#111622] p-2">
                <ResponsiveContainer width="100%" height="100%">
                  <AreaChart
                    data={chartTicks}
                    margin={{ top: 6, right: 6, left: -20, bottom: 0 }}
                  >
                    <defs>
                      <linearGradient id="streamErrGrad" x1="0" y1="0" x2="0" y2="1">
                        <stop
                          offset="5%"
                          stopColor={isOutage ? "#fb7185" : "#34d399"}
                          stopOpacity={0.35}
                        />
                        <stop
                          offset="95%"
                          stopColor={isOutage ? "#fb7185" : "#34d399"}
                          stopOpacity={0.03}
                        />
                      </linearGradient>
                    </defs>
                    <CartesianGrid
                      strokeDasharray="3 3"
                      stroke="rgba(148,163,184,0.14)"
                      vertical={false}
                    />
                    <XAxis
                      dataKey="time"
                      tick={{ fill: "#cbd5e1", fontSize: 10 }}
                      axisLine={false}
                      tickLine={false}
                    />
                    <YAxis
                      domain={[0, (max: number) => Math.max(5, Math.ceil(max * 1.15))]}
                      tick={{ fill: "#cbd5e1", fontSize: 10 }}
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
                      strokeWidth={1.3}
                    />
                    <Area
                      type="monotone"
                      dataKey="errorPct"
                      name="Error Rate %"
                      stroke={isOutage ? "#fb7185" : "#34d399"}
                      strokeWidth={2.2}
                      fill="url(#streamErrGrad)"
                      isAnimationActive={false}
                    />
                  </AreaChart>
                </ResponsiveContainer>
              </div>
            </div>

            {/* SLA Rule Evaluation Table */}
            <div className="flex-1 rounded-xl border border-slate-700/80 bg-[#161c2a] p-4 shadow-md">
              <div className="mb-3 flex items-center justify-between">
                <div>
                  <h2 className="flex items-center gap-2 text-sm font-bold text-white">
                    <ShieldAlert className="h-4 w-4 text-amber-400" />
                    SLA Anomaly Gate
                  </h2>
                  <p className="text-xs text-slate-300">
                    Automated rule engine evaluating each incoming window
                  </p>
                </div>
              </div>

              <div className="space-y-2">
                {slaChecks.map((check) => (
                  <div
                    key={check.name}
                    className={`flex items-center justify-between rounded-lg border px-3 py-2.5 text-xs ${
                      check.breached
                        ? "border-rose-400/50 bg-rose-950/30"
                        : "border-slate-700/80 bg-[#111622]"
                    }`}
                  >
                    <div>
                      <div className="font-bold text-white">{check.name}</div>
                      <div className="font-mono text-[11px] text-slate-400">
                        Safe Limit: {check.rule}
                      </div>
                    </div>
                    <div className="flex items-center gap-2 font-mono">
                      <span
                        className={`font-bold ${
                          check.breached ? "text-rose-300" : "text-emerald-300"
                        }`}
                      >
                        {check.current}
                      </span>
                      <span
                        className={`rounded border px-2 py-0.5 text-[10px] font-extrabold ${
                          check.breached
                            ? "border-rose-400/60 bg-rose-500/25 text-rose-100"
                            : "border-emerald-400/40 bg-emerald-500/15 text-emerald-200"
                        }`}
                      >
                        {check.breached ? "BREACH" : "PASS"}
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </section>

          {/* COL 3: Processed Output -> AI Agent Handoff */}
          <section className="lg:col-span-3 flex flex-col gap-4">
            <div className="rounded-xl border border-slate-700/80 bg-[#161c2a] p-4 shadow-md">
              <h2 className="flex items-center gap-2 text-sm font-bold text-white">
                <Sparkles className="h-4 w-4 text-sky-400" />
                3. Processed AI Input Packet
              </h2>
              <p className="mt-0.5 text-xs text-slate-300">
                Cleaned &amp; structured JSON handed to BLACKBOX&apos;s 7 AI agents
              </p>

              <pre className="mt-3 whitespace-pre-wrap break-words rounded-lg border border-slate-700 bg-[#0d111a] p-3 font-mono text-[11px] leading-relaxed text-sky-200">
                {JSON.stringify(processedPayload, null, 2)}
              </pre>

              {/* Action CTA */}
              <div
                className={`mt-4 rounded-xl border p-3.5 ${
                  isOutage
                    ? "border-rose-400/60 bg-rose-950/30"
                    : "border-sky-400/40 bg-sky-950/25"
                }`}
              >
                <div className="flex items-center gap-2 text-xs font-bold text-white">
                  {isOutage ? (
                    <>
                      <AlertTriangle className="h-4 w-4 text-rose-400" />
                      Outage Detected in Stream!
                    </>
                  ) : (
                    <>
                      <CheckCircle2 className="h-4 w-4 text-emerald-400" />
                      Stream Healthy — Ready to Test
                    </>
                  )}
                </div>
                <p className="mt-1.5 text-xs leading-relaxed text-slate-200">
                  {isOutage
                    ? `${queuedEvidencePackets.length} critical evidence events queued from ${unhealthyServices.length} failing services. Send this live incident straight to the AI team to investigate, challenge decoys, and prove recovery.`
                    : "Click any red \"Inject\" button above to watch live error spikes flow through the pipeline—or launch the flagship AI incident demo right now."}
                </p>

                <Link
                  href={`/?scenario=${isOutage ? selectedId : "checkout-meltdown"}`}
                  className="mt-3 flex w-full items-center justify-center gap-2 rounded-lg bg-sky-400 px-3.5 py-2.5 text-xs font-extrabold text-slate-950 shadow-lg shadow-sky-500/20 hover:bg-sky-300 transition"
                >
                  <Zap className="h-3.5 w-3.5" />
                  {isOutage
                    ? "Send to AI Team & Resolve"
                    : "Start AI Guided Demo"}
                  <ArrowRight className="h-3.5 w-3.5" />
                </Link>
              </div>
            </div>

            {/* Quick Service Health Summary */}
            <div className="rounded-xl border border-slate-700/80 bg-[#161c2a] p-4 shadow-md">
              <div className="mb-2.5 flex items-center justify-between">
                <span className="flex items-center gap-1.5 text-xs font-bold text-white">
                  <Server className="h-3.5 w-3.5 text-sky-400" />
                  6 ShopNova Services
                </span>
                <span className="font-mono text-[11px] text-slate-300">
                  {6 - unhealthyServices.length}/6 healthy
                </span>
              </div>
              <div className="space-y-1.5">
                {SERVICE_IDS.map((id) => {
                  const svc = simState.services[id];
                  const isDb = id === "postgres-primary" || id === "redis-cache";
                  const Icon = isDb ? Database : Server;
                  return (
                    <div
                      key={id}
                      className="flex items-center justify-between rounded-lg border border-slate-700/70 bg-[#111622] px-2.5 py-1.5 text-xs"
                    >
                      <span className="flex items-center gap-2 font-semibold text-slate-100">
                        <span
                          className={`h-2 w-2 rounded-full ${
                            svc.metrics.status === "critical"
                              ? "bg-rose-400 animate-pulse"
                              : svc.metrics.status === "degraded"
                                ? "bg-amber-400"
                                : "bg-emerald-400"
                          }`}
                        />
                        <Icon className="h-3 w-3 text-slate-400" />
                        {id === "postgres-primary" ? "PostgreSQL DB" : svc.name}
                      </span>
                      <span className="font-mono text-[11px] text-slate-300">
                        {svc.metrics.errorRatePct}% · {svc.metrics.latencyMs}ms
                      </span>
                    </div>
                  );
                })}
              </div>
            </div>
          </section>
        </div>
      </main>
    </div>
  );
}
