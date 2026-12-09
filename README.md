# ONLY GENIUS — Foundation

Technical foundation package for the ONLY GENIUS modular monolith.

## Status
- CORE-001: repository and application structure specified; scaffold prepared.
- CORE-002: initial PostgreSQL foundation migration prepared; not applied to any Supabase project.
- CORE-003: identity and access migration + implementation contract prepared; not applied to Supabase.
- CORE-004: API/application contracts, rate-limit migration and scaffolding prepared; not connected or deployed.
- CORE-005: provider-neutral AI Router and Agent Core contracts, policy/catalog migration and tests prepared; no provider credentials or live SDK integration.
- CORE-006: privacy-first Memory Core schema, authorization contracts and tests prepared; no KMS, live retrieval service or deployment.

## Principles
- Personal accounts only; open registration.
- Collaboration is resource-scoped, never account-wide.
- PostgreSQL + Supabase; RLS enabled on every exposed application table.
- No production resources are modified by this package.
- No secrets are committed. Use environment variables and platform secret stores.

## Planned stack
- Next.js / React / TypeScript
- Supabase PostgreSQL, Auth, Storage and Realtime
- Vercel for web deployment
- A modular worker for asynchronous jobs
- Provider-neutral AI Router

## Local setup (once dependencies are added)
1. Copy `.env.example` to `.env.local`.
2. Fill only local development values.
3. Install dependencies with the package manager selected by the project lockfile.
4. Run the web app and worker independently.

Do not point this scaffold at an existing production Supabase project.

## CORE-003 files
- `supabase/migrations/20261205000200_identity_access.sql`
- `docs/identity/CORE-003-identity-access.md`
- `docs/identity/CORE-003-verification.sql`

## Módulos funcionales incorporados

- `docs/modules/CAP-001-capacidad-eruditos.md` — formación en comunicación y comunidad de práctica ERUDITOS. Especificación funcional; todavía no representa una implementación desplegada.

## CORE-004 files
- `supabase/migrations/20261205000300_application_core.sql`
- `docs/api/CORE-004-api-application-core.md`
- `docs/api/CORE-004-verification.sql`
- `packages/core/src/api/` — typed API contracts and request pipeline scaffold.
- `packages/core/src/events/` — transactional outbox contract.
- `packages/core/tests/` — test source prepared; dependencies and execution environment not yet configured.

## Visual identity reference
- `docs/brand/ONLY-GENIUS-visual-system.md` — approved direction: matte black, champagne gold and ivory, Montserrat/Inter, dark theme and hybrid navigation.

## CORE-005 files
- `supabase/migrations/20261205000400_ai_router_agent_core.sql`
- `docs/ai/CORE-005-ai-router-agent-core.md`
- `docs/ai/CORE-005-verification.sql`
- `packages/ai-router/src/` — task contracts and model-routing engine.
- `packages/agents/src/` — agent definitions and invocation authorization.
- `packages/ai-router/tests/` and `packages/agents/tests/` — test source prepared; runner/dependencies not configured.

## CORE-006 files
- `supabase/migrations/20261205000500_memory_core.sql`
- `docs/memory/CORE-006-memory-core.md`
- `docs/memory/CORE-006-verification.sql`
- `packages/memory/src/` — memory contracts and authorization policy.
- `packages/memory/tests/` — authorization test source; test runner/dependencies are not configured.

## CORE-007 — GENIUS KNOWLEDGE CORE

Prepared migration: `supabase/migrations/20261205000600_knowledge_core.sql`.
Documentation and verification: `docs/knowledge/`.
Domain contracts and epistemic safeguards: `packages/knowledge/`.
This migration has not been applied to a Supabase project. Review and test it in a disposable development environment before any deployment.

## CORE-008 — GENIUS FILE CORE
Private-by-default file assets, immutable versions, explicit grants, asynchronous processing jobs, extraction provenance, cross-module resource links and audit records. Migration: `supabase/migrations/20261205000700_file_core.sql`. Not applied to Supabase; see `docs/files/CORE-008-file-core.md` for production prerequisites.

