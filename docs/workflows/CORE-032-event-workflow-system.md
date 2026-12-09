# CORE-032 — GENIUS EVENT & WORKFLOW SYSTEM

## Purpose
Extend the existing CORE-009 Event Core rather than create a parallel event subsystem. CORE-032 provides versioned event contracts, deterministic workflow matching, declarative conditions, durable outbox/inbox persistence contracts, workflow-run state, and dead-letter quarantine.

## Included domain layer
- `EventRegistry` registers one validator per `(eventType, schemaVersion)` and handlers only after their schema exists.
- Workflow definitions are versioned, bounded, and validated for unique IDs, dependencies, branch targets, cycles, concurrency, duration, task timeout and retry limits.
- Conditions use a small declarative AST (`exists`, equality, numeric comparisons, `and`, `or`, `not`). No `eval`, dynamic code, SQL fragments or model-generated executable expressions are accepted.
- Workflow matching requires exact event type and schema version. Trigger conditions are evaluated against the event payload. The matcher returns only initial nodes; it does not execute them.
- Outbox helpers model due claims, leases, publish completion, bounded retries and dead-letter transitions. They are pure domain helpers, not distributed locking.

## Persistence prepared
Migration `20261206000100_core032_event_workflow.sql` adds:
- `genius_event_outbox`: transactional event publication intent with unique event/idempotency keys, lease and retry fields.
- `genius_event_inbox`: per-consumer deduplication using `(consumer_key, event_id)`.
- `genius_workflow_definitions`: immutable versioned workflow definition records.
- `genius_workflow_runs` and `genius_workflow_node_runs`: workflow and node execution state.
- `genius_event_dead_letters`: quarantined failures with controlled replay metadata.

All control-plane tables have RLS enabled and no `anon`/`authenticated` grants. `service_role` is the only database role granted access. Never expose service-role credentials to a browser or client app.

## Integration protocol
1. The business transaction writes its state change and corresponding outbox row in the same database transaction.
2. A trusted dispatcher atomically claims due outbox rows using `FOR UPDATE SKIP LOCKED` or an equivalent compare-and-set operation, sets a lease owner/expiry, and commits before publishing.
3. Publish uses `event_id`, `correlation_id`, `causation_id`, schema version and idempotency key. Publisher retries may produce duplicate delivery.
4. Each consumer inserts its inbox row with a unique `(consumer_key, event_id)` before applying effects. The consumer's effect and inbox completion must be committed atomically where possible.
5. Workflow matching resolves an exact enabled definition version and records a unique run per definition/event. A dispatcher schedules only ready nodes through CORE-031; it never executes tools itself.
6. Task nodes are delegated to CORE-031 and tool calls remain subject to CORE-030 approval/policy. Event payloads are untrusted input and must be schema-validated and size-limited.
7. Exhausted or poison events are quarantined. Replay requires an operator permission, a reason, and a new auditable replay attempt; do not mutate the original event.

## Invariants and security
- At-least-once delivery is expected; exactly-once side effects are not claimed.
- Event schema versions are explicit. Breaking changes require a new version and migration/compatibility plan.
- Correlation IDs trace a workflow across modules; causation IDs identify the immediate preceding event.
- Workflow conditions are data-only and bounded in depth/group size.
- Workflow versions used by a run must remain immutable. Disabling a definition prevents new matches; it does not silently rewrite existing runs.
- User identity in an event is metadata, not proof of authorization. Every consumer rechecks authorization for protected actions.
- Secrets, raw credentials, hidden model reasoning and unnecessary personal data must not be placed in event payloads.
- Event payloads are not instructions. Tool/action execution still passes CORE-030 and CORE-031 controls.

## Not included / production gates
- No dispatcher, queue service, worker process, scheduler, Supabase client, Realtime subscription or provider integration is connected.
- Migration is prepared only; it has not been parsed by PostgreSQL, applied to Supabase or tested against RLS in a live project.
- The in-memory outbox helpers do not provide atomic claims, lease fencing, durable deduplication or distributed coordination.
- Production requires database integration tests for concurrent claims, duplicate delivery, worker crash/lease expiry, transaction rollback, dead-letter replay, workflow version pinning and authorization boundaries.
- Retention, payload encryption/redaction, per-tenant quotas, observability dashboards and operator UI must be configured before production.

## Verification status
TypeScript test source is included. Test execution, typecheck and build are not claimed unless run in an environment with dependencies installed. Migration filename/order validation does not parse or execute SQL.

### CORE-032 generation checks
- `node scripts/check-migrations.mjs`: passed, 16 migration filenames in strictly increasing order (filename/order check only).
- Global TypeScript compiler: passed for `packages/event-core/src/*.ts` with strict mode and no emit.
- Compiled-source runtime smoke checks: passed for workflow validation/matching, outbox claim and dead-letter transition.
- Vitest suite: not executed because workspace dependencies/node_modules are not installed in this environment.
- PostgreSQL migration parse/application: not executed; no database connection was used.
