import { describe, expect, it } from 'vitest';
import { authorizeRuntimeRequest, type RuntimePermission } from '../src/runtime-contracts';
import { runtimeCandidates } from '../src/candidates';

describe('optional runtime policy', () => {
  const permission: RuntimePermission = {
    userId: 'user-1', runtimeId: 'cactus', enabled: true,
    allowedCapabilities: ['speech.transcribe', 'tools.execute'],
    allowedPlatforms: ['linux'], allowNetwork: false,
    allowModelDownload: false, allowToolExecution: false,
  };
  it('requires explicit capability and platform grants', () => {
    expect(authorizeRuntimeRequest({ requestId: 'r1', capability: 'speech.transcribe', input: {}, timeoutMs: 1000 }, permission, 'linux')).toBe(true);
    expect(authorizeRuntimeRequest({ requestId: 'r2', capability: 'vision.understand', input: {}, timeoutMs: 1000 }, permission, 'linux')).toBe(false);
    expect(authorizeRuntimeRequest({ requestId: 'r3', capability: 'speech.transcribe', input: {}, timeoutMs: 1000 }, permission, 'android')).toBe(false);
  });
  it('requires a separate explicit grant to execute tools', () => {
    expect(authorizeRuntimeRequest({ requestId: 'r4', capability: 'tools.execute', input: {}, timeoutMs: 1000 }, permission, 'linux')).toBe(false);
  });
  it('keeps Cactus out of Android until a Bionic shared runtime is validated', () => {
    const cactus = runtimeCandidates.find((item) => item.id === 'cactus');
    expect(cactus?.platforms).not.toContain('android');
  });
});
