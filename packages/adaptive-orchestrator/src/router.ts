import type { OrchestrationRequest, OrchestrationStep, RouteCandidate, RouteDecision } from './contracts';

export function routeStep(step: OrchestrationStep, candidates: RouteCandidate[], request: OrchestrationRequest, remainingBudget: number): RouteDecision {
  const allowed = step.allowedTargets.filter((target) => target === 'local' ? request.allowLocal : request.allowCloud);
  const eligible = candidates.filter((candidate) => candidate.eligible && candidate.verified
    && allowed.includes(candidate.target)
    && step.requiredCapabilities.every((capability) => candidate.capabilities.includes(capability))
    && candidate.estimatedCost <= remainingBudget
    && candidate.qualityEvidence === 'measured');
  const preferred = request.executionMode === 'local_first' ? 'local' : request.executionMode === 'cloud_first' ? 'cloud' : undefined;
  eligible.sort((a, b) => {
    const pref = preferred ? Number(b.target === preferred) - Number(a.target === preferred) : 0;
    return pref || (b.qualityScore ?? 0) - (a.qualityScore ?? 0) || a.estimatedCost - b.estimatedCost || a.estimatedLatencyMs - b.estimatedLatencyMs;
  });
  const selected = eligible[0];
  return selected
    ? { stepId: step.id, candidateId: selected.id, modelId: selected.modelId, target: selected.target, reason: `verified_measured_route_${selected.target}`, estimatedCost: selected.estimatedCost }
    : { stepId: step.id, reason: 'no_verified_measured_candidate_within_policy', estimatedCost: 0 };
}
