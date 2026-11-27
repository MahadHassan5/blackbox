import type {
  CustomChaosConfig,
  DeploymentRecord,
  FaultType,
  RemediationAction,
  ScenarioMetadata,
  ServiceId,
  ServiceNode,
  SimulationState,
  TelemetryPoint,
} from "../types";

export const SERVICE_IDS: ServiceId[] = [
  "api-gateway",
  "checkout-service",
  "payment-worker",
  "inventory-service",
  "postgres-primary",
  "redis-cache",
];

export const SCENARIO_LIST: ScenarioMetadata[] = [
  {
    id: "checkout-meltdown",
    title: "The Checkout Meltdown",
    subtitle: "Flagship — Proves Adversarial Critic Loop",
    badge: "SEV-1 · Revenue Critical",
    symptomSummary:
      "Checkout 504 errors surge to 48%. Payment Worker logs are screaming, and a recent Checkout UI deploy looks suspicious—but is it a decoy?",
    revenueLossPerSec: 420,
    affectedUsersBase: 14800,
  },
  {
    id: "cache-stampede",
    title: "The Cache Stampede",
    subtitle: "Proves Parallel Dependency Tracing",
    badge: "SEV-1 · Flash Sale",
    symptomSummary:
      "Site-wide latency spikes to 4,800ms during a flash sale. API Gateway CPU hits 92%, mimicking a DDoS attack while database reads skyrocket.",
    revenueLossPerSec: 310,
    affectedUsersBase: 22400,
  },
  {
    id: "poison-deploy",
    title: "The Silent Poison Deploy",
    subtitle: "Proves Evidence-Based Rollback",
    badge: "SEV-2 · Memory Leak",
    symptomSummary:
      "Inventory Service pods OOMKill every 90 seconds causing 18% intermittent checkout failures. Looks like under-provisioned container memory.",
    revenueLossPerSec: 185,
    affectedUsersBase: 6400,
  },
  {
    id: "third-party-storm",
    title: "Cascading 3rd-Party Storm",
    subtitle: "Proves Graceful Degradation",
    badge: "SEV-1 · Retry Storm",
    symptomSummary:
      "Payment latency hits 12,000ms and cascades upstream into Checkout and API Gateway. Internal network timeouts appear to be failing.",
    revenueLossPerSec: 510,
    affectedUsersBase: 19200,
  },
];

function createBaselineServices(): Record<ServiceId, ServiceNode> {
  return {
    "api-gateway": {
      id: "api-gateway",
      name: "API Gateway",
      role: "Edge routing, auth & rate limiting",
      version: "v4.2.0",
      dependencies: ["checkout-service", "inventory-service"],
      metrics: {
        errorRatePct: 0.2,
        latencyMs: 115,
        cpuPct: 34,
        memoryPct: 41,
        dbPoolPct: 0,
        cacheHitPct: 0,
        rps: 1450,
        status: "healthy",
      },
      config: {
        replicas: 6,
        timeoutMs: 5000,
        rateLimitRps: 3000,
      },
    },
    "checkout-service": {
      id: "checkout-service",
      name: "Checkout Service",
      role: "Cart orchestration & order placement",
      version: "v3.8.0",
      dependencies: ["payment-worker", "inventory-service", "postgres-primary"],
      metrics: {
        errorRatePct: 0.3,
        latencyMs: 140,
        cpuPct: 38,
        memoryPct: 45,
        dbPoolPct: 28,
        cacheHitPct: 0,
        rps: 520,
        status: "healthy",
      },
      config: {
        replicas: 4,
        dbPoolMax: 50,
        paymentTimeoutMs: 4000,
      },
    },
    "payment-worker": {
      id: "payment-worker",
      name: "Payment Worker",
      role: "Card authorization & payment webhooks",
      version: "v2.9.1",
      dependencies: ["postgres-primary"],
      metrics: {
        errorRatePct: 0.1,
        latencyMs: 185,
        cpuPct: 29,
        memoryPct: 39,
        dbPoolPct: 24,
        cacheHitPct: 0,
        rps: 410,
        status: "healthy",
      },
      config: {
        replicas: 4,
        circuitBreakerEnabled: true,
        retryMultiplier: 2,
        provider: "Stripe-Sim",
      },
    },
    "inventory-service": {
      id: "inventory-service",
      name: "Inventory Service",
      role: "SKU stock checks, pricing & promo codes",
      version: "v2.14.2",
      dependencies: ["redis-cache", "postgres-primary"],
      metrics: {
        errorRatePct: 0.2,
        latencyMs: 68,
        cpuPct: 31,
        memoryPct: 38,
        dbPoolPct: 22,
        cacheHitPct: 96,
        rps: 980,
        status: "healthy",
      },
      config: {
        replicas: 4,
        memoryLimitMb: 1024,
        promoRetryQueueBound: 500,
      },
    },
    "postgres-primary": {
      id: "postgres-primary",
      name: "PostgreSQL Primary",
      role: "Core orders, payments & inventory database",
      version: "pg-16.4",
      dependencies: [],
      metrics: {
        errorRatePct: 0.0,
        latencyMs: 18,
        cpuPct: 35,
        memoryPct: 54,
        dbPoolPct: 30,
        cacheHitPct: 0,
        rps: 2100,
        status: "healthy",
      },
      config: {
        maxConnections: 200,
        activeLocks: 0,
        readReplicas: 2,
      },
    },
    "redis-cache": {
      id: "redis-cache",
      name: "Redis Cache",
      role: "Hot SKU catalog & session cache",
      version: "redis-7.2",
      dependencies: [],
      metrics: {
        errorRatePct: 0.0,
        latencyMs: 3,
        cpuPct: 22,
        memoryPct: 48,
        dbPoolPct: 0,
        cacheHitPct: 96,
        rps: 6400,
        status: "healthy",
      },
      config: {
        defaultTtlSec: 300,
        maxMemoryGb: 8,
        evictionPolicy: "allkeys-lru",
      },
    },
  };
}

