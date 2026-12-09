import type { LeaseDecision, LeaseToken, WorkerHealthPolicy, WorkerRegistration } from './contracts';
import { isWorkerEligible } from './registry';

export interface LeaseState { resourceId: string; generation: number; workerId?: string; leaseUntil?: string }

/** Pure decision helper. Production claims must be atomic in the database. */
export function claimLease(
  state: LeaseState,
  worker: WorkerRegistration,
  capability: Parameters<typeof isWorkerEligible>[1],
  now: string,
  policy: WorkerHealthPolicy,
): LeaseDecision {
  const timestamp = Date.parse(now);
  if (!Number.isFinite(timestamp) || !Number.isFinite(policy.leaseDurationMs) || policy.leaseDurationMs < 1) return { ok: false, reason: 'invalid_lease' };
  if (worker.status !== 'healthy') return { ok: false, reason: 'worker_unavailable' };
  if (!worker.capabilities.includes(capability)) return { ok: false, reason: 'capability_missing' };
  if (!isWorkerEligible(worker, capability)) return { ok: false, reason: 'capacity_exhausted' };
  if (state.leaseUntil && Date.parse(state.leaseUntil) > timestamp) return { ok: false, reason: 'lease_active' };
  const generation = state.generation + 1;
  if (!Number.isSafeInteger(generation) || generation < 1) return { ok: false, reason: 'stale_generation' };
  const lease: LeaseToken = { resourceId: state.resourceId, workerId: worker.workerId, generation, leaseUntil: new Date(timestamp + policy.leaseDurationMs).toISOString() };
  return { ok: true, lease };
}

/** A stale worker cannot renew or complete a resource after a newer claim. */
export function validateLeaseOwner(current: LeaseState, token: LeaseToken, now: string): LeaseDecision {
  const timestamp = Date.parse(now);
  if (!Number.isFinite(timestamp) || !Number.isFinite(Date.parse(token.leaseUntil))) return { ok: false, reason: 'invalid_lease' };
  if (current.resourceId !== token.resourceId || current.workerId !== token.workerId || current.generation !== token.generation) return { ok: false, reason: 'stale_generation' };
  if (Date.parse(token.leaseUntil) <= timestamp) return { ok: false, reason: 'invalid_lease' };
  return { ok: true, lease: token };
}

export function renewLease(current: LeaseState, token: LeaseToken, now: string, durationMs: number): LeaseDecision {
  const ownership = validateLeaseOwner(current, token, now);
  if (!ownership.ok) return ownership;
  if (!Number.isFinite(durationMs) || durationMs < 1) return { ok: false, reason: 'invalid_lease' };
  return { ok: true, lease: { ...token, leaseUntil: new Date(Date.parse(now) + durationMs).toISOString() } };
}

export function releaseLease(current: LeaseState, token: LeaseToken, now: string): LeaseDecision {
  const ownership = validateLeaseOwner(current, token, now);
  if (!ownership.ok) return ownership;
  return { ok: true, lease: { ...token, leaseUntil: now } };
}
