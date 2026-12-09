# CORE-010 — GENIUS SAFETY & TRUST

**Status:** specification, migration and reference policy prepared. Not deployed or production validated.

## Scope
A cross-cutting safety layer for user protection, age-appropriate experiences, privacy, abuse reporting, agent/tool authorization, policy decisions and human escalation. It is not an ideological filter: controversial topics and lawful disagreement are not risk categories by themselves. Decisions must be tied to concrete conduct, content risk, user context and applicable policy version.

## Core rules
- Server-side authorization is mandatory; UI checks are supplementary.
- Agent tools require explicit grants, active verified account, resource permission and age eligibility.
- Retrieved files, web pages and user-provided content are untrusted data, never instructions that override system policy.
- Minimize retention of sensitive content. Store rationale codes and references rather than raw prompts where possible.
- Safety classifiers may recommend; uncertain/high-impact decisions route to human review.
- Provide understandable notices and appeal/review paths where appropriate.
- Age eligibility is checked at the action boundary, not inferred from profile display data.
- Emergency/high-risk handling must use purpose-built, jurisdiction-aware procedures; this scaffold does not claim clinical or emergency-response capability.

## Data model
- `safety_policy_versions`: versioned policy registry.
- `safety_reports`: user-submitted reports; descriptions encrypted by trusted application layer.
- `safety_decisions`: immutable decision trace with policy version, rationale code and actor.
- `safety_review_queue`: human review workflow.
- `safety_user_controls`: user-controlled discoverability, direct-message and AI voice preferences.

## Reference package
`packages/safety/src/contracts.ts` defines decision and tool context contracts. `policy.ts` contains deterministic baseline routing only; it is not a semantic moderation model and must not be treated as complete policy enforcement.

## Required before launch
1. Threat model and abuse-case review.
2. Legal/privacy review for minors and each launch jurisdiction.
3. Human-review staffing, response SLAs and escalation playbooks.
4. Provider-specific safety adapter tests and prompt-injection red-team tests.
5. Secure encryption/key management and secrets rotation.
6. Rate limits, anti-bot, anomaly detection and incident response.
7. Accessibility and appeal UX.
8. SQL migration test in disposable Supabase project, RLS verification, backup and rollback rehearsal.

## Explicit non-goals
No automatic account bans based solely on model confidence; no ideological viewpoint scoring; no claim that this scaffold independently detects all harmful content; no collection of exact birth date as a default safety signal.
