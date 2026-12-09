# CORE-033 — GENIUS WORKER & DISTRIBUTED OPERATIONS

## Purpose

CORE-033 extends CORE-032's durable event/workflow control plane with a worker registry, heartbeat policy, atomic outbox claims and fenced acknowledgements. It reuses `packages/event-core/` and the CORE-032 outbox/inbox tables; it does not introduce a second queue.

## Components

- `packages/worker-operations/src/registry.ts`: registration validation, capability eligibility, draining and heartbeat health assessment.
- `packages/worker-operations/src/leases.ts`: pure lease/fencing decision helpers. These are deterministic policy helpers, not distributed locks.
- `packages/worker-operations/src/dispatcher.ts`: adapter-driven event dispatcher. It resolves only pre-registered handlers and delegates atomic claims/ack/retry to a repository adapter. It never evaluates payload text as instructions and never invokes arbitrary tools.
- `20261206000200_core033_worker_operations.sql`: server-only worker registry, heartbeat RPC, `SKIP LOCKED` outbox claim, monotonically increasing lease generation, fenced lease renewal/ack/retry and dead-letter insertion.

## Delivery and concurrency guarantees

- Delivery remains **at least once**. A handler may run again after a crash or lease expiry; consumers must be idempotent.
- `lease_generation` is a fencing token. A stale worker cannot acknowledge or retry after another worker has reclaimed the event.
- Claiming locks the outbox row and then the worker row. Ack/retry use the same lock order to reduce deadlock risk.
- Worker concurrency is checked and incremented while holding the worker row lock; ack/retry decrement the active lease count.
- The heartbeat RPC preserves `draining` status so a draining instance cannot become eligible merely by sending a heartbeat.
- A worker with an expired heartbeat is not eligible for claims.

## Security boundaries

- All worker registry and queue operations are `service_role` only. Never expose the service-role key to a browser or mobile client.
- Worker identity must be authenticated by the trusted runtime before calling the RPCs. The SQL worker_id is an identifier, not authentication by itself.
- Handler registry is static application configuration. No dynamic import, shell, browser, MCP or arbitrary tool execution is performed here.
- Workflow task nodes are not yet dispatched to CORE-031 in this slice. That adapter is the next integration step and must pass CORE-030 policy/approval before any tool invocation.

## Operational configuration

- SQL claim lease: 1–300 seconds (the dispatcher should generally use 15–60 seconds and renew long-running work in a future heartbeat extension).
- Worker heartbeat freshness: 45 seconds for event claims.
- Worker max concurrency: 1–256.
- Outbox retry delay: caller-supplied and capped at 15 minutes by the SQL function.

## Verification and limitations

- Vitest source covers capability/capacity, heartbeat health, fencing, lease renewal and handler acknowledgement.
- No test suite, TypeScript compiler, PostgreSQL parser, migration execution or load/concurrency test is claimed unless run in the build environment.
- The migration is prepared only. It has not been applied to Supabase.
- No actual worker process, scheduler, deployment, secret, provider or queue connection is configured.
- The `active_leases` value is a control-plane counter; production monitoring must reconcile it against unexpired outbox leases after crashes and worker restarts. A future reconciliation job should be added before high-volume production use.
- Workflow-run/node execution persistence and dispatch into CORE-031 remain a separate next vertical slice.
