"use client";

import type { NodeVisualState, OrchestrationNodeId } from "@/lib/types";

interface OrchestrationGraphProps {
  nodeStates: Record<OrchestrationNodeId, NodeVisualState>;
  criticLoopCount: number;
  verifyLoopCount: number;
  criticLoopActive: boolean;
  verifyLoopActive: boolean;
  evidenceCount: number;
  topConfidence?: number;
}

interface NodeBoxConfig {
  id: OrchestrationNodeId;
  label: string;
  sublabel: string;
  tag?: "HAIKU" | "SONNET" | "SIM";
  x: number;
  y: number;
  w: number;
  h: number;
}

const NODES: NodeBoxConfig[] = [
  { id: "simulator", label: "Incident Simulator", sublabel: "Triggers fake store outage", tag: "SIM", x: 120, y: 12, w: 250, h: 54 },
  { id: "monitor", label: "Monitoring Agent", sublabel: "Spots outage & revenue loss", tag: "HAIKU", x: 120, y: 90, w: 250, h: 54 },
  { id: "orchestrator", label: "Incident Orchestrator", sublabel: "Coordinates the AI team", x: 120, y: 168, w: 250, h: 52 },
  { id: "investigator", label: "Investigation Agent", sublabel: "Checks logs, DB & deploys", tag: "SONNET", x: 10, y: 256, w: 226, h: 58 },
  { id: "dependency", label: "Dependency Agent", sublabel: "Maps affected services", tag: "HAIKU", x: 254, y: 256, w: 226, h: 58 },
  { id: "evidence", label: "Evidence Store", sublabel: "Verified facts collected", x: 120, y: 348, w: 250, h: 52 },
  { id: "hypotheses", label: "Root Cause Guesses", sublabel: "Ranked likely causes", x: 120, y: 424, w: 250, h: 52 },
  { id: "critic", label: "Critic Agent", sublabel: "Challenges weak guesses", tag: "SONNET", x: 120, y: 500, w: 250, h: 56 },
  { id: "planner", label: "Recovery Planner", sublabel: "Ranks safe repair options", tag: "SONNET", x: 120, y: 592, w: 250, h: 56 },
  { id: "approval", label: "Approval / Execute", sublabel: "You pick fix (or Autopilot)", x: 120, y: 672, w: 250, h: 52 },
  { id: "engine", label: "Simulation Engine", sublabel: "Runs fix on live store", tag: "SIM", x: 120, y: 748, w: 250, h: 54 },
  { id: "verifier", label: "Verification Agent", sublabel: "Checks if store truly healed", tag: "HAIKU", x: 120, y: 826, w: 250, h: 56 },
  { id: "postmortem", label: "Final Report", sublabel: "Exec brief & tech timeline", tag: "HAIKU", x: 120, y: 918, w: 250, h: 54 },
];

function getNodePalette(state: NodeVisualState) {
  switch (state) {
    case "active":
      return {
        fill: "#172554",
        stroke: "#38bdf8",
        rail: "#38bdf8",
        text: "#ffffff",
        sub: "#bae6fd",
        tagBg: "#0c4a6e",
        tagText: "#e0f2fe",
      };
    case "completed":
      return {
        fill: "#0f2922",
        stroke: "#34d399",
        rail: "#34d399",
        text: "#ffffff",
        sub: "#a7f3d0",
        tagBg: "#065f46",
        tagText: "#d1fae5",
      };
    case "warning":
      return {
        fill: "#2c1f0a",
        stroke: "#fbbf24",
        rail: "#fbbf24",
        text: "#ffffff",
        sub: "#fde68a",
        tagBg: "#78350f",
        tagText: "#fef3c7",
      };
    case "rejected":
      return {
        fill: "#33111c",
        stroke: "#fb7185",
        rail: "#fb7185",
        text: "#ffffff",
        sub: "#fecdd3",
        tagBg: "#881337",
        tagText: "#ffe4e6",
      };
    default:
      return {
        fill: "#1e2638",
        stroke: "#475569",
        rail: "#64748b",
        text: "#f8fafc",
        sub: "#cbd5e1",
        tagBg: "#0f172a",
        tagText: "#e2e8f0",
      };
  }
}

