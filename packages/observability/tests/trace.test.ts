import { describe, expect, it } from 'vitest';
import { finalizeTrace } from '../src/trace';

describe('finalizeTrace', () => {
  it('calculates duration and final status', () => {
    const result = finalizeTrace({ correlationId: 'c', moduleKey: 'ai', operationKey: 'chat', status: 'started', startedAt: '2026-01-01T00:00:00.000Z', environment: 'test' as never }, '2026-01-01T00:00:01.250Z', 'succeeded');
    expect(result.durationMs).toBe(1250);
    expect(result.status).toBe('succeeded');
  });
  it('rejects invalid time ranges', () => {
    expect(() => finalizeTrace({ correlationId: 'c', moduleKey: 'ai', operationKey: 'chat', status: 'started', startedAt: '2026-01-02T00:00:00Z', environment: 'development' }, '2026-01-01T00:00:00Z', 'failed')).toThrow('INVALID_TRACE_TIME_RANGE');
  });
});
