import type { OrchestrationPlan, OrchestrationStep, StepStatus } from './contracts';

export function readySteps(plan: OrchestrationPlan, statuses: Record<string, StepStatus>, runningCount: number): OrchestrationStep[] {
  const capacity = Math.max(0, plan.maxParallelSteps - runningCount);
  if (!capacity) return [];
  return plan.steps.filter((step) => (statuses[step.id] ?? 'pending') === 'pending'
    && step.dependsOn.every((dependency) => statuses[dependency] === 'succeeded'))
    .slice(0, capacity).map((step) => ({ ...step, allowedTargets: [...step.allowedTargets], dependsOn: [...step.dependsOn] }));
}

export function validatePlan(plan: OrchestrationPlan): string[] {
  const errors: string[] = [];
  const ids = new Set(plan.steps.map((step) => step.id));
  if (ids.size !== plan.steps.length) errors.push('duplicate_step_id');
  for (const step of plan.steps) {
    for (const dependency of step.dependsOn) {
      if (!ids.has(dependency)) errors.push(`unknown_dependency:${step.id}:${dependency}`);
      if (dependency === step.id) errors.push(`self_dependency:${step.id}`);
    }
  }
  const visiting = new Set<string>();
  const visited = new Set<string>();
  const byId = new Map(plan.steps.map((step) => [step.id, step]));
  const visit = (id: string): void => {
    if (visiting.has(id)) { errors.push(`dependency_cycle:${id}`); return; }
    if (visited.has(id)) return;
    visiting.add(id);
    for (const dep of byId.get(id)?.dependsOn ?? []) if (byId.has(dep)) visit(dep);
    visiting.delete(id); visited.add(id);
  };
  for (const id of ids) visit(id);
  return [...new Set(errors)];
}