## CORE-009 — Event Core & Notifications
Prepared migration `20261205000800_event_notifications.sql`, event/notification contracts, idempotency and retry helpers, verification SQL, and operational/security documentation. Reuses CORE-001 `event_outbox`; no duplicate queue is introduced. No external provider or production database has been configured.

## CORE-010 — GENIUS SAFETY & TRUST
Prepared migration `supabase/migrations/20261205000900_safety_trust.sql`, safety policy contracts, verification SQL and launch prerequisites. Not production validated.

## CORE-011 — GENIUS BILLING & USAGE
Prepared migration `supabase/migrations/20261205001000_billing_usage.sql`, plan/entitlement/subscription records, usage reservations, provider event deduplication and transaction records. Reuses CORE-001 `user_usage_ledger`. No prices or payment provider are selected; no payment integration or production database is configured. See `docs/billing/` and `packages/billing/`.

## CORE-012 — GENIUS AUDIT & OBSERVABILITY
Prepared migration `supabase/migrations/20261205001100_observability.sql`, execution trace/incident/metric schemas, privacy-conscious TypeScript redaction and trace helpers, tests, and verification SQL. Reuses CORE-001 audit/security/usage/outbox records. No telemetry exporter, dashboard, alert provider, retention worker or production database is configured. See `docs/observability/` and `packages/observability/`.

## CORE-013 — Platform Integration
- `docs/integration/CORE-013-platform-integration.md` — module integration contract, dependency rules and cross-module execution flow.
- `docs/integration/CORE-013-verification.md` — integration readiness checklist.
- `packages/core/src/modules/registry.ts` — typed module registry and static consistency validation.
- `packages/core/tests/module-registry.test.ts` — registry tests (Vitest source; not executed in this scaffold).

CORE-013 is a source-level integration foundation. It does not indicate that modules are deployed or connected to live providers.

## CORE-014 — Development & Test Platform
- `pnpm-workspace.yaml`, root `package.json`, strict `tsconfig.json` and `vitest.config.ts` establish the monorepo toolchain.
- `apps/web/` contains a minimal Next.js App Router shell and a non-sensitive health endpoint.
- `apps/worker/` contains an intentionally disabled worker entrypoint; no outbox polling or database access is active.
- `.github/workflows/ci.yml` defines install, static checks, tests and web build.
- `scripts/check-migrations.mjs` checks migration filename ordering and non-empty files only; it does not validate SQL semantics.
- `docs/development/CORE-014-development-test-platform.md` documents environments and release gates.

Dependency installation could not be completed in the preparation environment because the npm registry was unreachable. Therefore no lockfile was generated and the test suite/typecheck/build have not been executed. CI currently generates the lockfile during install; before production-grade reproducibility, generate and commit `pnpm-lock.yaml` from a network-enabled development environment.

## CORE-015 — First Working Product vertical slice
- `packages/capacidad/` introduces an initial skills catalog, scenario-based practice briefs, safety notes and a versioned feedback rubric.
- `packages/eruditos/` introduces session and participation contracts; it is not yet a live community implementation.
- `docs/product/CORE-015-first-working-product.md` defines scope, boundaries and acceptance criteria.
- Unit test source is included. Dependencies have not been installed in this environment, so tests/typecheck/build remain unexecuted.


## CORE-016 — GENIUS IDENTITY (auth vertical slice)
- `apps/web/app/(auth)/login` and `register` provide email/password screens backed by Supabase Auth Server Actions.
- `apps/web/app/auth/callback/route.ts` exchanges the PKCE code and restricts redirects to local paths.
- `apps/web/app/dashboard` calls `auth.getUser()` on the server; it does not trust client session state.
- `apps/web/lib/supabase/server.ts` uses `@supabase/ssr` and the anon/publishable key only. The service-role key is never used by browser or auth routes.
- `packages/identity/` contains account-state contracts and tests.
- Configure `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY`, and `NEXT_PUBLIC_SITE_URL` only after a dedicated ONLY GENIUS Supabase project exists. Configure the Supabase Auth Site URL and redirect allowlist to match.
- Email confirmation is expected. Signup does not grant access to protected modules until the user verifies their email and account status is active.
- No database migration was added or applied. Profile provisioning relies on CORE-003's Auth trigger and must be validated in a disposable project before production.
- Password reset, phone OTP, guardian/age assurance, MFA, CAPTCHA/rate limiting, account deletion/export workflows, and production email templates remain pending.

