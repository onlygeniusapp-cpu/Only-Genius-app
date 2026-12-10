# CORE-053 — Persistent AI spend governance

## What this package adds
- `ai_provider_authorizations`: per-user, per-provider approval, allowed model list,
  validity window, billing period, period ceiling and per-request ceiling.
- `ai_provider_spend_reservations`: idempotent reservations and settlement history.
- Transactional PostgreSQL RPCs that re-check authorization, serialize budget
  reservations, prevent duplicate request execution and settle/release holds.
- A server-only Supabase adapter implementing the CORE-052 `SpendAuthorizationStore`.

## Safety boundaries
- No provider API call is made by this migration or adapter.
- The migration is prepared only. Do not apply it to production yet.
- Spend tables remain in the unexposed `app_private` schema. Only narrow
  `public` SECURITY DEFINER RPCs are exposed to PostgREST, and only `service_role`
  can execute them.
- The server adapter must only be imported by server-side code.
- An authorization row must be explicitly approved and enabled before use.
- A duplicate reservation must never trigger a second provider execution.
- The database reserves the full `max_per_request_usd`, not just an estimate.

## Integration still required
1. Add server-side authorization administration (approve, revoke, set limits).
2. Call `authorizeAndReserveSpend()` before every paid provider attempt.
3. If `duplicate === true`, return the prior request state; do not call a provider.
4. Always call `settleReservedSpend()` in a `finally`-safe execution path.
5. Use actual provider billing usage when available; token-derived estimates must
   remain labelled estimates and must not be represented as invoiced actuals.
6. Wire the AI chat route through the governed router. Local providers may bypass
   paid-provider authorization only when policy explicitly classifies them as free.
7. Add integration tests against a disposable Supabase project before production.

## Existing schema relationship
CORE-021 already defines `app_private.ai_spend_limits` and
`app_private.ai_spend_reservations`. CORE-053 introduces a provider-specific
authorization/reservation layer rather than silently changing those existing
structures. A later reconciliation should decide whether to deprecate the older
monthly spend mechanism after production schema review.
