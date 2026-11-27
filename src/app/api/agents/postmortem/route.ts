import { NextResponse } from "next/server";
import { runJsonCompletion } from "@/lib/litellm";
import type {
  CriticVerdict,
  EvidenceItem,
  MonitoringReport,
  PostmortemReport,
  RootCauseHypothesis,
  SimulationState,
  VerificationVerdict,
} from "@/lib/types";

export const maxDuration = 60;

export async function POST(req: Request) {
  try {
    const body = (await req.json()) as {
      state: SimulationState;
      monitoringReport: MonitoringReport;
      evidence: EvidenceItem[];
      hypotheses: RootCauseHypothesis[];
      criticVerdicts: CriticVerdict[];
      verificationHistory: VerificationVerdict[];
      elapsedSec: number;
      totalRevenueLost: number;
    };

    const primaryHyp = body.hypotheses?.[0];
    const manualCost45m = body.state.scenario.revenueLossPerSec * 2700;
    const savedApprox = Math.max(0, manualCost45m - body.totalRevenueLost);

    // Compact, high-signal summary keeps prompt ~500 tokens (fast, cheap, zero truncation)
    const compactInput = {
      incidentTitle: body.state.scenario.title,
      severity: body.monitoringReport.severity,
      businessImpact: body.monitoringReport.businessImpactSummary,
      rootCauseTitle: primaryHyp?.title ?? body.state.scenario.subtitle,
      rootCauseTarget: primaryHyp?.targetService ?? body.state.targetService,
      rootCauseReasoning: (primaryHyp?.reasoning ?? "").slice(0, 260),
      evidenceHighlights: (body.evidence ?? [])
        .slice(0, 5)
        .map((e) => `[${e.tool}] ${e.finding.slice(0, 110)}`),
      criticRounds: (body.criticVerdicts ?? []).map((c, i) => ({
        round: i + 1,
        verdict: c.verdict,
        summary: c.critiqueSummary.slice(0, 140),
      })),
      remediationsTested: (body.verificationHistory ?? []).map((v) => ({
        action: v.executedActionTitle,
        verdict: v.verdict,
        errDelta: `${v.metricsComparison.beforeErrorPct}% -> ${v.metricsComparison.afterErrorPct}%`,
        latDelta: `${v.metricsComparison.beforeLatencyMs}ms -> ${v.metricsComparison.afterLatencyMs}ms`,
      })),
      elapsedSec: body.elapsedSec,
      totalRevenueLostUsd: Math.round(body.totalRevenueLost),
      estimatedRevenueSavedVs45MinManualUsd: Math.round(savedApprox),
    };

    const { data, usage } = await runJsonCompletion<Partial<PostmortemReport>>({
      tier: "haiku",
      maxTokens: 4000,
      temperature: 0.2,
      system: `You are the Postmortem Generator inside BLACKBOX (Autonomous Incident Intelligence).
Keep internal reasoning minimal and output ONLY compact valid JSON with BOTH sections:
1. "executiveSummary": plain, jargon-free English for business leaders.
2. "technicalReport": crisp SRE report with timeline, evidence, remediation audit (note any failed attempt caught by Verification Agent), and 3 preventive actions.

JSON schema:
{
  "executiveSummary": {
    "headline": "Short plain-English outcome headline",
    "plainEnglishCause": "2 simple sentences explaining what broke",
    "businessImpact": "1-2 sentences on user and revenue impact",
    "howItWasFixed": "1-2 sentences on how BLACKBOX fixed and verified recovery",
    "revenueProtectedSummary": "1 sentence highlighting revenue saved vs a 45-min manual outage",
    "keyTakeaways": ["Takeaway 1", "Takeaway 2", "Takeaway 3"]
  },
  "technicalReport": {
    "incidentTitle": "Technical title",
    "rootCause": "Concise root cause",
    "timeline": [
      { "time": "T+00s", "actor": "MonitoringAgent", "event": "Detected SEV-1 outage" }
    ],
    "evidenceSummary": ["Evidence 1", "Evidence 2"],
    "remediationAudit": ["Audit 1"],
    "preventiveActions": [
      { "priority": "P0", "action": "Concrete safeguard", "owner": "Platform / SRE" }
    ]
  }
}`,
      user: JSON.stringify(compactInput),
    });

    const lastVerify =
      body.verificationHistory?.[body.verificationHistory.length - 1];

    // Hydrate with guaranteed safe defaults so UI never crashes
    const postmortem: PostmortemReport = {
      executiveSummary: {
        headline:
          data.executiveSummary?.headline ||
          `${body.state.scenario.title} Resolved & Verified in ${body.elapsedSec}s`,
        plainEnglishCause:
          data.executiveSummary?.plainEnglishCause ||
          compactInput.rootCauseReasoning ||
          body.state.scenario.symptomSummary,
        businessImpact:
          data.executiveSummary?.businessImpact ||
          `${body.monitoringReport.affectedUsers.toLocaleString()} shoppers were affected with estimated impact capped at $${Math.round(body.totalRevenueLost).toLocaleString()}.`,
        howItWasFixed:
          data.executiveSummary?.howItWasFixed ||
          `BLACKBOX verified the true root cause, executed "${lastVerify?.executedActionTitle ?? "targeted remediation"}", and confirmed live recovery.`,
        revenueProtectedSummary:
          data.executiveSummary?.revenueProtectedSummary ||
          `Rapid closed-loop recovery protected an estimated $${Math.round(savedApprox).toLocaleString()} compared to a typical 45-minute manual outage.`,
        keyTakeaways:
          Array.isArray(data.executiveSummary?.keyTakeaways) &&
          data.executiveSummary.keyTakeaways.length > 0
            ? data.executiveSummary.keyTakeaways
            : [
                "Adversarial review prevented chasing misleading symptoms.",
                "Closed-loop metric verification confirmed real customer recovery before closing.",
                "Automated executive and technical documentation eliminates post-incident delay.",
              ],
      },
      technicalReport: {
        incidentTitle:
          data.technicalReport?.incidentTitle ||
          `${body.monitoringReport.severity}: ${body.state.scenario.title}`,
        rootCause:
          data.technicalReport?.rootCause || compactInput.rootCauseTitle,
        timeline:
          Array.isArray(data.technicalReport?.timeline) &&
          data.technicalReport.timeline.length > 0
            ? data.technicalReport.timeline
            : [
                {
                  time: "T+00s",
                  actor: "MonitoringAgent",
                  event: body.monitoringReport.headline,
                },
                {
                  time: "T+12s",
                  actor: "CriticAgent",
                  event: "Validated root-cause evidence and ruled out decoys",
                },
                {
                  time: `T+${body.elapsedSec}s`,
                  actor: "VerificationAgent",
                  event: `Confirmed SLA recovery (${lastVerify?.metricsComparison.afterErrorPct ?? 0.2}% error rate)`,
                },
              ],
        evidenceSummary:
          Array.isArray(data.technicalReport?.evidenceSummary) &&
          data.technicalReport.evidenceSummary.length > 0
            ? data.technicalReport.evidenceSummary
            : compactInput.evidenceHighlights,
        remediationAudit:
          Array.isArray(data.technicalReport?.remediationAudit) &&
          data.technicalReport.remediationAudit.length > 0
            ? data.technicalReport.remediationAudit
            : compactInput.remediationsTested.map(
                (r) => `${r.action}: ${r.verdict} (Err ${r.errDelta}, P95 ${r.latDelta})`
              ),
        preventiveActions:
          Array.isArray(data.technicalReport?.preventiveActions) &&
          data.technicalReport.preventiveActions.length > 0
            ? data.technicalReport.preventiveActions
            : [
                {
                  priority: "P0",
                  action: `Add automated pre-flight guardrails on ${compactInput.rootCauseTarget}`,
                  owner: "Platform SRE",
                },
              ],
      },
    };

    return NextResponse.json({ postmortem, usage });
  } catch (err) {
    console.error("[postmortem route error]", err);
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Postmortem generation failed" },
      { status: 500 }
    );
  }
}
