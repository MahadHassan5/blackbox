import { NextResponse } from "next/server";
import { runJsonCompletion } from "@/lib/litellm";
import { executeAgentTool } from "@/lib/simulation/engine";
import type { MonitoringReport, SimulationState, ToolCallTrace } from "@/lib/types";

export const maxDuration = 60;

export async function POST(req: Request) {
  try {
    const { state } = (await req.json()) as { state: SimulationState };
    if (!state || !state.services) {
      return NextResponse.json({ error: "Missing simulation state" }, { status: 400 });
    }

    const metricsTool = executeAgentTool(state, "get_service_metrics", { service: "all" });
    const logsTool = executeAgentTool(state, "query_logs", { level: "ERROR" });

    const toolCalls: ToolCallTrace[] = [
      { tool: metricsTool.tool, args: metricsTool.args, resultPreview: metricsTool.preview },
      { tool: logsTool.tool, args: logsTool.args, resultPreview: logsTool.preview },
    ];

    const { data, usage } = await runJsonCompletion<MonitoringReport>({
      tier: "haiku",
      maxTokens: 900,
      temperature: 0.15,
      system: `You are the Monitoring Agent inside BLACKBOX (Autonomous Incident Intelligence) for ShopNova, a fictional e-commerce platform.
Analyze live service metrics and error logs to classify incident severity and summarize business impact in plain, executive-friendly English.
Return ONLY valid JSON matching this schema:
{
  "severity": "SEV-1" | "SEV-2" | "SEV-3",
  "headline": "Short crisp incident headline (<= 12 words)",
  "affectedServices": ["api-gateway", ...],
  "businessImpactSummary": "1-2 sentences in simple non-technical English explaining customer and revenue impact",
  "initialTriageNotes": "1-2 technical sentences summarizing the anomaly signals to hand off to Incident Orchestrator",
  "estimatedRevenueLossPerSec": number,
  "affectedUsers": number
}`,
      user: JSON.stringify({
        scenario: state.scenario,
        metrics: metricsTool.result,
        recentErrorLogs: logsTool.result,
      }),
    });

    const report: MonitoringReport = {
      severity: data.severity || "SEV-1",
      headline: data.headline || state.scenario.title,
      affectedServices:
        Array.isArray(data.affectedServices) && data.affectedServices.length > 0
          ? data.affectedServices
          : ["api-gateway", state.targetService],
      businessImpactSummary:
        data.businessImpactSummary || state.scenario.symptomSummary,
      initialTriageNotes:
        data.initialTriageNotes ||
        "Multiple services reporting elevated errors and latency; escalating to Incident Orchestrator.",
      estimatedRevenueLossPerSec:
        typeof data.estimatedRevenueLossPerSec === "number" && data.estimatedRevenueLossPerSec > 0
          ? Math.round(data.estimatedRevenueLossPerSec)
          : state.scenario.revenueLossPerSec,
      affectedUsers:
        typeof data.affectedUsers === "number" && data.affectedUsers > 0
          ? Math.round(data.affectedUsers)
          : state.scenario.affectedUsersBase,
    };

    return NextResponse.json({ report, toolCalls, usage });
  } catch (err) {
    console.error("[monitor route error]", err);
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Monitoring Agent failed" },
      { status: 500 }
    );
  }
}
