# CORE-039 — GENIUS UNIVERSAL CONVERSATION

## Purpose

Deliver conversation translation per participant. Each participant reads in their preferred content locale while the original message remains canonical and independently accessible.

## Reuse, not duplication

- Reuses `packages/language-intelligence` and its `TranslationEngine` from CORE-038.
- Reuses CORE-037 `user_preferences` locale and translation-mode fields.
- Reuses CORE-037 `message_translations` storage, whose uniqueness scope includes message, target locale, source version, and requesting viewer.
- No new database migration is required for the first orchestration layer. The CORE-037 migration remains prepared and unapplied.

## Behavior

- `automatic`: plan a translation for each active participant whose preferred locale differs from the known source locale.
- `on_demand`: plan only after that participant explicitly requests translation.
- `off`: do not plan translation.
- The author is excluded from recipient fan-out; their original message remains canonical.
- Unknown source locale (`und`) is eligible for detection by the existing translation engine.
- Jobs are recipient-scoped and use a stable idempotency key. The database must still enforce uniqueness; the key is not a security primitive.
- A result is accepted only when message, viewer, source version, and target locale match the job.
- Old-version translations are marked stale and never displayed as current.
- Original, translated, and both views are independently selectable.
- Per-recipient failures do not fail other recipients' translations.
- Execution concurrency is bounded to 1–8, default 3.
- The CORE-038 adapter resolves policy and sensitive-content consent separately for each recipient before calling the provider.

## Data flow

1. Persist the canonical message and its source version.
2. Read active conversation members and their server-side language preferences.
3. Call `planParticipantTranslations` after authorization.
4. Enqueue jobs with the stable `jobKey` as an idempotency key.
5. Execute each job through CORE-038 `TranslationEngine`, passing the recipient as requester and applying external-processing consent policy.
6. Persist each result to `message_translations` under that viewer's identity.
7. Deliver translation-ready events only to the matching conversation member.
8. Render with `buildConversationMessageDisplay`; retain the original message at all times.

## Security and privacy requirements

- Never accept `recipientUserId`, `requestedBy`, conversation membership, or locale preferences as trusted client authorization claims. Resolve them server-side from the authenticated session and conversation membership.
- Never broadcast one participant's translation record to all members. Translation rows are viewer-scoped.
- Never send content to an external provider without the applicable consent and policy checks in CORE-038.
- Do not translate private memory or hidden agent context as a side effect of translating a visible message.
- A message edit increments `sourceVersion`; previous translations are stale and must not be shown as current.
- Translation failures fall back to the original text, never an empty or fabricated translation.

## Verification

- New package source compiles with TypeScript strict mode.
- Smoke test covers automatic/on-demand/off preferences, author exclusion, stable keys, bounded execution, recipient isolation, stale versions, and display preference.
- Vitest test cases are added but the full Vitest suite has not been run because workspace dependencies are not installed in this environment.
- No live provider, Supabase project, realtime channel, or production deployment was connected.
