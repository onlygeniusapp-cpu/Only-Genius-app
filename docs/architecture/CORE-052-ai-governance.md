# CORE-052 — AI Governance & Budget Controller

## Decision

OpenAI API usage is controlled, explicitly authorized, and bounded by a spend ceiling. The initial authorization state is disabled and the initial approved spend ceiling is USD 0. Local runtimes remain the preferred route when available and verified.

## Required execution sequence

1. Authenticate the user and derive the user ID on the server.
2. Resolve the provider and model from server-side policy; never accept a client-supplied price or budget.
3. Load an active, approved authorization for that user/provider.
4. Verify its validity window, billing period, model allowlist, period ceiling, and per-request ceiling.
5. Atomically reserve the full per-request ceiling before contacting the provider.
6. Execute the provider call.
7. Settle the reservation with provider-reported actual usage, or release it on failure.
8. Record usage and preserve an idempotency key.

## Critical persistence requirement

`SpendAuthorizationStore.reserveAtomically` is a transactional persistence contract, not a read-then-write convenience method. The production adapter must use a database transaction or a single trusted RPC that re-checks the authorization and computes `settled + reserved + requested <= period ceiling` atomically. This prevents concurrent requests from spending the same remaining balance.

The in-memory store in the tests is only a test double. It must never be used in production.

## Security requirements

- API keys stay server-side and are never exposed to agents or browsers.
- Agents cannot create, extend, or approve their own spend authorizations.
- Client requests cannot set the spend ceiling, model price, or provider authorization.
- Missing authorization, zero budget, stale authorization, or persistence failure means deny by default.
- A provider response that reports usage above the reservation must be recorded and flagged; further calls remain blocked until the budget is reviewed.
- Provider fallback must pass the same governance checks independently.

## Scope of this increment

This increment adds the typed governance contract, policy validation, atomic reservation port, settlement contract, and automated unit tests. It does not yet connect the production chat route or create database tables/RPCs. OpenAI must remain disabled until those persistence and route-integration steps are implemented and tested.
