import type {
  MemoryConsent,
  MemoryPreferences,
  MemoryRetrievalRequest,
  MemoryAccessDecision,
} from './contracts';

export function authorizeMemoryRetrieval(
  request: MemoryRetrievalRequest,
  preferences: MemoryPreferences,
  consent?: MemoryConsent,
  projectPermissionVerified = false,
): MemoryAccessDecision {
  if (request.ownerUserId !== request.requestingUserId) {
    return { allowed: false, reason: 'cross_user_access' };
  }
  if (!preferences.memoryEnabled) {
    return { allowed: false, reason: 'memory_disabled' };
  }
  if (!Number.isInteger(request.maxItems) || request.maxItems < 1 || request.maxItems > 20 ||
      !Number.isInteger(request.maxContextTokens) || request.maxContextTokens < 1 || request.maxContextTokens > 12000) {
    return { allowed: false, reason: 'invalid_limits' };
  }
  if (request.agentKey) {
    if (!consent || consent.revokedAt) return { allowed: false, reason: 'agent_consent_missing' };
    if (consent.expiresAt && Date.parse(consent.expiresAt) <= Date.now()) {
      return { allowed: false, reason: 'agent_consent_missing' };
    }
    if (!request.scopes.every((scope) => consent.allowedScopes.includes(scope))) {
      return { allowed: false, reason: 'scope_not_consented' };
    }
    if (!consent.allowedPurposes.includes(request.purpose)) {
      return { allowed: false, reason: 'purpose_not_consented' };
    }
  }
  if (request.scopes.includes('learning') && !preferences.learningMemoryEnabled) {
    return { allowed: false, reason: 'memory_disabled' };
  }
  if (request.scopes.includes('project') && (!preferences.projectMemoryEnabled || !projectPermissionVerified)) {
    return { allowed: false, reason: 'project_permission_missing' };
  }
  return { allowed: true, reason: 'allowed' };
}

export function mayCaptureAutomatically(preferences: MemoryPreferences): boolean {
  return preferences.memoryEnabled && preferences.autoCaptureEnabled;
}
