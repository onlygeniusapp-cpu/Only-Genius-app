import { describe, expect, it } from 'vitest';
import { evaluateCondition } from '../src/conditions';
import { matchWorkflow, resolveConditionBranch } from '../src/workflow';
import { validateCondition, validateWorkflow } from '../src/validation';
import type { EventEnvelope } from '../src/contracts';
import type { WorkflowDefinition } from '../src/workflow-contracts';

const definition: WorkflowDefinition = {
  id: 'order-followup', version: 1,
  trigger: { eventType: 'order.created', schemaVersion: 1, condition: { op: 'eq', path: 'channel', value: 'market' } },
  nodes: [
    { id: 'validate', kind: 'task', taskType: 'order.validate', dependsOn: [], input: {}, timeoutMs: 10_000, maxAttempts: 2 },
    { id: 'notify', kind: 'emit_event', eventType: 'order.ready_for_dispatch', dependsOn: ['validate'], payload: {} },
  ], maxDurationMs: 60_000, maxConcurrentTasks: 2, enabled: true,
};
const event: EventEnvelope = {
  eventId: 'evt-1', eventType: 'order.created', schemaVersion: 1, occurredAt: '2026-12-06T00:00:00.000Z',
  aggregate: { type: 'order', id: 'order-1' }, correlationId: 'corr-1', idempotencyKey: 'order-1-created', payload: { channel: 'market' },
};

describe('workflow validation and matching', () => {
  it('accepts a bounded acyclic workflow and matches its trigger', () => {
    expect(validateWorkflow(definition)).toEqual([]);
    expect(matchWorkflow(definition, event)).toEqual({ matched: true, reason: 'matched', eligibleNodeIds: ['validate'] });
  });
  it('rejects missing dependencies, cycles and excessive retries', () => {
    const invalid: WorkflowDefinition = { ...definition, nodes: [
      { id: 'a', kind: 'task', taskType: 'a', dependsOn: ['b'], input: {}, timeoutMs: 1, maxAttempts: 99 },
      { id: 'b', kind: 'task', taskType: 'b', dependsOn: ['a'], input: {}, timeoutMs: 1, maxAttempts: 1 },
    ] };
    expect(validateWorkflow(invalid)).toContain('workflow_cycle');
    expect(validateWorkflow(invalid)).toContain('invalid_attempt_limit:a');
  });
  it('does not match disabled, mismatched or condition-false workflows', () => {
    expect(matchWorkflow({ ...definition, enabled: false }, event).reason).toBe('disabled');
    expect(matchWorkflow({ ...definition, trigger: { eventType: 'other.event', schemaVersion: 1 } }, event).reason).toBe('event_mismatch');
    expect(matchWorkflow({ ...definition, trigger: { eventType: 'order.created', schemaVersion: 1, condition: { op: 'eq', path: 'channel', value: 'direct' } } }, event).reason).toBe('condition_false');
  });
  it('evaluates bounded declarative conditions without eval', () => {
    expect(evaluateCondition({ op: 'and', conditions: [{ op: 'gte', path: 'total', value: 100 }, { op: 'exists', path: 'customer.id' }] }, { total: 120, customer: { id: 'u1' } })).toBe(true);
    expect(validateCondition({ op: 'exists', path: '__proto__.polluted' })).toContain('invalid_condition_path');
  });
  it('resolves condition branches explicitly', () => {
    const node = { id: 'gate', kind: 'condition' as const, dependsOn: [], condition: { op: 'eq' as const, path: 'approved', value: true }, onTrue: ['yes'], onFalse: ['no'] };
    expect(resolveConditionBranch(node, { approved: true })).toEqual(['yes']);
    expect(resolveConditionBranch(node, { approved: false })).toEqual(['no']);
  });
});
