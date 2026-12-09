export type OrchestrationStage = 'understand' | 'plan' | 'route' | 'execute' | 'verify' | 'synthesize' | 'completed' | 'blocked' | 'cancelled';
export type ExecutionTarget = 'local' | 'cloud';
export type StepKind = 'reason' | 'research' | 'analyze' | 'challenge' | 'verify' | 'synthesize' | 'tool';
export type StepStatus = 'pending' | 'ready' | 'running' | 'succeeded' | 'failed' | 'skipped' | 'awaiting_approval';
export interface OrchestrationRequest {
  id: string;
  objective: string;
  taskType: 'general' | 'learning' | 'research' | 'analysis' | 'debate' | 'verification' | 'multimodal';
  complexity: 1 | 2 | 3 | 4 | 5;
  executionMode: 'local_first' | 'cloud_first' | 'hybrid';
  allowLocal: boolean;
  allowCloud: boolean;
  allowParallel: boolean;
  maxParallelSteps: number;
  budgetLimit: number;
  maxLatencyMs?: number;
  explicitlyGrantedToolKeys: string[];
  explicitlyGrantedContextIds: string[];
}
export interface OrchestrationStep {
  id: string;
  kind: StepKind;
  objective: string;
  dependsOn: string[];
  requiredCapabilities: string[];
  requiresEvidence: boolean;
  requiresHumanApproval: boolean;
  allowedTargets: ExecutionTarget[];
  estimatedCost: number;
}
export interface OrchestrationPlan {
  requestId: string;
  steps: OrchestrationStep[];
  budgetCeiling: number;
  maxParallelSteps: number;
  toolKeys: string[];
  contextIds: string[];
  stopConditions: string[];
}
export interface RouteCandidate {
  id: string;
  target: ExecutionTarget;
  modelId: string;
  capabilities: string[];
  verified: boolean;
  eligible: boolean;
  estimatedCost: number;
  estimatedLatencyMs: number;
  qualityEvidence: 'measured' | 'estimated' | 'none';
  qualityScore?: number;
}
export interface RouteDecision {
  stepId: string;
  candidateId?: string;
  modelId?: string;
  target?: ExecutionTarget;
  reason: string;
  estimatedCost: number;
}
export interface StepOutcome {
  stepId: string;
  status: 'succeeded' | 'failed' | 'cancelled';
  output?: unknown;
  errorCode?: string;
  actualCost: number;
  evidenceRefs: string[];
}
