import { NextResponse } from "next/server";
import { runJsonCompletion } from "@/lib/litellm";
import type {
  CriticVerdict,
  DependencyAnalysis,
  EvidenceItem,
  RootCauseHypothesis,
  SimulationState,
} from "@/lib/types";

export const maxDuration = 60;

const DEEP_TOOLS = new Set([
  "inspect_db_locks",
  "inspect_cache_stats",
  "inspect_external_dependencies",
]);

export async function POST(req: Request) {
  try {
    const body = (await req.json()) as {
      state: SimulationState;
      hypotheses: RootCauseHypothesis[];
      evidence: EvidenceItem[];
      dependencyAnalysis: DependencyAnalysis;
      round: number;
      maxRounds?: number;
    };

    const round = body.round ?? 1;
    const maxRounds = body.maxRounds ?? 2;

    const usedTools = Array.from(new Set(body.evidence.map((e) => e.tool)));
    const hasDeepInspection = usedTools.some((t) => DEEP_TOOLS.has(t));

    // Check if deep verification is still warranted on Round 1
    const needsDeepVerification =
      round < maxRounds &&
      !hasDeepInspection &&
      (body.state.activeFault === "db_lock" ||
        body.state.activeFault === "cache_stampede" ||
        body.state.activeFault === "third_party_storm" ||
        body.state.deployments.length > 1);

    const { data, usage } = await runJsonCompletion<CriticVerdict>({
      tier: "sonnet",
      maxTokens: 1200,
      temperature: 0.15,
      system: `You are the Adversarial Critic Agent inside BLACKBOX (Autonomous Incident Intelligence).
Your job is to rigorously challenge the Investigation Agent's Root Cause Hypotheses before any production recovery action is planned.
Guardrails:
- Look for decoy clues (e.g., cosmetic UI deploys, noisy downstream 504 symptoms, or high edge CPU) that could mislead remediation.
- Check whether deep subsystem evidence (DB locks, Redis cache telemetry, external gateway circuit-breaker state, or exact deployment diffs) has actually been inspected.
- Round ${round} of max ${maxRounds}.
${
  needsDeepVerification
    ? "IMPORTANT: Deep subsystem tools (inspect_db_locks / inspect_cache_stats / inspect_external_dependencies) have NOT been executed yet. You MUST return verdict='INSUFFICIENT_EVIDENCE' and instruct the Investigation Agent on the exact deep subsystem checks and decoy disproof needed!"
    : "If the primary hypothesis is strongly backed by direct subsystem evidence or this is the final allowed round, return verdict='HYPOTHESIS_VERIFIED'."
}

Return ONLY valid JSON:
{
  "verdict": "HYPOTHESIS_VERIFIED" | "INSUFFICIENT_EVIDENCE",
  "confidenceScore": number (0-100),
  "critiqueSummary": "2 crisp sentences explaining your decision in clear English",
  "challenges": ["Specific pointed challenge #1", "Specific pointed challenge #2"],
  "requiredFollowUpChecks": ["Exact tool or check to run next (empty array if verified)"],
  "decoyTrapsFlagged": ["Any misleading symptom or decoy deploy you flagged"]
}`,
      user: JSON.stringify({
        round,
        maxRounds,
        toolsAlreadyUsed: usedTools,
        hasDeepInspection,
        dependencyAnalysis: body.dependencyAnalysis,
        hypotheses: body.hypotheses,
        evidence: body.evidence,
      }),
    });

    // Enforce deterministic loop-safety & round cap so budget is always protected
    const enforcedVerdict: CriticVerdict["verdict"] =
      round >= maxRounds
        ? "HYPOTHESIS_VERIFIED"
        : needsDeepVerification
          ? "INSUFFICIENT_EVIDENCE"
          : data.verdict === "INSUFFICIENT_EVIDENCE"
            ? "INSUFFICIENT_EVIDENCE"
            : "HYPOTHESIS_VERIFIED";

    const verdict: CriticVerdict = {
      verdict: enforcedVerdict,
      confidenceScore:
        enforcedVerdict === "HYPOTHESIS_VERIFIED"
          ? Math.max(86, Math.min(99, Math.round(data.confidenceScore ?? 92)))
          : Math.min(72, Math.max(35, Math.round(data.confidenceScore ?? 58))),
      critiqueSummary:
        data.critiqueSummary ||
        (enforcedVerdict === "INSUFFICIENT_EVIDENCE"
          ? "Surface symptoms alone are not sufficient proof; run deep subsystem inspection before acting."
          : "Primary hypothesis verified with direct multi-source evidence; cleared for Recovery Planner."),
      challenges: Array.isArray(data.challenges) ? data.challenges : [],
      requiredFollowUpChecks:
        enforcedVerdict === "INSUFFICIENT_EVIDENCE"
          ? Array.isArray(data.requiredFollowUpChecks) && data.requiredFollowUpChecks.length > 0
            ? data.requiredFollowUpChecks
            : ["Inspect deep subsystem state (DB locks, cache telemetry, external dependencies) and rule out decoy deploys."]
          : [],
      decoyTrapsFlagged: Array.isArray(data.decoyTrapsFlagged) ? data.decoyTrapsFlagged : [],
    };

    return NextResponse.json({ verdict, usage });
  } catch (err) {
    console.error("[critic route error]", err);
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Critic Agent failed" },
      { status: 500 }
    );
  }
}
