# CORE-043 — Jan + Cactus local-first engine

## Goal
Connect the existing ONLY GENIUS chat runtime to free/open local inference engines. Cloud/provider APIs remain opt-in and disabled by default.

## Roles
- **Jan** is the general text-generation host. ONLY GENIUS calls its OpenAI-compatible `/v1/chat/completions` endpoint. Jan Desktop commonly exposes port `1337`; Jan CLI documents `jan serve` on port `6767`. Configure the exact base URL and model explicitly.
- **Cactus** is a device-side specialist runtime. Needle is suited to lightweight tool selection/calling and structured extraction; Whistle handles speech transcription; Mirage handles image understanding. For chat text generation, configure a compatible general text model bundle rather than assuming Needle is a deep-reasoning model.
- ONLY GENIUS remains the policy/orchestration layer. Model-produced tool proposals are not executed unless an ONLY GENIUS allowlist/authorization layer approves them.

## Implemented in this slice
- Server-side Jan adapter using an OpenAI-compatible local endpoint, optional local API key.
- Server-side Cactus native-runner adapter using `CACTUS_BIN` and `CACTUS_MODEL_PATH`, without requiring the Android-incompatible Python wheel.
- Local-first selection: Jan first, then Cactus when Jan is unavailable.
- Cloud provider path is disabled unless `GENIUS_ALLOW_CLOUD_PROVIDER=true`.
- Authenticated runtime status endpoint: `GET /api/ai/runtime` (reports configuration only, never secrets).
- Candidate registry updated to Cactus 4.0.0 pinned upstream artifact and Android native runner support; Jan is represented as an external model host, not an embedded Android runtime.

## Device constraints
- Cactus upstream publishes Android ARM64 native CLI/static-library artifacts. The Python wheel is not the Android integration path. Validate the native runner on the actual Android/Termux device before enabling it.
- Jan Desktop/CLI is not assumed to run inside Termux. ONLY GENIUS can connect to Jan when its local API endpoint is reachable from the Next.js server process.
- Local inference consumes device RAM, CPU, battery and storage. Do not auto-download large models or start runtimes silently.

## Configuration
Copy values from `.env.local-engine.example` into the local `.env` (do not commit secrets). Jan requires `JAN_MODEL`; Cactus requires both `CACTUS_BIN` and `CACTUS_MODEL_PATH`.

## Not yet implemented / verified
- No Jan installation, model download, or local API server was started by this patch.
- No Cactus Android binary/model was downloaded or executed by this patch.
- No multi-agent delegation loop, Needle tool execution, Whistle audio route, or Mirage image route is enabled yet.
- No cloud provider is enabled by default.
- End-to-end chat response on Android must be tested after configuring a compatible runtime.


## Needle 3 bridge (CORE-044 integration patch)

When Jan is configured, the chat runtime advertises only the allowlisted `extract_business_info` tool to Jan. If Jan requests it, the backend sends the latest user message to the local Cactus/Needle HTTP server (`CACTUS_SERVER_URL`, default `http://127.0.0.1:8080`), validates the returned three string fields, and passes the structured result back to Jan as a tool message. Needle output is never shown as the final assistant answer and no arbitrary tool name or code is executed. This bridge requires Jan to be running with a general conversational model and `JAN_MODEL` set; Needle alone is not a general chat model.
