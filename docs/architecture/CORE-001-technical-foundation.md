# CORE-001 — Technical Foundation

## Architecture decision
Use a modular monolith first. Keep domain boundaries in packages and application entry points, but deploy the web app and asynchronous worker as a small number of deployables. Do not introduce microservices, Kubernetes, a graph database, or a separate event broker in the MVP.

## Runtime units
- `apps/web`: Next.js application, server routes, authenticated experience and API boundary.
- `apps/worker`: asynchronous jobs (outbox dispatch, AI tasks, file processing, notifications). It must be idempotent.
- `packages/*`: domain modules with explicit public interfaces; no direct cross-module database writes.

## Package responsibilities
- `core`: domain primitives, errors, IDs, clocks, transaction abstractions.
- `identity`: profile lifecycle and identity-facing use cases; Supabase Auth remains credential authority.
- `access`: authorization policies, resource membership checks and permission evaluation.
- `ai-router`: provider adapters, model capabilities, routing and usage estimation.
- `agents`: agent definitions, tool grants and execution orchestration.
- `memory`: scoped memory retrieval, consent and retention.
- `knowledge`: claims, concepts, sources, evidence and review state.
- `research`: research projects, hypotheses, methods and reproducibility records.
- `learning`: diagnostics, learning paths, assessment and retention scheduling.
- `community`: questions, threads, challenges and arena coordination.
- `billing`: entitlements, usage ledger and payment abstractions.
- `safety`: age-aware controls, abuse prevention and safety policy enforcement.
- `shared`: stable contracts only; avoid turning it into a miscellaneous dependency bucket.

## Dependency direction
Apps may depend on packages. Domain packages may depend on `core` and `shared`. Domain packages must not import another domain's database implementation. Cross-domain collaboration uses application interfaces and durable events.

## Environments
- Local: disposable local Supabase stack or isolated development project.
- Staging: isolated project and test identities.
- Production: separate project, restricted credentials, backups and reviewed migrations.

Never share production secrets with preview deployments. Never run destructive migrations automatically against production.

## API conventions
- Version externally exposed APIs (`/api/v1/...`).
- Validate input at the boundary.
- Use stable error codes and correlation IDs.
- Enforce authorization server-side for every resource operation.
- Make mutating requests idempotent where retries are possible.

## Observability
Every request/job should carry `request_id`, actor identity when authenticated, module, operation and outcome. Never log passwords, tokens, raw payment data, private memory contents or unrestricted prompt payloads.
