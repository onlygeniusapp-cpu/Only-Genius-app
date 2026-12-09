export interface OutboxEvent<TPayload = Record<string, unknown>> {
  id: string;
  eventType: string;
  aggregateType: string;
  aggregateId: string;
  payload: TPayload;
  idempotencyKey: string;
  attempts: number;
}

export interface OutboxRepository {
  claimBatch(input: { batchSize: number; workerId: string }): Promise<OutboxEvent[]>;
  markPublished(input: { eventId: string; workerId: string }): Promise<void>;
  scheduleRetry(input: {
    eventId: string; workerId: string; availableAt: Date; safeErrorCode: string;
  }): Promise<void>;
  markDeadLetter(input: { eventId: string; workerId: string; safeErrorCode: string }): Promise<void>;
}

export interface EventConsumer<TPayload = Record<string, unknown>> {
  eventType: string;
  handle(event: OutboxEvent<TPayload>): Promise<void>;
  // Consumer must persist/dedupe idempotencyKey with its own side effect.
}