## CORE-017 — GENIUS PROFILE & PERSONAL SPACE
- Migration `20261205001200_personal_profile.sql` adds private user-owned learning goals with RLS.
- `/dashboard/profile` provides profile, preferences, accessibility settings and personal learning goals through authenticated server actions.
- Existing `profiles`, `user_preferences` and `user_settings` structures are reused rather than duplicated.
- Community visibility is stored as a preference only; public profile discovery is not implemented. No migrations have been applied to Supabase.

## CORE-018 — GENIUS CONVERSATION CORE
- Migration `20261205001300_conversation_core.sql` adds private conversations, messages, membership reservation, FILE CORE attachment references and export requests.
- `packages/conversation/` contains typed contracts, access/context/message policies and Vitest source.
- `docs/conversation/` documents security boundaries and verification queries.
- Client writes are limited to user messages; assistant/agent/system messages require trusted server orchestration. Memory is never implicitly injected.
- Collaborative UI, provider calls, streaming, voice, export workers and deletion workers are not implemented. Migration is not applied to Supabase.

## CORE-019 — GENIUS AI EXPERIENCE
- Adds an authenticated conversation list and text chat experience at `/dashboard/ai`.
- Adds a server-side OpenAI-compatible provider adapter and authenticated `/api/ai/chat` route. Provider credentials remain server-only.
- Assistant messages are persisted through a server-only Supabase admin client after checking the caller and conversation owner; user messages use normal RLS.
- Requires CORE-018 migration applied in a dedicated development Supabase project and server environment variables documented in `.env.example`.
- This is a first text-only, non-streaming vertical slice. Multi-provider policy routing, atomic rate limits, cost ledger, streaming, attachments, tools, agent picker, voice and export remain pending.
- Source reviewed only; build/tests/typecheck and live integration have not been run.

## CORE-020 — GENIUS MULTI-AGENT SYSTEM
- Adds a deterministic agent catalog and bounded orchestration planner under `packages/agents/`.
- Adds private run/step/context-grant control-plane tables in `20261205001400_multi_agent_system.sql`.
- Initial roles: MY GENIUS, GENIUS TUTOR, RESEARCH AGENT, ANALYST, DEBATE AGENT, EVIDENCE ANALYST and ORCHESTRATOR.
- Planner is not a model executor; no provider dispatch, worker, UI selector, tool access or live agent activation is included.
- Migration is prepared only; not applied to Supabase.

## CORE-021 — GENIUS AI ROUTER RUNTIME
- Adds server-side adapters for OpenAI-compatible, Anthropic and Google Gemini APIs in `packages/ai-router/src/adapters.ts`.
- Adds catalog-driven cost estimation and private provider-health, attempt-audit, spend-limit and spend-reservation controls.
- Adds atomic monthly spend reservation/settlement RPCs; reservations fail closed unless a trusted admin configures an enabled per-user limit.
- Adapters are not wired into the live `/api/ai/chat` route. No provider secrets, live accounts, model prices, usage limits or Supabase migration are configured/applied.


## CORE-022 — GENIUS REASONING ENGINE
- `packages/reasoning/` defines bounded task planning, evidence-aware validation and execution constraints. Model output is not treated as verification.
- `packages/runtime-adapters/` contains a capability registry contract; no local runtime is connected by default.

