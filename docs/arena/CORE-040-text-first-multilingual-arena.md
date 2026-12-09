# CORE-040 — GENIUS OPEN ARENA: Text-first, multilingual

## Product decision
GENIUS OPEN ARENA is an intellectual collaboration space, not a video-conferencing product. Audio and video are explicitly out of scope for the initial product and are not required for any Arena workflow.

## Default experience
- Default room mode: `async_text`.
- Optional mode: `live_text`, meaning near-real-time text updates, not audio/video calling.
- Humans and AI agents can participate in the same room under room-level permissions.
- Messages support typed contributions, threaded replies, evidence references, moderation notes and plural summaries.
- Each participant independently selects original, translated or both; automatic translation is opt-in per participant.
- The original message is immutable as the source of truth. Edits increment a revision and invalidate translations of older revisions.
- Translation jobs are recipient-specific and idempotent. A participant's language preference never changes the stored original.

## Why text-first
1. Avoids the bandwidth, latency, media infrastructure and operational complexity of live calls.
2. Supports different time zones and asynchronous participation.
3. Makes arguments, citations, evidence and moderation auditable and searchable.
4. Allows translation to happen independently for each reader.
5. Works better on constrained devices and unstable connections.

## Runtime architecture
- Persist messages and room state in the primary database.
- Use realtime transport only as an optional notification/update channel; it is not the source of truth.
- If realtime is unavailable, clients reload/poll persisted messages and continue asynchronously.
- Translation is a background task fan-out per eligible recipient, with concurrency limits, retries and stale-revision checks.
- Do not translate for the author or participants who disabled automatic translation.
- Preserve original text, language tag, revision, authorship, timestamps and evidence identifiers.

## Deferred capabilities
- Audio rooms, voice interpretation, video, screen sharing and live media transcription are deferred; they are not MVP dependencies.
- A future voice feature must be optional, independently costed and justified by user demand and measured infrastructure capacity.

## Acceptance criteria for this package
- Text-first asynchronous mode is the default.
- Audio/video are disabled in the initial policy.
- Per-recipient translation planning respects consent/preferences.
- Translation tasks are idempotent and tied to a message revision.
- A failed translation does not block the original message or other participants.

## Implementation status
This package adds typed contracts, deterministic policy helpers and unit tests. It does not connect a live realtime service, database, translation provider or production Arena UI. Those require integration and runtime testing.
