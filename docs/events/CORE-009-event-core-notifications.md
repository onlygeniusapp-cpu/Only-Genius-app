# CORE-009 — Event Core & Notifications

## Purpose
Provide reliable internal event distribution and user-facing notifications without coupling modules or exposing private resources.

## Existing foundation
Reuse `public.event_outbox` from CORE-001. Do not create a second outbox. Domain mutations and their outbox records must commit in the same database transaction. A worker claims pending rows with `FOR UPDATE SKIP LOCKED`, commits the claim, dispatches handlers, and records outcomes. Consumers persist an idempotency key before acknowledging side effects. Never hold a database transaction open during provider network calls.

## Event envelope
Every event carries `eventId`, `eventType`, `schemaVersion`, `occurredAt`, aggregate identity, `correlationId`, optional `causationId`, `idempotencyKey`, and a minimal payload. Payloads contain identifiers and domain facts, not secrets, access tokens, full private conversations, or unnecessary personal data.

## Delivery lifecycle
`pending -> processing -> published`; transient errors return to `failed` with bounded exponential backoff; exhausted attempts enter operational dead-letter handling. Claim leases expire so abandoned work can be reclaimed. Poison events are isolated and surfaced for operator review. Ordering is guaranteed only within an aggregate when a handler explicitly requires it; global ordering is not promised.

## Notification model
- In-app inbox is the durable user-facing record.
- Push and email are secondary channels, controlled by user preferences and quiet hours.
- Delivery attempts are server-written and idempotent.
- Push endpoints are encrypted at rest by the application; only a one-way hash is indexed.
- Notification creation and delivery are server-only. Users may read and mark their own notifications as read.
- Notification payloads must not reveal private project or collaboration content in lock-screen previews. Deep links re-check authorization when opened.

## Security and privacy
RLS scopes preferences, inbox rows, and push endpoints to `auth.uid()`. Delivery attempts are server-only. The outbox remains server-only. Events are not authorization grants: every consumer re-checks resource permissions at execution time. Respect account status, consent, notification preferences, age-appropriate controls, retention, and deletion requests.

## Realtime and channels
Supabase Realtime may signal that an inbox changed, but it is not the durable queue and is never an audio transport. Push/email provider integrations are adapters and are not configured by this package. Retry with idempotency keys; classify permanent vs transient failures.

## Module event examples
`learning.progress.updated`, `arena.invitation.created`, `research.review.requested`, `knowledge.proposal.status_changed`, `eruditos.session.invitation`, `capacity.exercise.completed`. Each module owns its event schema and access checks.

## API contracts (proposed)
- `GET /api/notifications?cursor=...`
- `PATCH /api/notifications/:id/read`
- `PATCH /api/notifications/read-all`
- `GET /api/notification-preferences`
- `PUT /api/notification-preferences`
- `POST /api/push/endpoints`
- `DELETE /api/push/endpoints/:id`

All endpoints require verified server-side identity, account-state checks, input validation, rate limits, request IDs, and audit where appropriate. These routes are contracts only, not deployed endpoints.

## Acceptance criteria
1. A domain write and outbox insert are atomic.
2. Duplicate event delivery produces one consumer side effect.
3. Worker crash after claim is recovered after lease expiry.
4. Retryable failures back off; permanent failures do not loop forever.
5. User A cannot read or mutate User B's inbox or preferences.
6. Client cannot create notifications or forge delivery receipts.
7. Quiet hours/preferences suppress optional channels, not critical in-app security notices.
8. Deep links enforce current resource authorization.
9. Realtime loss does not lose the durable notification.
10. No audio/media bytes travel through Realtime.

## Status
Migration and source scaffolding prepared for review. No Supabase migration applied, no worker deployed, and no push/email provider configured.
