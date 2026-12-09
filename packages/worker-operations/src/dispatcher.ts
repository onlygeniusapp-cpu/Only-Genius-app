import type { EventEnvelope, EventHandler } from '../../event-core/src/contracts';
import type { LeaseToken, WorkerRegistration } from './contracts';
import { isWorkerEligible } from './registry';

export interface ClaimedEvent { event: EventEnvelope; lease: LeaseToken; attempt: number }
export interface EventLeaseRepository {
  claimNext(workerId: string, leaseMs: number): Promise<ClaimedEvent | null>;
  acknowledge(eventId: string, token: LeaseToken): Promise<boolean>;
  retry(eventId: string, token: LeaseToken, errorCode: string, delayMs: number): Promise<'retry_scheduled' | 'dead_lettered' | 'stale'>;
}
export interface DispatchOutcome { status: 'idle' | 'processed' | 'stale' | 'retry_scheduled' | 'dead_lettered'; eventId?: string }

/** Adapter-driven dispatcher. It never executes arbitrary tools or payload instructions. */
export class EventDispatcher {
  constructor(
    private readonly repository: EventLeaseRepository,
    private readonly worker: WorkerRegistration,
    private readonly handlers: ReadonlyMap<string, EventHandler>,
    private readonly leaseMs: number,
    private readonly retryDelay: (attempt: number) => number,
  ) {
    if (!Number.isFinite(leaseMs) || leaseMs < 1) throw new Error('invalid_dispatch_lease');
  }

  async dispatchOne(): Promise<DispatchOutcome> {
    if (!isWorkerEligible(this.worker, 'event_dispatch')) return { status: 'idle' };
    const claimed = await this.repository.claimNext(this.worker.workerId, this.leaseMs);
    if (!claimed) return { status: 'idle' };
    const key = `${claimed.event.eventType}@${claimed.event.schemaVersion}`;
    const handler = this.handlers.get(key);
    if (!handler) {
      const result = await this.repository.retry(claimed.event.eventId, claimed.lease, 'handler_not_registered', this.retryDelay(claimed.attempt));
      return { status: result, eventId: claimed.event.eventId };
    }
    try {
      await handler.handle(claimed.event);
      const acknowledged = await this.repository.acknowledge(claimed.event.eventId, claimed.lease);
      return { status: acknowledged ? 'processed' : 'stale', eventId: claimed.event.eventId };
    } catch {
      const rescheduled = await this.repository.retry(claimed.event.eventId, claimed.lease, 'handler_failed', this.retryDelay(claimed.attempt));
      return { status: rescheduled, eventId: claimed.event.eventId };
    }
  }
}
