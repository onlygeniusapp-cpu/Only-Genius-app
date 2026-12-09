# CORE-021 — GENIUS AI ROUTER RUNTIME

## Delivered foundation
- Server-side adapters for OpenAI-compatible Chat Completions, Anthropic Messages and Google Gemini generateContent.
- Price estimation based on the existing model catalog; no guessed prices are embedded.
- Private provider-health, request-attempt, per-user monthly spend-limit and spend-reservation tables.
- Atomic reservation guarded by a per-user/month advisory transaction lock; reservations expire within 15 minutes.

## Required runtime sequence
1. Authenticate and authorize user/conversation.
2. Resolve enabled policy and model catalog from trusted server storage.
3. Estimate input and maximum output cost from catalog prices.
4. Reserve spend through `app_private.reserve_ai_spend`; fail closed if no enabled user limit exists.
5. Call provider using server-only credentials.
6. Validate provider usage and calculate catalog-based estimate; reconcile actual provider billing where applicable.
7. Settle or release reservation; write canonical usage ledger and attempt audit.
8. Update health/circuit-breaker state. Retry only transient errors, never authorization, validation or budget failures.

## Limitations
- Adapters are not wired into `/api/ai/chat` or dependency composition.
- Adapter contracts require mocked and live sandbox validation per provider/model.
- Cost is catalog-based estimation, not an invoice amount. Missing provider usage currently defaults to zero and must be rejected by production integration.
- Gemini's API key is encoded in its request URL; redact URLs and never log them.
- Circuit-breaker schema exists; controller/worker does not.
- No prices or spend limits are seeded. Missing user spend limit causes reservation to fail closed.
- No secrets, provider accounts, Supabase project, deployment or live provider calls are configured.

## Required acceptance tests
Provider contract tests; sandbox calls; concurrent reservation/overspend test; idempotency and expiry worker; transient/permanent fallback classification; ledger reconciliation and security review.
