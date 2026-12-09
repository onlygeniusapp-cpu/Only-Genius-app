# CORE-035 — GENIUS INTEGRATION TEST LAB

## Purpose

CORE-035 changes the immediate priority from adding product surface area to proving cross-module invariants. It introduces a scenario catalog and hardens the CORE-034 worker boundary where a persistence failure could otherwise be misclassified as a handler failure.

## Integration scenario catalog

| ID | Risk | Invariant | Execution status |
|---|---|---|---|
| AUTH-001 | Critical | Denied request creates no plan, run, event or tool call | Defined; automated run pending |
| PLAN-001 | Critical | Cyclic plans rejected before persistence | Defined; automated run pending |
| IDEM-001 | Critical | Concurrent duplicate submissions create one run | Defined; adapter-level concurrency test pending |
| APPR-001 | Critical | Human approval blocks every step | Defined; automated run pending |
| EXEC-001 | High | Dependencies gate step claims | Defined; automated run pending |
| EXEC-002 | High | Invalid output references fail closed | Focused test source added; Vitest execution pending |
| EXEC-003 | Critical | Commit uncertainty is surfaced, not converted into handler failure | Focused test source added; Vitest execution pending |
| RECV-001 | Critical | Stale fencing generation cannot commit | Defined; database integration test pending |
| EVT-001 | High | Outbox lease and attempt limits are enforced | Defined; adapter-level integration test pending |

## Hardening change

`PipelineWorker` now validates worker capabilities and output references. The handler exception boundary is separate from the repository completion boundary. If the handler fails, the worker records a controlled failure. If persistence fails after a successful handler result, the error is surfaced for reconciliation rather than calling `failStep` and potentially causing an unsafe duplicate side effect.

This does not provide exactly-once execution. Production handlers must remain idempotent, and the database adapter must implement atomic claims, fencing generations, and durable deduplication.

## Verification protocol

1. Install dependencies using the lockfile once one is committed; no lockfile is currently included in this foundation archive.
2. Run `pnpm check:migrations` for filename/order validation only.
3. Run focused Vitest suites for `packages/end-to-end` and `packages/integration-test-lab`.
4. Run the full Vitest suite and TypeScript typecheck.
5. Apply migrations only to an isolated disposable PostgreSQL/Supabase test project after SQL review.
6. Run concurrent duplicate-submit, lease-expiry, stale-fencing, worker-crash, outbox-retry and dead-letter tests against the actual adapter.
7. Record database version, runtime version, test revision, timestamps and evidence in the integration report.

## Executed checks

- Strict TypeScript compilation of the CORE-034 end-to-end source and CORE-035 scenario catalog: passed.
- `node scripts/smoke-core035.mjs`: passed. It compiles the relevant TypeScript and executes duplicate submission, authorized worker execution, terminal success, and commit-uncertainty boundary scenarios using in-memory adapters.
- `node scripts/check-migrations.mjs`: passed for 18 migration filenames/order only; it does not parse or execute SQL.

## Current limitations

- No dependency installation was performed in this environment.
- Vitest suites have been authored but not executed.
- No PostgreSQL parser/server was available; SQL has not been executed.
- No real queue, worker, model provider or tool adapter is connected.
- No migration has been applied and no deployment has been performed.
- The current in-memory test repository is not evidence of cross-process atomicity.

## Production gate

**Blocked.** Staging eligibility requires passing the full suite, SQL validation against PostgreSQL, real adapter concurrency tests, security review, and operational recovery tests. A green static check alone is insufficient.
