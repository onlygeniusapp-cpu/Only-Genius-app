export type GovernedProvider = 'openai' | (string & {});

export interface SpendAuthorization {
  id: string;
  userId: string;
  provider: GovernedProvider;
  enabled: boolean;
  approvedBy: string | null;
  approvedAt: string | null;
  validFrom: string;
  validUntil: string;
  periodStartsAt: string;
  periodEndsAt: string;
  maxPeriodSpendUsd: number;
  maxPerRequestUsd: number;
  allowedModels: readonly string[];
}

export interface SpendReservation {
  id: string;
  authorizationId: string;
  userId: string;
  requestId: string;
  provider: GovernedProvider;
  model: string;
  reservedUsd: number;
  createdAt: string;
  expiresAt: string;
}

export type ReservationFailure =
  | 'authorization_revoked'
  | 'budget_exhausted'
  | 'duplicate_request'
  | 'storage_unavailable';

export type ReservationResult =
  | { ok: true; reservation: SpendReservation; duplicate: boolean }
  | { ok: false; reason: ReservationFailure };

export interface AtomicReservationInput {
  authorizationId: string;
  userId: string;
  requestId: string;
  provider: GovernedProvider;
  model: string;
  periodStartsAt: string;
  periodEndsAt: string;
  reserveUsd: number;
  maxPeriodSpendUsd: number;
  maxPerRequestUsd: number;
  now: string;
}

/**
 * Persistence contract. reserveAtomically MUST be implemented as one database
 * transaction/RPC that re-checks authorization and sums settled + reserved
 * spend before inserting. A read-then-write implementation is not safe.
 */
export interface SpendAuthorizationStore {
  getAuthorization(
    userId: string,
    provider: GovernedProvider,
  ): Promise<SpendAuthorization | null>;

  reserveAtomically(input: AtomicReservationInput): Promise<ReservationResult>;

  settleAtomically(input: {
    reservationId: string;
    actualCostUsd: number;
    outcome: 'succeeded' | 'failed';
    settledAt: string;
  }): Promise<{ withinBudget: boolean }>;
}

export interface SpendRequest {
  userId: string;
  requestId: string;
  provider: GovernedProvider;
  model: string;
  estimatedCostUsd: number;
  now?: Date;
}

export type SpendAuthorizationFailure =
  | 'invalid_request'
  | 'authorization_missing'
  | 'authorization_disabled'
  | 'authorization_unapproved'
  | 'authorization_not_yet_valid'
  | 'authorization_expired'
  | 'authorization_period_inactive'
  | 'model_not_allowed'
  | 'budget_not_configured'
  | 'request_limit_exceeded'
  | ReservationFailure;

export type SpendAuthorizationResult =
  | { ok: true; reservation: SpendReservation; duplicate: boolean }
  | { ok: false; reason: SpendAuthorizationFailure };
