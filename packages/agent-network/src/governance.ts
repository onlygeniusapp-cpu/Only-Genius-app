import type { AgentContribution, AgentDefinition, AgentNetworkPolicy, AgentTask } from './contracts';

export function toolsForTask(agent: AgentDefinition, task: AgentTask, policy: AgentNetworkPolicy): string[] {
  if (task.requiresHumanApproval && policy.humanApprovalRequiredForTools) return [];
  return agent.toolKeys.filter((key) => task.allowedToolKeys.includes(key) && policy.allowedToolKeys.includes(key));
}

export function acceptContribution(contribution: AgentContribution, agent: AgentDefinition, task: AgentTask): { accepted: boolean; reasons: string[] } {
  const reasons: string[] = [];
  if (contribution.agentId !== agent.id || contribution.taskId !== task.id) reasons.push('identity_mismatch');
  if (!contribution.summary.trim()) reasons.push('empty_summary');
  if (task.requiredCapabilities.includes('evidence.traceable') && contribution.evidenceRefs.length === 0) reasons.push('missing_traceable_evidence');
  if (contribution.status !== 'submitted') reasons.push('contribution_not_submitted');
  return { accepted: reasons.length === 0, reasons };
}

export function aggregateContributions(contributions: AgentContribution[]): { contributions: AgentContribution[]; unresolvedLimitations: string[]; evidenceRefs: string[] } {
  return {
    contributions: [...contributions],
    unresolvedLimitations: [...new Set(contributions.flatMap((c) => c.limitations))],
    evidenceRefs: [...new Set(contributions.flatMap((c) => c.evidenceRefs))],
  };
}