## CORE-023 — GENIUS Runtime Integration & Upstream Audit
- `docs/integration/CORE-023-runtime-integration.md` records the source audit, platform gates, security rules and adapter acceptance criteria for Jan and Cactus.
- `packages/runtime-adapters/src/runtime-contracts.ts` defines provider-neutral runtime and permission contracts.
- `packages/runtime-adapters/src/candidates.ts` records reviewed candidate metadata and platform limitations.
- `packages/runtime-adapters/tests/runtime-contracts.test.ts` adds test source; tests have not been executed.
- No Jan/Cactus runtime is launched or connected; no migration, provider secret, model download or deployment is configured.

## CORE-024 — GENIUS LOCAL INTELLIGENCE
- Adds device-profile contracts, conservative compute classification, memory-budget checks, platform/connectivity/verification gates and deterministic local model selection.
- Adds a fail-closed LRU cache eviction planner that protects pinned models.
- Cloud fallback is reported separately and is allowed only when policy and connectivity permit it; offline mode cannot silently download or use cloud.
- Device probing, model catalog ingestion, checksums, OS-specific adapters, runtime launch, benchmarks and live integrations remain pending.
- Test source added but not executed; no migration or deployment is included.

## CORE-025 — GENIUS MODEL INTELLIGENCE
- `packages/model-intelligence/` adds versioned model-artifact and benchmark contracts, metric validation, conservative task-aware assessment and ranking.
- Benchmarks are bound to exact model revisions, task, dataset/protocol, device and runtime. Estimated or missing metrics cannot satisfy strict selection thresholds.
- `docs/models/CORE-025-model-intelligence.md` defines the reproducible benchmark protocol and integrity requirements.
- No benchmark data, model catalog, runtime, provider, download or deployment is connected. Tests are source-only and have not been executed.

## CORE-026 — GENIUS ADAPTIVE ORCHESTRATOR

Paquete `packages/adaptive-orchestrator`: planificación DAG, enrutamiento local/cloud sujeto a permisos y evidencia medida, scheduler limitado por concurrencia y ledger de presupuesto. Ver `docs/adaptive-orchestrator/CORE-026-adaptive-orchestrator.md`.

## CORE-027 — GENIUS AGENT NETWORK
- `packages/agent-network/` adds a provider-neutral agent registry, capability/policy eligibility, deterministic assignment, bounded delegation and contribution governance.
- Delegation cannot expand privacy scope, context grants, tools, targets or required capabilities beyond the parent task.
- Agent roles are functional labels, not credentials; expert review requires a separate external verification process.
- `docs/agent-network/CORE-027-agent-network.md` defines integration boundaries and acceptance criteria.
- Test source added but not executed. No migration, live agent execution, worker, provider connection or deployment is included.

## CORE-028 — GENIUS AGENT COLLABORATION
- `packages/agent-collaboration/` adds bounded collaboration modes, structured messages, evidence-aware claim checks, independent review, dispute escalation/resolution and synthesis briefs.
- Synthesis remains blocked while disputes are open or required independent review is missing; consensus is not treated as truth.
- No hidden chain-of-thought is stored; only concise auditable rationale summaries are represented.
- This is domain logic only: no database migration, queue/worker, Realtime transport, UI, model execution or live collaboration is connected.
- Test source added but not executed. No migrations applied and no deployment performed.

## CORE-029 — GENIUS AGENT MEMORY & CONTEXT
- Extends existing CORE-006 Memory Core rather than creating a duplicate memory store.
- `packages/memory/src/context.ts` provides deterministic metadata-only selection with scope/project/type/expiry filtering and item/token budgets.
- `packages/memory/src/provenance.ts` validates source, scope, capture time, confidence and consent reference.
- `packages/memory/src/lifecycle.ts` defines bounded deletion transitions and retention-expiry calculation.
- `docs/memory/CORE-029-agent-memory-context.md` documents consent, privacy, retention, deletion and operational boundaries.
- Test source added but not executed. No migration, KMS, retrieval/deletion worker, vector index, live integration or deployment is included.

