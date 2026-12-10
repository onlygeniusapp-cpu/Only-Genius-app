import 'server-only';

import { createSupabaseAdminClient } from '../supabase/admin';
import type {
  AtomicReservationInput,
  ReservationResult,
  SpendAuthorization,
  SpendAuthorizationStore,
} from '../../../../packages/ai-governance/src/contracts';

/**
 * Trusted server-side adapter. The service-role key must never reach a client.
 * The database RPC revalidates authorization and performs reservation under a
 * transaction/advisory lock; this adapter is not a substitute for that boundary.
 */
export class SupabaseSpendAuthorizationStore implements SpendAuthorizationStore {
  private readonly client = createSupabaseAdminClient();

  async getAuthorization(userId: string, provider: string): Promise<SpendAuthorization | null> {
    const { data, error } = await this.client.rpc('get_ai_provider_authorization', {
      p_user_id: userId,
      p_provider_key: provider,
    });

    if (error) throw new Error(`SPEND_AUTH_LOOKUP_FAILED:${error.code}`);
    const row = Array.isArray(data) ? data[0] : data;
    if (!row) return null;

    return {
      id: row.id,
      userId: row.user_id,
      provider: row.provider_key,
      enabled: row.enabled,
      approvedBy: row.approved_by,
      approvedAt: row.approved_at,
      validFrom: row.valid_from,
      validUntil: row.valid_until,
      periodStartsAt: row.period_starts_at,
      periodEndsAt: row.period_ends_at,
      maxPeriodSpendUsd: Number(row.max_period_spend_usd),
      maxPerRequestUsd: Number(row.max_per_request_usd),
      allowedModels: Array.isArray(row.allowed_models) ? row.allowed_models : [],
    };
  }

  async reserveAtomically(input: AtomicReservationInput): Promise<ReservationResult> {
    const { data, error } = await this.client.rpc(
      'reserve_ai_provider_spend',
      {
        p_authorization_id: input.authorizationId,
        p_user_id: input.userId,
        p_request_id: input.requestId,
        p_idempotency_key: input.requestId,
        p_provider_key: input.provider,
        p_model_key: input.model,
      },
    );

    if (error) {
      const message = error.message ?? '';
      if (message.includes('BUDGET_EXHAUSTED')) return { ok: false, reason: 'budget_exhausted' };
      if (message.includes('IDEMPOTENCY_KEY_REUSED')) return { ok: false, reason: 'duplicate_request' };
      if (message.includes('AUTHORIZATION_') || message.includes('MODEL_NOT_ALLOWED')) {
        return { ok: false, reason: 'authorization_revoked' };
      }
      return { ok: false, reason: 'storage_unavailable' };
    }

    const row = Array.isArray(data) ? data[0] : data;
    if (!row?.reservation_id) return { ok: false, reason: 'storage_unavailable' };

    return {
      ok: true,
      duplicate: Boolean(row.duplicate),
      reservation: {
        id: row.reservation_id,
        authorizationId: input.authorizationId,
        userId: input.userId,
        requestId: input.requestId,
        provider: input.provider,
        model: input.model,
        reservedUsd: Number(row.reserved_usd),
        createdAt: row.created_at,
        expiresAt: row.expires_at,
      },
    };
  }

  async settleAtomically(input: {
    reservationId: string;
    actualCostUsd: number;
    outcome: 'succeeded' | 'failed';
    settledAt: string;
  }): Promise<{ withinBudget: boolean }> {
    const { data, error } = await this.client.rpc(
      'settle_ai_provider_spend',
      {
        p_reservation_id: input.reservationId,
        p_actual_cost_usd: input.actualCostUsd,
        p_outcome: input.outcome,
      },
    );
    if (error) throw new Error(`SPEND_SETTLEMENT_FAILED:${error.message}`);
    return { withinBudget: data === true };
  }
}
