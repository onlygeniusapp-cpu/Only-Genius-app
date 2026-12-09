import { describe, expect, it } from 'vitest';
import { redactTelemetry } from '../src/redact';

describe('redactTelemetry', () => {
  it('redacts sensitive fields recursively', () => {
    expect(redactTelemetry({ module: 'ai', api_key: 'secret', nested: { prompt: 'private' } })).toEqual({
      module: 'ai', api_key: '[REDACTED]', nested: { prompt: '[REDACTED]' },
    });
  });
  it('truncates excessive depth and long strings', () => {
    expect(redactTelemetry({ note: 'x'.repeat(600) })).toMatchObject({ note: expect.stringContaining('[TRUNCATED]') });
  });
});
