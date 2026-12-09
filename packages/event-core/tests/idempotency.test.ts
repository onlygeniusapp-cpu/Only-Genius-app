import { describe, expect, it } from 'vitest';
import { consumerIdempotencyKey, retryDelayMs } from '../src/idempotency';

describe('event delivery safety', () => {
  it('scopes idempotency to consumer and event', () => {
    expect(consumerIdempotencyKey('email', 'evt-1')).toBe('email:evt-1');
    expect(consumerIdempotencyKey('push', 'evt-1')).not.toBe(consumerIdempotencyKey('email', 'evt-1'));
  });
  it('rejects empty identifiers', () => expect(() => consumerIdempotencyKey('', 'evt')).toThrow());
  it('bounds retry delay and grows with attempts', () => {
    expect(retryDelayMs(2, 0.5)).toBeGreaterThan(retryDelayMs(1, 0.5));
    expect(retryDelayMs(50, 0.5)).toBeLessThanOrEqual(15 * 60_000);
  });
});