export function OrchestrationGraph({
  nodeStates,
  criticLoopCount,
  verifyLoopCount,
  criticLoopActive,
  verifyLoopActive,
  evidenceCount,
  topConfidence,
}: OrchestrationGraphProps) {
  const isLit = (id: OrchestrationNodeId) => nodeStates[id] !== "idle";

  return (
    <div className="flex h-full flex-col rounded-xl border border-slate-700/80 bg-[#161c2a] shadow-md">
      {/* Header */}
      <div className="flex items-center justify-between border-b border-slate-700/70 px-4 py-3.5">
        <div>
          <h2 className="text-sm font-bold text-white">
            Step 2 · Live AI Team Flowchart
          </h2>
          <p className="mt-0.5 text-xs text-slate-300">
            Watch each AI specialist hand off work &amp; double-check results
          </p>
        </div>
        <div className="flex shrink-0 items-center gap-1.5 font-mono text-[11px]">
          {criticLoopCount > 0 && (
            <span className="whitespace-nowrap rounded-md border border-amber-400/50 bg-amber-500/20 px-2 py-0.5 font-semibold text-amber-200">
              Critic Loop ×{criticLoopCount}
            </span>
          )}
          {verifyLoopCount > 0 && (
            <span className="whitespace-nowrap rounded-md border border-rose-400/50 bg-rose-500/20 px-2 py-0.5 font-semibold text-rose-200">
              Verify Retry ×{verifyLoopCount}
            </span>
          )}
          {criticLoopCount === 0 && verifyLoopCount === 0 && (
            <span className="whitespace-nowrap rounded-md border border-slate-600 bg-slate-800 px-2.5 py-0.5 font-semibold text-slate-200">
              Closed Loop
            </span>
          )}
        </div>
      </div>

      {/* Dot-grid node canvas */}
      <div className="bg-dot-grid flex flex-1 items-center justify-center px-2 py-2.5">
        <svg
          viewBox="0 0 490 984"
          className="h-auto w-full"
          role="img"
          aria-label="BLACKBOX Multi-Agent Closed-Loop Orchestration Diagram"
        >
          <defs>
            <marker
              id="bb-arrow-muted"
              viewBox="0 0 10 10"
              refX="8"
              refY="5"
              markerWidth="6"
              markerHeight="6"
              orient="auto-start-reverse"
            >
              <path d="M 0 1 L 10 5 L 0 9 z" fill="#94a3b8" />
            </marker>
            <marker
              id="bb-arrow-active"
              viewBox="0 0 10 10"
              refX="8"
              refY="5"
              markerWidth="6"
              markerHeight="6"
              orient="auto-start-reverse"
            >
              <path d="M 0 1 L 10 5 L 0 9 z" fill="#38bdf8" />
            </marker>
            <marker
              id="bb-arrow-emerald"
              viewBox="0 0 10 10"
              refX="8"
              refY="5"
              markerWidth="6"
              markerHeight="6"
              orient="auto-start-reverse"
            >
              <path d="M 0 1 L 10 5 L 0 9 z" fill="#34d399" />
            </marker>
            <marker
              id="bb-arrow-amber"
              viewBox="0 0 10 10"
              refX="8"
              refY="5"
              markerWidth="6"
              markerHeight="6"
              orient="auto-start-reverse"
            >
              <path d="M 0 1 L 10 5 L 0 9 z" fill="#fbbf24" />
            </marker>
            <marker
              id="bb-arrow-rose"
              viewBox="0 0 10 10"
              refX="8"
              refY="5"
              markerWidth="6"
              markerHeight="6"
              orient="auto-start-reverse"
            >
              <path d="M 0 1 L 10 5 L 0 9 z" fill="#fb7185" />
            </marker>
          </defs>

          {/* Forward Edges */}
          <line
            x1="245"
            y1="66"
            x2="245"
            y2="88"
            stroke={isLit("monitor") ? "#38bdf8" : "#64748b"}
            strokeWidth="2"
            markerEnd={isLit("monitor") ? "url(#bb-arrow-active)" : "url(#bb-arrow-muted)"}
          />
          <line
            x1="245"
            y1="144"
            x2="245"
            y2="166"
            stroke={isLit("orchestrator") ? "#38bdf8" : "#64748b"}
            strokeWidth="2"
            markerEnd={isLit("orchestrator") ? "url(#bb-arrow-active)" : "url(#bb-arrow-muted)"}
          />

          {/* Orchestrator -> Parallel Branches */}
          <path
            d="M 195 220 C 160 232, 123 232, 123 254"
            fill="none"
            stroke={isLit("investigator") ? "#38bdf8" : "#64748b"}
            strokeWidth="2"
            markerEnd={isLit("investigator") ? "url(#bb-arrow-active)" : "url(#bb-arrow-muted)"}
          />
          <path
            d="M 295 220 C 330 232, 367 232, 367 254"
            fill="none"
            stroke={isLit("dependency") ? "#38bdf8" : "#64748b"}
            strokeWidth="2"
            markerEnd={isLit("dependency") ? "url(#bb-arrow-active)" : "url(#bb-arrow-muted)"}
          />
          <rect
            x="204"
            y="227"
            width="82"
            height="20"
            rx="5"
            fill="#0f172a"
            stroke="#475569"
          />
          <text
            x="245"
            y="241"
            textAnchor="middle"
            fontSize="10"
            fontWeight="700"
            letterSpacing="0.06em"
            fill="#e2e8f0"
          >
            PARALLEL
          </text>

          {/* Parallel -> Evidence */}
          <path
            d="M 123 314 C 123 332, 185 332, 202 346"
            fill="none"
            stroke={isLit("evidence") ? "#38bdf8" : "#64748b"}
            strokeWidth="2"
            markerEnd={isLit("evidence") ? "url(#bb-arrow-active)" : "url(#bb-arrow-muted)"}
          />
          <path
            d="M 367 314 C 367 332, 305 332, 288 346"
            fill="none"
            stroke={isLit("evidence") ? "#38bdf8" : "#64748b"}
            strokeWidth="2"
            markerEnd={isLit("evidence") ? "url(#bb-arrow-active)" : "url(#bb-arrow-muted)"}
          />

          {/* Evidence -> Hypotheses -> Critic */}
          <line
            x1="245"
            y1="400"
            x2="245"
            y2="422"
            stroke={isLit("hypotheses") ? "#38bdf8" : "#64748b"}
            strokeWidth="2"
            markerEnd={isLit("hypotheses") ? "url(#bb-arrow-active)" : "url(#bb-arrow-muted)"}
          />
          <line
            x1="245"
            y1="476"
            x2="245"
            y2="498"
            stroke={isLit("critic") ? "#38bdf8" : "#64748b"}
            strokeWidth="2"
            markerEnd={isLit("critic") ? "url(#bb-arrow-active)" : "url(#bb-arrow-muted)"}
          />

          {/* Critic -> Planner (Verified) */}
          <line
            x1="245"
            y1="556"
            x2="245"
            y2="590"
            stroke={isLit("planner") ? "#34d399" : "#64748b"}
            strokeWidth="2"
            markerEnd={isLit("planner") ? "url(#bb-arrow-emerald)" : "url(#bb-arrow-muted)"}
          />
          <rect
            x="178"
            y="562"
            width="134"
            height="21"
            rx="5"
            fill="#0f172a"
            stroke={isLit("planner") ? "#34d399" : "#475569"}
          />
          <text
            x="245"
            y="576"
            textAnchor="middle"
            fontSize="10.5"
            fontWeight="700"
            fill={isLit("planner") ? "#6ee7b7" : "#e2e8f0"}
          >
            Hypothesis verified
          </text>

          {/* Planner -> Approval -> Engine -> Verifier */}
          <line
            x1="245"
            y1="648"
            x2="245"
            y2="670"
            stroke={isLit("approval") ? "#38bdf8" : "#64748b"}
            strokeWidth="2"
            markerEnd={isLit("approval") ? "url(#bb-arrow-active)" : "url(#bb-arrow-muted)"}
          />
          <line
            x1="245"
            y1="724"
            x2="245"
            y2="746"
            stroke={isLit("engine") ? "#38bdf8" : "#64748b"}
            strokeWidth="2"
            markerEnd={isLit("engine") ? "url(#bb-arrow-active)" : "url(#bb-arrow-muted)"}
          />
          <line
            x1="245"
            y1="802"
            x2="245"
            y2="824"
            stroke={isLit("verifier") ? "#38bdf8" : "#64748b"}
            strokeWidth="2"
            markerEnd={isLit("verifier") ? "url(#bb-arrow-active)" : "url(#bb-arrow-muted)"}
          />

          {/* Verifier -> Postmortem (Resolved) */}
          <line
            x1="245"
            y1="882"
            x2="245"
            y2="916"
            stroke={isLit("postmortem") ? "#34d399" : "#64748b"}
            strokeWidth="2"
            markerEnd={isLit("postmortem") ? "url(#bb-arrow-emerald)" : "url(#bb-arrow-muted)"}
          />
          <rect
            x="198"
            y="888"
            width="94"
            height="21"
            rx="5"
            fill="#0f172a"
            stroke={isLit("postmortem") ? "#34d399" : "#475569"}
          />
          <text
            x="245"
            y="902"
            textAnchor="middle"
            fontSize="10.5"
            fontWeight="700"
            fill={isLit("postmortem") ? "#6ee7b7" : "#e2e8f0"}
          >
            Resolved
          </text>

          {/* LOOP 1: Critic -> Investigator (Insufficient evidence) */}
          <path
            d="M 120 528 C 44 528, 44 415, 44 316"
            fill="none"
            stroke={criticLoopActive || criticLoopCount > 0 ? "#fbbf24" : "#94a3b8"}
            strokeWidth={criticLoopActive ? "2.6" : criticLoopCount > 0 ? "2.1" : "1.6"}
            className={criticLoopActive ? "animate-dash-flow" : ""}
            strokeDasharray={criticLoopActive ? undefined : "5 4"}
            markerEnd={
              criticLoopActive || criticLoopCount > 0
                ? "url(#bb-arrow-amber)"
                : "url(#bb-arrow-muted)"
            }
          />
          <rect
            x="4"
            y="404"
            width="102"
            height="36"
            rx="6"
            fill={criticLoopActive || criticLoopCount > 0 ? "#451a03" : "#1e293b"}
            stroke={criticLoopActive || criticLoopCount > 0 ? "#fbbf24" : "#64748b"}
          />
          <text
            x="55"
            y="419"
            textAnchor="middle"
            fontSize="10"
            fontWeight="700"
            fill={criticLoopActive || criticLoopCount > 0 ? "#fef3c7" : "#f8fafc"}
          >
            Insufficient
          </text>
          <text
            x="55"
            y="433"
            textAnchor="middle"
            fontSize="10"
            fontWeight="700"
            fill={criticLoopActive || criticLoopCount > 0 ? "#fef3c7" : "#f8fafc"}
          >
            evidence {criticLoopCount > 0 ? `(×${criticLoopCount})` : ""}
          </text>

          {/* LOOP 2: Verification -> Orchestrator (Not resolved) */}
          <path
            d="M 370 854 C 472 854, 472 194, 372 194"
            fill="none"
            stroke={verifyLoopActive || verifyLoopCount > 0 ? "#fb7185" : "#94a3b8"}
            strokeWidth={verifyLoopActive ? "2.6" : verifyLoopCount > 0 ? "2.1" : "1.6"}
            className={verifyLoopActive ? "animate-dash-flow" : ""}
            strokeDasharray={verifyLoopActive ? undefined : "5 4"}
            markerEnd={
              verifyLoopActive || verifyLoopCount > 0
                ? "url(#bb-arrow-rose)"
                : "url(#bb-arrow-muted)"
            }
          />
          <rect
            x="384"
            y="530"
            width="102"
            height="32"
            rx="6"
            fill={verifyLoopActive || verifyLoopCount > 0 ? "#4c0519" : "#1e293b"}
            stroke={verifyLoopActive || verifyLoopCount > 0 ? "#fb7185" : "#64748b"}
          />
          <text
            x="435"
            y="549.5"
            textAnchor="middle"
            fontSize="10"
            fontWeight="700"
            fill={verifyLoopActive || verifyLoopCount > 0 ? "#ffe4e6" : "#f8fafc"}
          >
            Not resolved {verifyLoopCount > 0 ? `(×${verifyLoopCount})` : ""}
          </text>

          {/* Nodes */}
          {NODES.map((node) => {
            const st = nodeStates[node.id];
            const palette = getNodePalette(st);
            const isActive = st === "active";

            let dynamicSub = node.sublabel;
            if (node.id === "evidence" && evidenceCount > 0) {
              dynamicSub = `${evidenceCount} verified finding${evidenceCount === 1 ? "" : "s"}`;
            }
            if (node.id === "hypotheses" && typeof topConfidence === "number") {
              dynamicSub = `Top confidence: ${topConfidence}%`;
            }

            return (
              <g key={node.id}>
                {isActive && (
                  <rect
                    x={node.x - 4}
                    y={node.y - 4}
                    width={node.w + 8}
                    height={node.h + 8}
                    rx="12"
                    fill="none"
                    stroke="#38bdf8"
                    strokeWidth="2.4"
                    className="animate-node-pulse"
                  />
                )}
                <rect
                  x={node.x}
                  y={node.y}
                  width={node.w}
                  height={node.h}
                  rx="10"
                  fill={palette.fill}
                  stroke={palette.stroke}
                  strokeWidth={isActive ? "2.2" : "1.4"}
                />
                {/* Crisp left status bar */}
                <rect
                  x={node.x + 2}
                  y={node.y + 7}
                  width="4"
                  height={node.h - 14}
                  rx="2"
                  fill={palette.rail}
                />
                <text
                  x={node.x + 15}
                  y={node.y + (node.h >= 54 ? 23.5 : 22)}
                  textAnchor="start"
                  fontSize="13.5"
                  fontWeight="700"
                  fill={palette.text}
                >
                  {node.label}
                </text>
                <text
                  x={node.x + 15}
                  y={node.y + (node.h >= 54 ? 42 : 39.5)}
                  textAnchor="start"
                  fontSize="11.2"
                  fontWeight="500"
                  fill={palette.sub}
                >
                  {dynamicSub}
                </text>

                {/* Model / Simulator badge */}
                {node.tag && (
                  <g>
                    <rect
                      x={node.x + node.w - 56}
                      y={node.y + 8}
                      width="48"
                      height="17"
                      rx="4"
                      fill={palette.tagBg}
                      stroke={palette.stroke}
                      strokeWidth="0.9"
                    />
                    <text
                      x={node.x + node.w - 32}
                      y={node.y + 19.5}
                      textAnchor="middle"
                      fontSize="8.5"
                      fontWeight="700"
                      letterSpacing="0.05em"
                      fill={palette.tagText}
                    >
                      {node.tag}
                    </text>
                  </g>
                )}
              </g>
            );
          })}
        </svg>
      </div>

      {/* Clear High-Contrast Legend Footer */}
      <div className="flex flex-wrap items-center justify-center gap-x-5 gap-y-1.5 border-t border-slate-700/70 px-4 py-3 text-xs font-medium text-slate-200">
        <span className="flex items-center gap-1.5">
          <span className="h-2.5 w-2.5 rounded-full bg-sky-400" />
          Running Now
        </span>
        <span className="flex items-center gap-1.5">
          <span className="h-2.5 w-2.5 rounded-full bg-emerald-400" />
          Completed
        </span>
        <span className="flex items-center gap-1.5">
          <span className="h-2.5 w-2.5 rounded-full bg-amber-400" />
          Critic Challenge
        </span>
        <span className="flex items-center gap-1.5">
          <span className="h-2.5 w-2.5 rounded-full bg-rose-400" />
          Fix Failed (Retry)
        </span>
      </div>
    </div>
  );
}
