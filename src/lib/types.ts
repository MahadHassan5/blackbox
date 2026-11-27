export type ServiceId =
  | "api-gateway"
  | "checkout-service"
  | "payment-worker"
  | "inventory-service"
  | "postgres-primary"
  | "redis-cache";

export type FaultType =
  | "db_lock"
  | "cache_stampede"
  | "memory_leak"
  | "third_party_storm"
  | "error_spike";

export type ServiceHealthStatus = "healthy" | "degraded" | "critical";

export interface ServiceMetrics {
  errorRatePct: number;
  latencyMs: number;
  cpuPct: number;
  memoryPct: number;
  dbPoolPct: number;
  cacheHitPct: number;
  rps: number;
  status: ServiceHealthStatus;
}

export interface ServiceNode {
  id: ServiceId;
  name: string;
  role: string;
  version: string;
  dependencies: ServiceId[];
  metrics: ServiceMetrics;
  config: Record<string, string | number | boolean>;
}

export interface LogEntry {
  id: string;
  timestamp: string;
  service: ServiceId;
  level: "INFO" | "WARN" | "ERROR" | "FATAL";
  message: string;
  traceId: string;
}

export interface DeploymentRecord {
  id: string;
  service: ServiceId;
  version: string;
  timestamp: string;
  author: string;
  summary: string;
  diffSnippet: string;
}

export interface DbLockInfo {
  pid: number;
  table: string;
  lockMode: string;
  query: string;
  waitingQueries: number;
  durationSec: number;
  blockedServices: ServiceId[];
}

export interface CacheStatsInfo {
  hitRatePct: number;
  evictionsPerSec: number;
  memoryUsedPct: number;
  defaultTtlSec: number;
  hotKeyMisses: string[];
  configLastChangedBy: string;
}

export interface ExternalDepInfo {
  name: string;
  status: ServiceHealthStatus;
  latencyMs: number;
  timeoutPct: number;
  circuitBreakerEnabled: boolean;
  retryMultiplier: number;
  fallbackProvider: string;
  fallbackActive: boolean;
}

export interface TelemetryPoint {
  tick: number;
  label: string;
  errorRatePct: number;
  latencyMs: number;
  dbPoolPct: number;
  memoryPct: number;
  cacheHitPct: number;
  eventTag?: string;
}

export interface RemediationAction {
  id: string;
  title: string;
  description: string;
  targetService: ServiceId;
  category: "root_cause" | "partial" | "naive";
  riskLevel: "low" | "medium" | "high";
  estimatedDurationSec: number;
  rollbackPlan: string;
  commandPreview: string;
  effectSummary: string;
}

export interface ScenarioMetadata {
  id: string;
  title: string;
  subtitle: string;
  badge: string;
  symptomSummary: string;
  revenueLossPerSec: number;
  affectedUsersBase: number;
  isCustom?: boolean;
}

export interface CustomChaosConfig {
  targetService: ServiceId;
  faultType: FaultType;
  severity: "high" | "critical";
  includeDecoyDeploy: boolean;
}

export interface SimulationState {
  scenarioId: string;
  scenario: ScenarioMetadata;
  activeFault: FaultType;
  targetService: ServiceId;
  decoyService: ServiceId;
  resolved: boolean;
  tick: number;
  services: Record<ServiceId, ServiceNode>;
  logs: LogEntry[];
  deployments: DeploymentRecord[];
  dbLocks: DbLockInfo[];
  cacheStats: CacheStatsInfo;
  externalDeps: ExternalDepInfo[];
  telemetryHistory: TelemetryPoint[];
  availableActions: RemediationAction[];
  executedActionIds: string[];
}

export interface ToolCallTrace {
  tool: string;
  args: Record<string, unknown>;
  resultPreview: string;
}

export interface EvidenceItem {
  id: string;
  sourceAgent: "InvestigationAgent" | "DependencyAgent" | "VerificationAgent";
  tool: string;
  service?: ServiceId;
  finding: string;
  severity: "info" | "warning" | "critical";
  round: number;
}

export interface RootCauseHypothesis {
  id: string;
  title: string;
  targetService: ServiceId;
  confidence: number;
  reasoning: string;
  supportingEvidenceIds: string[];
  isPrimary: boolean;
}

export interface MonitoringReport {
  severity: "SEV-1" | "SEV-2" | "SEV-3";
  headline: string;
  affectedServices: ServiceId[];
  businessImpactSummary: string;
  initialTriageNotes: string;
  estimatedRevenueLossPerSec: number;
  affectedUsers: number;
}

export interface DependencyAnalysis {
  blastRadius: ServiceId[];
  propagationPath: string[];
  suspectedBottleneck: ServiceId;
  summary: string;
}

export interface CriticVerdict {
  verdict: "HYPOTHESIS_VERIFIED" | "INSUFFICIENT_EVIDENCE";
  confidenceScore: number;
  critiqueSummary: string;
  challenges: string[];
  requiredFollowUpChecks: string[];
  decoyTrapsFlagged: string[];
}

export interface PlannedRecoveryOption {
  actionId: string;
  title: string;
  targetService: ServiceId;
  rank: number;
  isRecommended: boolean;
  categoryHint: "root_cause" | "partial" | "naive";
  rationale: string;
  riskLevel: "low" | "medium" | "high";
  blastRadius: string;
  rollbackPlan: string;
  commandPreview: string;
}

export interface RecoveryPlan {
  summary: string;
  recommendedActionId: string;
  options: PlannedRecoveryOption[];
}

export interface VerificationVerdict {
  verdict: "RESOLVED" | "NOT_RESOLVED";
  executedActionId: string;
  executedActionTitle: string;
  summary: string;
  metricsComparison: {
    beforeErrorPct: number;
    afterErrorPct: number;
    beforeLatencyMs: number;
    afterLatencyMs: number;
    beforeKeyMetric: string;
    afterKeyMetric: string;
  };
  reasonIfNotResolved?: string;
  nextInvestigationHint?: string;
}

export interface PostmortemReport {
  executiveSummary: {
    headline: string;
    plainEnglishCause: string;
    businessImpact: string;
    howItWasFixed: string;
    revenueProtectedSummary: string;
    keyTakeaways: string[];
  };
  technicalReport: {
    incidentTitle: string;
    rootCause: string;
    timeline: Array<{ time: string; actor: string; event: string }>;
    evidenceSummary: string[];
    remediationAudit: string[];
    preventiveActions: Array<{
      priority: "P0" | "P1" | "P2";
      action: string;
      owner: string;
    }>;
  };
}

export type OrchestrationNodeId =
  | "simulator"
  | "monitor"
  | "orchestrator"
  | "investigator"
  | "dependency"
  | "evidence"
  | "hypotheses"
  | "critic"
  | "planner"
  | "approval"
  | "engine"
  | "verifier"
  | "postmortem";

export type NodeVisualState =
  | "idle"
  | "active"
  | "completed"
  | "warning"
  | "rejected";

export interface AgentLogEvent {
  id: string;
  timestamp: string;
  nodeId: OrchestrationNodeId;
  agentName: string;
  model?: string;
  status: "running" | "completed" | "warning" | "rejected";
  title: string;
  detail: string;
  toolCalls?: ToolCallTrace[];
  round?: number;
}

export interface TokenUsageStats {
  promptTokens: number;
  completionTokens: number;
  totalTokens: number;
  model: string;
}
