# CORE-018 — GENIUS CONVERSATION CORE

## Purpose
Shared private-by-default conversation persistence for GENIUS AI and domain modules. This release is a data and policy foundation, not a live model or streaming integration.

## Scope
- User-owned conversations attributed to a module and explicit context policy.
- Ordered messages with sender type, lifecycle status, client idempotency key and bounded usage metadata.
- Attachment references to FILE CORE assets; file bytes remain in FILE CORE.
- Export request records; generation worker remains future work.
- Membership schema reserved for future collaboration. Collaborative mode must remain unavailable in product UI until invitation, membership write policies, moderation, consent and deletion workflows are implemented and reviewed.

## Security
- RLS enabled on every table; anonymous privileges revoked.
- Conversation and message reads are owner-scoped.
- Authenticated clients may insert only their own `user` messages. Assistant, agent and system messages require trusted server orchestration after safety, authorization and billing checks.
- Context is never implicitly injected. Selected context identifiers must be independently authorized by MEMORY CORE before retrieval.
- Attachment references do not grant access to FILE CORE assets.
- Never store provider secrets or private chain-of-thought in message metadata.

## Planned API contracts (not implemented endpoints)
`POST /api/conversations`, `GET /api/conversations`, `GET /api/conversations/:id/messages`, `POST /api/conversations/:id/messages`, `POST /api/conversations/:id/archive`, `POST /api/conversations/:id/exports`.

## Acceptance criteria
1. User A cannot list/read User B conversations or messages.
2. Anonymous users cannot access conversation tables.
3. Clients cannot insert assistant/agent/system messages.
4. Duplicate client message IDs are constrained by a unique key.
5. Empty and oversized messages are rejected by application validation and DB size constraint.
6. Memory sources are explicit and independently authorized.
7. File references cannot bypass FILE CORE permissions.
8. Collaborative mode remains disabled until full access-control workflow is reviewed.

## Not implemented
Provider calls, streaming, voice, search indexing, export/deletion workers, collaborative membership grants, summarization and retention automation. Migration is prepared only; it has not been applied.
