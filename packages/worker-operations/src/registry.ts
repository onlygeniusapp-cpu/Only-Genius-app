import type { WorkerCapability, WorkerRegistration } from './contracts';

export function validateWorkerRegistration(worker: WorkerRegistration): string[] {
  const errors: string[] = [];
  if (!worker.workerId.trim() || !worker.instanceId.trim()) errors.push('worker_identity_required');
  if (!Number.isInteger(worker.maxConcurrency) || worker.maxConcurrency < 1 || worker.maxConcurrency > 256) errors.push('invalid_max_concurrency');
  if (!Number.isInteger(worker.activeLeases) || worker.activeLeases < 0 || worker.activeLeases > worker.maxConcurrency) errors.push('invalid_active_lease_count');
  if (!Array.isArray(worker.capabilities) || worker.capabilities.length === 0) errors.push('worker_capability_required');
  if (new Set(worker.capabilities).size !== worker.capabilities.length) errors.push('duplicate_worker_capability');
  if (worker.lastHeartbeatAt && !Number.isFinite(Date.parse(worker.lastHeartbeatAt))) errors.push('invalid_heartbeat_timestamp');
  return errors;
}

export function isWorkerEligible(worker: WorkerRegistration, capability: WorkerCapability): boolean {
  return validateWorkerRegistration(worker).length === 0
    && worker.status === 'healthy'
    && worker.capabilities.includes(capability)
    && worker.activeLeases < worker.maxConcurrency;
}

export function markWorkerDraining(worker: WorkerRegistration): WorkerRegistration {
  if (worker.status === 'stopped' || worker.status === 'unhealthy') return worker;
  return { ...worker, status: 'draining' };
}

export function assessWorkerHealth(worker: WorkerRegistration, now: string, unhealthyAfterMs: number): WorkerRegistration {
  const timestamp = Date.parse(now);
  const heartbeat = worker.lastHeartbeatAt ? Date.parse(worker.lastHeartbeatAt) : Number.NaN;
  if (!Number.isFinite(timestamp) || !Number.isFinite(unhealthyAfterMs) || unhealthyAfterMs < 1) throw new Error('invalid_worker_health_input');
  if (!Number.isFinite(heartbeat) || timestamp - heartbeat > unhealthyAfterMs) {
    return worker.status === 'stopped' || worker.status === 'draining' ? worker : { ...worker, status: 'unhealthy' };
  }
  return worker.status === 'starting' || worker.status === 'unhealthy' ? { ...worker, status: 'healthy' } : worker;
}
