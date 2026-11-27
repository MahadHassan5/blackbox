import { NextResponse } from "next/server";
import type OpenAI from "openai";
import {
  extractJsonFromText,
  getLiteLLMClient,
  MODELS,
  runJsonCompletion,
} from "@/lib/litellm";
import { executeAgentTool, type AgentToolName } from "@/lib/simulation/engine";
import type {
  CriticVerdict,
  DependencyAnalysis,
  EvidenceItem,
  MonitoringReport,
  RootCauseHypothesis,
  ServiceId,
  SimulationState,
  TokenUsageStats,
  ToolCallTrace,
  VerificationVerdict,
} from "@/lib/types";

export const maxDuration = 60;

const TIER1_TOOLS: OpenAI.Chat.Completions.ChatCompletionTool[] = [
  {
    type: "function",
    function: {
      name: "get_service_metrics",
      description: "Fetch live metrics (error rate, latency, CPU, memory, DB pool, cache hit) for one service or 'all'.",
      parameters: {
        type: "object",
        properties: {
          service: {
            type: "string",
            enum: [
              "all",
              "api-gateway",
              "checkout-service",
              "payment-worker",
              "inventory-service",
              "postgres-primary",
              "redis-cache",
            ],
          },
        },
      },
    },
  },
  {
    type: "function",
    function: {
      name: "query_logs",
      description: "Query recent synthetic production logs for a specific service.",
      parameters: {
        type: "object",
        properties: {
          service: {
            type: "string",
            enum: [
              "api-gateway",
              "checkout-service",
              "payment-worker",
              "inventory-service",
              "postgres-primary",
              "redis-cache",
            ],
          },
          level: { type: "string", enum: ["INFO", "WARN", "ERROR", "FATAL"] },
        },
      },
    },
  },
  {
    type: "function",
    function: {
      name: "get_recent_deployments",
      description: "Inspect recent code deployments, config changes, and diff snippets across services.",
      parameters: { type: "object", properties: {} },
    },
  },
];

const DEEP_SUBSYSTEM_TOOLS: OpenAI.Chat.Completions.ChatCompletionTool[] = [
  {
    type: "function",
    function: {
      name: "inspect_db_locks",
      description: "Inspect active PostgreSQL locks, blocked queries, holder PIDs, and DB connection pool saturation.",
      parameters: { type: "object", properties: {} },
    },
  },
  {
    type: "function",
    function: {
      name: "inspect_cache_stats",
      description: "Inspect Redis cache hit rate, eviction rate, memory utilization, TTL configuration, and hot key misses.",
      parameters: { type: "object", properties: {} },
    },
  },
  {
    type: "function",
    function: {
      name: "inspect_external_dependencies",
      description: "Inspect third-party external provider health, timeouts, circuit breaker settings, retry multipliers, and fallback readiness.",
      parameters: { type: "object", properties: {} },
    },
  },
];

interface InvestigationLlmOutput {
  evidence: Array<{
    id: string;
    tool: string;
    service?: ServiceId;
    finding: string;
    severity: "info" | "warning" | "critical";
  }>;
  hypotheses: RootCauseHypothesis[];
}