function baselineHistory(): TelemetryPoint[] {
  return [
    {
      tick: 0,
      label: "T-5m",
      errorRatePct: 0.2,
      latencyMs: 118,
      dbPoolPct: 28,
      memoryPct: 37,
      cacheHitPct: 96,
      eventTag: "Nominal Baseline",
    },
    {
      tick: 1,
      label: "T-4m",
      errorRatePct: 0.2,
      latencyMs: 122,
      dbPoolPct: 29,
      memoryPct: 38,
      cacheHitPct: 96,
    },
    {
      tick: 2,
      label: "T-3m",
      errorRatePct: 0.3,
      latencyMs: 126,
      dbPoolPct: 30,
      memoryPct: 38,
      cacheHitPct: 95,
    },
    {
      tick: 3,
      label: "T-2m",
      errorRatePct: 0.2,
      latencyMs: 121,
      dbPoolPct: 29,
      memoryPct: 39,
      cacheHitPct: 96,
    },
  ];
}

export function createHealthyBaselineState(): SimulationState {
  return {
    scenarioId: "healthy",
    scenario: {
      id: "healthy",
      title: "ShopNova Production — Nominal",
      subtitle: "All 6 microservices operating within SLA",
      badge: "HEALTHY",
      symptomSummary: "Select an incident scenario or inject Custom Chaos to launch BLACKBOX.",
      revenueLossPerSec: 0,
      affectedUsersBase: 0,
    },
    activeFault: "db_lock",
    targetService: "postgres-primary",
    decoyService: "payment-worker",
    resolved: true,
    tick: 1,
    services: createBaselineServices(),
    logs: [
      {
        id: "log-init-1",
        timestamp: "14:00:01Z",
        service: "api-gateway",
        level: "INFO",
        message: "Health check OK — p95=115ms, error_rate=0.2%",
        traceId: "tr-0001",
      },
    ],
    deployments: [],
    dbLocks: [],
    cacheStats: {
      hitRatePct: 96,
      evictionsPerSec: 12,
      memoryUsedPct: 48,
      defaultTtlSec: 300,
      hotKeyMisses: [],
      configLastChangedBy: "infra-bot (3d ago)",
    },
    externalDeps: [
      {
        name: "Stripe-Sim Gateway",
        status: "healthy",
        latencyMs: 165,
        timeoutPct: 0.1,
        circuitBreakerEnabled: true,
        retryMultiplier: 2,
        fallbackProvider: "PayFlow-Sim",
        fallbackActive: false,
      },
    ],
    telemetryHistory: baselineHistory(),
    availableActions: [],
    executedActionIds: [],
  };
}

