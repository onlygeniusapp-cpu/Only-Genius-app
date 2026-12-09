# CORE-029 — GENIUS AGENT MEMORY & CONTEXT

## Objective
Build on CORE-006 Memory Core without creating a second memory store. Provide deterministic context selection, provenance validation, retention calculations and a controlled deletion lifecycle for agent workflows.

## Context selection
- The selector works on metadata only; it never decrypts payloads or grants access.
- Authorization from CORE-006 must run first. This package receives only already-authorized scopes and the exact project resource grant.
- Expired, inactive, malformed, wrong-scope, wrong-project and disallowed-type records are excluded.
- Ranking is deterministic: importance, confidence, recency, stable ID.
- Both item-count and token budgets are enforced. Token estimates are not exact tokenizer measurements.
- Selection does not imply automatic memory capture or permanent retention.

## Memory classes
1. Task context: ephemeral, bounded to one run; not persisted as user memory by default.
2. Personal memory: only when memory is enabled and consent/policy allows it.
3. Learning memory: requires learning-memory preference and permitted learning scope.
4. Project memory: requires project-memory preference, exact project resource authorization and any agent consent.
5. Shared collaboration context: explicit, resource-scoped grants only; never account-wide.

## Provenance and trust
Every stored memory must retain source kind, source reference where available, capture time, consent reference, scope, type and confidence. Model-generated summaries are candidates, not trusted facts; user approval is required before they become durable memory unless a separate explicitly enabled policy permits a narrow capture type.

## Retention and deletion
- Expiry is calculated from the configured retention policy; the database expiry timestamp remains authoritative.
- Deletion requests follow requested → processing → completed/failed. Failed requests may be retried.
- Completion must include physical deletion of ciphertext, derived embeddings/index entries, cached copies and queued exports, plus cryptographic key destruction where envelope encryption is used.
- Keep only a minimal non-content audit record where legally and operationally required. Never retain plaintext or reversible hashes as a substitute for deleted content.
- This package provides lifecycle contracts only; no deletion worker or key-management service is implemented.

## Security boundaries
- Existing CORE-006 `authorizeMemoryRetrieval` remains the authorization gate.
- Never pass decrypted memory to an agent until identity, consent, purpose, scopes, project permission and limits are checked server-side.
- Revoke consent immediately for future retrievals; already-running tasks must re-check before each new retrieval/tool boundary.
- Do not put secrets, credentials, sensitive personal data or hidden chain-of-thought into memory.
- Logs record decision metadata and IDs only, not plaintext payloads.

## Acceptance criteria
- Unauthorized scope/project records never enter selected context.
- Expired and non-active items are excluded.
- Context never exceeds item or estimated-token limits.
- Ordering is deterministic for identical input.
- Provenance requires a consent reference and valid source/scope relationship.
- Deletion state transitions are constrained and owner-bound.

## Status and limitations
TypeScript contracts and source-level tests are prepared. Tests, typecheck and build have not been executed in this environment. No migration was added, no existing schema changed, no encryption/KMS, vector index, retrieval service, retention worker, deletion worker, runtime or deployment is connected. The CORE-006 migration remains unapplied.
