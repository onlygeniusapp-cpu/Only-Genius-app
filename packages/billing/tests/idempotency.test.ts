import { strict as assert } from 'node:assert';
import { test } from 'node:test';
import { assertIdempotencyKey, validateQuantity } from '../src/idempotency';

test('accepts a sufficiently strong idempotency key', () => {
  assert.equal(assertIdempotencyKey('req:2026-abc-123456'), 'req:2026-abc-123456');
});
test('rejects short or malformed keys', () => {
  assert.throws(() => assertIdempotencyKey('short'), /INVALID_IDEMPOTENCY_KEY/);
  assert.throws(() => assertIdempotencyKey('bad key with spaces'), /INVALID_IDEMPOTENCY_KEY/);
});
test('accepts positive finite usage quantities only', () => {
  assert.equal(validateQuantity(0.5), 0.5);
  assert.throws(() => validateQuantity(0), /INVALID_USAGE_QUANTITY/);
  assert.throws(() => validateQuantity(Number.NaN), /INVALID_USAGE_QUANTITY/);
});