export function createScenarioState(scenarioId: string): SimulationState {
  const services = createBaselineServices();

  if (scenarioId === "checkout-meltdown") {
    services["api-gateway"].metrics = {
      ...services["api-gateway"].metrics,
      errorRatePct: 39.4,
      latencyMs: 3650,
      cpuPct: 58,
      status: "critical",
    };
    services["checkout-service"].version = "v3.8.1";
    services["checkout-service"].metrics = {
      ...services["checkout-service"].metrics,
      errorRatePct: 48.2,
      latencyMs: 4120,
      cpuPct: 62,
      dbPoolPct: 97,
      status: "critical",
    };
    services["payment-worker"].metrics = {
      ...services["payment-worker"].metrics,
      errorRatePct: 51.0,
      latencyMs: 4480,
      cpuPct: 54,
      dbPoolPct: 96,
      status: "critical",
    };
    services["inventory-service"].metrics = {
      ...services["inventory-service"].metrics,
      errorRatePct: 12.6,
      latencyMs: 1840,
      cpuPct: 49,
      dbPoolPct: 92,
      status: "degraded",
    };
    services["postgres-primary"].metrics = {
      ...services["postgres-primary"].metrics,
      errorRatePct: 4.1,
      latencyMs: 2890,
      cpuPct: 88,
      dbPoolPct: 98,
      status: "critical",
    };
    services["postgres-primary"].config.activeLocks = 1;

    const actions: RemediationAction[] = [
      {
        id: "terminate-db-lock-reset-pool",
        title: "Terminate Rogue Analytics Lock (PID 48219) & Reset DB Pool",
        description:
          "Executes pg_terminate_backend(48219) on postgres-primary to release ACCESS EXCLUSIVE lock on orders table and flushes stalled PgBouncer connections.",
        targetService: "postgres-primary",
        category: "root_cause",
        riskLevel: "low",
        estimatedDurationSec: 8,
        rollbackPlan:
          "Analytics batch job is idempotent and automatically retries on read replica during off-peak window.",
        commandPreview:
          "SELECT pg_terminate_backend(48219); pgbouncer-cli RELOAD && RESUME orders_pool;",
        effectSummary: "Releases orders table lock immediately and drops DB pool saturation from 98% to 31%.",
      },
      {
        id: "scale-db-read-replicas",
        title: "Scale PostgreSQL Read Replicas (+2 Nodes)",
        description:
          "Provisions 2 additional read replicas to absorb query load while leaving primary write lock intact.",
        targetService: "postgres-primary",
        category: "partial",
        riskLevel: "medium",
        estimatedDurationSec: 35,
        rollbackPlan: "Scale read replica group back down to 2 nodes.",
        commandPreview: "shopnova-ctl db scale-replicas --cluster postgres-primary --count 4",
        effectSummary: "Relieves minor read traffic, but write queries on orders table remain blocked.",
      },
      {
        id: "restart-payment-worker",
        title: "Rolling Restart Payment Worker Pods",
        description:
          "Restarts all 4 payment-worker pods to clear 504 timeout errors and stale worker threads.",
        targetService: "payment-worker",
        category: "naive",
        riskLevel: "low",
        estimatedDurationSec: 15,
        rollbackPlan: "No rollback needed; stateless pod restart.",
        commandPreview: "kubectl rollout restart deployment/payment-worker -n shopnova-prod",
        effectSummary: "Briefly resets worker sockets, then newly started pods immediately stall on the locked DB.",
      },
    ];

    return {
      scenarioId,
      scenario: SCENARIO_LIST[0],
      activeFault: "db_lock",
      targetService: "postgres-primary",
      decoyService: "payment-worker",
      resolved: false,
      tick: 3,
      services,
      logs: [
        {
          id: "l-cm-1",
          timestamp: "14:11:02Z",
          service: "payment-worker",
          level: "ERROR",
          message: "504 Gateway Timeout waiting to persist transaction_id=tx_99281 (pool wait 4012ms)",
          traceId: "tr-9011",
        },
        {
          id: "l-cm-2",
          timestamp: "14:11:05Z",
          service: "checkout-service",
          level: "ERROR",
          message: "POST /v1/checkout failed with 504: upstream payment-worker and DB pool acquire timeout",
          traceId: "tr-9012",
        },
        {
          id: "l-cm-3",
          timestamp: "14:11:09Z",
          service: "inventory-service",
          level: "WARN",
          message: "DB connection checkout took 1780ms (threshold 200ms); waiting on orders_stock_sync",
          traceId: "tr-9013",
        },
        {
          id: "l-cm-4",
          timestamp: "14:11:14Z",
          service: "postgres-primary",
          level: "FATAL",
          message: "Connection pool 196/200 exhausted. 142 queries blocked waiting on ACCESS EXCLUSIVE lock (table=orders, holder_pid=48219)",
          traceId: "tr-9014",
        },
        {
          id: "l-cm-5",
          timestamp: "14:11:16Z",
          service: "api-gateway",
          level: "ERROR",
          message: "Upstream 504 rate crossed 39% on /api/checkout/* — revenue impact critical",
          traceId: "tr-9015",
        },
      ],
      deployments: [
        {
          id: "dep-104",
          service: "checkout-service",
          version: "v3.8.1",
          timestamp: "12m ago",
          author: "m.ali",
          summary: "Update checkout button CSS badge & analytics click tag (UI-only)",
          diffSnippet: "+ className='btn-primary-v2' // pure presentation tweak, no DB or API change",
        },
        {
          id: "dep-103",
          service: "postgres-primary",
          version: "cron-analytics-nightly",
          timestamp: "6m ago",
          author: "bi-scheduler",
          summary: "Manual backfill job triggered: ALTER TABLE orders ADD COLUMN promo_cohort",
          diffSnippet: "LOCK TABLE orders IN ACCESS EXCLUSIVE MODE; -- unbatched backfill on primary",
        },
      ],
      dbLocks: [
        {
          pid: 48219,
          table: "orders",
          lockMode: "ACCESS EXCLUSIVE",
          query: "ALTER TABLE orders ADD COLUMN promo_cohort TEXT; /* bi-backfill-cron */",
          waitingQueries: 142,
          durationSec: 342,
          blockedServices: ["checkout-service", "payment-worker", "inventory-service"],
        },
      ],
      cacheStats: {
        hitRatePct: 95,
        evictionsPerSec: 15,
        memoryUsedPct: 49,
        defaultTtlSec: 300,
        hotKeyMisses: [],
        configLastChangedBy: "infra-bot (3d ago)",
      },
      externalDeps: [
        {
          name: "Stripe-Sim Gateway",
          status: "healthy",
          latencyMs: 170,
          timeoutPct: 0.1,
          circuitBreakerEnabled: true,
          retryMultiplier: 2,
          fallbackProvider: "PayFlow-Sim",
          fallbackActive: false,
        },
      ],
      telemetryHistory: [
        ...baselineHistory(),
        {
          tick: 2,
          label: "T-1m",
          errorRatePct: 24.5,
          latencyMs: 2150,
          dbPoolPct: 86,
          memoryPct: 45,
          cacheHitPct: 95,
          eventTag: "Lock Acquired",
        },
        {
          tick: 3,
          label: "Now",
          errorRatePct: 48.2,
          latencyMs: 4120,
          dbPoolPct: 98,
          memoryPct: 46,
          cacheHitPct: 95,
          eventTag: "SEV-1 Triggered",
        },
      ],
      availableActions: actions,
      executedActionIds: [],
    };
  }

  if (scenarioId === "cache-stampede") {
    services["api-gateway"].metrics = {
      ...services["api-gateway"].metrics,
      errorRatePct: 34.1,
      latencyMs: 4820,
      cpuPct: 92,
      status: "critical",
    };
    services["inventory-service"].metrics = {
      ...services["inventory-service"].metrics,
      errorRatePct: 28.4,
      latencyMs: 4310,
      cpuPct: 87,
      cacheHitPct: 4,
      dbPoolPct: 89,
      status: "critical",
    };
    services["checkout-service"].metrics = {
      ...services["checkout-service"].metrics,
      errorRatePct: 22.0,
      latencyMs: 3760,
      cpuPct: 71,
      dbPoolPct: 84,
      status: "degraded",
    };
    services["redis-cache"].metrics = {
      ...services["redis-cache"].metrics,
      errorRatePct: 1.4,
      latencyMs: 88,
      cpuPct: 94,
      memoryPct: 97,
      cacheHitPct: 4,
      status: "critical",
    };
    services["redis-cache"].config.defaultTtlSec = 0;
    services["postgres-primary"].metrics = {
      ...services["postgres-primary"].metrics,
      errorRatePct: 6.2,
      latencyMs: 3250,
      cpuPct: 95,
      dbPoolPct: 91,
      rps: 18400,
      status: "critical",
    };

    const actions: RemediationAction[] = [
      {
        id: "rollback-redis-ttl-warm-keys",
        title: "Restore Redis TTL=300s, Raise Memory Cap & Warm Hot SKUs",
        description:
          "Reverts accidental TTL=0 cache config on redis-cache, increases maxmemory to 16GB, and pre-warms top 500 flash-sale SKU keys.",
        targetService: "redis-cache",
        category: "root_cause",
        riskLevel: "low",
        estimatedDurationSec: 12,
        rollbackPlan: "Revert redis.conf patch via ConfigMap history.",
        commandPreview:
          "redis-cli CONFIG SET maxmemory 16gb && shopnova-ctl cache apply-ttl 300 --warm-top-skus",
        effectSummary: "Restores cache hit rate from 4% to 95%, slashing Postgres QPS by 90% and latency to 140ms.",
      },
      {
        id: "enable-gateway-rate-limit",
        title: "Enable Aggressive API Gateway Rate Limiting (1,000 RPS)",
        description:
          "Throttles incoming flash-sale traffic at the edge to protect downstream services.",
        targetService: "api-gateway",
        category: "partial",
        riskLevel: "medium",
        estimatedDurationSec: 6,
        rollbackPlan: "Restore rateLimitRps=3000 on api-gateway.",
        commandPreview: "shopnova-ctl gateway set-ratelimit --rps 1000",
        effectSummary: "Rejects legitimate shoppers with 429s while cache hit rate stays broken at 5%.",
      },
      {
        id: "scale-api-gateway",
        title: "Autoscale API Gateway Replicas (6 -> 14 Pods)",
        description:
          "Adds 8 additional API Gateway pods to handle elevated CPU utilization (92%).",
        targetService: "api-gateway",
        category: "naive",
        riskLevel: "low",
        estimatedDurationSec: 20,
        rollbackPlan: "Scale api-gateway replicas back to 6.",
        commandPreview: "kubectl scale deployment/api-gateway --replicas=14 -n shopnova-prod",
        effectSummary: "Lets even more uncached requests flood Postgres Primary, worsening latency to 5,400ms!",
      },
    ];

    return {
      scenarioId,
      scenario: SCENARIO_LIST[1],
      activeFault: "cache_stampede",
      targetService: "redis-cache",
      decoyService: "api-gateway",
      resolved: false,
      tick: 3,
      services,
      logs: [
        {
          id: "l-cs-1",
          timestamp: "15:02:11Z",
          service: "api-gateway",
          level: "ERROR",
          message: "503 Service Unavailable on GET /v1/catalog/flash-sale — CPU at 92%, upstream slow",
          traceId: "tr-7201",
        },
        {
          id: "l-cs-2",
          timestamp: "15:02:14Z",
          service: "inventory-service",
          level: "WARN",
          message: "Cache MISS ratio 96% on hot SKU keys (sku:1042, sku:2099) — falling back to postgres-primary",
          traceId: "tr-7202",
        },
        {
          id: "l-cs-3",
          timestamp: "15:02:16Z",
          service: "redis-cache",
          level: "ERROR",
          message: "Immediate key expiration detected (defaultTtlSec=0); evictions=8400/s, hit_rate=4.1%",
          traceId: "tr-7203",
        },
        {
          id: "l-cs-4",
          timestamp: "15:02:18Z",
          service: "postgres-primary",
          level: "ERROR",
          message: "Read QPS spiked 9x (18,400 req/s) from inventory-service full-catalog queries",
          traceId: "tr-7204",
        },
      ],
      deployments: [
        {
          id: "dep-201",
          service: "redis-cache",
          version: "cfg-2026-11-27-b",
          timestamp: "8m ago",
          author: "flash-sale-ops",
          summary: "Update flash-sale cache refresh settings (typo: TTL_SECONDS=0)",
          diffSnippet: "- CACHE_TTL_SEC=300\n+ CACHE_TTL_SEC=0  # intended 30s for fresh stock",
        },
        {
          id: "dep-200",
          service: "api-gateway",
          version: "v4.2.0",
          timestamp: "4h ago",
          author: "platform-team",
          summary: "Routine TLS cipher suite update",
          diffSnippet: "tlsMinVersion: 'TLSv1.3'",
        },
      ],
      dbLocks: [],
      cacheStats: {
        hitRatePct: 4,
        evictionsPerSec: 8420,
        memoryUsedPct: 97,
        defaultTtlSec: 0,
        hotKeyMisses: ["sku:flash-1042", "sku:flash-2099", "sku:flash-3310", "catalog:featured"],
        configLastChangedBy: "flash-sale-ops (8m ago, cfg-2026-11-27-b)",
      },
      externalDeps: [
        {
          name: "Stripe-Sim Gateway",
          status: "healthy",
          latencyMs: 168,
          timeoutPct: 0.1,
          circuitBreakerEnabled: true,
          retryMultiplier: 2,
          fallbackProvider: "PayFlow-Sim",
          fallbackActive: false,
        },
      ],
      telemetryHistory: [
        ...baselineHistory(),
        {
          tick: 2,
          label: "T-1m",
          errorRatePct: 16.2,
          latencyMs: 2480,
          dbPoolPct: 76,
          memoryPct: 78,
          cacheHitPct: 18,
          eventTag: "TTL=0 Deployed",
        },
        {
          tick: 3,
          label: "Now",
          errorRatePct: 34.1,
          latencyMs: 4820,
          dbPoolPct: 91,
          memoryPct: 97,
          cacheHitPct: 4,
          eventTag: "Stampede Peak",
        },
      ],
      availableActions: actions,
      executedActionIds: [],
    };
  }

  if (scenarioId === "poison-deploy") {
    services["inventory-service"].version = "v2.14.3";
    services["inventory-service"].metrics = {
      ...services["inventory-service"].metrics,
      errorRatePct: 18.4,
      latencyMs: 1490,
      cpuPct: 74,
      memoryPct: 96,
      status: "critical",
    };
    services["checkout-service"].metrics = {
      ...services["checkout-service"].metrics,
      errorRatePct: 17.8,
      latencyMs: 1620,
      cpuPct: 52,
      status: "degraded",
    };
    services["api-gateway"].metrics = {
      ...services["api-gateway"].metrics,
      errorRatePct: 11.2,
      latencyMs: 1380,
      cpuPct: 44,
      status: "degraded",
    };

    const actions: RemediationAction[] = [
      {
        id: "rollback-inventory-v2-14-2",
        title: "Rollback Inventory Service to v2.14.2 & Drain Retry Queue",
        description:
          "Reverts buggy v2.14.3 release that introduced unbounded in-memory promo retry queue and cleanly drains stuck worker heap.",
        targetService: "inventory-service",
        category: "root_cause",
        riskLevel: "low",
        estimatedDurationSec: 18,
        rollbackPlan: "Re-deploy v2.14.3 only after bounded queue fix is merged.",
        commandPreview:
          "kubectl rollout undo deployment/inventory-service --to-revision=42 && shopnova-ctl queue drain promo-retries",
        effectSummary: "Stops 40MB/min memory leak immediately; heap stabilizes at 38% and OOMKills cease.",
      },
      {
        id: "flush-retry-queue-only",
        title: "Flush In-Memory Promo Retry Queue (Keep v2.14.3)",
        description:
          "Triggers admin endpoint to clear current heap backlog without reverting the latest deployment.",
        targetService: "inventory-service",
        category: "partial",
        riskLevel: "medium",
        estimatedDurationSec: 5,
        rollbackPlan: "None required; transient queue flush.",
        commandPreview: "curl -X POST http://inventory-service.internal/admin/flush-promo-queue",
        effectSummary: "Drops memory temporarily to 58%, but v2.14.3 continues leaking back to 86% within minutes.",
      },
      {
        id: "bump-inventory-memory-limit",
        title: "Double Inventory Container Memory Limit (1GB -> 2GB)",
        description:
          "Increases Kubernetes memory limit on inventory-service pods to prevent OOMKilled restarts.",
        targetService: "inventory-service",
        category: "naive",
        riskLevel: "low",
        estimatedDurationSec: 25,
        rollbackPlan: "Revert container memory limit back to 1024Mi.",
        commandPreview: "kubectl set resources deployment/inventory-service --limits=memory=2048Mi",
        effectSummary: "Delays crash briefly, but memory slope keeps rising steadily (+14%/tick) — leak unresolved!",
      },
    ];

    return {
      scenarioId,
      scenario: SCENARIO_LIST[2],
      activeFault: "memory_leak",
      targetService: "inventory-service",
      decoyService: "inventory-service",
      resolved: false,
      tick: 3,
      services,
      logs: [
        {
          id: "l-pd-1",
          timestamp: "16:20:04Z",
          service: "inventory-service",
          level: "FATAL",
          message: "Pod inventory-service-7b8c killed (OOMKilled exit code 137) — heap 998MB/1024MB",
          traceId: "tr-5501",
        },
        {
          id: "l-pd-2",
          timestamp: "16:20:09Z",
          service: "inventory-service",
          level: "ERROR",
          message: "Heap profile alert: PromoRetryQueue retained 482,100 objects (+40MB/min) since v2.14.3",
          traceId: "tr-5502",
        },
        {
          id: "l-pd-3",
          timestamp: "16:20:12Z",
          service: "checkout-service",
          level: "ERROR",
          message: "Upstream connection reset by inventory-service during stock reservation (18% failure rate)",
          traceId: "tr-5503",
        },
      ],
      deployments: [
        {
          id: "dep-302",
          service: "inventory-service",
          version: "v2.14.3",
          timestamp: "22m ago",
          author: "s.khan",
          summary: "Add automatic promo-code retry buffer for expired coupons",
          diffSnippet:
            "+ promoRetryBuffer.push(invalidCodeReq); // BUG: no max-size cap or TTL eviction on invalid promo codes",
        },
        {
          id: "dep-301",
          service: "checkout-service",
          version: "v3.8.0",
          timestamp: "2d ago",
          author: "a.raza",
          summary: "Add Apple Pay express checkout metrics",
          diffSnippet: "metrics.increment('apple_pay.init')",
        },
      ],
      dbLocks: [],
      cacheStats: {
        hitRatePct: 94,
        evictionsPerSec: 18,
        memoryUsedPct: 50,
        defaultTtlSec: 300,
        hotKeyMisses: [],
        configLastChangedBy: "infra-bot (3d ago)",
      },
      externalDeps: [
        {
          name: "Stripe-Sim Gateway",
          status: "healthy",
          latencyMs: 162,
          timeoutPct: 0.1,
          circuitBreakerEnabled: true,
          retryMultiplier: 2,
          fallbackProvider: "PayFlow-Sim",
          fallbackActive: false,
        },
      ],
      telemetryHistory: [
        ...baselineHistory(),
        {
          tick: 2,
          label: "T-1m",
          errorRatePct: 9.4,
          latencyMs: 840,
          dbPoolPct: 33,
          memoryPct: 79,
          cacheHitPct: 94,
          eventTag: "v2.14.3 Leaking",
        },
        {
          tick: 3,
          label: "Now",
          errorRatePct: 18.4,
          latencyMs: 1490,
          dbPoolPct: 35,
          memoryPct: 96,
          cacheHitPct: 94,
          eventTag: "OOMKill Loop",
        },
      ],
      availableActions: actions,
      executedActionIds: [],
    };
  }

  // Scenario 4: third-party-storm (default fallback)
  services["payment-worker"].metrics = {
    ...services["payment-worker"].metrics,
    errorRatePct: 54.6,
    latencyMs: 12100,
    cpuPct: 81,
    memoryPct: 74,
    status: "critical",
  };
  services["payment-worker"].config.circuitBreakerEnabled = false;
  services["payment-worker"].config.retryMultiplier = 5;

  services["checkout-service"].metrics = {
    ...services["checkout-service"].metrics,
    errorRatePct: 49.2,
    latencyMs: 10850,
    cpuPct: 79,
    status: "critical",
  };
  services["api-gateway"].metrics = {
    ...services["api-gateway"].metrics,
    errorRatePct: 44.8,
    latencyMs: 9640,
    cpuPct: 76,
    status: "critical",
  };

  const actions: RemediationAction[] = [
    {
      id: "enable-circuit-breaker-fallback",
      title: "Enable Circuit Breaker & Route to PayFlow-Sim Fallback",
      description:
        "Activates circuit breaker on payment-worker, dials retries from 5x down to 1x, and switches card auth traffic to healthy PayFlow-Sim provider.",
      targetService: "payment-worker",
      category: "root_cause",
      riskLevel: "low",
      estimatedDurationSec: 7,
      rollbackPlan: "Disable fallback flag once Stripe-Sim status page reports green for 15 minutes.",
      commandPreview:
        "shopnova-ctl payments set-policy --circuit-breaker=on --retries=1 --provider=PayFlow-Sim",
      effectSummary: "Breaks retry storm immediately; latency drops from 12,100ms to 245ms and error rate to 0.4%.",
    },
    {
      id: "increase-checkout-timeout",
      title: "Increase Checkout -> Payment Timeout (4s -> 15s)",
      description:
        "Extends client timeout on checkout-service to wait longer for slow Stripe-Sim responses.",
      targetService: "checkout-service",
      category: "partial",
      riskLevel: "high",
      estimatedDurationSec: 10,
      rollbackPlan: "Reset paymentTimeoutMs=4000.",
      commandPreview: "shopnova-ctl checkout set-timeout --payment-ms 15000",
      effectSummary: "Pins worker threads even longer; error rate stays 39% and latency exceeds 11,000ms.",
    },
    {
      id: "restart-api-gateway",
      title: "Restart API Gateway Pods",
      description:
        "Performs a rolling restart of api-gateway to clear edge 504 timeout states.",
      targetService: "api-gateway",
      category: "naive",
      riskLevel: "low",
      estimatedDurationSec: 16,
      rollbackPlan: "Stateless restart; no rollback needed.",
      commandPreview: "kubectl rollout restart deployment/api-gateway -n shopnova-prod",
      effectSummary: "Does nothing to fix Stripe-Sim retry storm; gateway saturates again within seconds.",
    },
  ];

  return {
    scenarioId: "third-party-storm",
    scenario: SCENARIO_LIST[3],
    activeFault: "third_party_storm",
    targetService: "payment-worker",
    decoyService: "api-gateway",
    resolved: false,
    tick: 3,
    services,
    logs: [
      {
        id: "l-tp-1",
        timestamp: "17:04:01Z",
        service: "api-gateway",
        level: "ERROR",
        message: "504 Gateway Timeout on /api/v1/checkout — worker thread pool 98% busy",
        traceId: "tr-8801",
      },
      {
        id: "l-tp-2",
        timestamp: "17:04:05Z",
        service: "checkout-service",
        level: "ERROR",
        message: "Payment authorization hung >10,800ms; downstream retry amplification detected",
        traceId: "tr-8802",
      },
      {
        id: "l-tp-3",
        timestamp: "17:04:07Z",
        service: "payment-worker",
        level: "ERROR",
        message: "External Stripe-Sim Gateway timeout (65% failing, p95=11,400ms); circuit_breaker=DISABLED, retries=5x",
        traceId: "tr-8803",
      },
    ],
    deployments: [
      {
        id: "dep-401",
        service: "payment-worker",
        version: "v2.9.1",
        timestamp: "1d ago",
        author: "payments-team",
        summary: "Temporarily disabled circuit breaker during sandbox load test (forgot to re-enable)",
        diffSnippet: "- circuitBreakerEnabled: true\n+ circuitBreakerEnabled: false\n+ retryMultiplier: 5",
      },
    ],
    dbLocks: [],
    cacheStats: {
      hitRatePct: 95,
      evictionsPerSec: 14,
      memoryUsedPct: 48,
      defaultTtlSec: 300,
      hotKeyMisses: [],
      configLastChangedBy: "infra-bot (3d ago)",
    },
    externalDeps: [
      {
        name: "Stripe-Sim Gateway",
        status: "critical",
        latencyMs: 11400,
        timeoutPct: 65,
        circuitBreakerEnabled: false,
        retryMultiplier: 5,
        fallbackProvider: "PayFlow-Sim",
        fallbackActive: false,
      },
      {
        name: "PayFlow-Sim Fallback",
        status: "healthy",
        latencyMs: 190,
        timeoutPct: 0.2,
        circuitBreakerEnabled: true,
        retryMultiplier: 1,
        fallbackProvider: "N/A",
        fallbackActive: false,
      },
    ],
    telemetryHistory: [
      ...baselineHistory(),
      {
        tick: 2,
        label: "T-1m",
        errorRatePct: 26.8,
        latencyMs: 5900,
        dbPoolPct: 36,
        memoryPct: 62,
        cacheHitPct: 95,
        eventTag: "Stripe-Sim Degraded",
      },
      {
        tick: 3,
        label: "Now",
        errorRatePct: 54.6,
        latencyMs: 12100,
        dbPoolPct: 41,
        memoryPct: 74,
        cacheHitPct: 95,
        eventTag: "Retry Storm Peak",
      },
    ],
    availableActions: actions,
    executedActionIds: [],
  };
}

