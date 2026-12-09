import type { Condition, JsonValue } from './workflow-contracts';

function readPath(payload: unknown, path: string): unknown {
  let current: unknown = payload;
  for (const segment of path.split('.')) {
    if (['__proto__', 'prototype', 'constructor'].includes(segment)) return undefined;
    if (!current || typeof current !== 'object' || Array.isArray(current)) return undefined;
    current = (current as Record<string, unknown>)[segment];
  }
  return current;
}

export function evaluateCondition(condition: Condition, payload: JsonValue): boolean {
  switch (condition.op) {
    case 'exists': return readPath(payload, condition.path) !== undefined && readPath(payload, condition.path) !== null;
    case 'eq': return readPath(payload, condition.path) === condition.value;
    case 'neq': return readPath(payload, condition.path) !== condition.value;
    case 'gt': return typeof readPath(payload, condition.path) === 'number' && (readPath(payload, condition.path) as number) > condition.value;
    case 'gte': return typeof readPath(payload, condition.path) === 'number' && (readPath(payload, condition.path) as number) >= condition.value;
    case 'lt': return typeof readPath(payload, condition.path) === 'number' && (readPath(payload, condition.path) as number) < condition.value;
    case 'lte': return typeof readPath(payload, condition.path) === 'number' && (readPath(payload, condition.path) as number) <= condition.value;
    case 'and': return condition.conditions.every((child) => evaluateCondition(child, payload));
    case 'or': return condition.conditions.some((child) => evaluateCondition(child, payload));
    case 'not': return !evaluateCondition(condition.condition, payload);
  }
}
