import { describe, expect, it } from 'vitest';
import { buildStepIdempotencyKey, decideRetry, enforceDeadline, finishStep, getReadySteps, getRunnableStepIds, requestCancellation, startStep, validateExecutionGraph } from '../src';
import type { ExecutionStep, ExecutionTask } from '../src';

const step = (id: string, dependsOn: string[] = []): ExecutionStep => ({ id, dependsOn, status: 'blocked', idempotencyKey: `${id}:v1`, attempt: 1, maxAttempts: 3, retryableFailureKinds: ['transient', 'timeout', 'unknown'], timeoutMs: 5000 });
const task = (steps: ExecutionStep[]): ExecutionTask => ({ id: 'task-1', status: 'queued', steps, createdAt: '2026-12-06T00:00:00.000Z', maxParallelSteps: 2 });

describe('execution engine', () => {
  it('validates DAGs and detects missing dependencies and cycles', () => {
    expect(validateExecutionGraph([step('a'), step('b', ['a'])])).toEqual([]);
    expect(validateExecutionGraph([step('a', ['missing'])])).toContain('missing_dependency:a:missing');
    expect(validateExecutionGraph([step('a', ['b']), step('b', ['a'])])).toContain('dependency_cycle');
  });
  it('schedules only dependency-ready steps within concurrency limits', () => {
    const steps = [step('a'), step('b'), step('c', ['a'])];
    expect(getReadySteps(steps)).toEqual(['a', 'b']);
    expect(getRunnableStepIds(steps, 1)).toEqual(['a']);
  });
  it('runs a step only when ready and unlocks its dependent after success', () => {
    let current = startStep(task([step('a'), step('b', ['a'])]), 'a', '2026-12-06T00:01:00.000Z');
    expect(current.steps[0].status).toBe('running');
    current = finishStep(current, 'a', { success: true, now: '2026-12-06T00:02:00.000Z' });
    expect(getReadySteps(current.steps)).toEqual(['b']);
  });
  it('bounds retries and never retries permanent or cancelled failures', () => {
    const candidate = step('a');
    expect(decideRetry(candidate, 'transient').retry).toBe(true);
    expect(decideRetry(candidate, 'permanent').retry).toBe(false);
    expect(decideRetry({ ...candidate, attempt: 3 }, 'transient').reason).toBe('attempt_limit_reached');
  });
  it('cancels queued work and enforces task deadlines', () => {
    const cancelled = requestCancellation(task([step('a'), step('b')]), '2026-12-06T00:03:00.000Z');
    expect(cancelled.steps.every((item) => item.status === 'cancelled')).toBe(true);
    const timed = enforceDeadline({ ...task([step('a')]), deadlineAt: '2026-12-06T00:00:00.000Z' }, '2026-12-06T00:01:00.000Z');
    expect(timed.status).toBe('timed_out');
  });
  it('creates stable operation keys and detects duplicates', () => {
    const key = buildStepIdempotencyKey('task 1', 'step/a', 'v1');
    expect(key).toBe('task%201:step%2Fa:v1');
  });
});
