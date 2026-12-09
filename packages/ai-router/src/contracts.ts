export type AiCapability =
  | 'text' | 'reasoning' | 'vision' | 'audio_input' | 'audio_output'
  | 'transcription' | 'structured_output' | 'tool_calling' | 'embedding';

export interface AiMessage {
  role: 'system' | 'developer' | 'user' | 'assistant' | 'tool';
  content: string;
}

export interface AiTaskRequest {
  requestId: string;
  userId: string;
  module: string;
  task: string;
  messages: readonly AiMessage[];
  requiredCapabilities?: readonly AiCapability[];
  maxOutputTokens?: number;
  temperature?: number;
  responseFormat?: 'text' | 'json';
  /** Server-computed budget; never accept a client-supplied cost ceiling. */
  budget: { maxEstimatedCost: number; currency: 'USD' };
  /** Only IDs/scopes already authorized by the calling domain. */
  authorizedContextRefs: readonly string[];
  idempotencyKey: string;
}

export interface AiUsage {
  inputTokens: number;
  outputTokens: number;
  estimatedCost: number;
  actualCost?: number;
  currency: 'USD';
}

export interface AiTaskResult {
  text: string;
  provider: string;
  model: string;
  usage: AiUsage;
  finishReason: 'stop' | 'length' | 'tool_call' | 'content_filter' | 'unknown';
  requestId: string;
}

export interface ModelDescriptor {
  key: string;
  provider: string;
  enabled: boolean;
  capabilities: readonly AiCapability[];
  contextWindowTokens: number;
  maxOutputTokens: number;
  inputCostPerMillion: number;
  outputCostPerMillion: number;
  supportsStreaming: boolean;
  supportsJson: boolean;
}

export interface RoutingPolicy {
  module: string;
  task: string;
  requiredCapabilities: readonly AiCapability[];
  preferredModels: readonly string[];
  fallbackModels: readonly string[];
  maxInputTokens: number;
  maxOutputTokens: number;
  maxEstimatedCost: number;
  timeoutMs: number;
  allowFallback: boolean;
  version: number;
}

export interface ProviderAdapter {
  readonly providerKey: string;
  generate(input: {
    model: ModelDescriptor;
    messages: readonly AiMessage[];
    maxOutputTokens: number;
    temperature?: number;
    responseFormat?: 'text' | 'json';
    timeoutMs: number;
    requestId: string;
  }): Promise<Omit<AiTaskResult, 'requestId'>>;
}

export interface AiRouterDependencies {
  getPolicy(module: string, task: string): Promise<RoutingPolicy | null>;
  listModels(): Promise<readonly ModelDescriptor[]>;
  getProvider(providerKey: string): ProviderAdapter | null;
  estimateInputTokens(messages: readonly AiMessage[]): number;
  recordUsage(input: {
    userId: string; module: string; task: string; provider: string; model: string;
    usage: AiUsage; idempotencyKey: string; requestId: string;
  }): Promise<void>;
}

export class AiRouterFault extends Error {
  constructor(readonly code: 'POLICY_NOT_FOUND' | 'NO_ELIGIBLE_MODEL' | 'BUDGET_EXCEEDED' | 'PROVIDER_UNAVAILABLE' | 'TIMEOUT' | 'PROVIDER_ERROR', message: string) {
    super(message);
    this.name = 'AiRouterFault';
  }
}
