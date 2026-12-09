import { describe, expect, it } from 'vitest';
import { claimOutbox, markOutboxFailed, markOutboxPublished } from '../src/outbox';
import type { OutboxRecord } from '../src/outbox';

const record: OutboxRecord = { id: 'out-1', eventId: 'evt-1', status: 'pending', attempts: 0, maxAttempts: 2, availableAt: '2026-12-06T00:00:00.000Z' };

describe('durable outbox state model', () => {
  it('claims due records with a lease and increments attempt', () => {
    const result = claimOutbox(record, '2026-12-06T00:01:00.000Z', 30_000);
    expect(result.ok).toBe(true);
    if (result.ok) { expect(result.record.status).toBe('publishing'); expect(result.record.attempts).toBe(1); expect(result.record.leaseUntil).toBe('2026-12-06T00:01:30.000Z'); }
  });
  it('does not allow a second claim while the lease is active', () => {
    const claimed = claimOutbox(record, '2026-12-06T00:01:00.000Z', 30_000);
    if (!claimed.ok) throw new Error('fixture claim failed');
    expect(claimOutbox(claimed.record, '2026-12-06T00:01:10.000Z', 30_000)).toEqual({ ok: false, reason: 'lease_active' });
  });
  it('moves exhausted deliveries to dead letter', () => {
    const exhausted = { ...record, status: 'publishing' as const, attempts: 2, leaseUntil: '2026-12-06T00:01:00.000Z' };
    expect(markOutboxFailed(exhausted, 'provider_unavailable', '2026-12-06T00:02:00.000Z')).toMatchObject({ ok: true, record: { status: 'dead_letter' } });
  });
  it('marks a publishing record as published and rejects invalid transitions', () => {
    const claimed = claimOutbox(record, '2026-12-06T00:01:00.000Z', 30_000);
    if (!claimed.ok) throw new Error('fixture claim failed');
    expect(markOutboxPublished(claimed.record, '2026-12-06T00:01:05.000Z')).toMatchObject({ ok: true, record: { status: 'published' } });
    expect(markOutboxPublished(record, '2026-12-06T00:01:05.000Z')).toEqual({ ok: false, reason: 'invalid_transition' });
  });
});
