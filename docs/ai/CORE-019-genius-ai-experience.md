# CORE-019 — GENIUS AI EXPERIENCE

## First vertical slice
- Authenticated `/dashboard/ai` lists the user's private GENIUS AI conversations and creates a new one.
- `/dashboard/ai/:conversationId` loads owner-scoped history and provides a responsive text composer.
- `POST /api/ai/chat` validates identity, ownership, message size and request shape; persists the user message under RLS; calls a server-only OpenAI-compatible adapter; persists the assistant response through a server-only Supabase admin client.
- Provider endpoint, key and model are server environment variables. No provider secret is sent to the browser.
- The provider adapter is replaceable and does not require a browser SDK.

## Configuration
Set `GENIUS_AI_BASE_URL`, `GENIUS_AI_API_KEY`, `GENIUS_AI_MODEL` and `SUPABASE_SERVICE_ROLE_KEY` in the server deployment environment. `GENIUS_AI_BASE_URL` is the API root whose `/chat/completions` endpoint implements the OpenAI-compatible request/response shape. Keep the service role key server-only; never prefix it with `NEXT_PUBLIC_`.

## Current boundaries
- One OpenAI-compatible endpoint/model per deployment; this is an adapter seam, not the completed multi-provider policy-driven router.
- Non-streaming response, text only. No image, document extraction, voice, tool calling or agent selection UI yet.
- History is capped at the latest 20 messages per model request; page initially renders up to 100 messages.
- Request cap in route code is a coarse per-conversation guard, not a distributed atomic limiter. Production must replace it with the CORE-004 atomic rate-limit RPC and a per-user budget reservation.
- Cost metering and idempotent usage ledger write are not yet wired to the AI Router / CORE-011. Configure provider-side spend limits before enabling for users.
- The privileged client is used only after the request is authenticated and conversation ownership is verified. Do not import it into client components.
- No migration is added. Requires CORE-018 conversation tables already applied in a dedicated development Supabase project.

## Verification status
Source review only. No dependencies were installed, no typecheck/build/tests were executed, no provider credentials were supplied, no Supabase migration was applied, and no deployment was made.
