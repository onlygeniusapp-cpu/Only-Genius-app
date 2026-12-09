# CORE-037 — GENIUS UNIVERSAL LANGUAGE

## Product decision
ONLY GENIUS is multilingual by design. The existing `user_preferences.locale` remains the interface locale; preferred content locale and additional readable locales are separate user preferences. Participants may author content in any supported language; each reader may request or automatically receive a translation into their own preferred language.

## Initial locale coverage
The initial locale registry includes Arabic, Bengali, German, English, Spanish, Persian, French, Hindi, Indonesian, Italian, Japanese, Korean, Marathi, Dutch, Polish, Brazilian Portuguese, European Portuguese, Russian, Swahili, Thai, Turkish, Ukrainian, Urdu, Vietnamese, Simplified Chinese and Traditional Chinese. The registry is extensible; this is not a claim that every translation provider supports every pair.

## Translation integrity
- Original content is immutable and always retrievable.
- Translations are versioned against the source content version and locale pair.
- UI language and content translation preferences are independent.
- Code blocks, URLs, citations, identifiers and mathematical expressions are protected spans and must survive translation unchanged.
- Names, technical terms and project glossaries may be protected by glossary entries.
- Machine translation is labeled as machine output; human-reviewed and human translations have distinct quality labels.
- Citations and evidence are not silently translated as if the translated wording were the source. Original references remain authoritative.
- If translation is unavailable or fails, show the original and a clear status; never invent translated text.

## Collaboration behavior
For conversations, debates, Open Arena, ERUDITOS, Research Lab, Learning Engine and publishing, each participant's preferred content locale controls their personal display. A shared original message is stored once; locale-specific translation variants are attached to its content ID and version. A participant can reveal the original, request another language or flag a mistranslation.

## Privacy and provider policy
Translation is a data-processing operation. External providers are deny-by-default until explicitly allowed by platform policy and user consent. Sensitive content requires the applicable consent. Provider allowlists, size limits, TTL and review requirements are enforced server-side. No translation provider is selected or connected by this CORE.

## Implementation in this package
- `packages/language-intelligence/src/contracts.ts`: locale, preference, provider, request, result and policy contracts.
- `policy.ts`: locale normalization/negotiation and fail-closed authorization.
- `protected-spans.ts`: detection and integrity checks for non-translatable spans.
- `display.ts`: per-reader rendering contract that does not fabricate missing translations.
- `supabase/migrations/20261206000100_universal_language.sql`: prepared preferences and translation-variant persistence with RLS.

## Not yet live
No translation provider, automatic language detector, UI-wide localization, speech translation, subtitles, glossary editor, human review workflow, translation worker or live database is connected. The locale registry is a product baseline, not a provider coverage guarantee. Migration is prepared only and has not been applied.

## Acceptance criteria for live rollout
1. A Spanish user and a Japanese user can participate in the same conversation with per-user translated display.
2. Original message remains visible and exportable.
3. Source edits invalidate stale translation variants by version mismatch.
4. Protected spans survive byte-for-byte.
5. External translation is blocked unless provider and consent policy allow it.
6. Failures fall back to original content without blocking participation.
7. Translation latency/cost is observable and cache behavior respects TTL and deletion policy.

## Demo preference controls
The local preview exposes a 26-language preferred-reading selector and a show-original toggle. These preferences persist in that browser only. The preview clearly states that live translation is not connected; selecting a language does not pretend to translate content.
