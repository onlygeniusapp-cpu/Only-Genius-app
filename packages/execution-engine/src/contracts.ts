export type ExecutionStatus = 'queued' | 'running' | 'succeeded' | 'failed' | 'cancelled' | 'timed_out';
export type StepStatus = 'blocked' | 'ready' | 'queued' | 'running' | 'succeeded' | 'failed' | 'cancelled' | 'timed_out' | 'skipped';
export type StepFailureKind = 'transient' | 'permanent' | 'timeout' | 'cancelled' | 'unknown';

export interface ExecutionStep {
  id: string;
  dependsOn: string[];
  status: StepStatus;
  idempotencyKey: string;
  attempt: number;
  maxAttempts: number;
  retryableFailureKinds: StepFailureKind[];
  timeoutMs: number;
  startedAt?: string;
  finishedAt?: string;
  outputRef?: string;
  errorCode?: string;
}

export interface ExecutionTask {
  id: string;
  status: ExecutionStatus;
  steps: ExecutionStep[];
  createdAt: string;
  deadlineAt?: string;
  maxParallelSteps: number;
  cancellationRequestedAt?: string;
}

export interface ExecutionEvent {
  id: string;
  taskId: string;
  stepId?: string;
  type: 'task_started' | 'step_started' | 'step_succeeded' | 'step_failed' | 'step_retried' | 'step_skipped' | 'task_cancelled' | 'task_timed_out' | 'task_completed';
  occurredAt: string;
  attempt?: number;
  reason?: string;
}

export interface RetryDecision { retry: boolean; nextAttempt: number; reason: string }
