import type { OrchestrationPlan, OrchestrationRequest } from '../../adaptive-orchestrator/src/contracts';

export type PipelineStatus = 'accepted' | 'awaiting_approval' | 'queued' | 'running' | 'succeeded' | 'failed' | 'cancelled';
export type PipelineStepStatus = 'blocked' | 'ready' | 'running' | 'succeeded' | 'failed' | 'skipped' | 'awaiting_approval';

export interface PipelineStep {
  stepId: string;
  dependsOn: string[];
  requiresHumanApproval: boolean;
  requiredCapabilities: string[];
  idempotencyKey: string;
  status: PipelineStepStatus;
  outputRef?: string;
  errorCode?: string;
}

export interface PipelineRun {
  runId: string;
  requestId: string;
  correlationId: string;
  status: PipelineStatus;
  plan: OrchestrationPlan;
  steps: PipelineStep[];
  createdAt: string;
  updatedAt: string;
}

export interface PipelineRepository {
  createIfAbsent(run: PipelineRun): Promise<{ run: PipelineRun; created: boolean }>;
  get(runId: string): Promise<PipelineRun | null>;
  save(run: PipelineRun, expectedUpdatedAt: string): Promise<boolean>;
}

export interface PlanProvider {
  createPlan(request: OrchestrationRequest): Promise<OrchestrationPlan>;
}

export interface PipelinePolicy {
  authorizeRequest(request: OrchestrationRequest): Promise<{ allowed: boolean; reason?: string }>;
  authorizeStep(request: OrchestrationRequest, plan: OrchestrationPlan, stepId: string): Promise<{ allowed: boolean; requiresHumanApproval: boolean; reason?: string }>;
}

export interface PipelineEventPublisher {
  publish(event: { eventId: string; eventType: string; schemaVersion: number; occurredAt: string; aggregate: { type: string; id: string }; correlationId: string; idempotencyKey: string; payload: Record<string, unknown> }): Promise<void>;
}

export interface PipelineSubmission {
  status: 'accepted' | 'awaiting_approval' | 'duplicate';
  run: PipelineRun;
}

export interface StepClaim {
  run: PipelineRun;
  step: PipelineStep;
  workerId: string;
  generation: number;
  leaseUntil: string;
}

export interface StepExecutionRepository {
  claimReadyStep(workerId: string, capabilities: string[], leaseMs: number, now: string): Promise<StepClaim | null>;
  completeStep(claim: StepClaim, outputRef: string, now: string): Promise<'completed' | 'stale'>;
  failStep(claim: StepClaim, errorCode: string, now: string): Promise<'failed' | 'stale'>;
}

export interface StepHandler {
  execute(input: { run: PipelineRun; step: PipelineStep; workerId: string; idempotencyKey: string }): Promise<{ outputRef: string }>;
}