async function runInvestigationAgent(params: {
  state: SimulationState;
  monitoringReport: MonitoringReport;
  round: number;
  existingEvidence: EvidenceItem[];
  criticFeedback?: CriticVerdict | null;
  failedVerification?: VerificationVerdict | null;
}): Promise<{
  evidence: EvidenceItem[];
  hypotheses: RootCauseHypothesis[];
  toolCalls: ToolCallTrace[];
  usage: TokenUsageStats;
}> {
  const client = getLiteLLMClient();
  const model = MODELS.sonnet;
  const toolCalls: ToolCallTrace[] = [];

  // Round 1 uses Tier-1 observability tools; Round 2+ (after Critic or Verification loop-back)
  // unlocks deep subsystem inspection tools so the Critic loop genuinely drives deeper proof.
  const tools =
    params.round === 1 && !params.failedVerification
      ? TIER1_TOOLS
      : [...TIER1_TOOLS, ...DEEP_SUBSYSTEM_TOOLS];

  const systemPrompt = `You are the Investigation Agent in BLACKBOX (Autonomous Incident Intelligence).
Your job: call diagnostic tools to gather concrete evidence about the active ShopNova production outage, then output structured evidence items and ranked root-cause hypotheses.
Round ${params.round}: ${
    params.round === 1 && !params.failedVerification
      ? "Perform fast initial triage using service metrics, logs, and recent deployments. Be honest about what you still have NOT directly verified (lower confidence <= 78% if deep subsystem locks/cache/external providers have not been directly inspected yet)."
      : "Deep-dive follow-up round! Address the Critic Agent's or Verification Agent's feedback directly by calling the deep subsystem tools (inspect_db_locks, inspect_cache_stats, inspect_external_dependencies) and ruling out decoy clues."
  }

After calling tools, respond with ONLY valid JSON matching:
{
  "evidence": [
    { "id": "ev-r${params.round}-1", "tool": "tool_name", "service": "service-id", "finding": "concise factual finding", "severity": "info" | "warning" | "critical" }
  ],
  "hypotheses": [
    {
      "id": "hyp-1",
      "title": "Concise root-cause title",
      "targetService": "postgres-primary",
      "confidence": 85,
      "reasoning": "Clear evidence-backed reasoning",
      "supportingEvidenceIds": ["ev-r${params.round}-1"],
      "isPrimary": true
    }
  ]
}`;

  const messages: OpenAI.Chat.Completions.ChatCompletionMessageParam[] = [
    { role: "system", content: systemPrompt },
    {
      role: "user",
      content: JSON.stringify({
        round: params.round,
        monitoringReport: params.monitoringReport,
        priorEvidenceCount: params.existingEvidence.length,
        priorEvidenceSummary: params.existingEvidence.slice(-6),
        criticFeedback: params.criticFeedback ?? null,
        failedVerification: params.failedVerification ?? null,
      }),
    },
  ];

  let promptTokens = 0;
  let completionTokens = 0;
  let finalText = "{}";

  // Allow up to 2 tool-calling turns, then synthesize final JSON.
  // IMPORTANT (AWS Bedrock): `tools` MUST remain present whenever `messages`
  // contains prior tool_calls / role:"tool" entries.
  for (let turn = 0; turn < 3; turn++) {
    const isFinalSynthesisTurn = turn === 2;
    if (isFinalSynthesisTurn) {
      messages.push({
        role: "user",
        content:
          "You have gathered sufficient diagnostic evidence. Do NOT invoke any further tools. Respond now with ONLY the valid JSON object containing `evidence` and `hypotheses`.",
      });
    }

    const response = await client.chat.completions.create({
      model,
      max_tokens: 3200,
      temperature: 0.15,
      messages,
      tools,
      tool_choice: "auto",
    });

    promptTokens += response.usage?.prompt_tokens ?? 0;
    completionTokens += response.usage?.completion_tokens ?? 0;

    const msg = response.choices[0]?.message;
    if (!msg) break;

    if (msg.tool_calls && msg.tool_calls.length > 0 && !isFinalSynthesisTurn) {
      messages.push(msg);

      for (const tc of msg.tool_calls) {
        if (tc.type !== "function") continue;
        const fnName = tc.function.name as AgentToolName;
        let parsedArgs: Record<string, unknown> = {};
        try {
          parsedArgs = tc.function.arguments ? JSON.parse(tc.function.arguments) : {};
        } catch {
          parsedArgs = {};
        }

        const toolRes = executeAgentTool(params.state, fnName, parsedArgs);
        toolCalls.push({
          tool: toolRes.tool,
          args: toolRes.args,
          resultPreview: toolRes.preview,
        });

        messages.push({
          role: "tool",
          tool_call_id: tc.id,
          content: JSON.stringify(toolRes.result),
        });
      }
      continue;
    }

    finalText = msg.content ?? "{}";
    break;
  }

  let parsed: Partial<InvestigationLlmOutput> = {};
  try {
    parsed = extractJsonFromText<Partial<InvestigationLlmOutput>>(finalText);
  } catch {
    parsed = {};
  }

  const rawEvidence: InvestigationLlmOutput["evidence"] =
    Array.isArray(parsed.evidence) && parsed.evidence.length > 0
      ? parsed.evidence
      : toolCalls.map((tc, idx) => ({
          id: `ev-r${params.round}-${idx + 1}`,
          tool: tc.tool,
          service: undefined,
          finding: tc.resultPreview,
          severity: "warning" as const,
        }));

  const rawHypotheses =
    Array.isArray(parsed.hypotheses) && parsed.hypotheses.length > 0
      ? parsed.hypotheses
      : [
          {
            id: `hyp-r${params.round}-1`,
            title: `Service degradation centered on ${params.state.targetService}`,
            targetService: params.state.targetService,
            confidence: params.round === 1 ? 68 : 92,
            reasoning:
              toolCalls.map((t) => `${t.tool}: ${t.resultPreview}`).join(" | ") ||
              "Synthesized from collected diagnostic tool outputs.",
            supportingEvidenceIds: rawEvidence.slice(0, 2).map((e) => e.id),
            isPrimary: true,
          },
        ];

  const evidence: EvidenceItem[] = rawEvidence.map((ev, idx) => ({
    id: ev.id || `ev-r${params.round}-${idx + 1}`,
    sourceAgent: "InvestigationAgent",
    tool: ev.tool || "diagnostic_tool",
    service: ev.service,
    finding: ev.finding,
    severity: ev.severity || "warning",
    round: params.round,
  }));

  const hypotheses: RootCauseHypothesis[] = rawHypotheses.map((h, idx) => ({
    id: h.id || `hyp-r${params.round}-${idx + 1}`,
    title: h.title,
    targetService: h.targetService || params.state.targetService,
    confidence: Math.min(99, Math.max(25, Math.round(h.confidence ?? 75))),
    reasoning: h.reasoning,
    supportingEvidenceIds: Array.isArray(h.supportingEvidenceIds)
      ? h.supportingEvidenceIds
      : evidence.slice(0, 2).map((e) => e.id),
    isPrimary: idx === 0 ? true : Boolean(h.isPrimary),
  }));

  return {
    evidence,
    hypotheses,
    toolCalls,
    usage: {
      promptTokens,
      completionTokens,
      totalTokens: promptTokens + completionTokens,
      model,
    },
  };
}

