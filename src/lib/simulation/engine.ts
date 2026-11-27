import type {
  RemediationAction,
  ServiceId,
  SimulationState,
  TelemetryPoint,
} from "../types";
import { SERVICE_IDS } from "./scenarios";

export type AgentToolName =
  | "get_service_metrics"
  | "query_logs"
  | "get_dependency_graph"
  | "get_recent_deployments"
  | "inspect_db_locks"
  | "inspect_cache_stats"
  | "inspect_external_dependencies";

export interface AgentToolResult {
  tool: AgentToolName;
  args: Record<string, unknown>;
  result: unknown;
  preview: string;
}

/**
 * Deterministic diagnostic tools invoked by InvestigationAgent, DependencyAgent,
 * and VerificationAgent against the current synthetic SimulationState.
 */
export function executeAgentTool(
  state: SimulationState,
  tool: AgentToolName,
  args: Record<string, unknown> = {}
): AgentToolResult {
  switch (tool) {
    case "get_service_metrics": {
      const requested = args.service as ServiceId | "all" | undefined;
      if (requested && requested !== "all" && state.services[requested]) {
        const svc = state.services[requested];
        return {
          tool,
          args,
          result: {
            service: svc.id,
            name: svc.name,
            version: svc.version,
            metrics: svc.metrics,
            config: svc.config,
          },
          preview: `${svc.name}: status=${svc.metrics.status}, err=${svc.metrics.errorRatePct}%, p95=${svc.metrics.latencyMs}ms, cpu=${svc.metrics.cpuPct}%, mem=${svc.metrics.memoryPct}%, dbPool=${svc.metrics.dbPoolPct}%`,
        };
      }
      const summary = SERVICE_IDS.map((id) => {
        const s = state.services[id];
        return {
          service: id,
          status: s.metrics.status,
          errorRatePct: s.metrics.errorRatePct,
          latencyMs: s.metrics.latencyMs,
          cpuPct: s.metrics.cpuPct,
          memoryPct: s.metrics.memoryPct,
          dbPoolPct: s.metrics.dbPoolPct,
          cacheHitPct: s.metrics.cacheHitPct,
        };
      });
      const unhealthy = summary
        .filter((s) => s.status !== "healthy")
        .map((s) => `${s.service}(${s.status})`)
        .join(", ");
      return {
        tool,
        args: { service: "all" },
        result: summary,
        preview: unhealthy
          ? `Unhealthy services: ${unhealthy}`
          : "All 6 services report healthy metrics.",
      };
    }

    case "query_logs": {
      const service = args.service as ServiceId | undefined;
      const level = args.level as string | undefined;
      let matched = state.logs;
      if (service && state.services[service]) {
        matched = matched.filter((l) => l.service === service);
      }
      if (level) {
        matched = matched.filter((l) => l.level === level.toUpperCase());
      }
      const entries = matched.slice(-6);
      return {
        tool,
        args,
        result: entries,
        preview:
          entries.length > 0
            ? `Found ${entries.length} log(s): "${entries[entries.length - 1].message.slice(0, 95)}"`
            : `No matching logs for service=${service ?? "all"}`,
      };
    }

    case "get_dependency_graph": {
      const graph = SERVICE_IDS.map((id) => {
        const s = state.services[id];
        const callers = SERVICE_IDS.filter((other) =>
          state.services[other].dependencies.includes(id)
        );
        return {
          service: id,
          status: s.metrics.status,
          dependsOn: s.dependencies,
          calledBy: callers,
          errorRatePct: s.metrics.errorRatePct,
          latencyMs: s.metrics.latencyMs,
        };
      });
      return {
        tool,
        args,
        result: graph,
        preview: `Mapped 6-node ShopNova topology (${graph.filter((g) => g.status !== "healthy").length} impacted nodes).`,
      };
    }

    case "get_recent_deployments": {
      return {
        tool,
        args,
        result: state.deployments,
        preview:
          state.deployments.length > 0
            ? `${state.deployments.length} recent change(s): ${state.deployments
                .map((d) => `${d.service}@${d.version} (${d.timestamp})`)
                .join(", ")}`
            : "No recent deployments found.",
      };
    }

    case "inspect_db_locks": {
      const pg = state.services["postgres-primary"];
      return {
        tool,
        args,
        result: {
          dbPoolPct: pg.metrics.dbPoolPct,
          dbCpuPct: pg.metrics.cpuPct,
          dbLatencyMs: pg.metrics.latencyMs,
          activeLocks: state.dbLocks,
        },
        preview:
          state.dbLocks.length > 0
            ? `CRITICAL LOCK: PID ${state.dbLocks[0].pid} holding ${state.dbLocks[0].lockMode} on "${state.dbLocks[0].table}" (${state.dbLocks[0].waitingQueries} waiting queries, pool=${pg.metrics.dbPoolPct}%)`
            : `No active blocking DB locks (pool=${pg.metrics.dbPoolPct}%, cpu=${pg.metrics.cpuPct}%).`,
      };
    }

    case "inspect_cache_stats": {
      return {
        tool,
        args,
        result: state.cacheStats,
        preview: `Redis hitRate=${state.cacheStats.hitRatePct}%, TTL=${state.cacheStats.defaultTtlSec}s, evictions=${state.cacheStats.evictionsPerSec}/s, mem=${state.cacheStats.memoryUsedPct}%`,
      };
    }

    case "inspect_external_dependencies": {
      return {
        tool,
        args,
        result: state.externalDeps,
        preview: state.externalDeps
          .map(
            (d) =>
              `${d.name}: ${d.status} (p95=${d.latencyMs}ms, timeout=${d.timeoutPct}%, CB=${d.circuitBreakerEnabled ? "ON" : "OFF"}, retries=${d.retryMultiplier}x)`
          )
          .join(" | "),
      };
    }
  }
}

