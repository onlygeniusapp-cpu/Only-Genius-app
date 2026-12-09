import type { OrchestrationPlan, OrchestrationRequest, OrchestrationStep } from './contracts';

/** Creates a conservative starter DAG. Domain modules may supply richer plans later. */
export function createPlan(request: OrchestrationRequest): OrchestrationPlan {
  const targets = [
    ...(request.allowLocal ? ['local' as const] : []),
    ...(request.allowCloud ? ['cloud' as const] : []),
  ];
  const base = (id: string, kind: OrchestrationStep['kind'], objective: string, dependsOn: string[], requiredCapabilities: string[], requiresEvidence = false): OrchestrationStep => ({
    id, kind, objective, dependsOn, requiredCapabilities, requiresEvidence,
    requiresHumanApproval: kind === 'tool', allowedTargets: targets,
    estimatedCost: kind === 'research' || kind === 'tool' ? 0.02 : 0.005,
  });
  const steps: OrchestrationStep[] = [base('understand', 'reason', 'Interpret the objective, constraints and success criteria', [], ['text.generate'])];
  if (request.taskType === 'research' || request.taskType === 'verification') {
    steps.push(base('gather', 'research', 'Gather traceable evidence for material claims', ['understand'], ['text.generate', 'tool.propose'], true));
  }
  if (request.taskType === 'analysis' || request.taskType === 'debate' || request.complexity >= 3) {
    steps.push(base('analyze', 'analyze', 'Analyze the problem and compare plausible interpretations', [steps.at(-1)!.id], ['reasoning']));
  }
  if (request.complexity >= 4 || request.taskType === 'verification' || request.taskType === 'debate') {
    steps.push(base('challenge', 'challenge', 'Attempt to falsify assumptions and identify counterarguments', [steps.at(-1)!.id], ['reasoning']));
  }
  if (request.taskType === 'verification' || request.taskType === 'research' || request.complexity >= 3) {
    steps.push(base('verify', 'verify', 'Check consistency, evidence coverage and unresolved uncertainty', [steps.at(-1)!.id], ['reasoning', 'structured.extract'], true));
  }
  steps.push(base('synthesize', 'synthesize', 'Produce a concise answer with limitations and provenance', [steps.at(-1)!.id], ['text.generate']));
  return {
    requestId: request.id, steps,
    budgetCeiling: Math.max(0, request.budgetLimit),
    maxParallelSteps: request.allowParallel ? Math.max(1, Math.min(8, Math.floor(request.maxParallelSteps))) : 1,
    toolKeys: [...request.explicitlyGrantedToolKeys], contextIds: [...request.explicitlyGrantedContextIds],
    stopConditions: ['budget_exhausted', 'user_cancelled', 'required_approval_missing', 'no_eligible_route', 'verification_blocked'],
  };
}
