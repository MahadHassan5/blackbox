# BLACKBOX — Autonomous Incident Intelligence

> **Detect. Investigate. Challenge. Decide. Act. Verify.**  
> Your AI incident response team that does not just explain outages — it investigates with real tools, challenges its own conclusions against decoy clues, executes remediation in a controlled environment, and verifies real metric recovery before closing.

Built for the **SSI Agent-A-Thon 2026** by [Mahad Hassan](https://github.com/MahadHassan5).

**Live App (No Login Required):** [https://blackbox-kappa-beryl.vercel.app](https://blackbox-kappa-beryl.vercel.app)

---

## 60-Second Evaluator Walkthrough

1. Open **[blackbox-kappa-beryl.vercel.app](https://blackbox-kappa-beryl.vercel.app)** (defaults to **Human-in-Loop** mode; switch to **Autopilot** for 1-click hands-free execution).
2. Click **The Checkout Meltdown** on the left sidebar and watch the **Live Multi-Agent Orchestration Graph** light up:
   - `Monitoring Agent` classifies `SEV-1` and starts the live **Est. Revenue Impact** ticker (`+$420/sec`).
   - `Incident Orchestrator` runs `Investigation Agent` (tool-calling) and `Dependency Agent` **in parallel**.
   - `Critic Agent` catches missing deep DB evidence on Round 1, lights up the orange **`Insufficient evidence`** loop-back arrow, and sends Investigation back to run `inspect_db_locks`.
3. At the **Approval Gate**, try clicking **Test Action** on the naive fix (*Rolling Restart Payment Worker Pods*):
   - The **Simulation Engine** runs it, telemetry relapses, and the **Verification Agent** catches **`NOT_RESOLVED`** (lighting up the red loop-back arrow to `Incident Orchestrator`).
4. Now click **Approve & Execute** on the **Recommended Fix** (*Terminate Rogue Analytics Lock & Reset DB Pool*):
   - Metrics drop into SLA (`< 2%` error, `< 400ms` p95), the revenue loss counter freezes, and the dual-tab **Executive Brief** + **Technical Postmortem** is generated.

---

## Why BLACKBOX Stands Out

Most AI incident demos stop at summarizing logs or claiming *"issue fixed"*. **BLACKBOX** implements a true **closed-loop multi-agent system** with two real self-correcting feedback loops running live against a deterministic synthetic microservice platform (**ShopNova**, 6 microservices):

1. **Adversarial Critic Loop (`Insufficient evidence`):** Before any action is planned, the **Critic Agent** cross-examines the Evidence Store for decoy traps (such as cosmetic UI deployments or noisy downstream 504 timeouts). If deep subsystem evidence is missing, it rejects the hypothesis and forces a deeper tool-calling investigation round.
2. **Closed Verification Loop (`Not resolved`):** In **Human-in-the-Loop** mode, evaluators can click a **Naive / Wrong Fix** (e.g., blindly restarting `payment-worker` or scaling `api-gateway`). The deterministic **Simulation Engine** mutates real service metrics, metrics relapse across 3 observation ticks, and the **Verification Agent** catches `NOT_RESOLVED` and loops control back to the **Incident Orchestrator** until the true root cause is resolved.
3. **Built for Both Technical & Executive Stakeholders:** Features a live **Business Impact Bar** (ticking revenue loss per second, affected users, MTTR clock) that freezes upon verified recovery, plus a dual-tab **Executive Brief** (jargon-free English + revenue protected) and **Technical SRE Postmortem**.

---

## Multi-Agent Closed-Loop Architecture

```mermaid
flowchart TD
  Simulator[Incident Simulator] --> Monitor[Monitoring Agent]
  Monitor --> Orchestrator[Incident Orchestrator]
  Orchestrator --> Investigator[Investigation Agent]
  Orchestrator --> Dependency[Dependency Agent]
  Investigator --> Evidence[Evidence Store]
  Dependency --> Evidence
  Evidence --> Hypotheses[Root Cause Hypotheses]
  Hypotheses --> Critic[Critic Agent]
  Critic -->|"Insufficient evidence"| Investigator
  Critic -->|"Hypothesis verified"| Planner[Recovery Planner]
  Planner --> Approval[Approval / Execute]
  Approval --> Engine[Simulation Engine]
  Engine --> Verifier[Verification Agent]
  Verifier -->|"Not resolved"| Orchestrator
  Verifier -->|"Resolved"| Postmortem[Postmortem]
```

### Agent Handoff & Tool-Calling Sequence

```mermaid
sequenceDiagram
  autonumber
  participant Sim as SimulationEngine
  participant Mon as MonitoringAgent (Haiku)
  participant Orch as IncidentOrchestrator
  participant Inv as InvestigationAgent (Sonnet)
  participant Dep as DependencyAgent (Haiku)
  participant Crit as CriticAgent (Sonnet)
  participant Plan as RecoveryPlanner (Sonnet)
  participant Ver as VerificationAgent (Haiku)
  participant PM as PostmortemGenerator (Haiku)

  Sim->>Mon: Synthetic outage metrics & logs
  Mon->>Orch: SEV-1 triage & revenue loss/sec
  par Parallel Investigation
    Orch->>Inv: Inspect metrics, logs & deployments (tool calls)
    Orch->>Dep: Trace 6-node service dependency blast radius
  end
  Inv->>Crit: Evidence Store + Root Cause Hypotheses
  Dep->>Crit: Blast radius & cascade path
  alt Insufficient evidence (Round 1)
    Crit-->>Inv: Reject decoy traps; demand deep subsystem tools
    Inv->>Crit: Deep evidence (DB locks / Redis stats / External deps)
  end
  Crit->>Plan: HYPOTHESIS_VERIFIED
  Plan->>Sim: Ranked fixes -> Human Approval or Autopilot Execute
  Sim->>Ver: 3 post-action telemetry ticks (+15s, +30s, +45s)
  alt NOT_RESOLVED (e.g. Naive Fix)
    Ver-->>Orch: Loop back with failure delta & hint
  else RESOLVED (SLA Pass)
    Ver->>PM: Verified recovery metrics
    PM-->>Sim: Executive Brief + Technical SRE Postmortem
  end
```

---

## Agent Team & Model Routing

BLACKBOX routes each agent to the optimal Claude model via SSI's LiteLLM gateway (`claude-sonnet-5-5` for deep reasoning & tool use, `claude-haiku` for fast structured analysis) with hard retry caps (`max 2` Critic loops, `max 2` Verification retries):

| Agent / Component | Role | Model / Runtime |
|---|---|---|
| **Incident Simulator & Engine** | Stateful 6-service ShopNova topology, synthetic telemetry, real state mutations on remediation | Deterministic TypeScript |
| **Monitoring Agent** | Classifies severity (`SEV-1`/`SEV-2`), affected services, and live business impact | `claude-haiku` |
| **Incident Orchestrator** | Coordinates parallel investigation, Critic loop-backs, and Verification retries | Stateful Orchestrator |
| **Investigation Agent** | Iterative tool-calling (`get_service_metrics`, `query_logs`, `get_recent_deployments`, `inspect_db_locks`, `inspect_cache_stats`, `inspect_external_dependencies`) | `claude-sonnet-5-5` |
| **Dependency Agent** | Runs in parallel to trace blast radius & upstream/downstream cascade paths | `claude-haiku` |
| **Critic Agent** | Adversarially challenges hypotheses, flags decoy clues, and demands direct proof | `claude-sonnet-5-5` |
| **Recovery Planner** | Ranks remediation options with risk level, blast radius, command preview, and rollback plan | `claude-sonnet-5-5` |
| **Verification Agent** | Reads real post-action metrics over 3 ticks; enforces objective SLA gate (`err < 2%`, `p95 < 400ms`) | `claude-haiku` |
| **Postmortem Generator** | Writes dual-audience **Executive Brief** + **Technical Report** with Markdown export | `claude-haiku` |

---

## 4 One-Click Synthetic Scenarios + Custom Chaos

1. **The Checkout Meltdown *(Flagship — Proves Critic Loop)***: Checkout 504s (`48%` error rate, `$420/s` impact). Decoy: recent Checkout UI deploy + noisy Payment Worker logs. True cause: rogue analytics `ALTER TABLE` holding `ACCESS EXCLUSIVE` lock on `orders` table in `postgres-primary`.
2. **The Cache Stampede *(Proves Parallel Dependency Tracing)***: Site-wide `4,820ms` latency during a flash sale. Decoy: `api-gateway` CPU `92%` mimics DDoS. True cause: accidental `TTL=0` config on `redis-cache` dropping cache hit rate from `96%` to `4%`.
3. **The Silent Poison Deploy *(Proves Evidence-Based Rollback)***: `inventory-service` OOMKills every 90s. Decoy: looks like undersized container RAM. True cause: release `v2.14.3` introduced an unbounded in-memory promo retry queue (`40MB/min` leak).
4. **Cascading 3rd-Party Storm *(Proves Graceful Degradation)***: `12,100ms` payment latency cascading upstream. True cause: external `Stripe-Sim` degradation amplified by `5x` retries and disabled circuit breaker; solved via Circuit Breaker + `PayFlow-Sim` fallback.
5. **Custom Chaos Injector**: Inject synthetic faults on any ShopNova microservice with optional decoy deployments on the fly.

---

## Local Setup & Deployment

> **Synthetic Data & Security Notice:** All metrics, logs, services, and deployments are 100% fictional ("ShopNova"). No real, internal, or client data is used. API keys are never stored in source code.

### 1. Run Locally

```bash
npm install
cp .env.example .env.local
# Edit .env.local and add your personal LITELLM_API_KEY
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).

### 2. Deploy to Vercel (Recommended)

1. Push this repository to GitHub.
2. Import the repository in [Vercel](https://vercel.com/new).
3. Add Environment Variables in Vercel Project Settings:
   - `LITELLM_API_KEY` = your personal LiteLLM key
   - `LITELLM_BASE_URL` = `https://apissidevbuddy-qa.ssidecisions.com/litellm/v1`
   - `LITELLM_SONNET_MODEL` = `claude-sonnet-5-5`
   - `LITELLM_HAIKU_MODEL` = `claude-haiku`
4. Click **Deploy** — the app runs publicly with zero login required.