/**
 * Computes aggregate headline metrics from the SimulationState for charts & VerificationAgent.
 */
export function getAggregateMetrics(state: SimulationState) {
  const all = SERVICE_IDS.map((id) => state.services[id].metrics);
  const maxError = Math.max(...all.map((m) => m.errorRatePct));
  const maxLatency = Math.max(...all.map((m) => m.latencyMs));
  const dbPoolPct = state.services["postgres-primary"].metrics.dbPoolPct;
  const invMemoryPct = state.services["inventory-service"].metrics.memoryPct;
  const cacheHitPct = state.services["redis-cache"].metrics.cacheHitPct;
  const unhealthyServices = SERVICE_IDS.filter(
    (id) => state.services[id].metrics.status !== "healthy"
  );

  return {
    maxErrorPct: Math.round(maxError * 10) / 10,
    maxLatencyMs: Math.round(maxLatency),
    dbPoolPct: Math.round(dbPoolPct),
    invMemoryPct: Math.round(invMemoryPct),
    cacheHitPct: Math.round(cacheHitPct),
    unhealthyServices,
  };
}

/**
 * Deterministically mutates the SimulationState when a remediation action is executed.
 * - root_cause actions cleanly heal services over 3 simulated ticks.
 * - partial actions reduce symptoms slightly but leave root cause active (unhealthy).
 * - naive actions dip briefly on tick +1 then bounce back to failure (proving closed-loop verification!).
 */
