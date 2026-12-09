import { describe, expect, it } from 'vitest';
import { acceptContribution, agentEligible, aggregateContributions, assignAgents, canDelegate, toolsForTask, validateAgent } from '../src';
import type { AgentDefinition, AgentNetworkPolicy, AgentTask } from '../src';

const agent: AgentDefinition = { id: 'evidence-1', name: 'Evidence analyst', role: 'evidence_analyst', description: 'Checks evidence traceability', version: '1.0.0', target: 'local', status: 'available', capabilities: [{ key: 'evidence.traceable', proficiency: 'verified', evidenceRefs: ['audit-1'] }], supportedTaskTypes: ['verification'], trustLevel: 'reviewed', privacyScopes: ['private'], toolKeys: ['web.search'], createdAt: '2026-12-05T00:00:00Z' };
const policy: AgentNetworkPolicy = { allowedAgentIds: ['evidence-1'], allowedTargets: ['local'], allowedToolKeys: ['web.search'], allowedPrivacyScopes: ['private'], maxActiveAgents: 2, maxDelegationDepth: 2, requireReviewedAgentsForSensitiveTasks: true, humanApprovalRequiredForTools: true };
const task: AgentTask = { id: 't1', objective: 'Verify claims', taskType: 'verification', requiredCapabilities: ['evidence.traceable'], complexity: 4, privacyScope: 'private', allowedTargets: ['local'], allowedToolKeys: ['web.search'], contextGrantIds: ['ctx-1'], requiresHumanApproval: false, maxDelegationDepth: 2, status: 'proposed' };

describe('agent network', () => {
  it('validates reviewed capabilities against evidence', () => { expect(validateAgent(agent)).toEqual([]); expect(agentEligible(agent, task, policy)).toBe(true); });
  it('assigns only explicitly allowed agents within concurrency limits', () => { expect(assignAgents(task, [agent], policy)).toHaveLength(1); expect(assignAgents(task, [agent], policy, 2)).toHaveLength(0); });
  it('does not expand grants during delegation', () => {
    const child = { ...task, id: 't2', parentTaskId: 't1', maxDelegationDepth: 1, contextGrantIds: ['ctx-1'] };
    expect(canDelegate(task, child, policy)).toBe(true);
    expect(canDelegate(task, { ...child, contextGrantIds: ['ctx-2'] }, policy)).toBe(false);
  });
  it('withholds tools when approval is required', () => { expect(toolsForTask(agent, { ...task, requiresHumanApproval: true }, policy)).toEqual([]); });
  it('requires evidence for traceability-sensitive contributions', () => {
    const contribution = { agentId: agent.id, taskId: task.id, summary: 'Checked source chain', evidenceRefs: [], limitations: ['Dataset incomplete'], confidence: 'medium' as const, status: 'submitted' as const };
    expect(acceptContribution(contribution, agent, task).accepted).toBe(false);
    expect(aggregateContributions([contribution]).unresolvedLimitations).toContain('Dataset incomplete');
  });
});
