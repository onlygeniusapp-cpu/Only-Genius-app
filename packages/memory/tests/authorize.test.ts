import { describe, expect, it } from 'vitest';
import { authorizeMemoryRetrieval, mayCaptureAutomatically } from '../src/authorize';
import type { MemoryPreferences, MemoryRetrievalRequest, MemoryConsent } from '../src/contracts';

const prefs: MemoryPreferences = {
  memoryEnabled: true,
  autoCaptureEnabled: false,
  learningMemoryEnabled: true,
  projectMemoryEnabled: true,
  retentionDays: 365,
};
const request: MemoryRetrievalRequest = {
  ownerUserId: 'u1', requestingUserId: 'u1', moduleKey: 'learning', purpose: 'personalized_lesson',
  scopes: ['learning'], maxItems: 8, maxContextTokens: 4000, explicitUserRequest: true,
};
const consent: MemoryConsent = {
  agentKey: 'genius-tutor', allowedScopes: ['learning'], allowedPurposes: ['personalized_lesson'],
};

describe('memory authorization', () => {
  it('denies cross-user retrieval', () => {
    expect(authorizeMemoryRetrieval({ ...request, requestingUserId: 'u2' }, prefs).reason).toBe('cross_user_access');
  });
  it('requires explicit agent consent', () => {
    expect(authorizeMemoryRetrieval({ ...request, agentKey: 'genius-tutor' }, prefs).reason).toBe('agent_consent_missing');
  });
  it('allows an agent only for consented scope and purpose', () => {
    expect(authorizeMemoryRetrieval({ ...request, agentKey: 'genius-tutor' }, prefs, consent).allowed).toBe(true);
    expect(authorizeMemoryRetrieval({ ...request, purpose: 'other', agentKey: 'genius-tutor' }, prefs, consent).reason).toBe('purpose_not_consented');
  });
  it('requires project permission independently of agent consent', () => {
    const projectRequest: MemoryRetrievalRequest = { ...request, scopes: ['project'], projectResourceId: 'p1' };
    expect(authorizeMemoryRetrieval(projectRequest, prefs, undefined, false).reason).toBe('project_permission_missing');
    expect(authorizeMemoryRetrieval(projectRequest, prefs, undefined, true).allowed).toBe(true);
  });
  it('does not auto-capture by default', () => {
    expect(mayCaptureAutomatically(prefs)).toBe(false);
  });
});
