# CORE-030 — GENIUS TOOL INTELLIGENCE

## Objective
Provide a provider-neutral control plane for discovering and authorizing tools before an execution adapter is allowed to run them.

## Included domain logic
- Versioned tool contracts with provenance, risk class, execution target, scopes, permissions, timeout, call-count and output-size limits.
- Deterministic argument validation for a deliberately small JSON-like schema.
- Policy evaluation that fails closed on version mismatch, disabled tools, unauthorized agents, missing permissions, disallowed scopes/risk, external network restrictions, destructive actions and resource limits.
- Explicit approval decision separate from authorization. An `allowed` decision does not itself execute a tool; an approval-required call must wait for a trusted approval workflow.
- Tool results are marked untrusted. A tool response is not proof, a verified source, or an instruction to override system policy.

## Security requirements for future adapters
1. Execute only server-side or isolated local adapters; never expose provider secrets or privileged credentials to browser code.
2. Treat documents, web pages, tool outputs and model-generated arguments as untrusted data. Defend against prompt injection by keeping instructions separate from retrieved content.
3. Enforce authorization again at the execution boundary; this package is not a substitute for database RLS, OS sandboxing, network egress controls or secret management.
4. Use allowlisted destinations, SSRF protections, content-type and size validation, timeouts, cancellation and per-user/per-task rate limits.
5. Require explicit human approval for financial, destructive or external side-effect operations unless a narrowly scoped policy explicitly authorizes them.
6. Use idempotency keys for retryable side-effect operations and maintain immutable audit records.
7. Validate output schema and provenance before downstream use; independently verify claims and citations.

## Deliberate limitations
- No tool discovery crawler, MCP client, browser automation, shell, filesystem, payment connector, network client, worker, sandbox or UI is connected.
- No runtime execution, approval UI, database migration, audit persistence, secrets or external credentials are included.
- The argument validator is a small contract gate, not a complete JSON Schema implementation. Adapters must validate again at their trust boundary.
- Approval is represented as a decision only; it is not a human approval record or workflow.
- Tests are source-only and have not been executed in this environment.

## Acceptance criteria for integration
- Every invocation resolves to an exact tool key and version.
- Deny-by-default policy is enforced both during planning and immediately before execution.
- Tool scopes and permissions cannot exceed the parent task or context grant.
- Approval is bound to the exact invocation, arguments digest, actor, expiry and one-time use.
- Tool output is isolated as untrusted content and cannot alter system/developer policy.
- All executions have bounded time, calls, output bytes and cancellation behavior.
- Side effects are idempotent where possible and auditable end-to-end.
