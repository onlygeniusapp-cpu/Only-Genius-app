# CORE-015 — First Working Product: CAPACIDAD practice vertical slice

## Purpose
Move from architecture documents toward a testable domain implementation. The first vertical slice is CAPACIDAD because its learning objectives and practice loop are sufficiently bounded to implement without live provider credentials.

## Included source
- `packages/capacidad/src/catalog.ts`: initial skill catalog and lookup.
- `packages/capacidad/src/practice.ts`: scenario contracts, safety-aware practice brief and versioned feedback rubric validation.
- `packages/eruditos/src/contracts.ts`: session, visibility, role and participation policy contracts.
- `packages/capacidad/tests/practice.test.ts`: unit test source.

## Learning loop
1. User selects a skill.
2. System selects an aligned scenario.
3. User practices a response (text or voice transport is a later integration).
4. A tutor/agent provides feedback using rubric v1.0.
5. User retries and records progress only with the applicable consent and memory settings.

## Evaluation principles
- Assess observable communication behaviors, not personality or worth.
- Do not reward ornate vocabulary over clarity.
- Distinguish assertiveness from aggression and politeness from submission.
- Offer alternative phrasings without forcing a single correct script.
- Do not coach confrontation where threats, violence or retaliation create danger; prioritize disengagement and support.
- This is educational skills practice, not psychotherapy or diagnosis.

## ERUDITOS boundary
This package defines contracts only. Real-time chat, moderation workflows, membership, database persistence, notifications and reporting remain unimplemented. AI participation remains explicit-invocation-only, consistent with the approved product decision.

## Not yet connected
No Supabase client, authentication, provider API, voice service, production storage or deployment is configured. No database migration is added in this slice. Tests are authored but not executed unless dependencies are installed.

## Acceptance criteria
- Unknown skill IDs return `undefined`.
- A scenario cannot be used with an unrelated skill.
- Feedback scores must be integers from 1 to 5.
- Practice briefs include safety guidance when a scenario carries a risk note.
- ERUDITOS session visibility and AI participation modes are explicit in contracts.
