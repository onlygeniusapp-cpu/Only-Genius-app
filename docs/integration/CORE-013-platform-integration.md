# CORE-013 — GENIUS PLATFORM INTEGRATION

## Objective
Define a stable integration contract for the modular monolith. The registry describes module identity, version, readiness, dependencies and capabilities. It is metadata, not an authorization source and not proof of deployment.

## Integration rules
1. A module communicates through typed application contracts or domain events; it must not write another module's tables directly.
2. Identity comes from the server-validated Supabase Auth principal. A module registry entry never grants user access.
3. Resource authorization remains enforced by the owning domain service and PostgreSQL RLS.
4. Cross-module work uses the transactional outbox and idempotent consumers. External side effects never run inside a database transaction.
5. AI agents receive only task-scoped context explicitly authorized for that invocation.
6. File references are opaque IDs; modules request access through FILE CORE, never by guessing storage paths.
7. Usage reservations and settlement go through BILLING CORE; modules cannot self-assign credits or alter provider costs.
8. Safety checks wrap agent/tool execution and community interactions; observability receives redacted metadata only.
9. Module capabilities are descriptive. A separate policy check must authorize every operation.
10. Breaking contract changes require a major version and migration window; additive compatible changes use a minor version.

## Module readiness states
- `specified`: functional and technical contract exists.
- `scaffolded`: source scaffolding exists but is not integrated end-to-end.
- `integrated`: contract-level integration and tests pass in a configured environment.
- `enabled`: deliberately enabled in a target environment after release checks.
- `disabled`: unavailable in that environment.

These states must be updated by release automation or an authorized operator, not inferred from the presence of source files.

## Initial module map
The source registry includes GENIUS AI, CAPACIDAD, ERUDITOS, RESEARCH LAB, KNOWLEDGE UNIVERSE and OPEN ARENA. Other previously specified modules remain in their own specifications and are added to the executable registry as their contracts mature.

## Cross-module request flow
1. API gateway validates request size, schema, request ID and authenticated principal.
2. Owning module checks resource-level permissions and account state.
3. SAFETY evaluates applicable risk controls.
4. BILLING reserves quota if metered work is requested.
5. Domain service executes locally or dispatches a durable event.
6. AI ROUTER/AGENT CORE is called only with approved context and tool scopes.
7. Result, usage and audit metadata are committed with idempotency keys.
8. EVENT CORE dispatches notifications and downstream work.
9. OBSERVABILITY records redacted traces and operational metrics.

## Dependency policy
Dependencies are directional. Shared cores must not import feature modules. Feature modules may depend on shared core contracts. Avoid circular dependencies; cross-feature collaboration is event- or application-contract-based.

## Required integration tests
- Authenticated request cannot access another user's private resource.
- Capability metadata does not bypass authorization.
- Event replay does not duplicate side effects.
- Agent receives only explicitly authorized memory and file references.
- Billing reservation is settled or released exactly once.
- Safety denial prevents tool execution.
- Notification delivery failure does not roll back the originating domain transaction.
- Logs contain no raw prompts, secrets, access tokens or private file contents.
- Module contract version incompatibility blocks activation.

## Current status
CORE-013 adds the module registry and integration contract. It does not create production endpoints, connect providers, apply database migrations, or deploy modules. No additional migration is required for this registry-only stage.
