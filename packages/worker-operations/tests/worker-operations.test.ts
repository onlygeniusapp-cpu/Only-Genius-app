import { describe, expect, it, vi } from 'vitest';
import { claimLease, validateLeaseOwner, renewLease, assessWorkerHealth, isWorkerEligible, EventDispatcher } from '../src';
import type { EventEnvelope, EventHandler } from '../../event-core/src/contracts';
import type { WorkerRegistration } from '../src/contracts';

const worker: WorkerRegistration = { workerId: 'worker-a', instanceId: 'instance-a', capabilities: ['event_dispatch'], status: 'healthy', maxConcurrency: 2, activeLeases: 0, lastHeartbeatAt: '2026-12-06T12:00:00.000Z' };
const policy = { heartbeatIntervalMs: 10_000, unhealthyAfterMs: 30_000, leaseDurationMs: 15_000, maxClockSkewMs: 2_000 };

describe('worker operations', () => {
  it('claims a lease with an increasing fencing generation', () => {
    const result = claimLease({ resourceId: 'event-1', generation: 4 }, worker, 'event_dispatch', '2026-12-06T12:00:00.000Z', policy);
    expect(result.ok && result.lease.generation).toBe(5);
  });
  it('rejects a stale worker generation', () => {
    const result = validateLeaseOwner({ resourceId: 'event-1', generation: 8, workerId: 'worker-b', leaseUntil: '2026-12-06T12:01:00.000Z' }, { resourceId: 'event-1', generation: 7, workerId: 'worker-a', leaseUntil: '2026-12-06T12:01:00.000Z' }, '2026-12-06T12:00:30.000Z');
    expect(result).toEqual({ ok: false, reason: 'stale_generation' });
  });
  it('renews only a current lease', () => {
    const current = { resourceId: 'event-1', generation: 1, workerId: 'worker-a', leaseUntil: '2026-12-06T12:00:15.000Z' };
    const token = { resourceId: 'event-1', generation: 1, workerId: 'worker-a', leaseUntil: current.leaseUntil };
    expect(renewLease(current, token, '2026-12-06T12:00:05.000Z', 20_000).ok).toBe(true);
  });
  it('marks missed heartbeats unhealthy but preserves draining state', () => {
    expect(assessWorkerHealth(worker, '2026-12-06T12:01:00.000Z', 30_000).status).toBe('unhealthy');
    expect(assessWorkerHealth({ ...worker, status: 'draining' }, '2026-12-06T12:01:00.000Z', 30_000).status).toBe('draining');
  });
  it('does not schedule a worker without capability or capacity', () => {
    expect(isWorkerEligible({ ...worker, activeLeases: 2 }, 'event_dispatch')).toBe(false);
    expect(isWorkerEligible(worker, 'maintenance')).toBe(false);
  });
  it('dispatches through registered handlers and acknowledges with the lease token', async () => {
    const event: EventEnvelope = { eventId: 'evt-1', eventType: 'demo.created', schemaVersion: 1, occurredAt: '2026-12-06T12:00:00.000Z', aggregate: { type: 'demo', id: '1' }, correlationId: 'corr-1', idempotencyKey: 'demo:1', payload: {} };
    const lease = { resourceId: 'evt-1', workerId: 'worker-a', generation: 1, leaseUntil: '2026-12-06T12:00:15.000Z' };
    const repository = { claimNext: vi.fn().mockResolvedValue({ event, lease, attempt: 1 }), acknowledge: vi.fn().mockResolvedValue(true), retry: vi.fn() };
    const handler: EventHandler = { eventType: event.eventType, schemaVersion: 1, handle: vi.fn().mockResolvedValue(undefined) };
    const dispatcher = new EventDispatcher(repository, worker, new Map([['demo.created@1', handler]]), 15_000, () => 1000);
    expect(await dispatcher.dispatchOne()).toEqual({ status: 'processed', eventId: 'evt-1' });
    expect(repository.acknowledge).toHaveBeenCalledWith('evt-1', lease);
  });
});
