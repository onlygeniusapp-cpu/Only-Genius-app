export type EventEnvelope<T = unknown> = {
  eventId: string;
  eventType: string;
  schemaVersion: number;
  occurredAt: string;
  aggregate: { type: string; id: string };
  actorUserId?: string;
  correlationId: string;
  causationId?: string;
  idempotencyKey: string;
  payload: T;
};

export type NotificationChannel = 'in_app' | 'push' | 'email';
export type NotificationPriority = 1 | 2 | 3 | 4 | 5;
export type NotificationDraft = {
  userId: string;
  category: string;
  type: string;
  title: string;
  body: string;
  resource?: { type: string; id: string };
  actionPath?: string;
  priority: NotificationPriority;
  expiresAt?: string;
};

export type DeliveryResult =
  | { status: 'sent' | 'delivered'; providerMessageId?: string }
  | { status: 'failed'; retryable: boolean; errorCode: string }
  | { status: 'suppressed'; reason: 'preference' | 'quiet_hours' | 'invalid_destination' };

export interface EventHandler<T = unknown> {
  eventType: string;
  schemaVersion: number;
  handle(event: EventEnvelope<T>): Promise<void>;
}
