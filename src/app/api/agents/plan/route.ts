import { NextResponse } from "next/server";
import { runJsonCompletion } from "@/lib/litellm";
import type {
  CriticVerdict,
  PlannedRecoveryOption,
  RecoveryPlan,
  RootCauseHypothesis,
  SimulationState,
  VerificationVerdict,
} from "@/lib/types";

export const maxDuration = 60;

export async function POST(req: Request) {
  try {
    const body = (await req.json()) as {
      state: SimulationState;
      hypotheses: RootCauseHypothesis[];
      criticVerdict: CriticVerdict;
      failedVerifications?: VerificationVerdict[];
    };

    const failedIds = new Set(
      (body.failedVerifications ?? []).map((v) => v.executedActionId)
    );

    const catalog = body.state.availableActions.map((a) => ({
      actionId: a.id,
      title: a.title,
      description: a.description,
      targetService: a.targetService,
      riskLevel: a.riskLevel,
      rollbackPlan: a.rollbackPlan,
      commandPreview: a.commandPreview,
      previouslyFailed: failedIds.has(a.id),
    }));

    const { data, usage } = await runJsonCompletion<{
      summary: string;
      recommendedActionId: string;
      options: Array<{
        actionId: string;
        rank: number;
        rationale: string;
        blastRadius: string;
      }>;
    }>({
      tier: "sonnet",
      maxTokens: 1200,
      temperature: 0.15,
      system: `You are the Recovery Planner Agent inside BLACKBOX (Autonomous Incident Intelligence).
Given the verified root-cause hypothesis and the available safe remediation catalog in the controlled environment, rank ALL actions from best (rank 1 = recommended root-cause fix) to least effective.
NEVER recommend an action marked previouslyFailed=true.
Explain each option's rationale and blast radius clearly so both technical engineers and business stakeholders understand why Rank 1 fixes the root cause while lower-ranked naive options only mask symptoms.

Return ONLY valid JSON:
{
  "summary": "1-2 plain-English sentences summarizing the recommended recovery strategy",
  "recommendedActionId": "exact actionId from catalog",
  "options": [
    {
      "actionId": "exact actionId",
      "rank": 1,
      "rationale": "Why this action works or fails against the verified root cause",
      "blastRadius": "Short scope of impact (e.g., 'Single rogue DB session; zero customer traffic dropped')"
    }
  ]
}`,
      user: JSON.stringify({
        verifiedHypotheses: body.hypotheses,
        criticVerdict: body.criticVerdict,
        failedVerifications: body.failedVerifications ?? [],
        actionCatalog: catalog,
      }),
    });

    // Hydrate options cleanly from catalog so IDs, commands, and categories are 100% accurate
    const byId = new Map(body.state.availableActions.map((a) => [a.id, a]));
    const llmMap = new Map((data.options ?? []).map((o) => [o.actionId, o]));

    const validRecommended =
      byId.has(data.recommendedActionId) && !failedIds.has(data.recommendedActionId)
        ? data.recommendedActionId
        : (body.state.availableActions.find(
            (a) => a.category === "root_cause" && !failedIds.has(a.id)
          )?.id ?? body.state.availableActions[0].id);

    const options: PlannedRecoveryOption[] = body.state.availableActions
      .map((action, idx) => {
        const llm = llmMap.get(action.id);
        const isRecommended = action.id === validRecommended;
        return {
          actionId: action.id,
          title: action.title,
          targetService: action.targetService,
          rank: isRecommended ? 1 : (llm?.rank && llm.rank > 1 ? llm.rank : idx + 2),
          isRecommended,
          categoryHint: action.category,
          rationale: llm?.rationale || action.description,
          riskLevel: action.riskLevel,
          blastRadius: llm?.blastRadius || `Scoped to ${action.targetService}`,
          rollbackPlan: action.rollbackPlan,
          commandPreview: action.commandPreview,
        };
      })
      .sort((a, b) => (a.isRecommended ? -1 : b.isRecommended ? 1 : a.rank - b.rank))
      .map((opt, idx) => ({ ...opt, rank: idx + 1 }));

    const plan: RecoveryPlan = {
      summary:
        data.summary ||
        `Targeting verified root cause on ${byId.get(validRecommended)?.targetService} with low-risk automated remediation.`,
      recommendedActionId: validRecommended,
      options,
    };

    return NextResponse.json({ plan, usage });
  } catch (err) {
    console.error("[plan route error]", err);
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Recovery Planner failed" },
      { status: 500 }
    );
  }
}
