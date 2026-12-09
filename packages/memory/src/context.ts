import type { MemoryScope, MemoryType } from './contracts';

export interface MemoryCandidate {
  id: string;
  type: MemoryType;
  scope: MemoryScope;
  resourceId?: string;
  confidence: number;
  importance: number;
  updatedAt: string;
  expiresAt?: string;
  status: 'active' | 'superseded' | 'archived' | 'pending_deletion';
  estimatedTokens: number;
}

export interface ContextSelectionPolicy {
  now: string;
  maxItems: number;
  maxTokens: number;
  allowedScopes: MemoryScope[];
  allowedTypes?: MemoryType[];
  projectResourceId?: string;
}

export interface ContextSelection {
  selected: MemoryCandidate[];
  estimatedTokens: number;
  excluded: Array<{ id: string; reason: 'inactive' | 'expired' | 'scope' | 'project' | 'type' | 'invalid' | 'budget' }>;
}

/** Selects metadata only. Decryption and authorization must happen in the trusted server layer. */
export function selectMemoryContext(items: MemoryCandidate[], policy: ContextSelectionPolicy): ContextSelection {
  const excluded: ContextSelection['excluded'] = [];
  const eligible: MemoryCandidate[] = [];
  const now = Date.parse(policy.now);
  if (!Number.isFinite(now) || !Number.isInteger(policy.maxItems) || policy.maxItems < 0 ||
      !Number.isInteger(policy.maxTokens) || policy.maxTokens < 0) {
    return { selected: [], estimatedTokens: 0, excluded: items.map(({ id }) => ({ id, reason: 'invalid' })) };
  }
  for (const item of items) {
    let reason: ContextSelection['excluded'][number]['reason'] | undefined;
    if (item.status !== 'active') reason = 'inactive';
    else if (item.expiresAt && (!Number.isFinite(Date.parse(item.expiresAt)) || Date.parse(item.expiresAt) <= now)) reason = 'expired';
    else if (!policy.allowedScopes.includes(item.scope)) reason = 'scope';
    else if (item.scope === 'project' && (!policy.projectResourceId || item.resourceId !== policy.projectResourceId)) reason = 'project';
    else if (policy.allowedTypes && !policy.allowedTypes.includes(item.type)) reason = 'type';
    else if (!Number.isFinite(item.confidence) || item.confidence < 0 || item.confidence > 1 ||
      !Number.isInteger(item.importance) || item.importance < 1 || item.importance > 5 ||
      !Number.isInteger(item.estimatedTokens) || item.estimatedTokens < 1 || !Number.isFinite(Date.parse(item.updatedAt))) reason = 'invalid';
    if (reason) excluded.push({ id: item.id, reason }); else eligible.push(item);
  }
  // Deterministic priority: importance, confidence, recency, then stable ID.
  eligible.sort((a, b) => b.importance - a.importance || b.confidence - a.confidence ||
    Date.parse(b.updatedAt) - Date.parse(a.updatedAt) || a.id.localeCompare(b.id));
  const selected: MemoryCandidate[] = [];
  let estimatedTokens = 0;
  for (const item of eligible) {
    if (selected.length >= policy.maxItems || estimatedTokens + item.estimatedTokens > policy.maxTokens) {
      excluded.push({ id: item.id, reason: 'budget' });
      continue;
    }
    selected.push(item);
    estimatedTokens += item.estimatedTokens;
  }
  return { selected, estimatedTokens, excluded };
}
