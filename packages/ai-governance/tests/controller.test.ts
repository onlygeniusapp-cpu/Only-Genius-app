import { describe, expect, it } from 'vitest';
import {
  authorizeAndReserveSpend,
  settleReservedSpend,
} from '../src/controller';
import type {
  AtomicReservationInput,
  ReservationResult,
  SpendAuthorization,
  SpendAuthorizationStore,
  SpendReservation,
} from '../src/contracts';

const now = new Date('2026-12-09T18:00:00.000Z');

const authorization: SpendAuthorization = {
  id: 'auth-1',
  userId: 'user-1',
  provider: 'openai',
  enabled: true,
  approvedBy: 'admin-1',
  approvedAt: '2026-12-09T17:00:00.000Z',
  validFrom: '2026-12-09T17:00:00.000Z',
  validUntil: '2026-12-10T17:00:00.000Z',
  periodStartsAt: '2026-12-09T00:00:00.000Z',
  periodEndsAt: '2026-12-10T00:00:00.000Z',
  maxPeriodSpendUsd: 1,
  maxPerRequestUsd: 0.2,
  allowedModels: ['gpt-test'],
};

function makeStore(overrides: {
  auth?: SpendAuthorization | null;
  reserve?: (input: AtomicReservationInput) => Promise<ReservationResult>;
  settle?: (input: { reservationId: string; actualCostUsd: number; outcome: 'succeeded' | 'failed'; settledAt: string }) => Promise<{ withinBudget: boolean }>;
} = {}): SpendAuthorizationStore {
  let reserved = 0;
  let spent = 0;
  const seen = new Map<string, SpendReservation>();
  return {
    getAuthorization: async () => overrides.auth === undefined ? authorization : overrides.auth,
    reserveAtomically: async (input) => {
      if (overrides.reserve) return overrides.reserve(input);
      if (seen.has(input.requestId)) {
        return { ok: true, reservation: seen.get(input.requestId)!, duplicate: true };
      }
      if (spent + reserved + input.reserveUsd > input.maxPeriodSpendUsd) {
        return { ok: false, reason: 'budget_exhausted' };
      }
      const reservation: SpendReservation = {
        id: `reservation-${seen.size + 1}`,
        authorizationId: input.authorizationId,
        userId: input.userId,
        requestId: input.requestId,
        provider: input.provider,
        model: input.model,
        reservedUsd: input.reserveUsd,
        createdAt: input.now,
        expiresAt: '2026-12-09T18:15:00.000Z',
      };
      reserved += input.reserveUsd;
      seen.set(input.requestId, reservation);
      return { ok: true, reservation, duplicate: false };
    },
    settleAtomically: async (input) => {
      if (overrides.settle) return overrides.settle(input);
      const reservation = [...seen.values()].find((item) => item.id === input.reservationId);
      if (!reservation) throw new Error('RESERVATION_NOT_FOUND');
      reserved -= reservation.reservedUsd;
      spent += input.actualCostUsd;
      return { withinBudget: spent <= authorization.maxPeriodSpendUsd };
    },
  };
}

const request = {
  userId: 'user-1',
  requestId: 'req-1',
  provider: 'openai' as const,
  model: 'gpt-test',
  estimatedCostUsd: 0.01,
  now,
};

describe('CORE-052 spend governance', () => {
  it('blocks OpenAI when no authorization exists', async () => {
    const result = await authorizeAndReserveSpend(request, makeStore({ auth: null }));
    expect(result).toEqual({ ok: false, reason: 'authorization_missing' });
  });

  it('blocks disabled or unapproved authorizations', async () => {
    const disabled = await authorizeAndReserveSpend(request, makeStore({
      auth: { ...authorization, enabled: false },
    }));
    const unapproved = await authorizeAndReserveSpend(request, makeStore({
      auth: { ...authorization, approvedBy: null },
    }));
    expect(disabled).toEqual({ ok: false, reason: 'authorization_disabled' });
    expect(unapproved).toEqual({ ok: false, reason: 'authorization_unapproved' });
  });

  it('blocks expired authorizations and models outside the allowlist', async () => {
    const expired = await authorizeAndReserveSpend(request, makeStore({
      auth: { ...authorization, validUntil: '2026-12-09T17:59:59.000Z' },
    }));
    const model = await authorizeAndReserveSpend({ ...request, model: 'unapproved-model' }, makeStore());
    expect(expired).toEqual({ ok: false, reason: 'authorization_expired' });
    expect(model).toEqual({ ok: false, reason: 'model_not_allowed' });
  });

  it('blocks the initial zero-budget configuration', async () => {
    const result = await authorizeAndReserveSpend(request, makeStore({
      auth: { ...authorization, maxPeriodSpendUsd: 0 },
    }));
    expect(result).toEqual({ ok: false, reason: 'budget_not_configured' });
  });

  it('reserves the full per-request ceiling before execution', async () => {
    let received: AtomicReservationInput | undefined;
    const result = await authorizeAndReserveSpend(request, makeStore({
      reserve: async (input) => {
        received = input;
        return {
          ok: true,
          duplicate: false,
          reservation: {
            id: 'reservation-1', authorizationId: input.authorizationId,
            userId: input.userId, requestId: input.requestId, provider: input.provider,
            model: input.model, reservedUsd: input.reserveUsd,
            createdAt: input.now, expiresAt: '2026-12-09T18:15:00.000Z',
          },
        };
      },
    }));
    expect(result.ok).toBe(true);
    expect(received?.reserveUsd).toBe(0.2);
  });

  it('does not execute a duplicate request twice', async () => {
    const store = makeStore();
    const first = await authorizeAndReserveSpend(request, store);
    const second = await authorizeAndReserveSpend(request, store);
    expect(first.ok).toBe(true);
    expect(second.ok).toBe(true);
    if (second.ok) expect(second.duplicate).toBe(true);
  });

  it('settles actual usage and releases reservations on failed calls', async () => {
    let settled: { actualCostUsd: number; outcome: 'succeeded' | 'failed' } | undefined;
    const store = makeStore({
      settle: async (input) => {
        settled = input;
        return { withinBudget: true };
      },
    });
    await settleReservedSpend({
      reservationId: 'reservation-1', actualCostUsd: 0.012,
      outcome: 'succeeded', now,
    }, store);
    expect(settled).toMatchObject({ actualCostUsd: 0.012, outcome: 'succeeded' });

    await settleReservedSpend({
      reservationId: 'reservation-2', actualCostUsd: 0,
      outcome: 'failed', now,
    }, store);
    expect(settled).toMatchObject({ actualCostUsd: 0, outcome: 'failed' });
  });

  it('rejects invalid or inconsistent settlements', async () => {
    const store = makeStore();
    await expect(settleReservedSpend({
      reservationId: 'reservation-1', actualCostUsd: -1, outcome: 'succeeded',
    }, store)).rejects.toThrow('INVALID_SPEND_SETTLEMENT');
    await expect(settleReservedSpend({
      reservationId: 'reservation-1', actualCostUsd: 0.01, outcome: 'failed',
    }, store)).rejects.toThrow('FAILED_REQUEST_MUST_RELEASE_SPEND');
  });
});
