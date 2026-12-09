import type { EventEnvelope } from './contracts';
import { evaluateCondition } from './conditions';
import type { JsonValue, WorkflowDefinition, WorkflowNode } from './workflow-contracts';
import { validateWorkflow } from './validation';

export type WorkflowMatch = { matched: boolean; reason: 'matched' | 'disabled' | 'event_mismatch' | 'version_mismatch' | 'condition_false' | 'invalid_definition'; eligibleNodeIds: string[] };

export function matchWorkflow(definition: WorkflowDefinition, event: EventEnvelope): WorkflowMatch {
  if (validateWorkflow(definition).length) return { matched: false, reason: 'invalid_definition', eligibleNodeIds: [] };
  if (!definition.enabled) return { matched: false, reason: 'disabled', eligibleNodeIds: [] };
  if (definition.trigger.eventType !== event.eventType) return { matched: false, reason: 'event_mismatch', eligibleNodeIds: [] };
  if (definition.trigger.schemaVersion !== event.schemaVersion) return { matched: false, reason: 'version_mismatch', eligibleNodeIds: [] };
  if (definition.trigger.condition && !evaluateCondition(definition.trigger.condition, event.payload as JsonValue)) return { matched: false, reason: 'condition_false', eligibleNodeIds: [] };
  return { matched: true, reason: 'matched', eligibleNodeIds: definition.nodes.filter((node) => node.dependsOn.length === 0).map((node) => node.id) };
}

export function resolveConditionBranch(node: Extract<WorkflowNode, { kind: 'condition' }>, payload: Parameters<typeof evaluateCondition>[1]): string[] {
  return evaluateCondition(node.condition, payload) ? [...node.onTrue] : [...node.onFalse];
}
