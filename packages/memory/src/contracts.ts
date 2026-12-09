export type MemoryType =
  | 'preference'
  | 'goal'
  | 'learning'
  | 'project_context'
  | 'interaction_pattern'
  | 'user_note';

export type MemoryScope = 'personal' | 'learning' | 'project';
export type MemorySource =
  | 'user_explicit'
  | 'user_approved_summary'
  | 'learning_event'
  | 'project_event';

export interface MemoryPreferences {
  memoryEnabled: boolean;
  autoCaptureEnabled: boolean;
  learningMemoryEnabled: boolean;
  projectMemoryEnabled: boolean;
  retentionDays: number;
}

export interface MemoryRetrievalRequest {
  ownerUserId: string;
  requestingUserId: string;
  moduleKey: string;
  purpose: string;
  scopes: MemoryScope[];
  agentKey?: string;
  projectResourceId?: string;
  maxItems: number;
  maxContextTokens: number;
  explicitUserRequest: boolean;
}

export interface MemoryConsent {
  agentKey: string;
  allowedScopes: MemoryScope[];
  allowedPurposes: string[];
  expiresAt?: string;
  revokedAt?: string;
}

export interface MemoryAccessDecision {
  allowed: boolean;
  reason:
    | 'allowed'
    | 'memory_disabled'
    | 'cross_user_access'
    | 'agent_consent_missing'
    | 'scope_not_consented'
    | 'purpose_not_consented'
    | 'project_permission_missing'
    | 'invalid_limits';
}

export interface DecryptedMemoryContext {
  memoryItemId: string;
  type: MemoryType;
  scope: MemoryScope;
  text: string;
  confidence: number;
  importance: number;
  updatedAt: string;
}
