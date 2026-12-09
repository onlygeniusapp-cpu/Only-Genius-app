export type WorkerStatus = 'starting' | 'healthy' | 'draining' | 'unhealthy' | 'stopped';
export type WorkerCapability = 'event_dispatch' | 'workflow_dispatch' | 'execution_step' | 'maintenance';

export interface WorkerRegistration {
  workerId: string;
  instanceId: string;
  capabilities: WorkerCapability[];
  status: WorkerStatus;
  maxConcurrency: number;
  activeLeases: number;
  lastHeartbeatAt?: string;
  metadata?: Record<string, string>;
}

export interface LeaseToken {
  resourceId: string;
  workerId: string;
  generation: number;
  leaseUntil: string;
}

export type LeaseDecision =
  | { ok: true; lease: LeaseToken }
  | { ok: false; reason: 'worker_unavailable' | 'capability_missing' | 'capacity_exhausted' | 'lease_active' | 'stale_generation' | 'invalid_lease' };

export interface WorkerHealthPolicy {
  heartbeatIntervalMs: number;
  unhealthyAfterMs: number;
  leaseDurationMs: number;
  maxClockSkewMs: number;
}
