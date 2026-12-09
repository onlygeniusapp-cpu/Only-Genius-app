import type { ExecutionStatus, ExecutionStep, ExecutionTask, RetryDecision, StepFailureKind, StepStatus } from './contracts';
import { getReadySteps, validateExecutionGraph } from './graph';

const terminalTask = new Set<ExecutionStatus>(['succeeded', 'failed', 'cancelled', 'timed_out']);
const terminalStep = new Set<StepStatus>(['succeeded', 'failed', 'cancelled', 'timed_out', 'skipped']);

export function decideRetry(step: ExecutionStep, failure: StepFailureKind): RetryDecision {
  if (failure === 'cancelled') return { retry: false, nextAttempt: step.attempt, reason: 'cancelled_is_not_retryable' };
  if (failure === 'permanent') return { retry: false, nextAttempt: step.attempt, reason: 'permanent_failure' };
  if (!step.retryableFailureKinds.includes(failure)) return { retry: false, nextAttempt: step.attempt, reason: 'failure_kind_not_retryable' };
  if (step.attempt >= step.maxAttempts) return { retry: false, nextAttempt: step.attempt, reason: 'attempt_limit_reached' };
  return { retry: true, nextAttempt: step.attempt + 1, reason: 'retry_permitted' };
}

export function startStep(task: ExecutionTask, stepId: string, now: string): ExecutionTask {
  if (terminalTask.has(task.status) || task.cancellationRequestedAt) return task;
  const errors = validateExecutionGraph(task.steps);
  if (errors.length) return task;
  const step = task.steps.find((item) => item.id === stepId);
  if (!step || !getReadySteps(task.steps).includes(stepId) || step.status === 'running') return task;
  const active = task.steps.filter((item) => item.status === 'running').length;
  if (active >= task.maxParallelSteps) return task;
  const steps = task.steps.map((item) => item.id === stepId ? { ...item, status: 'running' as const, startedAt: now, finishedAt: undefined, errorCode: undefined } : item);
  return { ...task, status: 'running', steps };
}

export function finishStep(task: ExecutionTask, stepId: string, result: { success: true; outputRef?: string; now: string } | { success: false; failure: StepFailureKind; errorCode: string; now: string }): ExecutionTask {
  if (terminalTask.has(task.status)) return task;
  const target = task.steps.find((item) => item.id === stepId);
  if (!target || target.status !== 'running') return task;
  const steps = task.steps.map((step) => {
    if (step.id !== stepId) return step;
    if (result.success) return { ...step, status: 'succeeded' as const, finishedAt: result.now, outputRef: result.outputRef };
    const retry = decideRetry(step, result.failure);
    return { ...step, status: retry.retry ? 'ready' as const : (result.failure === 'timeout' ? 'timed_out' as const : result.failure === 'cancelled' ? 'cancelled' as const : 'failed' as const), attempt: retry.nextAttempt, finishedAt: retry.retry ? undefined : result.now, errorCode: result.errorCode };
  });
  return refreshTaskStatus({ ...task, steps });
}

export function requestCancellation(task: ExecutionTask, now: string): ExecutionTask {
  if (terminalTask.has(task.status)) return task;
  const steps = task.steps.map((step) => step.status === 'blocked' || step.status === 'ready' || step.status === 'queued'
    ? { ...step, status: 'cancelled' as const, finishedAt: now } : step);
  return refreshTaskStatus({ ...task, steps, cancellationRequestedAt: now });
}

export function enforceDeadline(task: ExecutionTask, now: string): ExecutionTask {
  if (!task.deadlineAt || terminalTask.has(task.status) || Date.parse(now) < Date.parse(task.deadlineAt)) return task;
  const steps = task.steps.map((step) => terminalStep.has(step.status) ? step : { ...step, status: 'timed_out' as const, finishedAt: now, errorCode: 'task_deadline_exceeded' });
  return { ...task, status: 'timed_out', steps };
}

export function refreshTaskStatus(task: ExecutionTask): ExecutionTask {
  if (task.steps.length > 0 && task.steps.every((step) => step.status === 'succeeded' || step.status === 'skipped')) return { ...task, status: 'succeeded' };
  if (task.cancellationRequestedAt && task.steps.every((step) => terminalStep.has(step.status))) return { ...task, status: 'cancelled' };
  if (task.steps.some((step) => step.status === 'timed_out')) return { ...task, status: 'failed' };
  if (task.steps.some((step) => step.status === 'failed')) return { ...task, status: 'failed' };
  if (task.steps.some((step) => step.status === 'running')) return { ...task, status: 'running' };
  return { ...task, status: 'queued' };
}
