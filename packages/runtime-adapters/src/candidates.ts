import type { RuntimeDescriptor } from './runtime-contracts';

/** Snapshot of inspected upstream repositories. Versions/commits are audit pins, not live integrations. */
export const runtimeCandidates: RuntimeDescriptor[] = [
  {
    id: 'jan', displayName: 'Jan', version: 'Jan CLI 0.8.x / current repository snapshot',
    sourceCommit: '49a84bdeaebdfc0f36c00f252eb638f516a48432', license: 'Apache-2.0',
    trust: 'reviewed',
    capabilities: ['text.generate', 'text.stream', 'model.list', 'health.check'],
    platforms: ['windows', 'macos', 'linux', 'server'],
    localOnly: false, telemetryCanBeDisabled: false, requiresNetworkForFirstRun: true,
    notes: [
      'Local model host. Desktop Local API uses OpenAI-compatible /v1 endpoint (default port 1337); Jan CLI can serve local models at port 6767.',
      'Do not assume the desktop CLI or its local server is installed/available inside Android Termux; connect only to a separately reachable Jan endpoint.',
      'MCP and custom assistants exist upstream; ONLY GENIUS must separately authorize every tool and capability.',
      'No verified headless Android embedding contract in this audit; treat Jan mobile as an external app/runtime until tested.',
    ],
  },
  {
    id: 'cactus', displayName: 'Cactus Compute', version: 'Cactus runtime 4.0.0',
    sourceCommit: '1a028f5a3972b67dd8d8752f882113d475e7ec4c', license: 'Apache-2.0',
    trust: 'reviewed',
    capabilities: ['text.generate', 'tools.propose', 'structured.extract', 'speech.transcribe', 'vision.understand', 'embeddings.create', 'health.check'],
    platforms: ['android', 'ios', 'windows', 'macos', 'linux', 'server'],
    localOnly: true, telemetryCanBeDisabled: true, requiresNetworkForFirstRun: true,
    notes: [
      'Needle tool calling/structured extraction, Whistle transcription and Mirage image understanding are distinct capabilities, not proof of general deep reasoning.',
      'Python wheels are not published for Android Bionic; however, upstream publishes Android ARM64 native CLI and static library artifacts. Integrate through the native runner/JNI/FFI, not the desktop Python wheel.',
      'First run downloads engine artifacts and model weights; offline operation is only possible after required artifacts are cached.',
      'Anonymous usage telemetry is enabled by default; disable with CACTUS_TELEMETRY=0 or DO_NOT_TRACK=1.',
      'Cactus 4.0.0 artifacts are pinned by upstream manifest/checksum; validate the Android binary and model bundle on the target device before enabling.',
    ],
  },
];
