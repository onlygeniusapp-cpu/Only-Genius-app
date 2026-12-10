import { describe, expect, it } from 'vitest';
import { routeAiTask } from '../src/router';
import type { AiRouterDependencies, ModelDescriptor, RoutingPolicy } from '../src/contracts';

const model: ModelDescriptor = {
  key: 'provider-a-small', provider: 'provider-a', enabled: true,
  capabilities: ['text'], contextWindowTokens: 8000, maxOutputTokens: 1000,
  inputCostPerMillion: 1, outputCostPerMillion: 2, supportsStreaming: true, supportsJson: true,
};
const policy: RoutingPolicy = {
  module: 'genius-ai', task: 'explain', requiredCapabilities: ['text'],
  preferredModels: [model.key], fallbackModels: [], maxInputTokens: 4000,
  maxOutputTokens: 500, maxEstimatedCost: 1, timeoutMs: 15000,
  allowFallback: false, version: 1,
};

describe('AI router', () => {
  it('routes to an eligible model and records usage', async () => {
    let recorded = false;
    const deps: AiRouterDependencies = {
      getPolicy: async () => policy, listModels: async () => [model],
      getProvider: () => ({ providerKey: 'provider-a', generate: async () => ({
        text: 'ok', provider: 'provider-a', model: model.key,
        usage: { inputTokens: 10, outputTokens: 5, estimatedCost: 0.00002, currency: 'USD' }, finishReason: 'stop' as const,
      }) }),
      estimateInputTokens: () => 10,
      recordUsage: async () => { recorded = true; },
    };
    const result = await routeAiTask({
      requestId: 'req-1', userId: 'user-1', module: 'genius-ai', task: 'explain',
      messages: [{ role: 'user', content: 'Explain this.' }], budget: { maxEstimatedCost: 0.5, currency: 'USD' },
      authorizedContextRefs: [], idempotencyKey: 'idem-1',
    }, deps);
    expect(result.text).toBe('ok');
    expect(recorded).toBe(true);
  });

  it('rejects when no eligible model fits the budget', async () => {
    const deps: AiRouterDependencies = {
      getPolicy: async () => policy, listModels: async () => [model], getProvider: () => null,
      estimateInputTokens: () => 10, recordUsage: async () => undefined,
    };
    await expect(routeAiTask({
      requestId: 'req-2', userId: 'user-1', module: 'genius-ai', task: 'explain',
      messages: [{ role: 'user', content: 'Explain this.' }], budget: { maxEstimatedCost: 0, currency: 'USD' },
      authorizedContextRefs: [], idempotencyKey: 'idem-2',
    }, deps)).rejects.toThrow('No hay un modelo habilitado');
  });
});
