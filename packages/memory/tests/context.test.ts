import { describe, expect, it } from 'vitest';
import { selectMemoryContext } from '../src/context';
import { deletionTransitionAllowed, mayCompleteDeletion, retentionExpiry } from '../src/lifecycle';
import { validateMemoryProvenance } from '../src/provenance';

const base = { type: 'preference' as const, scope: 'personal' as const, confidence: 0.9, importance: 4,
  updatedAt: '2026-12-01T00:00:00.000Z', status: 'active' as const, estimatedTokens: 20 };

describe('memory context selection', () => {
  it('filters expired and unauthorized project context and respects token budget', () => {
    const result = selectMemoryContext([
      { ...base, id: 'a' },
      { ...base, id: 'expired', expiresAt: '2026-12-01T00:00:00.000Z' },
      { ...base, id: 'project', scope: 'project', resourceId: 'p1' },
      { ...base, id: 'b', estimatedTokens: 50 },
    ], { now: '2026-12-05T00:00:00.000Z', maxItems: 5, maxTokens: 30, allowedScopes: ['personal'] });
    expect(result.selected.map((x) => x.id)).toEqual(['a']);
    expect(result.excluded.map((x) => x.reason)).toContain('expired');
    expect(result.excluded.map((x) => x.reason)).toContain('scope');
    expect(result.excluded.map((x) => x.reason)).toContain('budget');
  });
});

describe('memory lifecycle', () => {
  it('allows only valid deletion transitions and owner completion', () => {
    expect(deletionTransitionAllowed('requested', 'processing')).toBe(true);
    expect(deletionTransitionAllowed('completed', 'processing')).toBe(false);
    expect(mayCompleteDeletion({ id: 'd', ownerUserId: 'u1', requestedAt: '2026-12-01', status: 'processing', itemIds: ['m1'] }, 'u1')).toBe(true);
    expect(mayCompleteDeletion({ id: 'd', ownerUserId: 'u1', requestedAt: '2026-12-01', status: 'processing', itemIds: ['m1'] }, 'u2')).toBe(false);
    expect(retentionExpiry('2026-12-01T00:00:00.000Z', 30)).toBe('2026-12-31T00:00:00.000Z');
  });
  it('validates provenance and consent reference', () => {
    expect(validateMemoryProvenance({ source: 'learning_event', capturedAt: '2026-12-01', consentReference: 'c1', scope: 'learning', type: 'learning', confidence: 0.8 })).toBe(true);
    expect(validateMemoryProvenance({ source: 'learning_event', capturedAt: '2026-12-01', consentReference: '', scope: 'personal', type: 'learning', confidence: 0.8 })).toBe(false);
  });
});