export function createCustomChaosState(config: CustomChaosConfig): SimulationState {
  const services = createBaselineServices();
  const mult = config.severity === "critical" ? 1.0 : 0.65;
  const target = services[config.targetService];
  const decoyService: ServiceId =
    config.targetService === "api-gateway" ? "checkout-service" : "api-gateway";

  const errorPeak = Math.round(42 * mult * 10) / 10;
  const latencyPeak = Math.round(4600 * mult);
  const revLoss = Math.round(360 * mult);

  // Degrade target service + propagate upstream to api-gateway / checkout-service
  target.metrics = {
    ...target.metrics,
    errorRatePct: errorPeak,
    latencyMs: latencyPeak,
    cpuPct: Math.min(96, Math.round(86 * mult + 10)),
    memoryPct: config.faultType === "memory_leak" ? 95 : Math.min(90, Math.round(64 * mult + 20)),
    dbPoolPct: config.faultType === "db_lock" ? 97 : target.metrics.dbPoolPct,
    cacheHitPct: config.faultType === "cache_stampede" ? 6 : target.metrics.cacheHitPct,
    status: "critical",
  };

  services["api-gateway"].metrics = {
    ...services["api-gateway"].metrics,
    errorRatePct: Math.round(errorPeak * 0.8 * 10) / 10,
    latencyMs: Math.round(latencyPeak * 0.9),
    cpuPct: Math.min(91, Math.round(68 * mult + 15)),
    status: config.severity === "critical" ? "critical" : "degraded",
  };

  if (config.targetService !== "checkout-service") {
    services["checkout-service"].metrics = {
      ...services["checkout-service"].metrics,
      errorRatePct: Math.round(errorPeak * 0.85 * 10) / 10,
      latencyMs: Math.round(latencyPeak * 0.92),
      status: "degraded",
    };
  }

  const faultLabels: Record<FaultType, string> = {
    db_lock: "Database Table Lock Contention",
    cache_stampede: "Cache Eviction & Stampede",
    memory_leak: "Unbounded Heap Memory Leak",
    third_party_storm: "Downstream Retry Storm",
    error_spike: "Bad Release Error Spike",
  };

  const deployments: DeploymentRecord[] = [
    {
      id: "dep-custom-root",
      service: config.targetService,
      version: "v9.9.9-chaos",
      timestamp: "9m ago",
      author: "chaos-injector",
      summary: `Injected synthetic ${faultLabels[config.faultType]} on ${target.name}`,
      diffSnippet: `FAULT_MODE=${config.faultType} TARGET=${config.targetService} SEVERITY=${config.severity}`,
    },
  ];

  if (config.includeDecoyDeploy) {
    deployments.unshift({
      id: "dep-custom-decoy",
      service: decoyService,
      version: "v4.9.1-ui-cosmetic",
      timestamp: "4m ago",
      author: "frontend-bot",
      summary: "Cosmetic log-format update (unrelated decoy deploy)",
      diffSnippet: "// Cosmetic header badge tweak only — zero functional impact",
    });
  }

  const actions: RemediationAction[] = [
    {
      id: `custom-root-fix-${config.faultType}`,
      title: `Remediate ${faultLabels[config.faultType]} on ${target.name}`,
      description: `Applies targeted root-cause remediation directly to ${target.name} to eliminate ${faultLabels[config.faultType]} and restore healthy metrics.`,
      targetService: config.targetService,
      category: "root_cause",
      riskLevel: "low",
      estimatedDurationSec: 10,
      rollbackPlan: `Restore previous verified snapshot on ${target.name}.`,
      commandPreview: `shopnova-ctl remediate --service ${config.targetService} --fault ${config.faultType} --verify`,
      effectSummary: `Eliminates ${faultLabels[config.faultType]} completely; error rate drops to <0.5% and latency normalizes.`,
    },
    {
      id: `custom-partial-throttle`,
      title: `Apply Edge Rate Limiting on API Gateway`,
      description: `Sheds 30% of incoming traffic to ease pressure without fixing ${target.name}.`,
      targetService: "api-gateway",
      category: "partial",
      riskLevel: "medium",
      estimatedDurationSec: 8,
      rollbackPlan: "Remove temporary edge rate limit.",
      commandPreview: "shopnova-ctl gateway set-ratelimit --rps 950",
      effectSummary: "Reduces symptoms marginally, but underlying fault persists on target service.",
    },
    {
      id: `custom-naive-restart`,
      title: `Blind Rolling Restart of ${services[decoyService].name}`,
      description: `Restarts ${services[decoyService].name} pods to see if upstream errors clear.`,
      targetService: decoyService,
      category: "naive",
      riskLevel: "low",
      estimatedDurationSec: 15,
      rollbackPlan: "Stateless pod restart.",
      commandPreview: `kubectl rollout restart deployment/${decoyService} -n shopnova-prod`,
      effectSummary: "Brief 1-tick dip followed by full failure bounce-back because root cause is untouched.",
    },
  ];

  return {
    scenarioId: `custom-${config.targetService}-${config.faultType}`,
    scenario: {
      id: `custom-${config.targetService}-${config.faultType}`,
      title: `Custom Chaos: ${target.name}`,
      subtitle: `${faultLabels[config.faultType]} (${config.severity.toUpperCase()})`,
      badge: config.severity === "critical" ? "SEV-1 · Custom Chaos" : "SEV-2 · Custom Chaos",
      symptomSummary: `Synthetic ${faultLabels[config.faultType]} injected on ${target.name}. Error rate at ${errorPeak}%, latency ${latencyPeak}ms.`,
      revenueLossPerSec: revLoss,
      affectedUsersBase: Math.round(12500 * mult),
      isCustom: true,
    },
    activeFault: config.faultType,
    targetService: config.targetService,
    decoyService,
    resolved: false,
    tick: 3,
    services,
    logs: [
      {
        id: "l-cu-1",
        timestamp: "18:01:02Z",
        service: decoyService,
        level: "ERROR",
        message: `Upstream failure detected calling downstream path (${errorPeak}% errors, ${latencyPeak}ms)`,
        traceId: "tr-cu01",
      },
      {
        id: "l-cu-2",
        timestamp: "18:01:05Z",
        service: config.targetService,
        level: "FATAL",
        message: `Active fault: ${faultLabels[config.faultType]} degrading ${target.name} (error=${errorPeak}%, p95=${latencyPeak}ms)`,
        traceId: "tr-cu02",
      },
    ],
    deployments,
    dbLocks:
      config.faultType === "db_lock"
        ? [
            {
              pid: 51904,
              table: "orders",
              lockMode: "ACCESS EXCLUSIVE",
              query: `/* chaos-lock on ${config.targetService} */ LOCK TABLE orders IN ACCESS EXCLUSIVE MODE;`,
              waitingQueries: 118,
              durationSec: 215,
              blockedServices: [config.targetService, "checkout-service"],
            },
          ]
        : [],
    cacheStats: {
      hitRatePct: config.faultType === "cache_stampede" ? 6 : 95,
      evictionsPerSec: config.faultType === "cache_stampede" ? 7100 : 14,
      memoryUsedPct: config.faultType === "cache_stampede" ? 96 : 48,
      defaultTtlSec: config.faultType === "cache_stampede" ? 0 : 300,
      hotKeyMisses: config.faultType === "cache_stampede" ? ["sku:hot-01", "sku:hot-02"] : [],
      configLastChangedBy: config.faultType === "cache_stampede" ? "chaos-injector (9m ago)" : "infra-bot (3d ago)",
    },
    externalDeps: [
      {
        name: "Stripe-Sim Gateway",
        status: config.faultType === "third_party_storm" ? "critical" : "healthy",
        latencyMs: config.faultType === "third_party_storm" ? 10500 : 170,
        timeoutPct: config.faultType === "third_party_storm" ? 60 : 0.1,
        circuitBreakerEnabled: config.faultType !== "third_party_storm",
        retryMultiplier: config.faultType === "third_party_storm" ? 5 : 2,
        fallbackProvider: "PayFlow-Sim",
        fallbackActive: false,
      },
    ],
    telemetryHistory: [
      ...baselineHistory(),
      {
        tick: 2,
        label: "T-1m",
        errorRatePct: Math.round(errorPeak * 0.55 * 10) / 10,
        latencyMs: Math.round(latencyPeak * 0.55),
        dbPoolPct: config.faultType === "db_lock" ? 84 : 34,
        memoryPct: config.faultType === "memory_leak" ? 78 : 48,
        cacheHitPct: config.faultType === "cache_stampede" ? 24 : 95,
        eventTag: "Chaos Injected",
      },
      {
        tick: 3,
        label: "Now",
        errorRatePct: errorPeak,
        latencyMs: latencyPeak,
        dbPoolPct: config.faultType === "db_lock" ? 97 : 38,
        memoryPct: config.faultType === "memory_leak" ? 95 : 52,
        cacheHitPct: config.faultType === "cache_stampede" ? 6 : 95,
        eventTag: "Fault Peak",
      },
    ],
    availableActions: actions,
    executedActionIds: [],
  };
}