async function runDependencyAgent(
  state: SimulationState,
  round: number
): Promise<{
  analysis: DependencyAnalysis;
  evidence: EvidenceItem;
  toolCalls: ToolCallTrace[];
  usage: TokenUsageStats;
}> {
  const graphTool = executeAgentTool(state, "get_dependency_graph", {});
  const toolCalls: ToolCallTrace[] = [
    { tool: graphTool.tool, args: graphTool.args, resultPreview: graphTool.preview },
  ];

  const { data, usage } = await runJsonCompletion<DependencyAnalysis>({
    tier: "haiku",
    maxTokens: 900,
    temperature: 0.1,
    system: `You are the Dependency Agent inside BLACKBOX.
Analyze the ShopNova microservice dependency graph and live service health to trace upstream/downstream failure propagation and isolate the deepest unhealthy bottleneck.
Return ONLY valid JSON:
{
  "blastRadius": ["api-gateway", ...],
  "propagationPath": ["deepest-root-service -> middle-service -> api-gateway"],
  "suspectedBottleneck": "service-id",
  "summary": "1-2 clear sentences tracing how the failure cascaded across dependencies"
}`,
    user: JSON.stringify({
      dependencyGraph: graphTool.result,
      round,
    }),
  });

  const analysis: DependencyAnalysis = {
    blastRadius: Array.isArray(data.blastRadius) ? data.blastRadius : ["api-gateway"],
    propagationPath: Array.isArray(data.propagationPath)
      ? data.propagationPath
      : [`${state.targetService} -> api-gateway`],
    suspectedBottleneck: data.suspectedBottleneck || state.targetService,
    summary: data.summary || "Failure propagated upstream from shared downstream dependency.",
  };

  const evidence: EvidenceItem = {
    id: `ev-dep-r${round}`,
    sourceAgent: "DependencyAgent",
    tool: "get_dependency_graph",
    service: analysis.suspectedBottleneck,
    finding: `Blast radius covers ${analysis.blastRadius.length} service(s); cascade path: ${analysis.propagationPath[0] ?? analysis.suspectedBottleneck}. ${analysis.summary}`,
    severity: "warning",
    round,
  };

  return { analysis, evidence, toolCalls, usage };
}

export async function POST(req: Request) {
  try {
    const body = (await req.json()) as {
      state: SimulationState;
      monitoringReport: MonitoringReport;
      round?: number;
      existingEvidence?: EvidenceItem[];
      criticFeedback?: CriticVerdict | null;
      failedVerification?: VerificationVerdict | null;
    };

    const round = body.round ?? 1;
    const existingEvidence = body.existingEvidence ?? [];

    // Incident Orchestrator runs InvestigationAgent and DependencyAgent in PARALLEL!
    const [invResult, depResult] = await Promise.all([
      runInvestigationAgent({
        state: body.state,
        monitoringReport: body.monitoringReport,
        round,
        existingEvidence,
        criticFeedback: body.criticFeedback,
        failedVerification: body.failedVerification,
      }),
      runDependencyAgent(body.state, round),
    ]);

    const newEvidence = [...invResult.evidence, depResult.evidence];

    return NextResponse.json({
      round,
      newEvidence,
      hypotheses: invResult.hypotheses,
      dependencyAnalysis: depResult.analysis,
      investigatorToolCalls: invResult.toolCalls,
      dependencyToolCalls: depResult.toolCalls,
      usages: [invResult.usage, depResult.usage],
    });
  } catch (err) {
    console.error("[investigate route error]", err);
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Investigation failed" },
      { status: 500 }
    );
  }
}
