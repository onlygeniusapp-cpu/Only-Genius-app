export type OutboxStatus = 'pending' | 'publishing' | 'published' | 'failed' | 'dead_letter';
export interface OutboxRecord { id: string; eventId: string; status: OutboxStatus; attempts: number; maxAttempts: number; availableAt: string; leaseUntil?: string; publishedAt?: string; lastErrorCode?: string }
export type OutboxAction = { ok: true; record: OutboxRecord } | { ok: false; reason: 'invalid_transition' | 'lease_active' | 'attempt_limit' | 'not_due' };

export function claimOutbox(record: OutboxRecord, now: string, leaseMs: number): OutboxAction {
  const timestamp = Date.parse(now);
  if (!Number.isFinite(timestamp) || !Number.isFinite(leaseMs) || leaseMs < 1) throw new Error('invalid_claim_time_or_lease');
  if (record.status !== 'pending' && record.status !== 'failed' && !(record.status === 'publishing' && record.leaseUntil && Date.parse(record.leaseUntil) <= timestamp)) return { ok: false, reason: record.status === 'publishing' ? 'lease_active' : 'invalid_transition' };
  if (Date.parse(record.availableAt) > timestamp) return { ok: false, reason: 'not_due' };
  if (record.attempts >= record.maxAttempts) return { ok: false, reason: 'attempt_limit' };
  return { ok: true, record: { ...record, status: 'publishing', attempts: record.attempts + 1, leaseUntil: new Date(timestamp + leaseMs).toISOString() } };
}

export function markOutboxPublished(record: OutboxRecord, now: string): OutboxAction {
  if (record.status !== 'publishing') return { ok: false, reason: 'invalid_transition' };
  if (!Number.isFinite(Date.parse(now))) throw new Error('invalid_publish_time');
  return { ok: true, record: { ...record, status: 'published', publishedAt: now, leaseUntil: undefined, lastErrorCode: undefined } };
}

export function markOutboxFailed(record: OutboxRecord, errorCode: string, nextAvailableAt: string): OutboxAction {
  if (record.status !== 'publishing') return { ok: false, reason: 'invalid_transition' };
  if (!errorCode.trim() || !Number.isFinite(Date.parse(nextAvailableAt))) throw new Error('invalid_failure_metadata');
  const exhausted = record.attempts >= record.maxAttempts;
  return { ok: true, record: { ...record, status: exhausted ? 'dead_letter' : 'failed', availableAt: nextAvailableAt, leaseUntil: undefined, lastErrorCode: errorCode } };
}
