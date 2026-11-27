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
  x: number;
  y: number;
  w: number;
  h: number;
}

const NODES: NodeBoxConfig[] = [
  { id: "simulator", label: "Incident Simulator", sublabel: "Synthetic Fault Engine", x: 160, y: 14, w: 180, h: 42 },
  { id: "monitor", label: "Monitoring Agent", sublabel: "claude-haiku · Triage", x: 160, y: 76, w: 180, h: 42 },
  { id: "orchestrator", label: "Incident Orchestrator", sublabel: "Closed-Loop Coordinator", x: 150, y: 138, w: 200, h: 42 },
  { id: "investigator", label: "Investigation Agent", sublabel: "sonnet-5-5 · Tools", x: 24, y: 208, w: 196, h: 46 },
  { id: "dependency", label: "Dependency Agent", sublabel: "haiku · Blast Radius", x: 266, y: 208, w: 186, h: 46 },
  { id: "evidence", label: "Evidence Store", sublabel: "Verified Findings", x: 145, y: 280, w: 190, h: 40 },
  { id: "hypotheses", label: "Root Cause Hypotheses", sublabel: "Ranked Candidates", x: 145, y: 340, w: 190, h: 40 },
  { id: "critic", label: "Critic Agent", sublabel: "sonnet-5-5 · Adversarial", x: 145, y: 402, w: 190, h: 44 },
  { id: "planner", label: "Recovery Planner", sublabel: "sonnet-5-5 · Ranked Fixes", x: 145, y: 474, w: 190, h: 44 },
  { id: "approval", label: "Approval / Execute", sublabel: "Human or Autopilot Gate", x: 145, y: 538, w: 190, h: 42 },
  { id: "engine", label: "Simulation Engine", sublabel: "Mutates Live Metrics", x: 145, y: 600, w: 190, h: 42 },
  { id: "verifier", label: "Verification Agent", sublabel: "haiku · SLA Recovery Check", x: 145, y: 662, w: 190, h: 44 },
  { id: "postmortem", label: "Postmortem", sublabel: "Exec Brief + Tech Report", x: 155, y: 734, w: 170, h: 42 },
];

