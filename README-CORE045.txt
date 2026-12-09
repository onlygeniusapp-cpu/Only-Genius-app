ONLY GENIUS CORE-045 — Local LLM demo bridge

Files:
- apps/web/app/api/ai/local-chat/route.ts: same-origin Next.js proxy to llama.cpp.
- public/only-genius-demo/app.js: GENIUS AI demo now calls the local model instead of deterministic demo replies.

Enable in apps/web/.env.local:
GENIUS_LOCAL_LLM_ENABLED=true
GENIUS_LOCAL_LLM_URL=http://127.0.0.1:8081/v1
GENIUS_LOCAL_LLM_MODEL=qwen2.5-0.5b-instruct-q4_k_m.gguf

This is a local development bridge only. It is intentionally disabled unless explicitly enabled. Do not expose it publicly or deploy with the flag enabled. It does not yet integrate Needle tool calling, persistent server-side memory, Jan, or production authentication. The demo continues to store its chat history in browser localStorage.
