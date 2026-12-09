# CORE-023 — GENIUS Runtime Integration & Upstream Audit

## Decision

ONLY GENIUS owns planning, decomposition, evidence evaluation, challenge, validation and synthesis (CORE-022). External projects are optional execution runtimes behind a provider-neutral adapter. They never become the epistemic authority, and their output is always treated as model/tool output until independently checked.

## Upstream audit snapshot

Audit performed against the repositories' default-branch files fetched during this work. These commits are provenance pins for the inspected source snapshots, not a claim that they are the latest release tags.

### Jan — `janhq/jan`
- Inspected `README.md`, `LICENSE`, `package.json`, `web-app/src/hooks/useLocalApiServer.ts` and targeted platform/provider source excerpts.
- License: Apache-2.0; repository asks for attribution in user-facing documentation where appropriate.
- README documents local model execution, cloud provider connections, custom assistants, OpenAI-compatible local API (`localhost:1337`) and MCP integration.
- `package.json` declares Tauri Android/iOS build scripts. The local API state uses port `0` on mobile and `1337` on desktop; default host is `127.0.0.1`.
- Jan is a useful reference/runtime candidate for local model hosting and API compatibility. This audit does not prove a stable headless embedding SDK, nor a working Android-to-ONLY-GENIUS integration. First integration should be an explicitly started local service, with authenticated loopback/private transport and health checks.
- Source snapshot commit: `49a84bdeaebdfc0f36c00f252eb638f516a48432`.

### Cactus — `cactus-compute/cactus`
- Inspected `README.md`, `LICENSE`, `pyproject.toml`, `cactus/agent/fetch.py`, and `cactus/_telemetry.py`.
- License: Apache-2.0.
- Distinct capabilities: Needle 3 tool calling/structured extraction/embeddings; Whistle speech transcription; Mirage image understanding. These are specialist capabilities, not a demonstrated general-purpose reasoning engine.
- Python package metadata reports `4.3.0`, while the inspected fetch module pins engine artifacts to `4.2.2` and immutable model revisions/checksums. Package and engine versions must be recorded separately.
- Android is a hard integration blocker for the Python API: the source explicitly raises on Android Bionic because the published Linux wheels are not compatible. Android artifacts are described as static library and CLI; Python use would require building a shared Bionic `libcactus` and validating it. Do not list Android as supported until this is completed.
- First run downloads engine/model artifacts; offline use requires prefetching and verifying all required artifacts. Telemetry is enabled by default and can be disabled with `CACTUS_TELEMETRY=0` or `DO_NOT_TRACK=1`.
- Source snapshot commit: `f16bf49d96925a636cfc296c6512a4cc7f08836f`.

## Integration architecture

1. `GENIUS REASONING ENGINE` creates a bounded plan and chooses a capability.
2. `Runtime Registry` selects only a reviewed, healthy runtime matching platform, capability, permissions and cost/latency policy.
3. `Runtime Adapter` normalizes requests/results and records runtime version, source commit, model, capability and duration.
4. Tool execution requires an additional per-user grant; proposed tool calls are not executed automatically.
5. Results return to CORE-022 as `tool_result` or `model_inference`, never as verified facts by virtue of the runtime.
6. Validator and evidence workflow evaluate claims, provenance, limitations and contradictions.

## Security and privacy requirements

- Disabled by default; explicit user opt-in per runtime and capability.
- No runtime endpoint is exposed publicly by default. Prefer loopback; require authentication for any non-loopback endpoint.
- No secrets in client bundles, logs or prompts. No automatic MCP tool discovery/execution without an explicit allowlist.
- Network access and model downloads are separate permissions from inference.
- Cactus telemetry must be disabled in managed ONLY GENIUS launches unless the user explicitly opts in; verify no alternate telemetry path remains.
- Runtime output is untrusted input: schema-validate, size-limit, timeout, cancel, redact and audit.
- Do not send private memory or conversation history unless the user grants that context for the specific task.
- Do not store hidden chain-of-thought. Store plans, tool calls, concise rationales, evidence references, validations and visible conclusions only.

## Platform admission matrix (current audit)

| Runtime | Desktop/server | Android | Current recommendation |
|---|---|---|---|
| Jan | Candidate; local API documented | App build targets exist, but embedding/service contract still needs device validation | Prototype external local service first; no production dependency |
| Cactus Python API | Linux/macOS/Windows candidate | Not supported on Android Bionic by published Python wheel | Desktop/server adapter only; Android requires custom native build and validation |

## Acceptance gates before enabling

- Pin a release/tag and immutable commit; record checksums for binaries and model weights.
- Review all dependency and model-weight licenses separately from repository license.
- Run static/security/dependency scans and upstream tests in an isolated environment.
- Measure cold start, warm latency, RAM/VRAM, storage, token throughput, thermal behavior and battery on target devices.
- Test offline after artifact prefetch; verify network egress and telemetry behavior.
- Test malformed outputs, prompt injection, tool-call authorization, timeouts, cancellation and resource exhaustion.
- Maintain kill switch, fallback to another runtime/provider, and uninstall/rollback path.
- Only then change descriptor trust to `approved` and enable user-facing selection.

## Scope of this CORE

Prepared: runtime-neutral contracts, explicit permission gate, audited candidate descriptors, tests source and this integration specification.

Not implemented: Jan/Cactus process launchers, API clients, native bindings, model downloads, runtime health probes against real services, device benchmarks, CI test execution or live integrations. No upstream repository was modified. No Supabase migration was added or applied.
