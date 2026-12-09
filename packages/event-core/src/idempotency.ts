/** Stable key for a consumer's handling of one event. Persist with a unique constraint. */
export function consumerIdempotencyKey(consumer: string, eventId: string): string {
  if (!consumer.trim() || !eventId.trim()) throw new Error('consumer and eventId are required');
  return `${consumer}:${eventId}`;
}

/** Exponential backoff with bounded jitter supplied by caller for deterministic tests. */
export function retryDelayMs(attempt: number, jitter = 0): number {
  if (!Number.isInteger(attempt) || attempt < 1) throw new Error('attempt must be a positive integer');
  if (jitter < 0 || jitter > 1) throw new Error('jitter must be between 0 and 1');
  const base = Math.min(15 * 60_000, 1_000 * 2 ** Math.min(attempt - 1, 10));
  return Math.round(base * (0.8 + 0.4 * jitter));
}