## CORE-030 — GENIUS TOOL INTELLIGENCE
- `packages/tool-intelligence/` adds versioned tool contracts, argument validation, deterministic fail-closed policy decisions and untrusted result envelopes.
- Tool invocation approval is separated from execution; this package never executes tools.
- Risk, scope, agent, permission, version, timeout, call-count, output-size and external-network constraints are represented explicitly.
- `docs/tools/CORE-030-tool-intelligence.md` defines adapter security requirements, integration acceptance criteria and current limitations.
- Test source added but not executed. No MCP/browser/shell/payment adapter, worker, approval UI, migration, credential or deployment is included.

## CORE-031 — GENIUS EXECUTION ENGINE
- `packages/execution-engine/` adds DAG validation, dependency-aware scheduling, bounded concurrency, step/task lifecycle transitions, retry decisions, cooperative cancellation, deadline evaluation and idempotency-key helpers.
- The engine is domain logic only; it does not execute tools or provide durable queues, worker leases, distributed locking, sandboxing or exactly-once guarantees.
- Production integration requires transactional persistence, atomic claims/fencing, durable deduplication and adapter-level timeout/cancellation handling.
- `docs/execution-engine/CORE-031-execution-engine.md` records operational boundaries and production acceptance criteria.
- Test source added but not executed. No migration, worker, queue, adapter, database integration or deployment is included.

## CORE-032 — GENIUS EVENT & WORKFLOW SYSTEM
- Extends the existing CORE-009 Event Core; no duplicate event subsystem is introduced.
- `packages/event-core/` adds versioned event schema/handler registry, safe declarative workflow conditions, workflow DAG/branch validation, exact-version trigger matching and pure outbox lease/retry state helpers.
- Migration `20261206000100_core032_event_workflow.sql` prepares server-only outbox, inbox deduplication, immutable workflow-definition versions, workflow/node runs and dead-letter quarantine tables. RLS is enabled and access is restricted to `service_role`.
- Workflow dispatch is designed to hand task nodes to CORE-031; tool execution remains gated by CORE-030. Delivery is at-least-once; exactly-once side effects are not claimed.
- No dispatcher, worker, queue, Realtime subscription, Supabase integration or deployment is connected. Migration is prepared only. Test source is included; execution status is reported separately.

## CORE-033 — GENIUS WORKER & DISTRIBUTED OPERATIONS
- Extends CORE-032's event outbox with a server-only worker registry, capability/health policy, heartbeat RPC and atomic `SKIP LOCKED` claims.
- Adds monotonically increasing outbox lease generations (fencing tokens); stale workers cannot acknowledge or retry a reclaimed event.
- `packages/worker-operations/` provides pure worker/lease policy and an adapter-driven dispatcher using registered handlers only. It does not execute arbitrary tools.
- Delivery remains at-least-once; consumers must be idempotent. Worker identity authentication is the responsibility of the trusted runtime, not the worker_id string.
- Migration `20261206000200_core033_worker_operations.sql` is prepared only. It is not applied. No worker process, Supabase connection, deployment or live event dispatch is configured.
- Test source added; execution status is reported separately. PostgreSQL and concurrency/load validation remain required before production.
- See `docs/workers/CORE-033-worker-operations.md` for guarantees, security boundaries and limitations.

## CORE-034 — GENIUS END-TO-END EXECUTION
- `packages/end-to-end/` connects request authorization, plan generation, dependency validation, per-step policy, idempotent run persistence, durable event publication and capability-gated worker execution through explicit adapter ports.
- Plans reject duplicate IDs/dependencies, unknown dependencies and cycles. Any step requiring human approval holds the run until a separate approval workflow authorizes execution.
- Workers select trusted handlers by step ID and pass stable idempotency keys. Production repositories must enforce atomic claims, leases, fencing generations and optimistic state transitions.
- Migration `20261206000300_core034_execution_pipeline.sql` prepares server-only pipeline runs, steps and attempt history with RLS and `service_role`-only access. It is prepared only, not applied.
- Deterministic in-memory test adapters cover duplicate submission, dependent-step execution and approval blocking. They are not production persistence and do not prove distributed concurrency.
- Event publication must use CORE-032's durable outbox and stable idempotency key; duplicate submissions republish the same event key to recover from a prior publish failure.
- See `docs/end-to-end/CORE-034-end-to-end-pipeline.md`. No live provider, tool, worker, Supabase connection or deployment is included.

