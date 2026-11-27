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
  tag?: "HAIKU" | "SONNET" | "SANDBOX";
  x: number;
  y: number;
  w: number;
  h: number;
}

const NODES: NodeBoxConfig[] = [
  { id: "simulator", label: "Incident Simulator", sublabel: "Synthetic fault injector", tag: "SANDBOX", x: 155, y: 14, w: 200, h: 44 },
  { id: "monitor", label: "Monitoring Agent", sublabel: "Severity & business triage", tag: "HAIKU", x: 155, y: 78, w: 200, h: 44 },
  { id: "orchestrator", label: "Incident Orchestrator", sublabel: "Closed-loop state coordinator", x: 145, y: 142, w: 220, h: 42 },
  { id: "investigator", label: "Investigation Agent", sublabel: "Iterative tool calls", tag: "SONNET", x: 20, y: 214, w: 204, h: 48 },
  { id: "dependency", label: "Dependency Agent", sublabel: "Blast radius trace", tag: "HAIKU", x: 286, y: 214, w: 204, h: 48 },
  { id: "evidence", label: "Evidence Store", sublabel: "Structured findings", x: 150, y: 290, w: 210, h: 40 },
  { id: "hypotheses", label: "Root Cause Hypotheses", sublabel: "Confidence-ranked causes", x: 150, y: 350, w: 210, h: 40 },
  { id: "critic", label: "Critic Agent", sublabel: "Adversarial decoy check", tag: "SONNET", x: 150, y: 412, w: 210, h: 46 },
  { id: "planner", label: "Recovery Planner", sublabel: "Risk & rollback ranking", tag: "SONNET", x: 150, y: 486, w: 210, h: 46 },
  { id: "approval", label: "Approval / Execute", sublabel: "Human-in-loop or autopilot", x: 150, y: 552, w: 210, h: 42 },
  { id: "engine", label: "Simulation Engine", sublabel: "Mutates live telemetry", tag: "SANDBOX", x: 150, y: 614, w: 210, h: 44 },
  { id: "verifier", label: "Verification Agent", sublabel: "Objective SLA gate", tag: "HAIKU", x: 150, y: 678, w: 210, h: 46 },
  { id: "postmortem", label: "Postmortem", sublabel: "Executive + SRE report", tag: "HAIKU", x: 160, y: 752, w: 190, h: 44 },
];

