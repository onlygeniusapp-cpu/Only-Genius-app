export type UsageUnit = 'input_token' | 'output_token' | 'audio_second' | 'image' | 'document_page' | 'compute_second';
export type ReservationStatus = 'reserved' | 'committed' | 'released' | 'expired';

export interface UsageQuote {
  userId: string;
  moduleKey: string;
  operationKey: string;
  quantity: number;
  unit: UsageUnit;
  idempotencyKey: string;
  expiresAt: string;
}

export interface ProviderUsage {
  provider: string;
  model: string;
  inputTokens?: number;
  outputTokens?: number;
  audioSeconds?: number;
  estimatedCost: string;
  actualCost?: string;
  currency: string;
}

export interface UsageCommit {
  reservationId: string;
  idempotencyKey: string;
  quantity: number;
  unit: UsageUnit;
  usage: ProviderUsage;
  correlationId?: string;
}

export interface Entitlement {
  key: string;
  enabled: boolean;
  limit?: number;
  unit?: UsageUnit;
}
