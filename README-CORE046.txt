CORE-046 — Qwen local runtime bridge

Installs only:
  apps/web/lib/ai/runtime.ts

The shared generateAssistantReply() now tries the local llama.cpp OpenAI-compatible
endpoint first when GENIUS_LOCAL_LLM_ENABLED=true. It then retains the existing
Jan, Cactus, and explicitly opted-in cloud fallback behavior.

Expected Termux environment:
GENIUS_LOCAL_LLM_ENABLED=true
GENIUS_LOCAL_LLM_URL=http://127.0.0.1:8081/v1
GENIUS_LOCAL_LLM_MODEL=qwen2.5-0.5b-instruct-q4_k_m.gguf

This patch does not alter authentication, Supabase persistence, message routes,
or the dashboard UI. It has not been compiled against the user's live checkout;
run the provided Next.js production build after applying.
