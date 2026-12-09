import { describe, expect, it } from 'vitest';
import type { PipelineRun, StepClaim, StepExecutionRepository } from '../src/contracts';
import { PipelineWorker } from '../src/worker';

const run = { runId: 'run-1' } as PipelineRun;
const step = { stepId: 'step-1', idempotencyKey: 'idem-1' } as StepClaim['step'];
function claim(): StepClaim { return { run, step, workerId: 'worker-1', generation: 1, leaseUntil: '2026-12-06T12:00:00.000Z' }; }
function repository(overrides: Partial<StepExecutionRepository> = {}): StepExecutionRepository {
  return {
    claimReadyStep: async () => claim(),
    completeStep: async () => 'completed',
    failStep: async () => 'failed',
    ...overrides,
  };
}

describe('CORE-035 execution boundary hardening', () => {
  it('rejects duplicate or blank worker capabilities', () => {
    expect(() => new PipelineWorker(repository(), new Map(), 'worker-1', ['analysis', 'analysis'], 5000)).toThrow('invalid_worker_capabilities');
    expect(() => new PipelineWorker(repository(), new Map(), 'worker-1', [' '], 5000)).toThrow('invalid_worker_capabilities');
  });

  it('fails closed on an empty output reference', async () => {
    const failed: string[] = [];
    const worker = new PipelineWorker(repository({ failStep: async (_claim, code) => { failed.push(code); return 'failed'; } }), new Map([['step-1', { execute: async () => ({ outputRef: ' ' }) }]]), 'worker-1', ['analysis'], 5000);
    expect((await worker.runOne()).status).toBe('failed');
    expect(failed).toEqual(['invalid_step_output_reference']);
  });

  it('does not relabel a persistence error as a handler error', async () => {
    const failed: string[] = [];
    const worker = new PipelineWorker(repository({ completeStep: async () => { throw new Error('database_timeout'); }, failStep: async (_claim, code) => { failed.push(code); return 'failed'; } }), new Map([['step-1', { execute: async () => ({ outputRef: 'artifact://safe/1' }) }]]), 'worker-1', ['analysis'], 5000);
    await expect(worker.runOne()).rejects.toThrow('database_timeout');
    expect(failed).toEqual([]);
  });

  it('returns stale when the repository rejects a fenced completion', async () => {
    const worker = new PipelineWorker(repository({ completeStep: async () => 'stale' }), new Map([['step-1', { execute: async () => ({ outputRef: 'artifact://safe/1' }) }]]), 'worker-1', ['analysis'], 5000);
    expect((await worker.runOne()).status).toBe('stale');
  });
});
