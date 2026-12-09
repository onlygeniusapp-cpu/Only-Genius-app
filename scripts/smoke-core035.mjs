import { execFileSync } from 'node:child_process';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { createRequire } from 'node:module';

const root = process.cwd();
const temp = mkdtempSync(join(tmpdir(), 'only-genius-core035-'));
const files = [
  'packages/adaptive-orchestrator/src/contracts.ts',
  'packages/end-to-end/src/contracts.ts',
  'packages/end-to-end/src/coordinator.ts',
  'packages/end-to-end/src/worker.ts',
];
try {
  execFileSync(process.env.TSC_BIN || 'tsc', [
    '--strict', '--target', 'ES2022', '--module', 'commonjs', '--moduleResolution', 'node',
    '--rootDir', 'packages', '--outDir', temp, ...files,
  ], { cwd: root, stdio: 'inherit' });
  const require = createRequire(import.meta.url);
  const { EndToEndCoordinator } = require(join(temp, 'end-to-end/src/coordinator.js'));
  const { PipelineWorker } = require(join(temp, 'end-to-end/src/worker.js'));
  const request = { id: 'core035-smoke', objective: 'Run a controlled smoke scenario', taskType: 'analysis', complexity: 1, executionMode: 'local_first', allowLocal: true, allowCloud: false, allowParallel: false, maxParallelSteps: 1, budgetLimit: 0, explicitlyGrantedToolKeys: [], explicitlyGrantedContextIds: [] };
  const plan = { requestId: request.id, budgetCeiling: 0, maxParallelSteps: 1, toolKeys: [], contextIds: [], stopConditions: [], steps: [{ id: 'analyze', kind: 'analyze', objective: 'Analyze', dependsOn: [], requiredCapabilities: ['analysis'], requiresEvidence: false, requiresHumanApproval: false, allowedTargets: ['local'], estimatedCost: 0 }] };
  const runs = new Map();
  const generations = new Map();
  const repo = {
    async createIfAbsent(run) { if (runs.has(run.runId)) return { run: runs.get(run.runId), created: false }; runs.set(run.runId, structuredClone(run)); return { run: runs.get(run.runId), created: true }; },
    async get(id) { return runs.get(id) ?? null; },
    async save(run, expected) { const old = runs.get(run.runId); if (!old || old.updatedAt !== expected) return false; runs.set(run.runId, run); return true; },
    async claimReadyStep(workerId, capabilities, leaseMs, now) { const run = [...runs.values()].find((item) => item.status === 'queued' || item.status === 'running'); const step = run?.steps.find((item) => item.status === 'ready' && item.requiredCapabilities.every((cap) => capabilities.includes(cap))); if (!run || !step) return null; step.status = 'running'; run.status = 'running'; const generation = (generations.get(step.stepId) ?? 0) + 1; generations.set(step.stepId, generation); return { run: structuredClone(run), step: structuredClone(step), workerId, generation, leaseUntil: new Date(Date.parse(now) + leaseMs).toISOString() }; },
    async completeStep(claim, outputRef, now) { if (generations.get(claim.step.stepId) !== claim.generation) return 'stale'; const run = runs.get(claim.run.runId); const step = run?.steps.find((item) => item.stepId === claim.step.stepId); if (!step || step.status !== 'running') return 'stale'; step.status = 'succeeded'; step.outputRef = outputRef; run.status = 'succeeded'; run.updatedAt = now; return 'completed'; },
    async failStep(claim, errorCode, now) { if (generations.get(claim.step.stepId) !== claim.generation) return 'stale'; const run = runs.get(claim.run.runId); const step = run?.steps.find((item) => item.stepId === claim.step.stepId); if (!step || step.status !== 'running') return 'stale'; step.status = 'failed'; step.errorCode = errorCode; run.status = 'failed'; run.updatedAt = now; return 'failed'; },
  };
  const policy = { async authorizeRequest() { return { allowed: true }; }, async authorizeStep() { return { allowed: true, requiresHumanApproval: false }; } };
  const events = { async publish() {} };
  const clock = () => '2026-12-06T12:00:00.000Z';
  const coordinator = new EndToEndCoordinator({ async createPlan() { return plan; } }, policy, repo, events, clock);
  const first = await coordinator.submit(request);
  const duplicate = await coordinator.submit(request);
  if (first.status !== 'accepted' || duplicate.status !== 'duplicate') throw new Error('submission_idempotency_smoke_failed');
  const worker = new PipelineWorker(repo, new Map([['analyze', { async execute() { return { outputRef: 'artifact://smoke/1' }; } }]]), 'smoke-worker', ['analysis'], 5000, clock);
  const outcome = await worker.runOne();
  if (outcome.status !== 'completed' || (await repo.get('run_core035-smoke'))?.status !== 'succeeded') throw new Error('pipeline_execution_smoke_failed');
  let failCalls = 0;
  const failingCommitRepo = { ...repo, async claimReadyStep(workerId, capabilities, leaseMs, now) { return { run: first.run, step: first.run.steps[0], workerId, generation: 999, leaseUntil: clock() }; }, async completeStep() { throw new Error('simulated_commit_uncertainty'); }, async failStep() { failCalls += 1; return 'failed'; } };
  const uncertainWorker = new PipelineWorker(failingCommitRepo, new Map([['analyze', { async execute() { return { outputRef: 'artifact://smoke/2' }; } }]]), 'smoke-worker-2', ['analysis'], 5000, clock);
  let surfaced = false;
  try { await uncertainWorker.runOne(); } catch (error) { surfaced = error.message === 'simulated_commit_uncertainty'; }
  if (!surfaced || failCalls !== 0) throw new Error('commit_uncertainty_boundary_smoke_failed');
  process.stdout.write('CORE-035 smoke passed: duplicate submission, authorized worker execution, terminal success, and commit-uncertainty boundary.\n');
} finally {
  rmSync(temp, { recursive: true, force: true });
}
