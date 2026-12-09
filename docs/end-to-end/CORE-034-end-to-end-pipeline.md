# CORE-034 — GENIUS END-TO-END EXECUTION

## Objective

Connect the existing orchestration, policy, event, worker and execution foundations through explicit ports. CORE-034 adds a reference application boundary; it does not claim that production adapters are deployed.

## Flow

1. `EndToEndCoordinator.submit` validates the request and asks `PipelinePolicy` to authorize it.
2. `PlanProvider` creates a plan. The coordinator validates unique step IDs, dependencies and cycles.
3. Every step is independently authorized. Any step requiring human approval places the run in `awaiting_approval`; workers only claim runs in `queued` or `running` states.
4. `PipelineRepository.createIfAbsent` persists the run idempotently by request ID.
5. `PipelineEventPublisher` publishes `genius.pipeline.submitted` with a stable idempotency key. It must be backed by the CORE-032 durable outbox. The event is republished on duplicate submission to repair a previous publish failure.
6. `PipelineWorker` claims only ready steps whose capabilities it possesses. It passes the stable step idempotency key to the registered handler.
7. `StepExecutionRepository` must enforce atomic claims, lease expiry and fencing generations when completing or failing a step.

## Safety properties

- A plan cannot contain duplicate IDs, unknown dependencies, duplicate dependencies or dependency cycles.
- A step is not executable merely because a model or agent proposed it; request and step policy checks are mandatory.
- Human-approval steps are not claimable by workers until an explicit approval workflow transitions them to ready.
- Handlers are selected from a trusted registry by step ID; payloads cannot provide executable code.
- Tool execution remains behind CORE-030 authorization and approval gates.
- The worker passes an idempotency key, but external side effects still require downstream idempotency. Exactly-once execution is not claimed.
- Production repositories must implement atomic claims, leases, fencing tokens, optimistic state transitions and durable event outbox publication.

## Persistence

Migration `20261206000300_core034_execution_pipeline.sql` adds pipeline runs, steps and append-only attempts. It is prepared only. RLS is enabled and direct client access is revoked; trusted server workers use `service_role` through server-side adapters only.

## Verification boundary

The test suite includes a deterministic in-memory repository to exercise request submission, duplicate submission, dependent step execution and approval blocking. This is a reference/test adapter, not a durable or concurrent production repository. PostgreSQL SQL has not been executed in this environment. Supabase migration has not been applied. No live model, tool, worker, provider or deployment is connected.
