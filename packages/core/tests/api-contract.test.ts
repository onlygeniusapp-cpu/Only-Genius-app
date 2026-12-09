import { describe, expect, it } from 'vitest';
import { z } from 'zod';
import { withApi } from '../src/api/with-api';

const deps = {
  authenticate: async () => ({ userId: 'user-1', accountStatus: 'active' as const }),
  consumeRateLimit: async () => true,
  audit: async () => undefined,
};

describe('withApi contract', () => {
  it('returns a request-correlated success envelope', async () => {
    const handler = withApi({
      route: '/api/v1/example', schema: z.object({ value: z.string() }), deps,
      rateLimit: { limit: 10, windowSeconds: 60 }, action: 'example.create',
      handler: async ({ value }) => ({ echoed: value }),
    });
    const response = await handler(new Request('https://onlygenius.test/api/v1/example', {
      method: 'POST', headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ value: 'ok' }),
    }));
    const body = await response.json();
    expect(response.status).toBe(200);
    expect(body.ok).toBe(true);
    expect(body.data.echoed).toBe('ok');
    expect(body.requestId).toBeTruthy();
  });

  it('rejects invalid input with a stable validation code', async () => {
    const handler = withApi({
      route: '/api/v1/example', schema: z.object({ value: z.string() }), deps,
      rateLimit: { limit: 10, windowSeconds: 60 }, action: 'example.create',
      handler: async () => ({ ok: true }),
    });
    const response = await handler(new Request('https://onlygenius.test/api/v1/example', {
      method: 'POST', headers: { 'content-type': 'application/json' }, body: '{"value":3}',
    }));
    expect(response.status).toBe(400);
    expect((await response.json()).error.code).toBe('VALIDATION_ERROR');
  });
});
