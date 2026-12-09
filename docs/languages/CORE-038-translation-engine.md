# CORE-038 — GENIUS TRANSLATION ENGINE

## Purpose

Provide a provider-neutral execution engine for per-reader text translation. It builds on CORE-037 and does not replace original content or silently alter source messages.

## Implemented

- Provider registry selection restricted to the configured provider allowlist and declared source/target language pairs.
- Optional language detector with conservative `und` fallback.
- Policy and consent gate before external translation.
- Automatic protection of code, URLs, supported citations, formulas and identifiers, plus caller-supplied protected spans.
- Placeholder masking before provider invocation and exact restoration validation afterward.
- Version-, requester-, content-, locale-, context-, glossary- and provider-scoped cache keys.
- Cache adapter contract; cache failures degrade to provider execution rather than blocking translation.
- Strict provider-result metadata validation and output-size bounds.
- Human-review status for content kinds designated by policy.
- Explicit outcomes for no-op, blocked, translated and failed requests.

## Security and correctness boundaries

- FNV-1a cache-key compaction is not cryptographic hashing, anonymization or a security boundary. Cache implementations must be private and access-controlled; raw text is not placed in the key.
- `requesterId` is included in cache scope to avoid cross-user cache sharing by default.
- Provider adapters must enforce transport timeouts, TLS, data residency, credential isolation, request size and provider-specific retention controls.
- Sensitive-content consent must be collected by the application and passed as a trusted server-side decision; a browser boolean is not authorization.
- Translation is machine quality unless independently reviewed. Human-review-required content is not marked complete.
- Language detection is optional and falls back to `und`; callers should permit the user to correct source language.
- Placeholder tokens must survive provider translation unchanged. If a provider alters or drops them, the engine fails closed rather than returning corrupted protected content.
- This package does not implement provider API calls, durable cache, queue workers, rate limiting, billing, UI, speech translation or deployment.

## Integration sequence

1. Implement a server-only adapter for one provider, with credentials held in server environment variables.
2. Wire a durable private cache and translation job queue.
3. Add an authenticated API route that derives requester identity from the session, not request JSON.
4. Connect message translation variants from CORE-037 migration and enforce RLS.
5. Add per-user translation preferences and UI controls (original / translated / both).
6. Run language-pair quality evaluation and adversarial protected-span tests before enabling automatic translation.

## Verification

The engine is designed for deterministic adapter tests. Provider integration, live language quality, database persistence and end-to-end UI behavior remain unverified until adapters and credentials are configured.