export function executeRemediationInEngine(
  inputState: SimulationState,
  actionId: string
): {
  nextState: SimulationState;
  action: RemediationAction;
  beforeMetrics: ReturnType<typeof getAggregateMetrics>;
  afterMetrics: ReturnType<typeof getAggregateMetrics>;
  newTicks: TelemetryPoint[];
} {
  const nextState: SimulationState = JSON.parse(JSON.stringify(inputState));
  const action =
    nextState.availableActions.find((a) => a.id === actionId) ??
    nextState.availableActions[0];

  const beforeMetrics = getAggregateMetrics(nextState);
  nextState.executedActionIds = [...nextState.executedActionIds, action.id];

  const baseTick = nextState.tick;
  const newTicks: TelemetryPoint[] = [];

  if (action.category === "root_cause") {
    // 3 progressive recovery ticks
    const tick1Err = Math.max(2.0, Math.round(beforeMetrics.maxErrorPct * 0.45 * 10) / 10);
    const tick2Err = Math.max(0.6, Math.round(beforeMetrics.maxErrorPct * 0.12 * 10) / 10);
    const tick3Err = 0.2;

    const tick1Lat = Math.max(240, Math.round(beforeMetrics.maxLatencyMs * 0.48));
    const tick2Lat = Math.max(165, Math.round(beforeMetrics.maxLatencyMs * 0.18));
    const tick3Lat = 138;

    newTicks.push(
      {
        tick: baseTick + 1,
        label: `+15s`,
        errorRatePct: tick1Err,
        latencyMs: tick1Lat,
        dbPoolPct: Math.round((beforeMetrics.dbPoolPct + 32) / 2),
        memoryPct: Math.round((beforeMetrics.invMemoryPct + 39) / 2),
        cacheHitPct: Math.min(95, Math.round((beforeMetrics.cacheHitPct + 95) / 2)),
        eventTag: `Exec: ${action.title.slice(0, 22)}`,
      },
      {
        tick: baseTick + 2,
        label: `+30s`,
        errorRatePct: tick2Err,
        latencyMs: tick2Lat,
        dbPoolPct: 35,
        memoryPct: 40,
        cacheHitPct: 92,
      },
      {
        tick: baseTick + 3,
        label: `+45s`,
        errorRatePct: tick3Err,
        latencyMs: tick3Lat,
        dbPoolPct: 31,
        memoryPct: 38,
        cacheHitPct: 95,
        eventTag: "Metrics Verified Healthy",
      }
    );

    // Heal all services cleanly
    for (const id of SERVICE_IDS) {
      const svc = nextState.services[id];
      svc.metrics = {
        ...svc.metrics,
        errorRatePct: id === "postgres-primary" || id === "redis-cache" ? 0.0 : 0.2,
        latencyMs:
          id === "redis-cache"
            ? 3
            : id === "postgres-primary"
              ? 19
              : id === "inventory-service"
                ? 72
                : id === "payment-worker"
                  ? 195
                  : 135,
        cpuPct: Math.min(39, Math.max(22, Math.round(svc.metrics.cpuPct * 0.42))),
        memoryPct: id === "postgres-primary" ? 52 : id === "redis-cache" ? 50 : 38,
        dbPoolPct: id === "api-gateway" || id === "redis-cache" ? 0 : 31,
        cacheHitPct: id === "redis-cache" || id === "inventory-service" ? 95 : 0,
        status: "healthy",
      };
    }

    // Clear underlying root-cause artifacts
    nextState.dbLocks = [];
    nextState.services["postgres-primary"].config.activeLocks = 0;
    nextState.cacheStats = {
      ...nextState.cacheStats,
      hitRatePct: 95,
      evictionsPerSec: 14,
      memoryUsedPct: 50,
      defaultTtlSec: 300,
      hotKeyMisses: [],
    };
    nextState.services["redis-cache"].config.defaultTtlSec = 300;
    if (nextState.activeFault === "memory_leak") {
      nextState.services["inventory-service"].version = "v2.14.2";
    }
    if (nextState.activeFault === "third_party_storm") {
      nextState.services["payment-worker"].config.circuitBreakerEnabled = true;
      nextState.services["payment-worker"].config.retryMultiplier = 1;
      nextState.services["payment-worker"].config.provider = "PayFlow-Sim";
      nextState.externalDeps = nextState.externalDeps.map((d) =>
        d.name.includes("Stripe")
          ? { ...d, circuitBreakerEnabled: true, retryMultiplier: 1, fallbackActive: true }
          : { ...d, fallbackActive: true }
      );
    }
    nextState.resolved = true;
    nextState.logs.push({
      id: `log-exec-${baseTick + 3}`,
      timestamp: "POST-ACT",
      service: action.targetService,
      level: "INFO",
      message: `Remediation "${action.title}" completed — all KPIs returned to nominal SLA thresholds.`,
      traceId: `tr-fix-${baseTick}`,
    });
  } else if (action.category === "partial") {
    // Partial mitigation: improves 20-25% but stays degraded/critical!
    const t1Err = Math.round(beforeMetrics.maxErrorPct * 0.78 * 10) / 10;
    const t2Err = Math.round(beforeMetrics.maxErrorPct * 0.72 * 10) / 10;
    const t3Err = Math.round(beforeMetrics.maxErrorPct * 0.76 * 10) / 10;

    const t1Lat = Math.round(beforeMetrics.maxLatencyMs * 0.82);
    const t2Lat = Math.round(beforeMetrics.maxLatencyMs * 0.78);
    const t3Lat = Math.round(beforeMetrics.maxLatencyMs * 0.81);

    const postMem =
      nextState.activeFault === "memory_leak" ? 84 : beforeMetrics.invMemoryPct;

    newTicks.push(
      {
        tick: baseTick + 1,
        label: "+15s",
        errorRatePct: t1Err,
        latencyMs: t1Lat,
        dbPoolPct: Math.max(70, Math.round(beforeMetrics.dbPoolPct * 0.9)),
        memoryPct: nextState.activeFault === "memory_leak" ? 58 : postMem,
        cacheHitPct: beforeMetrics.cacheHitPct,
        eventTag: `Partial: ${action.title.slice(0, 18)}`,
      },
      {
        tick: baseTick + 2,
        label: "+30s",
        errorRatePct: t2Err,
        latencyMs: t2Lat,
        dbPoolPct: Math.max(74, Math.round(beforeMetrics.dbPoolPct * 0.92)),
        memoryPct: nextState.activeFault === "memory_leak" ? 72 : postMem,
        cacheHitPct: beforeMetrics.cacheHitPct,
      },
      {
        tick: baseTick + 3,
        label: "+45s",
        errorRatePct: t3Err,
        latencyMs: t3Lat,
        dbPoolPct: Math.max(78, Math.round(beforeMetrics.dbPoolPct * 0.94)),
        memoryPct: postMem,
        cacheHitPct: beforeMetrics.cacheHitPct,
        eventTag: "Still Degraded",
      }
    );

    // Update target & gateway metrics slightly, keep unhealthy
    for (const id of SERVICE_IDS) {
      const m = nextState.services[id].metrics;
      if (m.status !== "healthy") {
        m.errorRatePct = Math.round(m.errorRatePct * 0.76 * 10) / 10;
        m.latencyMs = Math.round(m.latencyMs * 0.81);
      }
    }
    if (nextState.activeFault === "memory_leak") {
      nextState.services["inventory-service"].metrics.memoryPct = 84;
    }
    nextState.resolved = false;
    nextState.logs.push({
      id: `log-exec-${baseTick + 3}`,
      timestamp: "POST-ACT",
      service: action.targetService,
      level: "WARN",
      message: `Action "${action.title}" gave only temporary/partial relief — root fault still active (err=${t3Err}%, p95=${t3Lat}ms).`,
      traceId: `tr-partial-${baseTick}`,
    });
  } else {
    // Naive fix: brief 1-tick dip, then bounces right back (or worsens!)
    const isGatewayScaleStampede = action.id === "scale-api-gateway";
    const t1Err = isGatewayScaleStampede
      ? Math.min(44, Math.round(beforeMetrics.maxErrorPct * 1.12 * 10) / 10)
      : Math.round(beforeMetrics.maxErrorPct * 0.62 * 10) / 10;
    const t2Err = isGatewayScaleStampede
      ? Math.min(48, Math.round(beforeMetrics.maxErrorPct * 1.18 * 10) / 10)
      : Math.round(beforeMetrics.maxErrorPct * 0.88 * 10) / 10;
    const t3Err = isGatewayScaleStampede
      ? Math.min(52, Math.round(beforeMetrics.maxErrorPct * 1.24 * 10) / 10)
      : Math.round(beforeMetrics.maxErrorPct * 0.97 * 10) / 10;

    const t1Lat = isGatewayScaleStampede
      ? Math.round(beforeMetrics.maxLatencyMs * 1.08)
      : Math.round(beforeMetrics.maxLatencyMs * 0.68);
    const t2Lat = isGatewayScaleStampede
      ? Math.round(beforeMetrics.maxLatencyMs * 1.12)
      : Math.round(beforeMetrics.maxLatencyMs * 0.91);
    const t3Lat = isGatewayScaleStampede
      ? Math.round(beforeMetrics.maxLatencyMs * 1.15)
      : Math.round(beforeMetrics.maxLatencyMs * 0.98);

    newTicks.push(
      {
        tick: baseTick + 1,
        label: "+15s",
        errorRatePct: t1Err,
        latencyMs: t1Lat,
        dbPoolPct: beforeMetrics.dbPoolPct,
        memoryPct: nextState.activeFault === "memory_leak" ? 52 : beforeMetrics.invMemoryPct,
        cacheHitPct: beforeMetrics.cacheHitPct,
        eventTag: `Naive: ${action.title.slice(0, 18)}`,
      },
      {
        tick: baseTick + 2,
        label: "+30s",
        errorRatePct: t2Err,
        latencyMs: t2Lat,
        dbPoolPct: Math.min(99, beforeMetrics.dbPoolPct + (isGatewayScaleStampede ? 4 : 0)),
        memoryPct: nextState.activeFault === "memory_leak" ? 66 : beforeMetrics.invMemoryPct,
        cacheHitPct: beforeMetrics.cacheHitPct,
      },
      {
        tick: baseTick + 3,
        label: "+45s",
        errorRatePct: t3Err,
        latencyMs: t3Lat,
        dbPoolPct: Math.min(99, beforeMetrics.dbPoolPct + (isGatewayScaleStampede ? 6 : 0)),
        memoryPct: nextState.activeFault === "memory_leak" ? 81 : beforeMetrics.invMemoryPct,
        cacheHitPct: beforeMetrics.cacheHitPct,
        eventTag: "Relapse Detected!",
      }
    );

    if (isGatewayScaleStampede) {
      nextState.services["api-gateway"].config.replicas = 14;
      nextState.services["api-gateway"].metrics.latencyMs = t3Lat;
      nextState.services["api-gateway"].metrics.errorRatePct = t3Err;
      nextState.services["postgres-primary"].metrics.dbPoolPct = 97;
    } else if (nextState.activeFault === "memory_leak") {
      nextState.services["inventory-service"].config.memoryLimitMb = 2048;
      nextState.services["inventory-service"].metrics.memoryPct = 81;
    }
    nextState.resolved = false;
    nextState.logs.push({
      id: `log-exec-${baseTick + 3}`,
      timestamp: "POST-ACT",
      service: action.targetService,
      level: "ERROR",
      message: `VERIFICATION ALERT: "${action.title}" failed to resolve outage! ${action.effectSummary}`,
      traceId: `tr-naive-${baseTick}`,
    });
  }

  nextState.tick = baseTick + 3;
  nextState.telemetryHistory = [...nextState.telemetryHistory, ...newTicks];
  const afterMetrics = getAggregateMetrics(nextState);

  return {
    nextState,
    action,
    beforeMetrics,
    afterMetrics,
    newTicks,
  };
}
