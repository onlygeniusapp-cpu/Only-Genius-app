export type AccountStatus =
  | 'pending_verification' | 'active' | 'restricted'
  | 'suspended' | 'deletion_pending' | 'deleted';

export interface Principal {
  readonly userId: string;
  readonly accountStatus: AccountStatus;
  readonly ageBand?: 'under_13' | '13_15' | '16_17' | '18_plus' | 'unknown';
}

export interface ApiContext {
  readonly requestId: string;
  readonly principal: Principal | null;
  readonly route: string;
  readonly startedAt: number;
}

export interface ApiSuccess<T> {
  ok: true;
  data: T;
  requestId: string;
}

export interface ApiError {
  ok: false;
  error: { code: string; message: string; details?: unknown };
  requestId: string;
}

export type ApiResult<T> = ApiSuccess<T> | ApiError;

export type ApiErrorCode =
  | 'UNAUTHENTICATED' | 'ACCOUNT_RESTRICTED' | 'FORBIDDEN'
  | 'NOT_FOUND' | 'VALIDATION_ERROR' | 'RATE_LIMITED'
  | 'CONFLICT' | 'PAYLOAD_TOO_LARGE' | 'INTERNAL_ERROR'
  | 'DEPENDENCY_UNAVAILABLE';

export class ApiFault extends Error {
  constructor(
    readonly status: number,
    readonly code: ApiErrorCode,
    message: string,
    readonly details?: unknown,
  ) {
    super(message);
    this.name = 'ApiFault';
  }
}

export interface ApiDependencies {
  authenticate(request: Request): Promise<Principal | null>;
  consumeRateLimit(input: {
    request: Request;
    subject: string | null;
    route: string;
    limit: number;
    windowSeconds: number;
  }): Promise<boolean>;
  audit(input: {
    actorUserId: string | null;
    action: string;
    route: string;
    outcome: 'success' | 'denied' | 'failure';
    requestId: string;
  }): Promise<void>;
}
