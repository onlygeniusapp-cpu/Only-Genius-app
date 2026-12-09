/** Stable key helper. The server must persist/enforce uniqueness in PostgreSQL. */
export function assertIdempotencyKey(value: string): string {
  const key = value.trim();
  if (key.length < 16 || key.length > 200) throw new Error('INVALID_IDEMPOTENCY_KEY');
  if (!/^[A-Za-z0-9._:-]+$/.test(key)) throw new Error('INVALID_IDEMPOTENCY_KEY');
  return key;
}

/** Reject untrusted negative, non-finite or zero quantities before DB reservation. */
export function validateQuantity(quantity: number): number {
  if (!Number.isFinite(quantity) || quantity <= 0) throw new Error('INVALID_USAGE_QUANTITY');
  return quantity;
}
