"use client";

import Link from "next/link";
import { useCallback, useEffect, useRef, useState } from "react";
import { AlertCircle, ArrowRight, CheckCircle2, Play, Radio, Sparkles } from "lucide-react";
import { AgentFeed } from "@/components/AgentFeed";
import { ApprovalPanel } from "@/components/ApprovalPanel";
import { HowItWorksModal } from "@/components/HowItWorksModal";
import { ImpactHeader } from "@/components/ImpactHeader";
import { OrchestrationGraph } from "@/components/OrchestrationGraph";
import { PostmortemView } from "@/components/PostmortemView";
import { ScenarioSidebar } from "@/components/ScenarioSidebar";
import { ServiceTopologyPanel } from "@/components/ServiceTopologyPanel";
import { TelemetryCharts } from "@/components/TelemetryCharts";
import {
  createCustomChaosState,
  createHealthyBaselineState,
  createScenarioState,
} from "@/lib/simulation/scenarios";
import type {
  AgentLogEvent,
  CriticVerdict,
  CustomChaosConfig,
  DependencyAnalysis,
  EvidenceItem,
  MonitoringReport,
  NodeVisualState,
  OrchestrationNodeId,
  PostmortemReport,
  RecoveryPlan,
  RootCauseHypothesis,
  SimulationState,
  TokenUsageStats,
  ToolCallTrace,
  VerificationVerdict,
} from "@/lib/types";

const MAX_CRITIC_ROUNDS = 2;
const MAX_VERIFY_ROUNDS = 2;

function createInitialNodeStates(): Record<OrchestrationNodeId, NodeVisualState> {
  return {
    simulator: "idle",
    monitor: "idle",
    orchestrator: "idle",
    investigator: "idle",
    dependency: "idle",
    evidence: "idle",
    hypotheses: "idle",
    critic: "idle",
    planner: "idle",
    approval: "idle",
    engine: "idle",
    verifier: "idle",
    postmortem: "idle",
  };
}

function nowTime() {
  return new Date().toLocaleTimeString("en-US", {
    hour12: false,
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
  });
}