function getNodePalette(state: NodeVisualState) {
  switch (state) {
    case "active":
      return {
        fill: "#18181b",
        stroke: "#ffffff",
        rail: "#ffffff",
        text: "#ffffff",
        sub: "#d4d4d8",
        tagBg: "#27272a",
        tagText: "#fafafa",
      };
    case "completed":
      return {
        fill: "#0c1b15",
        stroke: "#10b981",
        rail: "#10b981",
        text: "#ecfdf5",
        sub: "#6ee7b7",
        tagBg: "#064e3b",
        tagText: "#a7f3d0",
      };
    case "warning":
      return {
        fill: "#211708",
        stroke: "#f59e0b",
        rail: "#f59e0b",
        text: "#fffbeb",
        sub: "#fcd34d",
        tagBg: "#451a03",
        tagText: "#fde68a",
      };
    case "rejected":
      return {
        fill: "#230c12",
        stroke: "#f43f5e",
        rail: "#f43f5e",
        text: "#fff1f2",
        sub: "#fda4af",
        tagBg: "#4c0519",
        tagText: "#fecdd3",
      };
    default:
      return {
        fill: "#121216",
        stroke: "#27272a",
        rail: "#3f3f46",
        text: "#e4e4e7",
        sub: "#71717a",
        tagBg: "#18181b",
        tagText: "#a1a1aa",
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
    <div className="flex h-full flex-col rounded-xl border border-white/[0.08] bg-[#111114]">
      {/* Header */}
      <div className="flex items-center justify-between border-b border-white/[0.06] px-4 py-3">
        <div>
          <h2 className="text-xs font-semibold tracking-wide text-zinc-100">
            Orchestration Graph
          </h2>
          <p className="mt-0.5 text-[11px] text-zinc-500">
            Detect · Investigate · Challenge · Act · Verify
          </p>
        </div>
        <div className="flex items-center gap-1.5 font-mono text-[10px]">
          {criticLoopCount > 0 && (
            <span className="rounded-md border border-amber-500/35 bg-amber-500/10 px-2 py-0.5 text-amber-300">
              Critic ×{criticLoopCount}
            </span>
          )}
          {verifyLoopCount > 0 && (
            <span className="rounded-md border border-rose-500/35 bg-rose-500/10 px-2 py-0.5 text-rose-300">
              Verify Retry ×{verifyLoopCount}
            </span>
          )}
          {criticLoopCount === 0 && verifyLoopCount === 0 && (
            <span className="rounded-md border border-white/[0.08] bg-zinc-900 px-2 py-0.5 text-zinc-400">
              Closed Loop
            </span>
          )}
        </div>
      </div>

      {/* Dot-grid node canvas */}
      <div className="bg-dot-grid flex flex-1 items-center justify-center px-2 py-3">
        <svg
          viewBox="0 0 510 810"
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
              markerWidth="5.5"
              markerHeight="5.5"
              orient="auto-start-reverse"
            >
              <path d="M 0 1 L 10 5 L 0 9 z" fill="#52525b" />
            </marker>
            <marker
              id="bb-arrow-active"
              viewBox="0 0 10 10"
              refX="8"
              refY="5"
              markerWidth="5.5"
              markerHeight="5.5"
              orient="auto-start-reverse"
            >
              <path d="M 0 1 L 10 5 L 0 9 z" fill="#e4e4e7" />
            </marker>
            <marker
              id="bb-arrow-emerald"
              viewBox="0 0 10 10"
              refX="8"
              refY="5"
              markerWidth="5.5"
              markerHeight="5.5"
              orient="auto-start-reverse"
            >
              <path d="M 0 1 L 10 5 L 0 9 z" fill="#10b981" />
            </marker>
            <marker
              id="bb-arrow-amber"
              viewBox="0 0 10 10"
              refX="8"
              refY="5"
              markerWidth="5.5"
              markerHeight="5.5"
              orient="auto-start-reverse"
            >
              <path d="M 0 1 L 10 5 L 0 9 z" fill="#f59e0b" />
            </marker>
            <marker
              id="bb-arrow-rose"
              viewBox="0 0 10 10"
              refX="8"
              refY="5"
              markerWidth="5.5"
              markerHeight="5.5"
              orient="auto-start-reverse"
            >
              <path d="M 0 1 L 10 5 L 0 9 z" fill="#f43f5e" />
            </marker>
          </defs>

          {/* Forward Edges */}
          <line
            x1="255"
            y1="58"
            x2="255"
            y2="76"
            stroke={isLit("monitor") ? "#e4e4e7" : "#3f3f46"}
            strokeWidth="1.5"
            markerEnd={isLit("monitor") ? "url(#bb-arrow-active)" : "url(#bb-arrow-muted)"}
          />
          <line
            x1="255"
            y1="122"
            x2="255"
            y2="140"
            stroke={isLit("orchestrator") ? "#e4e4e7" : "#3f3f46"}
            strokeWidth="1.5"
            markerEnd={isLit("orchestrator") ? "url(#bb-arrow-active)" : "url(#bb-arrow-muted)"}
          />

          {/* Orchestrator -> Parallel Branches */}
          <path
            d="M 210 184 C 170 194, 122 194, 122 212"
            fill="none"
            stroke={isLit("investigator") ? "#e4e4e7" : "#3f3f46"}
            strokeWidth="1.5"
            markerEnd={isLit("investigator") ? "url(#bb-arrow-active)" : "url(#bb-arrow-muted)"}
          />
          <path
            d="M 300 184 C 340 194, 388 194, 388 212"
            fill="none"
            stroke={isLit("dependency") ? "#e4e4e7" : "#3f3f46"}
            strokeWidth="1.5"
            markerEnd={isLit("dependency") ? "url(#bb-arrow-active)" : "url(#bb-arrow-muted)"}
          />
          <rect
            x="222"
            y="190"
            width="66"
            height="16"
            rx="4"
            fill="#09090b"
            stroke="#27272a"
          />
          <text
            x="255"
            y="201"
            textAnchor="middle"
            fontSize="8.5"
            fontWeight="600"
            letterSpacing="0.08em"
            fill="#a1a1aa"
          >
            PARALLEL
          </text>

          {/* Parallel -> Evidence */}
          <path
            d="M 122 262 C 122 278, 195 276, 212 288"
            fill="none"
            stroke={isLit("evidence") ? "#e4e4e7" : "#3f3f46"}
            strokeWidth="1.5"
            markerEnd={isLit("evidence") ? "url(#bb-arrow-active)" : "url(#bb-arrow-muted)"}
          />
          <path
            d="M 388 262 C 388 278, 315 276, 298 288"
            fill="none"
            stroke={isLit("evidence") ? "#e4e4e7" : "#3f3f46"}
            strokeWidth="1.5"
            markerEnd={isLit("evidence") ? "url(#bb-arrow-active)" : "url(#bb-arrow-muted)"}
          />

          {/* Evidence -> Hypotheses -> Critic */}
          <line
            x1="255"
            y1="330"
            x2="255"
            y2="348"
            stroke={isLit("hypotheses") ? "#e4e4e7" : "#3f3f46"}
            strokeWidth="1.5"
            markerEnd={isLit("hypotheses") ? "url(#bb-arrow-active)" : "url(#bb-arrow-muted)"}
          />
          <line
            x1="255"
            y1="390"
            x2="255"
            y2="410"
            stroke={isLit("critic") ? "#e4e4e7" : "#3f3f46"}
            strokeWidth="1.5"
            markerEnd={isLit("critic") ? "url(#bb-arrow-active)" : "url(#bb-arrow-muted)"}
          />

          {/* Critic -> Planner (Verified) */}
          <line
            x1="255"
            y1="458"
            x2="255"
            y2="484"
            stroke={isLit("planner") ? "#10b981" : "#3f3f46"}
            strokeWidth="1.5"
            markerEnd={isLit("planner") ? "url(#bb-arrow-emerald)" : "url(#bb-arrow-muted)"}
          />
          <rect
            x="197"
            y="462"
            width="116"
            height="17"
            rx="4"
            fill="#09090b"
            stroke={isLit("planner") ? "#10b981" : "#27272a"}
          />
          <text
            x="255"
            y="473.5"
            textAnchor="middle"
            fontSize="8.5"
            fontWeight="600"
            fill={isLit("planner") ? "#6ee7b7" : "#71717a"}
          >
            Hypothesis verified
          </text>

          {/* Planner -> Approval -> Engine -> Verifier */}
          <line
            x1="255"
            y1="532"
            x2="255"
            y2="550"
            stroke={isLit("approval") ? "#e4e4e7" : "#3f3f46"}
            strokeWidth="1.5"
            markerEnd={isLit("approval") ? "url(#bb-arrow-active)" : "url(#bb-arrow-muted)"}
          />
          <line
            x1="255"
            y1="594"
            x2="255"
            y2="612"
            stroke={isLit("engine") ? "#e4e4e7" : "#3f3f46"}
            strokeWidth="1.5"
            markerEnd={isLit("engine") ? "url(#bb-arrow-active)" : "url(#bb-arrow-muted)"}
          />
          <line
            x1="255"
            y1="658"
            x2="255"
            y2="676"
            stroke={isLit("verifier") ? "#e4e4e7" : "#3f3f46"}
            strokeWidth="1.5"
            markerEnd={isLit("verifier") ? "url(#bb-arrow-active)" : "url(#bb-arrow-muted)"}
          />

          {/* Verifier -> Postmortem (Resolved) */}
          <line
            x1="255"
            y1="724"
            x2="255"
            y2="750"
            stroke={isLit("postmortem") ? "#10b981" : "#3f3f46"}
            strokeWidth="1.5"
            markerEnd={isLit("postmortem") ? "url(#bb-arrow-emerald)" : "url(#bb-arrow-muted)"}
          />
          <rect
            x="219"
            y="728"
            width="72"
            height="17"
            rx="4"
            fill="#09090b"
            stroke={isLit("postmortem") ? "#10b981" : "#27272a"}
          />
          <text
            x="255"
            y="739.5"
            textAnchor="middle"
            fontSize="8.5"
            fontWeight="600"
            fill={isLit("postmortem") ? "#6ee7b7" : "#71717a"}
          >
            Resolved
          </text>

          {/* LOOP 1: Critic -> Investigator (Insufficient evidence) */}
          <path
            d="M 150 435 C 52 435, 52 340, 52 264"
            fill="none"
            stroke={criticLoopActive || criticLoopCount > 0 ? "#f59e0b" : "#3f3f46"}
            strokeWidth={criticLoopActive ? "2.4" : criticLoopCount > 0 ? "1.8" : "1.3"}
            className={criticLoopActive ? "animate-dash-flow" : ""}
            strokeDasharray={criticLoopActive ? undefined : "4 4"}
            markerEnd={
              criticLoopActive || criticLoopCount > 0
                ? "url(#bb-arrow-amber)"
                : "url(#bb-arrow-muted)"
            }
          />
          <rect
            x="6"
            y="336"
            width="92"
            height="28"
            rx="5"
            fill={criticLoopActive || criticLoopCount > 0 ? "#211708" : "#09090b"}
            stroke={criticLoopActive || criticLoopCount > 0 ? "#f59e0b" : "#27272a"}
          />
          <text
            x="52"
            y="348.5"
            textAnchor="middle"
            fontSize="8.5"
            fontWeight="600"
            fill={criticLoopActive || criticLoopCount > 0 ? "#fcd34d" : "#71717a"}
          >
            Insufficient
          </text>
          <text
            x="52"
            y="359"
            textAnchor="middle"
            fontSize="8.5"
            fontWeight="600"
            fill={criticLoopActive || criticLoopCount > 0 ? "#fcd34d" : "#71717a"}
          >
            evidence {criticLoopCount > 0 ? `(×${criticLoopCount})` : ""}
          </text>

          {/* LOOP 2: Verification -> Orchestrator (Not resolved) */}
          <path
            d="M 360 701 C 484 701, 484 163, 367 163"
            fill="none"
            stroke={verifyLoopActive || verifyLoopCount > 0 ? "#f43f5e" : "#3f3f46"}
            strokeWidth={verifyLoopActive ? "2.4" : verifyLoopCount > 0 ? "1.8" : "1.3"}
            className={verifyLoopActive ? "animate-dash-flow" : ""}
            strokeDasharray={verifyLoopActive ? undefined : "4 4"}
            markerEnd={
              verifyLoopActive || verifyLoopCount > 0
                ? "url(#bb-arrow-rose)"
                : "url(#bb-arrow-muted)"
            }
          />
          <rect
            x="412"
            y="436"
            width="90"
            height="24"
            rx="5"
            fill={verifyLoopActive || verifyLoopCount > 0 ? "#230c12" : "#09090b"}
            stroke={verifyLoopActive || verifyLoopCount > 0 ? "#f43f5e" : "#27272a"}
          />
          <text
            x="457"
            y="451"
            textAnchor="middle"
            fontSize="8.5"
            fontWeight="600"
            fill={verifyLoopActive || verifyLoopCount > 0 ? "#fda4af" : "#71717a"}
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
                    x={node.x - 3.5}
                    y={node.y - 3.5}
                    width={node.w + 7}
                    height={node.h + 7}
                    rx="11"
                    fill="none"
                    stroke="#ffffff"
                    strokeWidth="1.6"
                    className="animate-node-pulse"
                  />
                )}
                <rect
                  x={node.x}
                  y={node.y}
                  width={node.w}
                  height={node.h}
                  rx="8"
                  fill={palette.fill}
                  stroke={palette.stroke}
                  strokeWidth={isActive ? "1.6" : "1.1"}
                />
                {/* Crisp left status rail */}
                <rect
                  x={node.x + 1}
                  y={node.y + 6}
                  width="3"
                  height={node.h - 12}
                  rx="1.5"
                  fill={palette.rail}
                />
                <text
                  x={node.x + 12}
                  y={node.y + (node.h > 42 ? 19 : 17)}
                  textAnchor="start"
                  fontSize="11.5"
                  fontWeight="600"
                  fill={palette.text}
                >
                  {node.label}
                </text>
                <text
                  x={node.x + 12}
                  y={node.y + (node.h > 42 ? 34.5 : 31.5)}
                  textAnchor="start"
                  fontSize="9.8"
                  fill={palette.sub}
                >
                  {dynamicSub}
                </text>

                {/* Model / Engine tag pill */}
                {node.tag && (
                  <g>
                    <rect
                      x={node.x + node.w - 54}
                      y={node.y + 7}
                      width="47"
                      height="15"
                      rx="3.5"
                      fill={palette.tagBg}
                      stroke={palette.stroke}
                      strokeWidth="0.6"
                    />
                    <text
                      x={node.x + node.w - 30.5}
                      y={node.y + 17}
                      textAnchor="middle"
                      fontSize="7.5"
                      fontWeight="700"
                      letterSpacing="0.06em"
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

      {/* Minimal Legend Footer */}
      <div className="flex flex-wrap items-center justify-center gap-x-4 gap-y-1 border-t border-white/[0.06] px-4 py-2.5 text-[10px] text-zinc-500">
        <span className="flex items-center gap-1.5">
          <span className="h-2 w-2 rounded-full bg-white" />
          Active
        </span>
        <span className="flex items-center gap-1.5">
          <span className="h-2 w-2 rounded-full bg-emerald-500" />
          Verified
        </span>
        <span className="flex items-center gap-1.5">
          <span className="h-2 w-2 rounded-full bg-amber-500" />
          Critic Loop
        </span>
        <span className="flex items-center gap-1.5">
          <span className="h-2 w-2 rounded-full bg-rose-500" />
          Verify Retry
        </span>
      </div>
    </div>
  );
}
