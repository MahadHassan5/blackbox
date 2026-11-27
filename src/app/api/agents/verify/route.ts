import { NextResponse } from "next/server";
import { runJsonCompletion } from "@/lib/litellm";
import {
  executeAgentTool,
  executeRemediationInEngine,
} from "@/lib/simulation/engine";
import type {
  RootCauseHypothesis,
  SimulationState,
  ToolCallTrace,
  VerificationVerdict,
} from "@/lib/types";

export const maxDuration = 60;

export async function POST(req: Request) {
  try {
    const body = (await req.json()) as {
      state: SimulationState;
      actionId: string;
      hypotheses: RootCauseHypothesis[];
      round?: number;
    };

    // 1. Execute remediation against the controlled deterministic Simulation Engine
    const execResult = executeRemediationInEngine(body.state, body.actionId);
    const { nextState, action, beforeMetrics, afterMetrics, newTicks } = execResult;

    // 2. Verification Agent inspects real post-action metrics & logs from the mutated state
    const postMetricsTool = executeAgentTool(nextState, "get_service_metrics", {
      service: "all",
    });
    const postLogsTool = executeAgentTool(nextState, "query_logs", {});

    const toolCalls: ToolCallTrace[] = [
      {
        tool: postMetricsTool.tool,
        args: postMetricsTool.args,
        resultPreview: postMetricsTool.preview,
      },
      {
        tool: postLogsTool.tool,
        args: postLogsTool.args,
        resultPreview: postLogsTool.preview,
      },
    ];

    // Objective ground-truth SLA gate from real simulation state
    const metricsActuallyHealthy =
      afterMetrics.maxErrorPct < 2.0 &&
      afterMetrics.maxLatencyMs < 400 &&
      afterMetrics.unhealthyServices.length === 0;

    const beforeKeyMetric =
      body.state.activeFault === "db_lock"
        ? `DB Pool ${beforeMetrics.dbPoolPct}%`
        : body.state.activeFault === "cache_stampede"
          ? `Cache Hit ${beforeMetrics.cacheHitPct}%`
          : body.state.activeFault === "memory_leak"
            ? `Memory ${beforeMetrics.invMemoryPct}%`
            : `Latency ${beforeMetrics.maxLatencyMs}ms`;

    const afterKeyMetric =
      body.state.activeFault === "db_lock"
        ? `DB Pool ${afterMetrics.dbPoolPct}%`
        : body.state.activeFault === "cache_stampede"
          ? `Cache Hit ${afterMetrics.cacheHitPct}%`
          : body.state.activeFault === "memory_leak"
            ? `Memory ${afterMetrics.invMemoryPct}%`
            : `Latency ${afterMetrics.maxLatencyMs}ms`;

    const { data, usage } = await runJsonCompletion<{
      verdict: "RESOLVED" | "NOT_RESOLVED";
      summary: string;
      reasonIfNotResolved?: string;
      nextInvestigationHint?: string;
    }>({
      tier: "haiku",
      maxTokens: 900,
      temperature: 0.1,
      system: `You are the Verification Agent inside BLACKBOX (Autonomous Incident Intelligence).
Compare BEFORE vs AFTER telemetry observed from the controlled Simulation Engine after executing a remediation action.
SLA Recovery Criteria: maxErrorPct < 2.0%, maxLatencyMs < 400ms, AND zero unhealthy services.
NEVER claim RESOLVED if post-action metrics violate SLA or show a relapse across the 3 post-action ticks!

Return ONLY valid JSON:
{
  "verdict": "RESOLVED" | "NOT_RESOLVED",
  "summary": "2 clear sentences citing the exact before-and-after metric delta",
  "reasonIfNotResolved": "Only when NOT_RESOLVED: explain why this action failed to cure the root cause",
  "nextInvestigationHint": "Only when NOT_RESOLVED: concrete instruction to hand back to Incident Orchestrator"
}`,
      user: JSON.stringify({
        executedAction: {
          id: action.id,
          title: action.title,
          targetService: action.targetService,
        },
        beforeMetrics,
        afterMetrics,
        threePostActionTicks: newTicks,
        postActionLogs: postLogsTool.result,
        slaGatePassed: metricsActuallyHealthy,
      }),
    });

    // Hard-bind verdict to real simulation metrics so LLM can NEVER hallucinate recovery
    const finalVerdict: VerificationVerdict["verdict"] = metricsActuallyHealthy
      ? "RESOLVED"
      : "NOT_RESOLVED";

    const verdict: VerificationVerdict = {
      verdict: finalVerdict,
      executedActionId: action.id,
      executedActionTitle: action.title,
      summary:
        data.summary ||
        (finalVerdict === "RESOLVED"
          ? `Error rate dropped from ${beforeMetrics.maxErrorPct}% to ${afterMetrics.maxErrorPct}% and p95 latency recovered to ${afterMetrics.maxLatencyMs}ms. Incident verified resolved.`
          : `After executing "${action.title}", error rate remained elevated at ${afterMetrics.maxErrorPct}% and latency at ${afterMetrics.maxLatencyMs}ms. Looping back to Incident Orchestrator.`),
      metricsComparison: {
        beforeErrorPct: beforeMetrics.maxErrorPct,
        afterErrorPct: afterMetrics.maxErrorPct,
        beforeLatencyMs: beforeMetrics.maxLatencyMs,
        afterLatencyMs: afterMetrics.maxLatencyMs,
        beforeKeyMetric,
        afterKeyMetric,
      },
      reasonIfNotResolved:
        finalVerdict === "NOT_RESOLVED"
          ? data.reasonIfNotResolved || action.effectSummary
          : undefined,
      nextInvestigationHint:
        finalVerdict === "NOT_RESOLVED"
          ? data.nextInvestigationHint ||
            "Exclude the failed naive mitigation and target the verified underlying bottleneck."
          : undefined,
    };

    return NextResponse.json({
      nextState,
      verdict,
      toolCalls,
      usage,
    });
  } catch (err) {
    console.error("[verify route error]", err);
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Verification Agent failed" },
      { status: 500 }
    );
  }
}
