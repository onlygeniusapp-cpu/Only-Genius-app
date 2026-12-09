/** Provider-neutral contracts for optional local runtimes. No runtime is trusted to decide epistemic status. */
export type RuntimeId = 'jan' | 'cactus' | (string & {});
export type RuntimeCapability =
  | 'text.generate' | 'text.stream' | 'tools.propose' | 'tools.execute'
  | 'structured.extract' | 'speech.transcribe' | 'vision.understand'
  | 'embeddings.create' | 'model.list' | 'health.check';
export type RuntimePlatform = 'android' | 'ios' | 'windows' | 'macos' | 'linux' | 'server';
export type RuntimeTrust = 'unverified' | 'reviewed' | 'approved' | 'blocked';

export interface RuntimeDescriptor {
  id: RuntimeId;
  displayName: string;
  version: string;
  sourceCommit: string;
  license: string;
  trust: RuntimeTrust;
  capabilities: RuntimeCapability[];
  platforms: RuntimePlatform[];
  localOnly: boolean;
  telemetryCanBeDisabled: boolean;
  requiresNetworkForFirstRun: boolean;
  notes: string[];
}

export interface RuntimePermission {
  userId: string;
  runtimeId: RuntimeId;
  enabled: boolean;
  allowedCapabilities: RuntimeCapability[];
  allowedPlatforms: RuntimePlatform[];
  allowNetwork: boolean;
  allowModelDownload: boolean;
  allowToolExecution: boolean;
}

export interface RuntimeRequest {
  requestId: string;
  capability: RuntimeCapability;
  input: unknown;
  timeoutMs: number;
  maxOutputTokens?: number;
  signal?: AbortSignal;
}

export interface RuntimeResult {
  runtimeId: RuntimeId;
  requestId: string;
  output: unknown;
  model?: string;
  usage?: { inputTokens?: number; outputTokens?: number; durationMs?: number };
  provenance: { sourceCommit: string; runtimeVersion: string; capability: RuntimeCapability };
}

export interface LocalRuntimeAdapter {
  descriptor: RuntimeDescriptor;
  healthCheck(): Promise<{ healthy: boolean; detail?: string }>;
  execute(request: RuntimeRequest, permission: RuntimePermission): Promise<RuntimeResult>;
}

export function authorizeRuntimeRequest(
  request: RuntimeRequest,
  permission: RuntimePermission,
  platform: RuntimePlatform,
): boolean {
  return permission.enabled
    && permission.runtimeId.length > 0
    && permission.allowedCapabilities.includes(request.capability)
    && permission.allowedPlatforms.includes(platform)
    && (request.capability !== 'tools.execute' || permission.allowToolExecution);
}
