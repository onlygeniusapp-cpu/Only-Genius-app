import type { OrchestrationRequest } from '../../adaptive-orchestrator/src/contracts';
import type { PipelineEventPublisher, PipelinePolicy, PipelineRepository, PipelineRun, PipelineSubmission, PlanProvider } from './contracts';

function validId(value: string): boolean { return typeof value === 'string' && value.trim().length > 0 && value.length <= 180; }

/** Connects request authorization, planning, policy checks, persistence and durable event publication. */
export class EndToEndCoordinator {
  constructor(
    private readonly plans: PlanProvider,
    private readonly policy: PipelinePolicy,
    private readonly repository: PipelineRepository,
    private readonly events: PipelineEventPublisher,
    private readonly now: () => string = () => new Date().toISOString(),
  ) {}

  async submit(request: OrchestrationRequest): Promise<PipelineSubmission> {
    if (!validId(request.id) || !request.objective.trim()) throw new Error('invalid_orchestration_request');
    const authorization = await this.policy.authorizeRequest(request);
    if (!authorization.allowed) throw new Error(authorization.reason ?? 'request_not_authorized');
    const plan = await this.plans.createPlan(request);
    if (plan.requestId !== request.id || !Array.isArray(plan.steps) || plan.steps.length === 0) throw new Error('invalid_orchestration_plan');
    if (plan.steps.length > 100) throw new Error('plan_step_limit_exceeded');
    const ids = new Set(plan.steps.map((step) => step.id));
    if (ids.size !== plan.steps.length || plan.steps.some((step) => !validId(step.id) || new Set(step.dependsOn).size !== step.dependsOn.length || step.dependsOn.some((dependency) => !ids.has(dependency) || dependency === step.id))) throw new Error('invalid_plan_dependencies');
    const byId = new Map(plan.steps.map((step) => [step.id, step]));
    const visiting = new Set<string>(); const visited = new Set<string>();
    const visit = (id: string): void => {
      if (visiting.has(id)) throw new Error('plan_dependency_cycle');
      if (visited.has(id)) return;
      visiting.add(id);
      for (const dependency of byId.get(id)?.dependsOn ?? []) visit(dependency);
      visiting.delete(id); visited.add(id);
    };
    for (const id of ids) visit(id);
    const steps = [];
    let awaitingApproval = false;
    for (const step of plan.steps) {
      const decision = await this.policy.authorizeStep(request, plan, step.id);
      if (!decision.allowed) throw new Error(decision.reason ?? `step_not_authorized:${step.id}`);
      const requiresHumanApproval = step.requiresHumanApproval || decision.requiresHumanApproval;
      awaitingApproval ||= requiresHumanApproval;
      steps.push({
        stepId: step.id,
        dependsOn: [...step.dependsOn],
        requiresHumanApproval,
        requiredCapabilities: [...step.requiredCapabilities],
        idempotencyKey: `${request.id}:${step.id}:v1`,
        status: requiresHumanApproval ? 'awaiting_approval' as const : step.dependsOn.length ? 'blocked' as const : 'ready' as const,
      });
    }
    // Approval is a pipeline-level gate: no step may become runnable until approval is granted.
    if (awaitingApproval) {
      for (const step of steps) step.status = 'awaiting_approval';
    }
    const timestamp = this.now();
    if (!Number.isFinite(Date.parse(timestamp))) throw new Error('invalid_clock');
    const run: PipelineRun = {
      runId: `run_${request.id}`,
      requestId: request.id,
      correlationId: `corr_${request.id}`,
      status: awaitingApproval ? 'awaiting_approval' : 'queued',
      plan,
      steps,
      createdAt: timestamp,
      updatedAt: timestamp,
    };
    const persisted = await this.repository.createIfAbsent(run);
    // Publish with a stable idempotency key even on duplicate submissions: a retry repairs
    // a prior publish failure after the run row was committed. The publisher must be outbox-backed.
    await this.events.publish({
      eventId: `evt_${request.id}_submitted`, eventType: 'genius.pipeline.submitted', schemaVersion: 1,
      occurredAt: timestamp, aggregate: { type: 'pipeline_run', id: run.runId }, correlationId: run.correlationId,
      idempotencyKey: `pipeline:${request.id}:submitted:v1`,
      payload: { runId: run.runId, requestId: request.id, status: run.status, stepCount: steps.length },
    });
    if (!persisted.created) return { status: 'duplicate', run: persisted.run };
    return { status: awaitingApproval ? 'awaiting_approval' : 'accepted', run: persisted.run };
  }
}
