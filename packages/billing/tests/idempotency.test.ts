import { describe, expect, it } from 'vitest';
import { assertIdempotencyKey, validateQuantity } from '../src/idempotency';

describe('billing idempotency', () => {
  it('accepts a sufficiently strong idempotency key', () => {
    expect(assertIdempotencyKey('req:2026-abc-123456')).toBe('req:2026-abc-123456');
  });
  it('rejects short or malformed keys', () => {
    expect(() => assertIdempotencyKey('short')).toThrow('INVALID_IDEMPOTENCY_KEY');
    expect(() => assertIdempotencyKey('bad key with spaces')).toThrow('INVALID_IDEMPOTENCY_KEY');
  });
  it('accepts positive finite usage quantities only', () => {
    expect(validateQuantity(0.5)).toBe(0.5);
    expect(() => validateQuantity(0)).toThrow('INVALID_USAGE_QUANTITY');
    expect(() => validateQuantity(Number.NaN)).toThrow('INVALID_USAGE_QUANTITY');
  });
});