function getNodePalette(state: NodeVisualState) {
  switch (state) {
    case "active":
      return {
        fill: "#0c2d48",
        stroke: "#22d3ee",
        text: "#ecfeff",
        sub: "#67e8f9",
        badge: "#22d3ee",
      };
    case "completed":
      return {
        fill: "#0a2720",
        stroke: "#10b981",
        text: "#ecfdf5",
        sub: "#6ee7b7",
        badge: "#10b981",
      };
    case "warning":
      return {
        fill: "#2e1f08",
        stroke: "#f59e0b",
        text: "#fffbeb",
        sub: "#fcd34d",
        badge: "#f59e0b",
      };
    case "rejected":
      return {
        fill: "#330e17",
        stroke: "#f43f5e",
        text: "#fff1f2",
        sub: "#fda4af",
        badge: "#f43f5e",
      };
    default:
      return {
        fill: "#111827",
        stroke: "#334155",
        text: "#cbd5e1",
        sub: "#64748b",
        badge: "#475569",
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
    <div className="rounded-2xl border border-slate-800/90 bg-[#0d1322]/90 p-4 shadow-xl">
      <div className="mb-2 flex items-center justify-between">
        <div>
          <h2 className="text-xs font-bold uppercase tracking-wider text-slate-200">
            Live Multi-Agent Orchestration Graph
          </h2>
          <p className="text-[11px] text-slate-400">
            Closed-loop Detect → Investigate → Challenge → Act → Verify
          </p>
        </div>
        <div className="flex items-center gap-2 text-[10px] font-mono">
          {criticLoopCount > 0 && (
            <span className="rounded-full border border-amber-500/40 bg-amber-500/15 px-2 py-0.5 text-amber-300">
              Critic Loop ×{criticLoopCount}
            </span>
          )}
          {verifyLoopCount > 0 && (
            <span className="rounded-full border border-rose-500/40 bg-rose-500/15 px-2 py-0.5 text-rose-300">
              Verify Retry ×{verifyLoopCount}
            </span>
          )}
        </div>
      </div>

      <div className="w-full overflow-x-auto">
        <svg
          viewBox="0 0 510 790"
          className="mx-auto h-auto w-full max-w-[510px]"
          role="img"
          aria-label="BLACKBOX Multi-Agent Closed-Loop Orchestration Diagram"
        >
          <defs>
            <marker
              id="arrow-slate"
              viewBox="0 0 10 10"
              refX="8"
              refY="5"
              markerWidth="6"
              markerHeight="6"
              orient="auto-start-reverse"
            >
              <path d="M 0 1 L 10 5 L 0 9 z" fill="#475569" />
            </marker>
            <marker
              id="arrow-cyan"
              viewBox="0 0 10 10"
              refX="8"
              refY="5"
              markerWidth="6"
              markerHeight="6"
              orient="auto-start-reverse"
            >
              <path d="M 0 1 L 10 5 L 0 9 z" fill="#22d3ee" />
            </marker>
            <marker
              id="arrow-emerald"
              viewBox="0 0 10 10"
              refX="8"
              refY="5"
              markerWidth="6"
              markerHeight="6"
              orient="auto-start-reverse"
            >
              <path d="M 0 1 L 10 5 L 0 9 z" fill="#10b981" />
            </marker>
            <marker
              id="arrow-amber"
              viewBox="0 0 10 10"
              refX="8"
              refY="5"
              markerWidth="6"
              markerHeight="6"
              orient="auto-start-reverse"
            >
              <path d="M 0 1 L 10 5 L 0 9 z" fill="#f59e0b" />
            </marker>
            <marker
              id="arrow-rose"
              viewBox="0 0 10 10"
              refX="8"
              refY="5"
              markerWidth="6"
              markerHeight="6"
              orient="auto-start-reverse"
            >
              <path d="M 0 1 L 10 5 L 0 9 z" fill="#f43f5e" />
            </marker>
          </defs>

          {/* Forward Edges */}
          {/* Simulator -> Monitor */}
          <line
            x1="250"
            y1="56"
            x2="250"
            y2="74"
            stroke={isLit("monitor") ? "#22d3ee" : "#334155"}
            strokeWidth="1.8"
            markerEnd={isLit("monitor") ? "url(#arrow-cyan)" : "url(#arrow-slate)"}
          />
          {/* Monitor -> Orchestrator */}
          <line
            x1="250"
            y1="118"
            x2="250"
            y2="136"
            stroke={isLit("orchestrator") ? "#22d3ee" : "#334155"}
            strokeWidth="1.8"
            markerEnd={isLit("orchestrator") ? "url(#arrow-cyan)" : "url(#arrow-slate)"}
          />
          {/* Orchestrator -> Investigation (parallel left) */}
          <path
            d="M 210 180 C 170 190, 122 190, 122 206"
            fill="none"
            stroke={isLit("investigator") ? "#22d3ee" : "#334155"}
            strokeWidth="1.8"
            markerEnd={isLit("investigator") ? "url(#arrow-cyan)" : "url(#arrow-slate)"}
          />
          {/* Orchestrator -> Dependency (parallel right) */}
          <path
            d="M 290 180 C 325 190, 359 190, 359 206"
            fill="none"
            stroke={isLit("dependency") ? "#22d3ee" : "#334155"}
            strokeWidth="1.8"
            markerEnd={isLit("dependency") ? "url(#arrow-cyan)" : "url(#arrow-slate)"}
          />
          {/* Parallel badge */}
          <rect
            x="212"
            y="185"
            width="66"
            height="16"
            rx="8"
            fill="#0f172a"
            stroke="#1e293b"
          />
          <text
            x="245"
            y="196"
            textAnchor="middle"
            fontSize="8.5"
            fontWeight="600"
            fill="#67e8f9"
          >
            PARALLEL
          </text>

          {/* Investigation -> Evidence */}
          <path
            d="M 122 254 C 122 270, 185 268, 200 278"
            fill="none"
            stroke={isLit("evidence") ? "#22d3ee" : "#334155"}
            strokeWidth="1.8"
            markerEnd={isLit("evidence") ? "url(#arrow-cyan)" : "url(#arrow-slate)"}
          />
          {/* Dependency -> Evidence */}
          <path
            d="M 359 254 C 359 270, 295 268, 280 278"
            fill="none"
            stroke={isLit("evidence") ? "#22d3ee" : "#334155"}
            strokeWidth="1.8"
            markerEnd={isLit("evidence") ? "url(#arrow-cyan)" : "url(#arrow-slate)"}
          />
          {/* Evidence -> Hypotheses */}
          <line
            x1="240"
            y1="320"
            x2="240"
            y2="338"
            stroke={isLit("hypotheses") ? "#22d3ee" : "#334155"}
            strokeWidth="1.8"
            markerEnd={isLit("hypotheses") ? "url(#arrow-cyan)" : "url(#arrow-slate)"}
          />
          {/* Hypotheses -> Critic */}
          <line
            x1="240"
            y1="380"
            x2="240"
            y2="400"
            stroke={isLit("critic") ? "#22d3ee" : "#334155"}
            strokeWidth="1.8"
            markerEnd={isLit("critic") ? "url(#arrow-cyan)" : "url(#arrow-slate)"}
          />
          {/* Critic -> Planner (Hypothesis verified) */}
          <line
            x1="240"
            y1="446"
            x2="240"
            y2="472"
            stroke={isLit("planner") ? "#10b981" : "#334155"}
            strokeWidth="1.8"
            markerEnd={isLit("planner") ? "url(#arrow-emerald)" : "url(#arrow-slate)"}
          />
          <rect
            x="184"
            y="451"
            width="112"
            height="16"
            rx="8"
            fill="#070b14"
            stroke={isLit("planner") ? "#10b981" : "#1e293b"}
          />
          <text
            x="240"
            y="462"
            textAnchor="middle"
            fontSize="8.5"
            fontWeight="600"
            fill={isLit("planner") ? "#6ee7b7" : "#64748b"}
          >
            Hypothesis verified
          </text>

          {/* Planner -> Approval */}
          <line
            x1="240"
            y1="518"
            x2="240"
            y2="536"
            stroke={isLit("approval") ? "#22d3ee" : "#334155"}
            strokeWidth="1.8"
            markerEnd={isLit("approval") ? "url(#arrow-cyan)" : "url(#arrow-slate)"}
          />
          {/* Approval -> Engine */}
          <line
            x1="240"
            y1="580"
            x2="240"
            y2="598"
            stroke={isLit("engine") ? "#22d3ee" : "#334155"}
            strokeWidth="1.8"
            markerEnd={isLit("engine") ? "url(#arrow-cyan)" : "url(#arrow-slate)"}
          />
          {/* Engine -> Verifier */}
          <line
            x1="240"
            y1="642"
            x2="240"
            y2="660"
            stroke={isLit("verifier") ? "#22d3ee" : "#334155"}
            strokeWidth="1.8"
            markerEnd={isLit("verifier") ? "url(#arrow-cyan)" : "url(#arrow-slate)"}
          />
          {/* Verifier -> Postmortem (Resolved) */}
          <line
            x1="240"
            y1="706"
            x2="240"
            y2="732"
            stroke={isLit("postmortem") ? "#10b981" : "#334155"}
            strokeWidth="1.8"
            markerEnd={isLit("postmortem") ? "url(#arrow-emerald)" : "url(#arrow-slate)"}
          />
          <rect
            x="206"
            y="711"
            width="68"
            height="16"
            rx="8"
            fill="#070b14"
            stroke={isLit("postmortem") ? "#10b981" : "#1e293b"}
          />
          <text
            x="240"
            y="722"
            textAnchor="middle"
            fontSize="8.5"
            fontWeight="600"
            fill={isLit("postmortem") ? "#6ee7b7" : "#64748b"}
          >
            Resolved
          </text>

          {/* LOOP 1: Critic -> Investigation (Insufficient evidence) */}
          <path
            d="M 145 424 C 52 424, 52 330, 52 256"
            fill="none"
            stroke={criticLoopActive || criticLoopCount > 0 ? "#f59e0b" : "#334155"}
            strokeWidth={criticLoopActive ? "2.6" : criticLoopCount > 0 ? "2" : "1.4"}
            className={criticLoopActive ? "animate-dash-flow" : ""}
            strokeDasharray={criticLoopActive ? undefined : "4 4"}
            markerEnd={
              criticLoopActive || criticLoopCount > 0
                ? "url(#arrow-amber)"
                : "url(#arrow-slate)"
            }
          />
          <rect
            x="8"
            y="322"
            width="92"
            height="26"
            rx="8"
            fill={criticLoopActive || criticLoopCount > 0 ? "#2e1f08" : "#0b1120"}
            stroke={criticLoopActive || criticLoopCount > 0 ? "#f59e0b" : "#1e293b"}
          />
          <text
            x="54"
            y="334"
            textAnchor="middle"
            fontSize="8.5"
            fontWeight="700"
            fill={criticLoopActive || criticLoopCount > 0 ? "#fcd34d" : "#64748b"}
          >
            Insufficient
          </text>
          <text
            x="54"
            y="344"
            textAnchor="middle"
            fontSize="8.5"
            fontWeight="700"
            fill={criticLoopActive || criticLoopCount > 0 ? "#fcd34d" : "#64748b"}
          >
            evidence {criticLoopCount > 0 ? `(×${criticLoopCount})` : ""}
          </text>

          {/* LOOP 2: Verification -> Incident Orchestrator (Not resolved) */}
          <path
            d="M 335 684 C 482 684, 482 159, 352 159"
            fill="none"
            stroke={verifyLoopActive || verifyLoopCount > 0 ? "#f43f5e" : "#334155"}
            strokeWidth={verifyLoopActive ? "2.6" : verifyLoopCount > 0 ? "2" : "1.4"}
            className={verifyLoopActive ? "animate-dash-flow" : ""}
            strokeDasharray={verifyLoopActive ? undefined : "4 4"}
            markerEnd={
              verifyLoopActive || verifyLoopCount > 0
                ? "url(#arrow-rose)"
                : "url(#arrow-slate)"
            }
          />
          <rect
            x="408"
            y="428"
            width="92"
            height="24"
            rx="8"
            fill={verifyLoopActive || verifyLoopCount > 0 ? "#330e17" : "#0b1120"}
            stroke={verifyLoopActive || verifyLoopCount > 0 ? "#f43f5e" : "#1e293b"}
          />
          <text
            x="454"
            y="443"
            textAnchor="middle"
            fontSize="8.5"
            fontWeight="700"
            fill={verifyLoopActive || verifyLoopCount > 0 ? "#fda4af" : "#64748b"}
          >
            Not resolved {verifyLoopCount > 0 ? `(×${verifyLoopCount})` : ""}
          </text>

          {/* Render Nodes */}
          {NODES.map((node) => {
            const st = nodeStates[node.id];
            const palette = getNodePalette(st);
            const isActive = st === "active";

            let dynamicSub = node.sublabel;
            if (node.id === "evidence" && evidenceCount > 0) {
              dynamicSub = `${evidenceCount} verified finding${evidenceCount === 1 ? "" : "s"}`;
            }
            if (node.id === "hypotheses" && typeof topConfidence === "number") {
              dynamicSub = `Primary confidence: ${topConfidence}%`;
            }

            return (
              <g key={node.id}>
                {isActive && (
                  <rect
                    x={node.x - 4}
                    y={node.y - 4}
                    width={node.w + 8}
                    height={node.h + 8}
                    rx="14"
                    fill="none"
                    stroke="#22d3ee"
                    strokeWidth="2"
                    className="animate-node-pulse"
                  />
                )}
                <rect
                  x={node.x}
                  y={node.y}
                  width={node.w}
                  height={node.h}
                  rx="11"
                  fill={palette.fill}
                  stroke={palette.stroke}
                  strokeWidth={isActive ? "2" : "1.3"}
                />
                <circle
                  cx={node.x + 14}
                  cy={node.y + node.h / 2}
                  r="4"
                  fill={palette.badge}
                />
                <text
                  x={node.x + node.w / 2 + 4}
                  y={node.y + (node.h > 42 ? 19 : 17)}
                  textAnchor="middle"
                  fontSize="11.5"
                  fontWeight="700"
                  fill={palette.text}
                >
                  {node.label}
                </text>
                <text
                  x={node.x + node.w / 2 + 4}
                  y={node.y + (node.h > 42 ? 34 : 31)}
                  textAnchor="middle"
                  fontSize="9"
                  fill={palette.sub}
                >
                  {dynamicSub}
                </text>
              </g>
            );
          })}
        </svg>
      </div>
    </div>
  );
}
