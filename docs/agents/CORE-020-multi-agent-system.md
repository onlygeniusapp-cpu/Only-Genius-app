# CORE-020 — GENIUS MULTI-AGENT SYSTEM

## Objective
Introduce a bounded agent catalog and orchestration control plane. This release defines agent roles and creates deterministic plans; it does not execute multiple model calls.

## Initial catalog
- MY GENIUS: personal general assistant and coordinator entry point.
- GENIUS TUTOR: adaptive teaching.
- RESEARCH AGENT: research framing and source discovery planning.
- ANALYST: structured analysis and alternatives.
- DEBATE AGENT: argument and counterargument.
- EVIDENCE ANALYST: evidence quality and traceability.
- ORCHESTRATOR: selects the smallest useful specialist set.

All agents require explicit user invocation. The planner selects no more than five agents and 20 steps. A zero budget produces a single-agent plan only; it does not authorize a provider call. The planner does not access memory, files, web tools or external APIs.

## Future execution lifecycle
1. Authenticate user and verify conversation ownership.
2. Validate requested agents against approved active versions in the private registry.
3. Resolve explicit context grants; re-check every resource permission at execution time.
4. Reserve usage and cost budget atomically before provider calls.
5. Persist run and ordered steps with idempotency key.
6. Execute permitted agents with per-step timeout/token ceilings and stop conditions.
7. Persist user-visible results through trusted server code.
8. Reconcile actual usage, release unused reservation and audit the run.

## Safety and cost invariants
- No implicit memory or cross-conversation access.
- No agent may grant itself tools or context.
- Agent versions must be approved/active before execution.
- No recursive orchestrator invocation.
- Bounded agents, steps, tokens, timeouts and cost reservations.
- Parallel execution is not enabled by this planner; a worker must implement concurrency and cancellation semantics first.
- High-risk actions require separate policy and user confirmation; no tool permissions are granted in this release.

## Database
`agent_task_runs`, `agent_task_steps`, and `agent_context_grants` are private control-plane tables. They are inaccessible to anon/authenticated and intended for trusted server/worker access only. Context grants are authorization references, not proof that the underlying resource remains accessible.

## Not yet implemented
Provider dispatch per agent, active-version approval workflow, prompt storage, tool execution, budget reservation integration, worker queue, cancellation, parallel execution, evaluation harness, UI agent picker, and real multi-agent synthesis. Migration is prepared only; no agent has been activated in a live environment.
