# CORE-031 — GENIUS EXECUTION ENGINE

## Purpose
Provide a provider-neutral, deterministic domain layer for bounded task execution. The adaptive orchestrator plans and authorizes work; this engine models task/step lifecycle and only accepts transitions consistent with dependencies, concurrency, retries, cancellation and deadlines.

## Included
- DAG validation for duplicate IDs, missing/self dependencies, invalid attempt/time limits and dependency cycles.
- Dependency-aware readiness and bounded runnable-step selection.
- Step lifecycle helpers for start and completion.
- Retry decisions based on failure class, explicit retryable classes and maximum attempts. Permanent and cancelled failures are never retried.
- Task cancellation and deadline enforcement.
- Stable idempotency-key construction. Uniqueness must be enforced by a persistent server-side store before external side effects.

## Safety and correctness boundaries
- This package does not execute tools, spawn processes, call providers, or perform network I/O.
- It does not itself provide distributed locking, durable queues, leases, worker heartbeats, sandboxing, secrets, or exactly-once execution. External side effects are at-least-once unless adapters use idempotency and durable deduplication.
- A caller must persist each state transition transactionally and use compare-and-set/row locking to prevent concurrent workers from claiming the same step.
- Per-step timeout enforcement requires a worker/runtime timer; the pure domain layer only models task deadline evaluation.
- Cancellation is cooperative for already-running steps. The worker must signal the adapter and wait for a safe terminal result; this package cancels only pending work immediately.
- Output references are opaque identifiers; output content and tool results remain untrusted and must pass CORE-030 validation.
- Retries must not be used for non-idempotent side effects unless the downstream system supports an idempotency key or reconciliation.

## Required production integration
1. Durable queue/outbox with transactional enqueue.
2. Atomic claim with lease expiry, heartbeat and fencing token.
3. Persisted idempotency ledger with unique constraint.
4. Worker isolation and strict resource/network limits.
5. Adapter-specific cancellation, timeout and retry classification.
6. Append-only execution events with redaction and correlation IDs.
7. Dead-letter handling, operator replay controls and audit trail.
8. Integration tests for duplicate delivery, worker crash, lease expiry and partial side effects.

## Verification status
Test source is included but has not been executed in this package-generation step. No migration was added or applied. No queue, worker, adapter, database integration, deployment or production change is included.
