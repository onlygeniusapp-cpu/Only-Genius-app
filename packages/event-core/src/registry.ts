import type { EventEnvelope, EventHandler } from './contracts';

export type EventSchema<T = unknown> = {
  eventType: string;
  schemaVersion: number;
  validate(payload: unknown): payload is T;
};

export class EventRegistry {
  private readonly schemas = new Map<string, EventSchema>();
  private readonly handlers = new Map<string, EventHandler[]>();

  registerSchema<T>(schema: EventSchema<T>): void {
    const key = this.key(schema.eventType, schema.schemaVersion);
    if (this.schemas.has(key)) throw new Error(`duplicate_event_schema:${key}`);
    this.schemas.set(key, schema);
  }

  registerHandler(handler: EventHandler): void {
    const key = this.key(handler.eventType, handler.schemaVersion);
    if (!this.schemas.has(key)) throw new Error(`event_schema_not_registered:${key}`);
    const entries = this.handlers.get(key) ?? [];
    if (entries.some((entry) => entry === handler)) throw new Error(`duplicate_event_handler:${key}`);
    this.handlers.set(key, [...entries, handler]);
  }

  validate(envelope: EventEnvelope): boolean {
    const schema = this.schemas.get(this.key(envelope.eventType, envelope.schemaVersion));
    return Boolean(schema && schema.validate(envelope.payload));
  }

  getHandlers(eventType: string, schemaVersion: number): readonly EventHandler[] {
    return this.handlers.get(this.key(eventType, schemaVersion)) ?? [];
  }

  private key(eventType: string, version: number): string {
    if (!eventType.trim() || !Number.isInteger(version) || version < 1) throw new Error('invalid_event_schema_key');
    return `${eventType}@${version}`;
  }
}
