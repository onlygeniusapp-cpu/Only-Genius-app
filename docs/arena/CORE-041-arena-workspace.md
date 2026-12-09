# CORE-041 — GENIUS OPEN ARENA WORKSPACE

## Product outcome
The first usable Arena slice is a text-first asynchronous debate workspace. A user can create a room around a clear question, retain an owner role, publish typed contributions, reply in threads, attach a source reference, and pause or close a room. No call, audio or video infrastructure is required.

## Included in this package
- Deterministic workspace contracts and lifecycle functions in `packages/arena-experience/src/workspace.ts`.
- Room creation validation, owner membership, post authorization, thread retrieval and room status transitions.
- A local interactive Arena screen in `public/only-genius-demo/` for hands-on product testing. It stores rooms and posts in the browser's local storage only.
- A prepared Supabase migration for rooms, participant preferences, immutable messages and recipient-specific translation variants, with RLS policies.
- Unit tests for room creation, validation, authorization, threading, evidence references and closure.

## Security and product decisions
- Room creation produces an owner membership in the same domain operation.
- Only owner/moderator can pause or close a room.
- Only owner/moderator/contributor can post; observers cannot.
- Posts are immutable in this first slice; edits should be implemented as explicit revisions in a later migration rather than silent mutation.
- Human client inserts cannot impersonate AI agents. Agent posts require a trusted server-side worker/service role and an explicit agent identity.
- Translations are recipient-specific and selectable; original content remains authoritative.
- The SQL policy allows each user to read only rooms they belong to. Room creation and participant invitation require an authenticated owner flow.
- The migration is prepared only and has not been applied to any database.

## Demo limitations
- The Arena demo is local to one browser/device; it is not a shared multiplayer room.
- It does not provide real-time synchronization, user accounts, AI-agent execution, translation provider calls or server persistence.
- Demo participant labels are clearly marked as examples; no real users are connected.

## Verification status
- Browser JavaScript syntax checks and demo smoke tests are run by `scripts/check-demo.mjs`.
- Workspace TypeScript is compiled strictly with the system TypeScript compiler using a focused temporary config that excludes Vitest type declarations.
- Migration filename/order check verifies naming and monotonic ordering only; it does not parse or execute SQL.
- PostgreSQL/RLS integration tests remain pending.
