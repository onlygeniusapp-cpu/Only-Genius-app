import type { StepExecutionRepository, StepHandler } from './contracts';

export type WorkerOutcome = { status: 'idle' } | { status: 'completed' | 'failed' | 'stale'; runId: string; stepId: string };

/** Executes one already-authorized step. The repository must enforce atomic claims and fencing. */
export class PipelineWorker {
  constructor(
    private readonly repository: StepExecutionRepository,
    private readonly handlers: ReadonlyMap<string, StepHandler>,
    private readonly workerId: string,
    private readonly capabilities: string[],
    private readonly leaseMs: number,
    private readonly now: () => string = () => new Date().toISOString(),
  ) {
    if (!workerId.trim() || !Number.isInteger(leaseMs) || leaseMs < 1000 || leaseMs > 300000) throw new Error('invalid_pipeline_worker_config');
    if (new Set(capabilities).size !== capabilities.length || capabilities.some((value) => !value.trim())) throw new Error('invalid_worker_capabilities');
  }

  async runOne(): Promise<WorkerOutcome> {
    const claim = await this.repository.claimReadyStep(this.workerId, this.capabilities, this.leaseMs, this.now());
    if (!claim) return { status: 'idle' };
    const handler = this.handlers.get(claim.step.stepId);
    if (!handler) {
      const result = await this.repository.failStep(claim, 'step_handler_not_registered', this.now());
      return { status: result === 'stale' ? 'stale' : 'failed', runId: claim.run.runId, stepId: claim.step.stepId };
    }

    let result: { outputRef: string };
    try {
      result = await handler.execute({ run: claim.run, step: claim.step, workerId: this.workerId, idempotencyKey: claim.step.idempotencyKey });
    } catch {
      const saved = await this.repository.failStep(claim, 'step_execution_failed', this.now());
      return { status: saved === 'stale' ? 'stale' : 'failed', runId: claim.run.runId, stepId: claim.step.stepId };
    }

    // Do not convert a persistence/commit error into a handler failure. The commit may
    // have succeeded remotely; retrying the side effect without reconciliation is unsafe.
    if (!result || typeof result.outputRef !== 'string' || !result.outputRef.trim() || result.outputRef.length > 2048) {
      const saved = await this.repository.failStep(claim, 'invalid_step_output_reference', this.now());
      return { status: saved === 'stale' ? 'stale' : 'failed', runId: claim.run.runId, stepId: claim.step.stepId };
    }
    const saved = await this.repository.completeStep(claim, result.outputRef, this.now());
    return { status: saved === 'stale' ? 'stale' : 'completed', runId: claim.run.runId, stepId: claim.step.stepId };
  }
}
