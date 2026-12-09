import { describe, expect, it } from 'vitest';
import type { OrchestrationPlan, OrchestrationRequest } from '../../adaptive-orchestrator/src/contracts';
import type { PipelineEventPublisher, PipelinePolicy, PipelineRepository, PipelineRun, StepClaim, StepExecutionRepository } from '../src/contracts';
import { EndToEndCoordinator } from '../src/coordinator';
import { PipelineWorker } from '../src/worker';

const request: OrchestrationRequest = {
  id: 'req-001', objective: 'Run a controlled analysis', taskType: 'analysis', complexity: 2,
  executionMode: 'local_first', allowLocal: true, allowCloud: false, allowParallel: false,
  maxParallelSteps: 1, budgetLimit: 0, explicitlyGrantedToolKeys: [], explicitlyGrantedContextIds: [],
};
const plan: OrchestrationPlan = {
  requestId: request.id, budgetCeiling: 0, maxParallelSteps: 1, toolKeys: [], contextIds: [], stopConditions: [],
  steps: [
    { id: 'analyze', kind: 'analyze', objective: 'Analyze supplied input', dependsOn: [], requiredCapabilities: ['analysis'], requiresEvidence: false, requiresHumanApproval: false, allowedTargets: ['local'], estimatedCost: 0 },
    { id: 'verify', kind: 'verify', objective: 'Verify output', dependsOn: ['analyze'], requiredCapabilities: ['verification'], requiresEvidence: true, requiresHumanApproval: false, allowedTargets: ['local'], estimatedCost: 0 },
  ],
};

class MemoryRunRepository implements PipelineRepository, StepExecutionRepository {
  runs = new Map<string, PipelineRun>();
  generations = new Map<string, number>();
  async createIfAbsent(run: PipelineRun) { const old = this.runs.get(run.runId); if (old) return { run: old, created: false }; this.runs.set(run.runId, run); return { run, created: true }; }
  async get(runId: string) { return this.runs.get(runId) ?? null; }
  async save(run: PipelineRun, expectedUpdatedAt: string) { const old = this.runs.get(run.runId); if (!old || old.updatedAt !== expectedUpdatedAt) return false; this.runs.set(run.runId, run); return true; }
  async claimReadyStep(workerId: string, capabilities: string[], leaseMs: number, now: string): Promise<StepClaim | null> {
    const run = [...this.runs.values()].find((candidate) => candidate.status === 'queued' || candidate.status === 'running');
    if (!run) return null;
    const step = run.steps.find((candidate) => candidate.status === 'ready' && candidate.requiredCapabilities.every((capability) => capabilities.includes(capability)) && candidate.dependsOn.every((id) => run.steps.find((item) => item.stepId === id)?.status === 'succeeded'));
    if (!step) return null;
    step.status = 'running'; run.status = 'running'; run.updatedAt = now;
    const generation = (this.generations.get(step.stepId) ?? 0) + 1; this.generations.set(step.stepId, generation);
    return { run: structuredClone(run), step: structuredClone(step), workerId, generation, leaseUntil: new Date(Date.parse(now) + leaseMs).toISOString() };
  }
  async completeStep(claim: StepClaim, outputRef: string, now: string): Promise<'completed' | 'stale'> {
    if (this.generations.get(claim.step.stepId) !== claim.generation) return 'stale';
    const run = this.runs.get(claim.run.runId); const step = run?.steps.find((item) => item.stepId === claim.step.stepId); if (!run || !step || step.status !== 'running') return 'stale';
    step.status = 'succeeded'; step.outputRef = outputRef;
    for (const candidate of run.steps) if (candidate.status === 'blocked' && candidate.dependsOn.every((id) => run.steps.find((item) => item.stepId === id)?.status === 'succeeded')) candidate.status = 'ready';
    if (run.steps.every((item) => ['succeeded', 'skipped'].includes(item.status))) run.status = 'succeeded';
    run.updatedAt = now; return 'completed';
  }
  async failStep(claim: StepClaim, errorCode: string, now: string): Promise<'failed' | 'stale'> {
    if (this.generations.get(claim.step.stepId) !== claim.generation) return 'stale';
    const run = this.runs.get(claim.run.runId); const step = run?.steps.find((item) => item.stepId === claim.step.stepId); if (!run || !step || step.status !== 'running') return 'stale';
    step.status = 'failed'; step.errorCode = errorCode; run.status = 'failed'; run.updatedAt = now; return 'failed';
  }
}

describe('CORE-034 end-to-end pipeline', () => {
  it('authorizes, plans, persists and publishes a pipeline exactly once by request key', async () => {
    const repo = new MemoryRunRepository(); const published = new Set<string>();
    const policy: PipelinePolicy = { authorizeRequest: async () => ({ allowed: true }), authorizeStep: async () => ({ allowed: true, requiresHumanApproval: false }) };
    const events: PipelineEventPublisher = { publish: async (event) => { published.add(event.idempotencyKey); } };
    const coordinator = new EndToEndCoordinator({ createPlan: async () => plan }, policy, repo, events, () => '2026-12-06T12:00:00.000Z');
    const first = await coordinator.submit(request); const second = await coordinator.submit(request);
    expect(first.status).toBe('accepted'); expect(second.status).toBe('duplicate'); expect([...published]).toEqual(['pipeline:req-001:submitted:v1']);
  });

  it('executes dependent steps through worker claims and reaches succeeded', async () => {
    const repo = new MemoryRunRepository();
    const policy: PipelinePolicy = { authorizeRequest: async () => ({ allowed: true }), authorizeStep: async () => ({ allowed: true, requiresHumanApproval: false }) };
    const coordinator = new EndToEndCoordinator({ createPlan: async () => plan }, policy, repo, { publish: async () => {} }, () => '2026-12-06T12:00:00.000Z');
    await coordinator.submit(request);
    const handlers = new Map([
      ['analyze', { execute: async () => ({ outputRef: 'artifact://analysis/1' }) }],
      ['verify', { execute: async () => ({ outputRef: 'artifact://verification/1' }) }],
    ]);
    const worker = new PipelineWorker(repo, handlers, 'worker-local-1', ['analysis', 'verification'], 5000, () => '2026-12-06T12:00:01.000Z');
    expect((await worker.runOne()).status).toBe('completed');
    expect((await worker.runOne()).status).toBe('completed');
    expect((await repo.get('run_req-001'))?.status).toBe('succeeded');
  });

  it('holds the entire pipeline when any step requires human approval', async () => {
    const repo = new MemoryRunRepository(); let events = 0;
    const policy: PipelinePolicy = { authorizeRequest: async () => ({ allowed: true }), authorizeStep: async (_request, _plan, stepId) => ({ allowed: true, requiresHumanApproval: stepId === 'verify' }) };
    const coordinator = new EndToEndCoordinator({ createPlan: async () => plan }, policy, repo, { publish: async () => { events += 1; } }, () => '2026-12-06T12:00:00.000Z');
    const result = await coordinator.submit(request);
    expect(result.status).toBe('awaiting_approval'); expect(result.run.steps.every((step) => step.status !== 'ready')).toBe(true); expect(events).toBe(1);
  });
});
