export type ReasoningTaskType = 'general' | 'learning' | 'research' | 'analysis' | 'debate' | 'verification' | 'multimodal';
export type ReasoningStage = 'understand' | 'decompose' | 'plan' | 'gather_evidence' | 'analyze' | 'challenge' | 'validate' | 'synthesize' | 'completed' | 'blocked';
export type ExecutionMode = 'local_first' | 'cloud_first' | 'hybrid';
export type Capability = 'text_generation' | 'reasoning' | 'tool_calling' | 'structured_output' | 'vision' | 'audio_transcription' | 'audio_generation' | 'embeddings';

export interface ReasoningRequest {
  taskType: ReasoningTaskType;
  objective: string;
  executionMode: ExecutionMode;
  availableBudgetUsd: number;
  maxIterations?: number;
  allowLocalRuntime: boolean;
  allowCloudRuntime: boolean;
  explicitlyGrantedToolKeys: string[];
  explicitlyGrantedContextIds: string[];
}
export interface ReasoningStep {
  id: string;
  stage: ReasoningStage;
  objective: string;
  requiredCapabilities: Capability[];
  requiresEvidence: boolean;
  requiresHumanApproval: boolean;
}
export interface ReasoningPlan {
  taskType: ReasoningTaskType;
  steps: ReasoningStep[];
  maxIterations: number;
  executionMode: ExecutionMode;
  budgetCeilingUsd: number;
  toolKeys: string[];
  contextIds: string[];
  stopConditions: string[];
}
export interface EvidenceRecord {
  claim: string;
  sourceRef?: string;
  evidenceType: 'source' | 'tool_result' | 'user_input' | 'model_inference';
  supports: boolean | 'mixed' | 'unknown';
  limitations: string[];
}
export interface ValidationReport {
  passed: boolean;
  checks: Array<{ key: string; passed: boolean; explanation: string }>;
  unresolvedQuestions: string[];
  confidenceLabel: 'high' | 'moderate' | 'low' | 'insufficient';
}