## CORE-035 — GENIUS INTEGRATION TEST LAB
- Adds `packages/integration-test-lab/` with a risk-ranked catalog of cross-module invariants for authorization, DAG validation, idempotency, approvals, execution, recovery and event delivery.
- Hardens `PipelineWorker`: rejects duplicate/blank capabilities and invalid output references; separates handler failures from persistence completion errors. A commit-uncertainty error is surfaced for reconciliation instead of being mislabeled as a handler failure.
- Adds focused Vitest source in `packages/end-to-end/tests/worker-hardening.test.ts` and `packages/integration-test-lab/tests/scenarios.test.ts`.
- Adds `pnpm smoke:core035`, a dependency-light smoke runner that compiles the relevant TypeScript modules and exercises duplicate submission, authorized worker execution, terminal success and the commit-uncertainty boundary.
- The smoke runner and focused strict TypeScript compilation were executed successfully in this environment. Migration filename/order validation passed for 18 files.
- The full Vitest suite, full-repository typecheck, SQL execution against PostgreSQL, real adapter concurrency, Supabase integration and deployment remain pending. No migration was added or applied in CORE-035.
- See `docs/testing/CORE-035-integration-test-lab.md`. Production gate remains blocked pending full integration and security validation.


## CORE-036 — ONLY GENIUS Interactive Product Preview
- Replaces the empty public landing placeholder with a direct entry point to a usable local-first product preview at `/only-genius-demo/`.
- Adds a responsive dark/champagne-gold PWA-style workspace with four interactive areas: GENIUS AI demo chat, Learning Engine practice, Research Lab evidence notebook and Genius Challenge.
- Persists demo content in browser `localStorage`; supports clearing local demo data and exporting a research record as JSON. No account, Supabase project, API key or network connection is required for the core preview.
- Adds a small deterministic demo engine with explicit disclosures: its chat output and rubric feedback are simulations, not live LLM inference, web research, verified assessment or production learning records.
- Adds a service worker for caching the demo shell for repeat/offline access after the first successful load.
- `pnpm test:demo` runs Node assertions for demo engine behavior and asset wiring. `pnpm check:demo` also performs JavaScript syntax checks.
- This is a product preview, not the complete production application. Authentication, cloud sync, live model providers, real source retrieval, voice, collaboration, billing and production data persistence remain unconnected.

## CORE-037 — GENIUS UNIVERSAL LANGUAGE
- Adds a provider-neutral multilingual foundation with existing interface locale plus independent preferred content locale and an extensible 26-locale baseline.
- Adds locale normalization/negotiation, per-reader translation display, provider allowlists, consent gates, content limits and protected-span integrity for code, URLs, citations, identifiers and formulas.
- Adds prepared RLS-protected message translation variants and preference columns in `20261206000400_universal_language.sql`.
- Original messages remain authoritative; missing/failed translations never fabricate content. Machine, reviewed and human translations have separate quality labels.
- No translation provider, language detector, translation worker, UI-wide localization or speech translation is connected. Migration is not applied.
- See `docs/languages/CORE-037-universal-language.md`.


