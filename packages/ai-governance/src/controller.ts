import type {
  SpendAuthorization,
  SpendAuthorizationResult,
  SpendAuthorizationStore,
  SpendRequest,
} from './contracts';

function finiteNonNegative(value: number): boolean {
  return Number.isFinite(value) && value >= 0;
}

function time(value: string): number {
  const parsed = Date.parse(value);
  return Number.isFinite(parsed) ? parsed : Number.NaN;
}

function validateAuthorization(
  authorization: SpendAuthorization,
  request: SpendRequest,
  now: Date,
): SpendAuthorizationResult | null {
  if (!authorization.enabled) return { ok: false, reason: 'authorization_disabled' };
  if (!authorization.approvedBy || !authorization.approvedAt) {
    return { ok: false, reason: 'authorization_unapproved' };
  }

  const current = now.getTime();
  const validFrom = time(authorization.validFrom);
  const validUntil = time(authorization.validUntil);
  const periodStart = time(authorization.periodStartsAt);
  const periodEnd = time(authorization.periodEndsAt);

  if (![validFrom, validUntil, periodStart, periodEnd].every(Number.isFinite) ||
      validUntil <= validFrom || periodEnd <= periodStart) {
    return { ok: false, reason: 'budget_not_configured' };
  }
  if (current < validFrom) return { ok: false, reason: 'authorization_not_yet_valid' };
  if (current >= validUntil) return { ok: false, reason: 'authorization_expired' };
  if (current < periodStart || current >= periodEnd) {
    return { ok: false, reason: 'authorization_period_inactive' };
  }
  if (!authorization.allowedModels.includes(request.model)) {
    return { ok: false, reason: 'model_not_allowed' };
  }
  if (!finiteNonNegative(authorization.maxPeriodSpendUsd) ||
      !finiteNonNegative(authorization.maxPerRequestUsd) ||
      authorization.maxPeriodSpendUsd <= 0 ||
      authorization.maxPerRequestUsd <= 0) {
    return { ok: false, reason: 'budget_not_configured' };
  }
  if (request.estimatedCostUsd > authorization.maxPerRequestUsd) {
    return { ok: false, reason: 'request_limit_exceeded' };
  }
  return null;
}

/**
 * Authorize a metered-provider call and reserve the full per-request ceiling.
 * The full ceiling is reserved (not merely the estimate) to prevent concurrent
 * calls from spending the same remaining budget.
 */
export async function authorizeAndReserveSpend(
  request: SpendRequest,
  store: SpendAuthorizationStore,
): Promise<SpendAuthorizationResult> {
  if (!request.userId.trim() || !request.requestId.trim() ||
      !request.provider.trim() || !request.model.trim() ||
      !finiteNonNegative(request.estimatedCostUsd)) {
    return { ok: false, reason: 'invalid_request' };
  }

  const now = request.now ?? new Date();
  if (!Number.isFinite(now.getTime())) return { ok: false, reason: 'invalid_request' };

  const authorization = await store.getAuthorization(request.userId, request.provider);
  if (!authorization) return { ok: false, reason: 'authorization_missing' };
  if (authorization.userId !== request.userId || authorization.provider !== request.provider) {
    return { ok: false, reason: 'authorization_missing' };
  }

  const invalid = validateAuthorization(authorization, request, now);
  if (invalid) return invalid;

  const result = await store.reserveAtomically({
    authorizationId: authorization.id,
    userId: request.userId,
    requestId: request.requestId,
    provider: request.provider,
    model: request.model,
    periodStartsAt: authorization.periodStartsAt,
    periodEndsAt: authorization.periodEndsAt,
    reserveUsd: authorization.maxPerRequestUsd,
    maxPeriodSpendUsd: authorization.maxPeriodSpendUsd,
    maxPerRequestUsd: authorization.maxPerRequestUsd,
    now: now.toISOString(),
  });

  if (!result.ok) return result;
  return { ok: true, reservation: result.reservation, duplicate: result.duplicate };
}

/**
 * Must be called after every provider attempt. Failed calls release the hold;
 * successful calls settle the actual provider-reported USD cost.
 */
export async function settleReservedSpend(
  input: {
    reservationId: string;
    actualCostUsd: number;
    outcome: 'succeeded' | 'failed';
    now?: Date;
  },
  store: SpendAuthorizationStore,
): Promise<{ withinBudget: boolean }> {
  if (!input.reservationId.trim() || !finiteNonNegative(input.actualCostUsd)) {
    throw new Error('INVALID_SPEND_SETTLEMENT');
  }
  if (input.outcome === 'failed' && input.actualCostUsd !== 0) {
    throw new Error('FAILED_REQUEST_MUST_RELEASE_SPEND');
  }
  const now = input.now ?? new Date();
  if (!Number.isFinite(now.getTime())) throw new Error('INVALID_SPEND_SETTLEMENT');
  return store.settleAtomically({
    reservationId: input.reservationId,
    actualCostUsd: input.actualCostUsd,
    outcome: input.outcome,
    settledAt: now.toISOString(),
  });
}
