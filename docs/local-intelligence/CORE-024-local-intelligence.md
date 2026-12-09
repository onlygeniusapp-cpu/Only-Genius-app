# CORE-024 — GENIUS LOCAL INTELLIGENCE

## Objective
Provide a provider-neutral decision layer for local inference. This package measures no device hardware itself: platform-specific probes must supply a `DeviceProfile`. Missing measurements fail closed rather than assuming capacity.

## Components
- `profile.ts`: conservative compute classification and safe memory budget calculation.
- `model-fit.ts`: rejects models with unsupported platform, insufficient memory, missing offline cache, unverified weights or network requirements incompatible with connectivity.
- `selection.ts`: chooses the smallest eligible model satisfying requested capabilities and reports whether cloud fallback is permitted.
- `cache-policy.ts`: deterministic LRU eviction plan; pinned models are protected and eviction fails closed when requested space cannot be freed.

## Runtime policy
1. The user explicitly enables local and/or cloud execution.
2. ONLY GENIUS probes platform, architecture, available memory, CPU cores, accelerator and connectivity through an OS adapter.
3. The model catalog records runtime, exact capabilities, model/weight revision, quantization, memory estimate, supported platform, verification state and download status.
4. The selector only returns models that pass all gates. A failed local selection is not permission to use cloud; cloud is allowed only when policy and connectivity both permit it.
5. Offline mode uses cached verified models only. No silent download, telemetry or cloud fallback.
6. Model output remains untrusted input to CORE-022 reasoning and validation.

## Security and privacy
- Never expose local runtime endpoints to public interfaces. Bind to loopback/private transport and authenticate the adapter boundary.
- Do not run model-proposed tools without separate capability grants and confirmation policy.
- Telemetry defaults to disabled for integrated runtimes unless explicitly opted in; Cactus supports `CACTUS_TELEMETRY=0` and `DO_NOT_TRACK=1` upstream.
- Keep model cache per user, enforce disk quotas, checksum downloaded artifacts and maintain provenance.
- Do not infer exact RAM/GPU/NPU availability from device model names. Runtime probes must report measured values and timestamp.

## Platform gates
- Android: Cactus Python wheel is not compatible with Android Bionic as currently published; native build or alternate adapter required. Jan Android build targets exist, but integrated runtime operation must be verified on-device.
- Desktop/server: evaluate Jan local API and Cactus engine independently. Never assume a model runs merely because the runtime starts.
- iOS: no candidate is approved by this package; require a dedicated native runtime review.

## Acceptance criteria
- Device probe returns explicit unknowns on permission/API failures.
- No model selected when memory, platform, verification or capability gates fail.
- Offline mode cannot download, contact cloud or enable telemetry.
- Cache eviction never removes pinned models and never partially claims success.
- Local selection and cloud fallback decisions are separately auditable.

## Status
Source implementation and test source added. Tests, typecheck, build, real device probing, benchmark, model download and live runtime integration have not been executed. No database migration or deployment is included.
