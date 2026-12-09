import type { Condition, WorkflowDefinition, WorkflowNode } from './workflow-contracts';

export function validateCondition(condition: Condition, depth = 0): string[] {
  if (depth > 12) return ['condition_too_deep'];
  if (!condition || typeof condition !== 'object' || !('op' in condition)) return ['invalid_condition'];
  if (condition.op === 'exists' || condition.op === 'eq' || condition.op === 'neq' || condition.op === 'gt' || condition.op === 'gte' || condition.op === 'lt' || condition.op === 'lte') {
    const errors: string[] = [];
    if (!condition.path.trim() || condition.path.split('.').some((part) => !/^[A-Za-z_][A-Za-z0-9_]*$/.test(part) || ['__proto__', 'prototype', 'constructor'].includes(part))) errors.push('invalid_condition_path');
    if (['gt', 'gte', 'lt', 'lte'].includes(condition.op) && !Number.isFinite((condition as { value: number }).value)) errors.push('invalid_numeric_condition_value');
    return errors;
  }
  if (condition.op === 'not') return validateCondition(condition.condition, depth + 1);
  if (condition.op === 'and' || condition.op === 'or') {
    if (!Array.isArray(condition.conditions) || condition.conditions.length < 1 || condition.conditions.length > 20) return ['invalid_condition_group_size'];
    return condition.conditions.flatMap((child) => validateCondition(child, depth + 1));
  }
  return ['unsupported_condition_operator'];
}

export function validateWorkflow(definition: WorkflowDefinition): string[] {
  const errors: string[] = [];
  if (!definition.id.trim()) errors.push('empty_workflow_id');
  if (!Number.isInteger(definition.version) || definition.version < 1) errors.push('invalid_workflow_version');
  if (!definition.trigger.eventType.trim() || !Number.isInteger(definition.trigger.schemaVersion) || definition.trigger.schemaVersion < 1) errors.push('invalid_trigger');
  if (definition.trigger.condition) errors.push(...validateCondition(definition.trigger.condition));
  if (!Array.isArray(definition.nodes) || definition.nodes.length < 1 || definition.nodes.length > 200) errors.push('invalid_node_count');
  if (!Number.isFinite(definition.maxDurationMs) || definition.maxDurationMs < 1) errors.push('invalid_max_duration');
  if (!Number.isInteger(definition.maxConcurrentTasks) || definition.maxConcurrentTasks < 1 || definition.maxConcurrentTasks > 100) errors.push('invalid_concurrency');
  const ids = new Set<string>();
  for (const node of definition.nodes) {
    if (!node.id.trim()) errors.push('empty_node_id');
    if (ids.has(node.id)) errors.push(`duplicate_node:${node.id}`);
    ids.add(node.id);
    if (node.dependsOn.includes(node.id)) errors.push(`self_dependency:${node.id}`);
    if (node.kind === 'task') {
      if (!node.taskType.trim()) errors.push(`empty_task_type:${node.id}`);
      if (!Number.isFinite(node.timeoutMs) || node.timeoutMs < 1) errors.push(`invalid_timeout:${node.id}`);
      if (!Number.isInteger(node.maxAttempts) || node.maxAttempts < 1 || node.maxAttempts > 10) errors.push(`invalid_attempt_limit:${node.id}`);
    } else if (node.kind === 'condition') {
      errors.push(...validateCondition(node.condition));
      for (const target of [...node.onTrue, ...node.onFalse]) if (!target.trim()) errors.push(`empty_branch_target:${node.id}`);
    } else if (node.kind === 'emit_event' && !node.eventType.trim()) errors.push(`empty_event_type:${node.id}`);
  }
  for (const node of definition.nodes) {
    for (const dep of node.dependsOn) if (!ids.has(dep)) errors.push(`missing_dependency:${node.id}:${dep}`);
    if (node.kind === 'condition') for (const target of [...node.onTrue, ...node.onFalse]) if (!ids.has(target)) errors.push(`missing_branch_target:${node.id}:${target}`);
  }
  if (hasCycle(definition.nodes)) errors.push('workflow_cycle');
  return [...new Set(errors)];
}

function hasCycle(nodes: WorkflowNode[]): boolean {
  const byId = new Map(nodes.map((node) => [node.id, node]));
  const visiting = new Set<string>();
  const visited = new Set<string>();
  const visit = (id: string): boolean => {
    if (visiting.has(id)) return true;
    if (visited.has(id)) return false;
    visiting.add(id);
    const node = byId.get(id);
    for (const next of [...(node?.dependsOn ?? []), ...(node?.kind === 'condition' ? [...node.onTrue, ...node.onFalse] : [])]) if (byId.has(next) && visit(next)) return true;
    visiting.delete(id); visited.add(id); return false;
  };
  return nodes.some((node) => visit(node.id));
}