async function postJson<T>(url: string, body: unknown): Promise<T> {
  const res = await fetch(url, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
  const data = await res.json();
  if (!res.ok) {
    throw new Error(data?.error || `Request failed (${res.status})`);
  }
  return data as T;
}

export default function HomePage() {
  const [simState, setSimState] = useState<SimulationState>(() =>
    createHealthyBaselineState()
  );
  const [status, setStatus] = useState<
    "idle" | "running" | "awaiting_approval" | "resolved" | "error"
  >("idle");
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [autopilot, setAutopilot] = useState(false);
  const [showGuide, setShowGuide] = useState(false);

  const [nodeStates, setNodeStates] = useState<
    Record<OrchestrationNodeId, NodeVisualState>
  >(() => createInitialNodeStates());
  const [criticLoopCount, setCriticLoopCount] = useState(0);
  const [verifyLoopCount, setVerifyLoopCount] = useState(0);
  const [criticLoopActive, setCriticLoopActive] = useState(false);
  const [verifyLoopActive, setVerifyLoopActive] = useState(false);

  const [monitoringReport, setMonitoringReport] =
    useState<MonitoringReport | null>(null);
  const [evidence, setEvidence] = useState<EvidenceItem[]>([]);
  const [hypotheses, setHypotheses] = useState<RootCauseHypothesis[]>([]);
  const [criticVerdicts, setCriticVerdicts] = useState<CriticVerdict[]>([]);
  const [recoveryPlan, setRecoveryPlan] = useState<RecoveryPlan | null>(null);
  const [verificationHistory, setVerificationHistory] = useState<
    VerificationVerdict[]
  >([]);
  const [postmortem, setPostmortem] = useState<PostmortemReport | null>(null);
  const [events, setEvents] = useState<AgentLogEvent[]>([]);

  const [elapsedSec, setElapsedSec] = useState(0);
  const [totalRevenueLost, setTotalRevenueLost] = useState(0);
  const [totalTokens, setTotalTokens] = useState(0);
  const [pendingAutoAction, setPendingAutoAction] = useState<{
    runId: number;
    actionId: string;
    currentState: SimulationState;
    monReport: MonitoringReport;
    currentEvidence: EvidenceItem[];
    currentHypotheses: RootCauseHypothesis[];
    currentCritics: CriticVerdict[];
    currentVerifications: VerificationVerdict[];
    verifyAttemptNumber: number;
  } | null>(null);

  // Refs to keep latest values inside async workflow callbacks
  const autopilotRef = useRef(autopilot);
  useEffect(() => {
    autopilotRef.current = autopilot;
  }, [autopilot]);

  const elapsedRef = useRef(elapsedSec);
  const revenueRef = useRef(totalRevenueLost);
  const runIdRef = useRef(0);

  useEffect(() => {
    elapsedRef.current = elapsedSec;
  }, [elapsedSec]);

  useEffect(() => {
    revenueRef.current = totalRevenueLost;
  }, [totalRevenueLost]);

  // Live Business Impact & MTTR Ticker during active outage
  useEffect(() => {
    if (status !== "running" && status !== "awaiting_approval") return;
    const lossPerSec =
      monitoringReport?.estimatedRevenueLossPerSec ??
      simState.scenario.revenueLossPerSec;

    const timer = setInterval(() => {
      setElapsedSec((prev) => prev + 1);
      setTotalRevenueLost((prev) => prev + lossPerSec);
    }, 1000);

    return () => clearInterval(timer);
  }, [status, monitoringReport, simState.scenario.revenueLossPerSec]);

  const addUsage = useCallback((usage?: TokenUsageStats | TokenUsageStats[]) => {
    if (!usage) return;
    const list = Array.isArray(usage) ? usage : [usage];
    const sum = list.reduce((acc, u) => acc + (u?.totalTokens ?? 0), 0);
    if (sum > 0) setTotalTokens((prev) => prev + sum);
  }, []);

  const pushEvent = useCallback((ev: Omit<AgentLogEvent, "id" | "timestamp">) => {
    setEvents((prev) => [
      {
        ...ev,
        id: `ev-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        timestamp: nowTime(),
      },
      ...prev,
    ]);
  }, []);

  const setNodes = useCallback(
    (patch: Partial<Record<OrchestrationNodeId, NodeVisualState>>) => {
      setNodeStates((prev) => ({ ...prev, ...patch }));
    },
    []
  );

  const handleReset = useCallback(() => {
    runIdRef.current += 1;
    setSimState(createHealthyBaselineState());
    setStatus("idle");
    setErrorMsg(null);
    setNodeStates(createInitialNodeStates());
    setCriticLoopCount(0);
    setVerifyLoopCount(0);
    setCriticLoopActive(false);
    setVerifyLoopActive(false);
    setMonitoringReport(null);
    setEvidence([]);
    setHypotheses([]);
    setCriticVerdicts([]);
    setRecoveryPlan(null);
    setVerificationHistory([]);
    setPostmortem(null);
    setEvents([]);
    setElapsedSec(0);
    setTotalRevenueLost(0);
    setPendingAutoAction(null);
  }, []);

  // Core Investigate -> Critic Loop -> Recovery Planner pipeline
  const runInvestigationAndPlanning = useCallback(
    async (params: {
      runId: number;
      currentState: SimulationState;
      monReport: MonitoringReport;
      startingEvidence: EvidenceItem[];
      startingCritics: CriticVerdict[];
      startingVerifications: VerificationVerdict[];
      failedVerification?: VerificationVerdict | null;
      verifyAttemptNumber: number;
    }) => {
      const { runId, currentState, monReport } = params;
      let accEvidence = [...params.startingEvidence];
      let accCritics = [...params.startingCritics];
      let latestHypotheses: RootCauseHypothesis[] = [];
      let latestCritic: CriticVerdict | null = null;
      let latestDep: DependencyAnalysis | null = null;

      // Investigation <-> Critic Loop (bounded at MAX_CRITIC_ROUNDS)
      for (let round = 1; round <= MAX_CRITIC_ROUNDS; round++) {
        if (runIdRef.current !== runId) return;

        setCriticLoopActive(false);
        setVerifyLoopActive(false);
        setNodes({
          orchestrator: "completed",
          investigator: "active",
          dependency: "active",
        });

        pushEvent({
          nodeId: "orchestrator",
          agentName: "Incident Orchestrator",
          status: "running",
          round,
          title:
            round === 1 && !params.failedVerification
              ? "Dispatching Investigation & Dependency Agents in Parallel"
              : params.failedVerification && round === 1
                ? "Re-Opening Investigation After Verification Failure"
                : "Re-Dispatching Investigation Agent With Deep Subsystem Tools",
          detail:
            params.failedVerification && round === 1
              ? `Verification rejected "${params.failedVerification.executedActionTitle}". Orchestrator is routing failure evidence back to Investigation + Dependency Agents.`
              : round === 1
                ? "Running InvestigationAgent (Sonnet) and DependencyAgent (Haiku) concurrently to build Evidence Store."
                : `Critic Agent demanded deeper proof: ${latestCritic?.requiredFollowUpChecks.join("; ")}`,
        });

        const invResp: {
          newEvidence: EvidenceItem[];
          hypotheses: RootCauseHypothesis[];
          dependencyAnalysis: DependencyAnalysis;
          investigatorToolCalls: ToolCallTrace[];
          dependencyToolCalls: ToolCallTrace[];
          usages: TokenUsageStats[];
        } = await postJson("/api/agents/investigate", {
          state: currentState,
          monitoringReport: monReport,
          round: params.failedVerification ? 2 : round,
          existingEvidence: accEvidence,
          criticFeedback: latestCritic,
          failedVerification: params.failedVerification ?? null,
        });

        if (runIdRef.current !== runId) return;
        addUsage(invResp.usages);

        accEvidence = [...accEvidence, ...invResp.newEvidence];
        latestHypotheses = invResp.hypotheses;
        latestDep = invResp.dependencyAnalysis;

        setEvidence(accEvidence);
        setHypotheses(latestHypotheses);

        setNodes({
          investigator: "completed",
          dependency: "completed",
          evidence: "completed",
          hypotheses: "completed",
          critic: "active",
        });

        pushEvent({
          nodeId: "dependency",
          agentName: "Dependency Agent",
          model: "claude-haiku",
          status: "completed",
          round,
          title: `Blast Radius Mapped (${invResp.dependencyAnalysis.blastRadius.length} Services)`,
          detail: `${invResp.dependencyAnalysis.summary} Cascade: ${invResp.dependencyAnalysis.propagationPath[0] ?? ""}`,
          toolCalls: invResp.dependencyToolCalls,
        });

        pushEvent({
          nodeId: "investigator",
          agentName: "Investigation Agent",
          model: "claude-sonnet-5-5",
          status: "completed",
          round,
          title:
            latestHypotheses[0]?.title || "Updated Root Cause Hypotheses",
          detail: `Collected ${invResp.newEvidence.length} new evidence item(s). Top hypothesis (${latestHypotheses[0]?.confidence ?? 75}% confidence): ${latestHypotheses[0]?.reasoning ?? ""}`,
          toolCalls: invResp.investigatorToolCalls,
        });

        // Adversarial Critic Review
        const criticResp: {
          verdict: CriticVerdict;
          usage: TokenUsageStats;
        } = await postJson("/api/agents/critic", {
          state: currentState,
          hypotheses: latestHypotheses,
          evidence: accEvidence,
          dependencyAnalysis: latestDep,
          round: params.failedVerification ? MAX_CRITIC_ROUNDS : round,
          maxRounds: MAX_CRITIC_ROUNDS,
        });

        if (runIdRef.current !== runId) return;
        addUsage(criticResp.usage);

        const currentVerdict: CriticVerdict = criticResp.verdict;
        latestCritic = currentVerdict;
        accCritics = [...accCritics, currentVerdict];
        setCriticVerdicts(accCritics);

        if (
          currentVerdict.verdict === "INSUFFICIENT_EVIDENCE" &&
          round < MAX_CRITIC_ROUNDS
        ) {
          setCriticLoopCount((c) => c + 1);
          setCriticLoopActive(true);
          setNodes({ critic: "warning" });

          pushEvent({
            nodeId: "critic",
            agentName: "Critic Agent",
            model: "claude-sonnet-5-5",
            status: "warning",
            round,
            title: "REJECTED: Insufficient Evidence — Looping Back to Investigator",
            detail: `${currentVerdict.critiqueSummary} Challenges: ${currentVerdict.challenges.join(" | ")}`,
          });
          // Continue to round 2!
          continue;
        }

        // Hypothesis Verified!
        setCriticLoopActive(false);
        setNodes({ critic: "completed", planner: "active" });

        pushEvent({
          nodeId: "critic",
          agentName: "Critic Agent",
          model: "claude-sonnet-5-5",
          status: "completed",
          round,
          title: `HYPOTHESIS VERIFIED (${currentVerdict.confidenceScore}% Confidence)`,
          detail: `${currentVerdict.critiqueSummary}${
            currentVerdict.decoyTrapsFlagged.length > 0
              ? ` Ruled out decoy(s): ${currentVerdict.decoyTrapsFlagged.join(", ")}.`
              : ""
          }`,
        });
        break;
      }

      // Recovery Planner
      const planResp = await postJson<{
        plan: RecoveryPlan;
        usage: TokenUsageStats;
      }>("/api/agents/plan", {
        state: currentState,
        hypotheses: latestHypotheses,
        criticVerdict: latestCritic,
        failedVerifications: params.startingVerifications,
      });

      if (runIdRef.current !== runId) return;
      addUsage(planResp.usage);

      setRecoveryPlan(planResp.plan);
      setNodes({ planner: "completed", approval: "active" });

      pushEvent({
        nodeId: "planner",
        agentName: "Recovery Planner",
        model: "claude-sonnet-5-5",
        status: "completed",
        title: "Ranked Remediation Plan Ready",
        detail: `${planResp.plan.summary} Recommended: "${
          planResp.plan.options.find((o) => o.isRecommended)?.title ?? ""
        }".`,
      });

      if (autopilotRef.current) {
        // Queue Autopilot execution cleanly via state effect (no circular refs)
        setPendingAutoAction({
          runId,
          actionId: planResp.plan.recommendedActionId,
          currentState,
          monReport,
          currentEvidence: accEvidence,
          currentHypotheses: latestHypotheses,
          currentCritics: accCritics,
          currentVerifications: params.startingVerifications,
          verifyAttemptNumber: params.verifyAttemptNumber,
        });
      } else {
        setStatus("awaiting_approval");
      }
    },
    [addUsage, pushEvent, setNodes]
  );

  const executeAndVerify = useCallback(
    async (params: {
      runId: number;
      actionId: string;
      currentState: SimulationState;
      monReport: MonitoringReport;
      currentEvidence: EvidenceItem[];
      currentHypotheses: RootCauseHypothesis[];
      currentCritics: CriticVerdict[];
      currentVerifications: VerificationVerdict[];
      verifyAttemptNumber: number;
    }) => {
      const { runId, actionId, currentState, monReport } = params;
      setStatus("running");
      setErrorMsg(null);
      setNodes({ approval: "completed", engine: "active" });

      const chosen = currentState.availableActions.find((a) => a.id === actionId);
      pushEvent({
        nodeId: "engine",
        agentName: "Simulation Engine",
        status: "running",
        title: `Executing "${chosen?.title ?? actionId}" in Controlled Sandbox`,
        detail: `Mutating live microservice state and observing 3 post-action telemetry intervals (+15s, +30s, +45s).`,
      });

      setNodes({ engine: "completed", verifier: "active" });

      const verifyResp = await postJson<{
        nextState: SimulationState;
        verdict: VerificationVerdict;
        toolCalls: ToolCallTrace[];
        usage: TokenUsageStats;
      }>("/api/agents/verify", {
        state: currentState,
        actionId,
        hypotheses: params.currentHypotheses,
        round: params.verifyAttemptNumber,
      });

      if (runIdRef.current !== runId) return;
      addUsage(verifyResp.usage);

      setSimState(verifyResp.nextState);
      const updatedVerifications = [
        ...params.currentVerifications,
        verifyResp.verdict,
      ];
      setVerificationHistory(updatedVerifications);

      if (verifyResp.verdict.verdict === "NOT_RESOLVED") {
        setVerifyLoopCount((c) => c + 1);
        setVerifyLoopActive(true);
        setNodes({
          verifier: "rejected",
          orchestrator: "active",
          planner: "idle",
          approval: "idle",
        });

        pushEvent({
          nodeId: "verifier",
          agentName: "Verification Agent",
          model: "claude-haiku",
          status: "rejected",
          round: params.verifyAttemptNumber,
          title: `NOT RESOLVED — Action Failed SLA Check! Looping Back to Orchestrator`,
          detail: `${verifyResp.verdict.summary} ${verifyResp.verdict.reasonIfNotResolved ?? ""}`,
          toolCalls: verifyResp.toolCalls,
        });

        // Respect max verification loop cap to protect $25 budget
        if (params.verifyAttemptNumber <= MAX_VERIFY_ROUNDS) {
          await runInvestigationAndPlanning({
            runId,
            currentState: verifyResp.nextState,
            monReport,
            startingEvidence: params.currentEvidence,
            startingCritics: params.currentCritics,
            startingVerifications: updatedVerifications,
            failedVerification: verifyResp.verdict,
            verifyAttemptNumber: params.verifyAttemptNumber + 1,
          });
        } else {
          // Still let human pick the right fix from the panel without extra LLM loops
          setNodes({ approval: "active" });
          setStatus("awaiting_approval");
        }
        return;
      }

      // VERIFIED RESOLVED -> Generate Executive & Technical Postmortem
      setVerifyLoopActive(false);
      setNodes({ verifier: "completed", postmortem: "active" });

      pushEvent({
        nodeId: "verifier",
        agentName: "Verification Agent",
        model: "claude-haiku",
        status: "completed",
        title: "VERIFIED RESOLVED — All Metrics Returned Inside SLA",
        detail: verifyResp.verdict.summary,
        toolCalls: verifyResp.toolCalls,
      });

      const pmResp = await postJson<{
        postmortem: PostmortemReport;
        usage: TokenUsageStats;
      }>("/api/agents/postmortem", {
        state: verifyResp.nextState,
        monitoringReport: monReport,
        evidence: params.currentEvidence,
        hypotheses: params.currentHypotheses,
        criticVerdicts: params.currentCritics,
        verificationHistory: updatedVerifications,
        elapsedSec: elapsedRef.current,
        totalRevenueLost: revenueRef.current,
      });

      if (runIdRef.current !== runId) return;
      addUsage(pmResp.usage);

      setPostmortem(pmResp.postmortem);
      setNodes({ postmortem: "completed" });
      setStatus("resolved");

      pushEvent({
        nodeId: "postmortem",
        agentName: "Postmortem Generator",
        model: "claude-haiku",
        status: "completed",
        title: "Executive Brief & Technical Incident Report Generated",
        detail: pmResp.postmortem.executiveSummary.headline,
      });
    },
    [addUsage, pushEvent, runInvestigationAndPlanning, setNodes]
  );

  useEffect(() => {
    if (!pendingAutoAction) return;
    const job = pendingAutoAction;
    const timer = setTimeout(() => {
      setPendingAutoAction(null);
      void executeAndVerify(job).catch((err) => {
        if (runIdRef.current !== job.runId) return;
        const msg =
          err instanceof Error ? err.message : "Autopilot execution failed";
        setErrorMsg(msg);
        setStatus("error");
      });
    }, 0);
    return () => clearTimeout(timer);
  }, [pendingAutoAction, executeAndVerify]);

  const startIncidentRun = useCallback(
    async (initialState: SimulationState) => {
      const runId = runIdRef.current + 1;
      runIdRef.current = runId;

      setSimState(initialState);
      setStatus("running");
      setErrorMsg(null);
      setNodeStates({
        ...createInitialNodeStates(),
        simulator: "completed",
        monitor: "active",
      });
      setCriticLoopCount(0);
      setVerifyLoopCount(0);
      setCriticLoopActive(false);
      setVerifyLoopActive(false);
      setMonitoringReport(null);
      setEvidence([]);
      setHypotheses([]);
      setCriticVerdicts([]);
      setRecoveryPlan(null);
      setVerificationHistory([]);
      setPostmortem(null);
      setEvents([]);
      setElapsedSec(0);
      setTotalRevenueLost(initialState.scenario.revenueLossPerSec * 4);

      pushEvent({
        nodeId: "simulator",
        agentName: "Incident Simulator",
        status: "completed",
        title: `Fault Injected: ${initialState.scenario.title}`,
        detail: initialState.scenario.symptomSummary,
      });

      try {
        // Step 1: Monitoring Agent
        const monResp = await postJson<{
          report: MonitoringReport;
          toolCalls: ToolCallTrace[];
          usage: TokenUsageStats;
        }>("/api/agents/monitor", { state: initialState });

        if (runIdRef.current !== runId) return;
        addUsage(monResp.usage);
        setMonitoringReport(monResp.report);
        setNodes({ monitor: "completed", orchestrator: "active" });

        pushEvent({
          nodeId: "monitor",
          agentName: "Monitoring Agent",
          model: "claude-haiku",
          status: "completed",
          title: `${monResp.report.severity} Detected: ${monResp.report.headline}`,
          detail: `${monResp.report.businessImpactSummary} (${monResp.report.initialTriageNotes})`,
          toolCalls: monResp.toolCalls,
        });

        // Step 2+: Parallel Investigate + Dependency -> Critic Loop -> Recovery Planner
        await runInvestigationAndPlanning({
          runId,
          currentState: initialState,
          monReport: monResp.report,
          startingEvidence: [],
          startingCritics: [],
          startingVerifications: [],
          failedVerification: null,
          verifyAttemptNumber: 1,
        });
      } catch (err) {
        if (runIdRef.current !== runId) return;
        const msg =
          err instanceof Error ? err.message : "Unexpected agent error";
        setErrorMsg(msg);
        setStatus("error");
      }
    },
    [addUsage, pushEvent, runInvestigationAndPlanning, setNodes]
  );

  const handleLaunchScenario = useCallback(
    (scenarioId: string) => {
      const fresh = createScenarioState(scenarioId);
      void startIncidentRun(fresh);
    },
    [startIncidentRun]
  );

  // Auto-launch scenario if routed from /stream ("Send to AI Team & Resolve")
  const autoLaunchedRef = useRef(false);
  useEffect(() => {
    if (autoLaunchedRef.current || typeof window === "undefined") return;
    const params = new URLSearchParams(window.location.search);
    const sc = params.get("scenario");
    if (
      sc &&
      ["checkout-meltdown", "cache-stampede", "poison-deploy", "third-party-storm"].includes(sc)
    ) {
      autoLaunchedRef.current = true;
      window.history.replaceState({}, "", "/");
      const timer = setTimeout(() => {
        handleLaunchScenario(sc);
      }, 0);
      return () => clearTimeout(timer);
    }
  }, [handleLaunchScenario]);

  // Live incoming telemetry ticker strip on Command Center (100% deterministic, $0 LLM spend)
  const [liveFeedTick, setLiveFeedTick] = useState(1);
  useEffect(() => {
    const id = setInterval(() => {
      setLiveFeedTick((t) => t + 1);
    }, 1800);
    return () => clearInterval(id);
  }, []);

  const liveStreamPreview = (() => {
    const isOutage = status === "running" || status === "awaiting_approval";
    if (isOutage && simState.logs.length > 0) {
      const log = simState.logs[liveFeedTick % simState.logs.length];
      return {
        badge: log.level,
        service: log.service,
        text: log.message,
        stage: "ANOMALY DETECTED → AI PROCESSING",
        alert: true,
      };
    }
    const nominalSamples = [
      { service: "api-gateway", text: "GET /api/v2/catalog 200 OK · 1,452 req/s · p95 114ms" },
      { service: "checkout-service", text: "POST /api/v2/checkout 200 OK · order confirmed · 138ms" },
      { service: "postgres-primary", text: "SELECT orders_idx · DB pool 30% · 0 active locks" },
      { service: "redis-cache", text: "MGET product:hot:* · cache hit rate 96.2% · TTL 300s" },
      { service: "payment-worker", text: "POST /webhooks/stripe-auth 200 OK · 182ms" },
      { service: "inventory-service", text: "GET /api/v2/stock/sku-4821 200 OK · memory 38%" },
    ];
    const sample = nominalSamples[liveFeedTick % nominalSamples.length];
    return {
      badge: "INFO",
      service: sample.service,
      text: sample.text,
      stage: "INGESTED → SLA PASS",
      alert: false,
    };
  })();

  const handleLaunchCustomChaos = (config: CustomChaosConfig) => {
    const fresh = createCustomChaosState(config);
    void startIncidentRun(fresh);
  };

  const handleManualExecute = async (actionId: string) => {
    if (!monitoringReport) return;
    try {
      await executeAndVerify({
        runId: runIdRef.current,
        actionId,
        currentState: simState,
        monReport: monitoringReport,
        currentEvidence: evidence,
        currentHypotheses: hypotheses,
        currentCritics: criticVerdicts,
        currentVerifications: verificationHistory,
        verifyAttemptNumber: verificationHistory.length + 1,
      });
    } catch (err) {
      const msg =
        err instanceof Error ? err.message : "Execution verification failed";
      setErrorMsg(msg);
      setStatus("error");
    }
  };

  const isBusy = status === "running";

  // Plain-English live step narration for first-time / executive evaluators
  const activeStepIndex =
    status === "idle"
      ? 0
      : status === "resolved"
        ? 6
        : nodeStates.postmortem === "active"
          ? 6
          : nodeStates.verifier === "active" || nodeStates.engine === "active"
            ? 5
            : status === "awaiting_approval" || nodeStates.planner === "active"
              ? 4
              : nodeStates.critic === "active" || nodeStates.critic === "warning"
                ? 3
                : nodeStates.investigator === "active" || nodeStates.dependency === "active"
                  ? 2
                  : 1;

  const liveNarrative =
    status === "idle"
      ? "Click \"Start Guided Demo\" or pick any scenario on the left. You will watch 7 AI specialists diagnose a fake online-store crash, reject false alarms, and prove recovery."
      : status === "resolved"
        ? "Outage verified fixed! All store health metrics returned inside safe limits and revenue loss stopped. Review the plain-English Executive Brief below."
        : status === "awaiting_approval"
          ? "The AI team found and verified the root cause. Choose the Recommended Fix below—or test a Wrong Fix first to watch BLACKBOX catch the failure and loop back!"
          : verifyLoopActive
            ? "That fix did NOT heal the store! Verification Agent detected ongoing errors and sent the team back to fix the real cause."
            : criticLoopActive
              ? "Critic Agent rejected the first shallow guess (false alarm!) and sent the Investigation Agent back for deeper database/cache proof."
              : activeStepIndex === 1
                ? "Monitoring Agent is measuring how many customers and how much revenue are impacted right now..."
                : activeStepIndex === 2
                  ? "Investigation Agent and Dependency Agent are working in parallel—reading live logs, metrics, and service maps..."
                  : activeStepIndex === 3
                    ? "Critic Agent is cross-examining the evidence to make sure the team isn't fooled by a decoy clue..."
                    : activeStepIndex === 4
                      ? "Recovery Planner is ranking safe repair options with rollback plans..."
                      : activeStepIndex === 5
                        ? "Running the chosen repair on the live simulated store and checking whether metrics truly recover..."
                        : "Writing both a plain-English Executive Brief and a full Technical SRE Report...";

  const PIPELINE_STEPS = [
    { num: 1, label: "Detect Outage" },
    { num: 2, label: "Investigate" },
    { num: 3, label: "Challenge Guesses" },
    { num: 4, label: "Choose Fix" },
    { num: 5, label: "Verify Recovery" },
    { num: 6, label: "Final Report" },
  ];

  return (
    <div className="min-h-screen flex flex-col bg-[#0f131c]">
      <ImpactHeader
        status={status}
        severity={monitoringReport?.severity}
        scenarioTitle={simState.scenario.title}
        revenueLossPerSec={
          monitoringReport?.estimatedRevenueLossPerSec ??
          simState.scenario.revenueLossPerSec
        }
        totalRevenueLost={totalRevenueLost}
        affectedUsers={
          monitoringReport?.affectedUsers ?? simState.scenario.affectedUsersBase
        }
        elapsedSec={elapsedSec}
        autopilot={autopilot}
        onToggleAutopilot={setAutopilot}
        onReset={handleReset}
        onOpenGuide={() => setShowGuide(true)}
        totalTokens={totalTokens}
      />

      <main className="mx-auto w-full max-w-[1600px] flex-1 px-5 py-4">
        {/* Crystal-Clear Problem & Live Progress Banner for First-Time Evaluators */}
        <section className="mb-4 rounded-xl border border-slate-700/80 bg-gradient-to-r from-[#172033] via-[#161c2a] to-[#172033] p-4 shadow-md">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div className="max-w-3xl">
              <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-sky-300">
                <Sparkles className="h-3.5 w-3.5" />
                {status === "idle"
                  ? "Problem Solved: Stopping Costly Outage Guesswork"
                  : `Live Status · Step ${activeStepIndex} of 6`}
              </div>
              <p className="mt-1 text-sm font-medium leading-relaxed text-white">
                {status === "idle" ? (
                  <>
                    When an online business crashes, teams lose thousands of
                    dollars chasing false alarms.{" "}
                    <strong className="text-sky-300">BLACKBOX</strong> uses a
                    self-checking AI team that investigates, challenges weak
                    guesses, tests repairs, and proves real recovery.
                  </>
                ) : (
                  liveNarrative
                )}
              </p>
            </div>

            {status === "idle" && (
              <div className="flex flex-wrap items-center gap-2 shrink-0">
                <Link
                  href="/stream"
                  className="inline-flex items-center gap-1.5 rounded-lg border border-slate-500/80 bg-slate-800/90 px-3.5 py-2.5 text-xs font-bold text-white hover:border-sky-400 hover:bg-slate-700 transition"
                >
                  <Radio className="h-3.5 w-3.5 text-emerald-400 animate-pulse" />
                  Watch Live Data Stream
                </Link>
                <button
                  type="button"
                  onClick={() => handleLaunchScenario("checkout-meltdown")}
                  className="inline-flex items-center gap-2 rounded-lg bg-sky-400 px-4 py-2.5 text-xs font-extrabold text-slate-950 shadow-lg shadow-sky-500/20 hover:bg-sky-300 transition"
                >
                  <Play className="h-3.5 w-3.5 fill-current" />
                  Start Guided Demo (Checkout Crash)
                </button>
              </div>
            )}
          </div>

          {/* Live Incoming Simulation Data Ticker */}
          <div className="mt-3 flex flex-wrap items-center justify-between gap-2 rounded-lg border border-slate-700/80 bg-[#101521] px-3 py-2 text-xs">
            <div className="flex min-w-0 flex-1 items-center gap-2 font-mono">
              <span
                className={`flex shrink-0 items-center gap-1.5 rounded px-1.5 py-0.5 text-[10px] font-extrabold ${
                  liveStreamPreview.alert
                    ? "bg-rose-500/25 text-rose-200 border border-rose-400/50"
                    : "bg-emerald-500/20 text-emerald-200 border border-emerald-400/40"
                }`}
              >
                <span
                  className={`h-1.5 w-1.5 rounded-full ${
                    liveStreamPreview.alert
                      ? "bg-rose-400 animate-ping"
                      : "bg-emerald-400 animate-pulse"
                  }`}
                />
                LIVE STREAM #{liveFeedTick}
              </span>
              <span className="shrink-0 rounded bg-slate-800 px-1.5 py-0.5 text-[11px] font-semibold text-sky-300">
                {liveStreamPreview.service}
              </span>
              <span className="truncate text-slate-200">
                {liveStreamPreview.text}
              </span>
            </div>

            <div className="flex shrink-0 items-center gap-2">
              <span
                className={`hidden md:inline rounded border px-2 py-0.5 font-mono text-[10px] font-bold ${
                  liveStreamPreview.alert
                    ? "border-amber-400/50 bg-amber-500/15 text-amber-200"
                    : "border-slate-600 bg-slate-800 text-slate-200"
                }`}
              >
                {liveStreamPreview.stage}
              </span>
              <Link
                href="/stream"
                className="inline-flex items-center gap-1 text-xs font-bold text-sky-300 hover:text-sky-200 whitespace-nowrap"
              >
                Inspect Raw → Processed
                <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            </div>
          </div>

          {/* 6-Step Visual Progress Tracker */}
          <div className="mt-3.5 grid grid-cols-2 gap-2 border-t border-slate-700/70 pt-3 sm:grid-cols-3 lg:grid-cols-6">
            {PIPELINE_STEPS.map((step) => {
              const isDone = activeStepIndex > step.num || status === "resolved";
              const isCurrent =
                activeStepIndex === step.num && status !== "resolved";
              return (
                <div
                  key={step.num}
                  className={`flex items-center gap-2 rounded-lg border px-2.5 py-1.5 text-xs font-semibold transition ${
                    isDone
                      ? "border-emerald-400/40 bg-emerald-500/15 text-emerald-200"
                      : isCurrent
                        ? "border-sky-400 bg-sky-500/20 text-white"
                        : "border-slate-700/70 bg-[#111622] text-slate-300"
                  }`}
                >
                  {isDone ? (
                    <CheckCircle2 className="h-3.5 w-3.5 shrink-0 text-emerald-400" />
                  ) : (
                    <span
                      className={`flex h-4 w-4 shrink-0 items-center justify-center rounded-full font-mono text-[10px] font-bold ${
                        isCurrent
                          ? "bg-sky-400 text-slate-950"
                          : "bg-slate-700 text-slate-200"
                      }`}
                    >
                      {step.num}
                    </span>
                  )}
                  <span className="truncate">{step.label}</span>
                </div>
              );
            })}
          </div>
        </section>

        {errorMsg && (
          <div className="mb-4 flex items-center gap-2 rounded-xl border border-rose-400/60 bg-rose-950/50 px-4 py-3 text-xs font-medium text-rose-100">
            <AlertCircle className="h-4 w-4 shrink-0 text-rose-400" />
            <span>
              <strong>Pipeline Error:</strong> {errorMsg}
            </span>
          </div>
        )}

        {/* Postmortem Banner when resolved */}
        {postmortem && (
          <div className="mb-4">
            <PostmortemView report={postmortem} />
          </div>
        )}

        {/* Approval Drawer prominently shown when awaiting human decision */}
        {status === "awaiting_approval" && recoveryPlan && (
          <div className="mb-4">
            <ApprovalPanel
              plan={recoveryPlan}
              executedActionIds={simState.executedActionIds}
              isExecuting={isBusy}
              onExecute={handleManualExecute}
            />
          </div>
        )}

        {/* Balanced 3-Column Studio Grid */}
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-12 lg:items-stretch">
          {/* Left: Step 1 Scenarios + Custom Outage Builder */}
          <div className="lg:col-span-3">
            <ScenarioSidebar
              simState={simState}
              isBusy={isBusy}
              onLaunchScenario={handleLaunchScenario}
              onLaunchCustomChaos={handleLaunchCustomChaos}
            />
          </div>

          {/* Center: Step 2 Live AI Team Flowchart */}
          <div className="lg:col-span-4">
            <OrchestrationGraph
              nodeStates={nodeStates}
              criticLoopCount={criticLoopCount}
              verifyLoopCount={verifyLoopCount}
              criticLoopActive={criticLoopActive}
              verifyLoopActive={verifyLoopActive}
              evidenceCount={evidence.length}
              topConfidence={hypotheses[0]?.confidence}
            />
          </div>

          {/* Right: Live Store Health + Step 3 AI Findings + 6 Simulated Systems */}
          <div className="flex flex-col gap-4 lg:col-span-5">
            <TelemetryCharts
              history={simState.telemetryHistory}
              resolved={simState.resolved}
            />
            <AgentFeed
              events={events}
              evidence={evidence}
              hypotheses={hypotheses}
              criticVerdicts={criticVerdicts}
              verificationHistory={verificationHistory}
              onRunFlagship={() => handleLaunchScenario("checkout-meltdown")}
              isBusy={isBusy}
            />
            <ServiceTopologyPanel simState={simState} />
          </div>
        </div>
      </main>

      <footer className="border-t border-slate-800 py-3.5 text-center text-xs text-slate-400">
        BLACKBOX · Autonomous AI Incident Response · Built for SSI Agent-A-Thon
        2026 · 100% Synthetic ShopNova Simulator
      </footer>

      <HowItWorksModal open={showGuide} onClose={() => setShowGuide(false)} />
    </div>
  );
}
