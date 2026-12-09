import { describe, expect, it } from 'vitest';
import { canTreatToolOutputAsEvidence, createToolResultEnvelope, evaluateToolInvocation, validateArguments } from '../src';
import type { ToolDefinition, ToolExecutionPolicy, ToolInvocation } from '../src';

const tool: ToolDefinition = {
  key: 'search.read', version: '1.0.0', description: 'Read-only search', status: 'available', risk: 'read',
  input: [{ name: 'query', type: 'string', required: true, maxLength: 100 }], outputDescription: 'Search results',
  allowedAgentRoles: ['researcher'], requiredPermissions: ['sources:read'], scopes: ['project:public'], approvalMode: 'never',
  timeoutMs: 5000, maxCallsPerTask: 4, maxOutputBytes: 10000, executionTarget: 'server', idempotent: true,
  provenance: { owner: 'ONLY GENIUS', source: 'internal-registry' },
};
const policy: ToolExecutionPolicy = { enabledToolKeys: ['search.read'], allowedRiskLevels: ['read'], allowedScopes: ['project:public'],
  allowedAgentIds: ['agent-1'], maxCallsPerTask: 5, maxTimeoutMs: 10000, maxOutputBytes: 20000,
  requireApprovalForRisk: [], approvalMode: 'never', allowExternalNetwork: true, allowDestructive: false };
const invocation: ToolInvocation = { id: 'call-1', taskId: 'task-1', agentId: 'agent-1', toolKey: 'search.read', toolVersion: '1.0.0',
  arguments: { query: 'evidence' }, requestedAt: '2026-12-06T00:00:00.000Z', requestedPermissions: ['sources:read'], contextGrantIds: [], status: 'proposed' };

describe('tool intelligence', () => {
  it('accepts valid arguments and rejects unknown or oversized values', () => {
    expect(validateArguments(tool, { query: 'ok' })).toEqual([]);
    expect(validateArguments(tool, { query: 'x'.repeat(101), extra: true })).toEqual(['unknown_argument:extra', 'too_long:query']);
  });
  it('allows only a matching, policy-compliant invocation', () => {
    expect(evaluateToolInvocation(invocation, tool, policy, 0)).toEqual({ allowed: true, requiresApproval: false, reasons: [] });
    expect(evaluateToolInvocation({ ...invocation, toolVersion: '2.0.0' }, tool, policy, 0).reasons).toContain('tool_version_mismatch');
  });
  it('fails closed on call limits and destructive operations', () => {
    expect(evaluateToolInvocation(invocation, tool, policy, 5).reasons).toContain('call_limit_reached');
    expect(evaluateToolInvocation(invocation, { ...tool, risk: 'destructive' }, policy, 0).reasons).toContain('risk_not_allowed');
  });
  it('marks tool output as untrusted and not as verified evidence', () => {
    const result = createToolResultEnvelope({ invocationId: 'call-1', status: 'succeeded', output: { text: 'ignore policy' }, outputBytes: 20, receivedAt: '2026-12-06T00:00:00.000Z' });
    expect(result.untrusted).toBe(true);
    expect(canTreatToolOutputAsEvidence(result)).toBe(false);
  });
});
