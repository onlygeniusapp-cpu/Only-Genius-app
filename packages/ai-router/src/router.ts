import {
  AiRouterFault, type AiTaskRequest, type AiTaskResult, type AiRouterDependencies,
  type ModelDescriptor, type RoutingPolicy,
} from './contracts';

function hasCapabilities(model: ModelDescriptor, required: readonly string[]): boolean {
  return required.every((capability) => model.capabilities.includes(capability as never));
}

function estimateCost(model: ModelDescriptor, inputTokens: number, outputTokens: number): number {
  return (inputTokens * model.inputCostPerMillion + outputTokens * model.outputCostPerMillion) / 1_000_000;
}

function orderCandidates(policy: RoutingPolicy, models: readonly ModelDescriptor[]): ModelDescriptor[] {
  const eligible = models.filter((model) => model.enabled &&
    hasCapabilities(model, policy.requiredCapabilities) &&
    model.contextWindowTokens >= policy.maxInputTokens &&
    model.maxOutputTokens > 0);
  const rank = new Map([...policy.preferredModels, ...policy.fallbackModels].map((key, index) => [key, index]));
  return eligible
    .filter((model) => rank.has(model.key))
    .sort((a, b) => (rank.get(a.key) ?? 9999) - (rank.get(b.key) ?? 9999));
}

export async function routeAiTask(request: AiTaskRequest, deps: AiRouterDependencies): Promise<AiTaskResult> {
  const policy = await deps.getPolicy(request.module, request.task);
  if (!policy) throw new AiRouterFault('POLICY_NOT_FOUND', 'No existe una política activa para esta tarea.');

  const inputTokens = deps.estimateInputTokens(request.messages);
  if (inputTokens > policy.maxInputTokens) {
    throw new AiRouterFault('BUDGET_EXCEEDED', 'El contexto supera el límite de entrada permitido.');
  }

  const outputLimit = Math.min(request.maxOutputTokens ?? policy.maxOutputTokens, policy.maxOutputTokens);
  const effectiveBudget = Math.min(request.budget.maxEstimatedCost, policy.maxEstimatedCost);
  const candidates = orderCandidates(policy, await deps.listModels())
    .filter((model) => model.contextWindowTokens >= inputTokens && model.maxOutputTokens >= outputLimit)
    .filter((model) => request.responseFormat !== 'json' || model.supportsJson)
    .filter((model) => estimateCost(model, inputTokens, outputLimit) <= effectiveBudget);

  if (!candidates.length) throw new AiRouterFault('NO_ELIGIBLE_MODEL', 'No hay un modelo habilitado que cumpla capacidades, límites y presupuesto.');

  const attemptList = policy.allowFallback ? candidates : candidates.slice(0, 1);
  let lastError: unknown;
  for (const model of attemptList) {
    const provider = deps.getProvider(model.provider);
    if (!provider) { lastError = new AiRouterFault('PROVIDER_UNAVAILABLE', 'Proveedor no disponible.'); continue; }
    try {
      const result = await provider.generate({
        model, messages: request.messages, maxOutputTokens: outputLimit,
        temperature: request.temperature, responseFormat: request.responseFormat,
        timeoutMs: policy.timeoutMs, requestId: request.requestId,
      });
      const totalCost = result.usage.actualCost ?? result.usage.estimatedCost;
      if (totalCost > effectiveBudget) throw new AiRouterFault('BUDGET_EXCEEDED', 'El costo reportado superó el presupuesto autorizado.');
      await deps.recordUsage({
        userId: request.userId, module: request.module, task: request.task,
        provider: result.provider, model: result.model, usage: result.usage,
        idempotencyKey: request.idempotencyKey, requestId: request.requestId,
      });
      return { ...result, requestId: request.requestId };
    } catch (error) {
      lastError = error;
      if (error instanceof AiRouterFault && error.code === 'BUDGET_EXCEEDED') throw error;
    }
  }
  throw new AiRouterFault('PROVIDER_ERROR', lastError instanceof Error ? lastError.message : 'Todos los proveedores elegibles fallaron.');
}
