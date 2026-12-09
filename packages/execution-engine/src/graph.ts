import type { ExecutionStep } from './contracts';

export function validateExecutionGraph(steps: ExecutionStep[]): string[] {
  const errors: string[] = [];
  const ids = new Set<string>();
  for (const step of steps) {
    if (!step.id.trim()) errors.push('empty_step_id');
    if (ids.has(step.id)) errors.push(`duplicate_step:${step.id}`);
    ids.add(step.id);
    if (step.dependsOn.includes(step.id)) errors.push(`self_dependency:${step.id}`);
    if (step.maxAttempts < 1 || !Number.isInteger(step.maxAttempts)) errors.push(`invalid_max_attempts:${step.id}`);
    if (step.attempt < 0 || !Number.isInteger(step.attempt)) errors.push(`invalid_attempt:${step.id}`);
    if (step.timeoutMs <= 0 || !Number.isFinite(step.timeoutMs)) errors.push(`invalid_timeout:${step.id}`);
  }
  for (const step of steps) for (const dep of step.dependsOn) if (!ids.has(dep)) errors.push(`missing_dependency:${step.id}:${dep}`);
  if (ids.size === steps.length && !hasCycle(steps)) return errors;
  if (ids.size === steps.length && hasCycle(steps)) errors.push('dependency_cycle');
  return errors;
}

function hasCycle(steps: ExecutionStep[]): boolean {
  const byId = new Map(steps.map((step) => [step.id, step]));
  const visiting = new Set<string>();
  const visited = new Set<string>();
  const visit = (id: string): boolean => {
    if (visiting.has(id)) return true;
    if (visited.has(id)) return false;
    visiting.add(id);
    for (const dep of byId.get(id)?.dependsOn ?? []) if (byId.has(dep) && visit(dep)) return true;
    visiting.delete(id); visited.add(id); return false;
  };
  return steps.some((step) => visit(step.id));
}

export function getReadySteps(steps: ExecutionStep[]): string[] {
  const byId = new Map(steps.map((step) => [step.id, step]));
  return steps.filter((step) => step.status === 'blocked' || step.status === 'ready' || step.status === 'queued')
    .filter((step) => step.dependsOn.every((id) => byId.get(id)?.status === 'succeeded'))
    .map((step) => step.id);
}

export function getRunnableStepIds(steps: ExecutionStep[], maxParallelSteps: number): string[] {
  if (!Number.isInteger(maxParallelSteps) || maxParallelSteps < 1) return [];
  const running = steps.filter((step) => step.status === 'running').length;
  return getReadySteps(steps).slice(0, Math.max(0, maxParallelSteps - running));
}