## CORE-038 — GENIUS TRANSLATION ENGINE
- `packages/language-intelligence/src/engine.ts` adds provider selection, optional language detection, consent/policy gating, protected-span masking/restoration, provider-result validation, requester-scoped cache adapter contracts and review-required states.
- `apps/web/app/api/translate/route.ts` adds an authenticated server-side translation endpoint. It derives the requester from the Supabase session, requires explicit consent to external processing, validates supported locales/content kinds and limits input size.
- `apps/web/lib/language/provider.ts` adapts the existing server-only OpenAI-compatible GENIUS runtime; provider credentials remain server-side. No new provider dependency or API key is introduced.
- The endpoint is ready to use only when the dedicated ONLY GENIUS Supabase Auth environment and `GENIUS_AI_BASE_URL`, `GENIUS_AI_API_KEY`, `GENIUS_AI_MODEL` are configured. These credentials are not present in this package.
- The endpoint currently translates per request and does not persist translation variants, provide durable caching/rate limiting, or offer speech translation. Research translations are marked `needs_review`.
- `pnpm smoke:core038` compiles the isolated translation engine with strict TypeScript and verifies adapter-contract flow using a deterministic fake provider, including protected-span restoration. `pnpm check:core038-server` strictly typechecks the new server route and adapter using framework declaration stubs. These are not live provider tests.
- No migration was added or applied; CORE-037 translation storage migration remains prepared only. No deployment was performed.
- See `docs/languages/CORE-038-translation-engine.md`.

## CORE-039 — GENIUS UNIVERSAL CONVERSATION

- Adds per-participant translation planning, recipient-scoped idempotency keys, bounded execution, recipient/result validation, and original/translated/both display resolution.
- Reuses CORE-038 Translation Engine and CORE-037 preference/storage contracts; no duplicate translation database or new migration was introduced.
- Automatic, on-demand, and off modes are respected. Author, inactive, and same-language participants are excluded from translation fan-out.
- Stale translations are never displayed as current after a source message version changes.
- See `docs/languages/CORE-039-universal-conversation.md`.
- Verification: strict TypeScript compilation of the new package and 10 runtime smoke assertions passed. Full Vitest workspace, live provider, Supabase persistence/realtime, and deployment remain pending.


## CORE-040 — GENIUS OPEN ARENA (Text-first, multilingual)

The Arena defaults to asynchronous text collaboration. Near-real-time text updates are optional; audio and video calls are explicitly deferred and are not MVP dependencies. Each participant controls original/translated/both display and automatic translation. Original messages remain the source of truth; recipient-specific translation jobs are revision-bound and idempotent. See `docs/arena/CORE-040-text-first-multilingual-arena.md`.

## CORE-041 — GENIUS OPEN ARENA WORKSPACE
- `packages/arena-experience/src/workspace.ts` adds deterministic room creation, owner membership, role-gated posting, threaded replies, evidence references and room pause/close lifecycle.
- `public/only-genius-demo/` now includes an interactive Arena module: create debates, post arguments/questions/rebuttals, reply in threads, attach source links, pause/resume and close rooms. Data stays in the current browser's local storage.
- `supabase/migrations/20261206000500_arena_workspace.sql` prepares room, participant, message and recipient-specific translation tables with RLS. An isolated private trigger creates the owner membership when a room is inserted. This migration has not been applied.
- Client-authored posts cannot impersonate AI agents. AI-agent messages must be created by a trusted server-side worker.
- No audio/video calls are required. This remains a text-first asynchronous product.
- The demo is not multiplayer: no external participants, live sync, real translation or AI-agent execution is connected. See `docs/arena/CORE-041-arena-workspace.md`.


## CORE-042 — GENIUS Intelligence Engine

Se añadió `packages/intelligence-engine` con siete modos de trabajo (answer, reason, research, teach, debate, plan y create), planificación inicial de intención y construcción de prompts especializados. El runtime autenticado de GENIUS AI utiliza este motor. Ejecuta `node scripts/test-core042.mjs` para sus pruebas aisladas. La conexión real sigue dependiendo de las variables privadas del proveedor; el endpoint web actual admite OpenAI-compatible y no implica que Claude/Gemini estén conectados. Ver `docs/intelligence/CORE-042-genius-intelligence-engine.md` para alcance, mapa de integración y pendientes.

## Local-first AI engine (CORE-043)
See `docs/ai/CORE-043-jan-cactus-engine.md` and `.env.local-engine.example`. Jan is the general local model host; Cactus is a native on-device specialist runtime. Paid/cloud providers are disabled unless `GENIUS_ALLOW_CLOUD_PROVIDER=true` is explicitly set.
