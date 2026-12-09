import type { AgentAssignment, AgentDefinition, AgentNetworkPolicy, AgentTask } from './contracts';
import { agentEligible } from './registry';

/** Deterministic assignment. It never broadens grants or invents missing capabilities. */
export function assignAgents(task: AgentTask, agents: AgentDefinition[], policy: AgentNetworkPolicy, activeCount = 0): AgentAssignment[] {
  if (activeCount >= Math.max(1, policy.maxActiveAgents)) return [];
  if (task.parentTaskId && task.maxDelegationDepth > policy.maxDelegationDepth) return [];
  const eligible = agents.filter((agent) => agentEligible(agent, task, policy));
  eligible.sort((a, b) => {
    const aVerified = a.capabilities.filter((c) => c.proficiency === 'verified').length;
    const bVerified = b.capabilities.filter((c) => c.proficiency === 'verified').length;
    return Number(b.trustLevel === 'reviewed') - Number(a.trustLevel === 'reviewed')
      || bVerified - aVerified || a.id.localeCompare(b.id);
  });
  const chosen = eligible.slice(0, Math.max(0, policy.maxActiveAgents - activeCount));
  return chosen.map((agent) => ({ taskId: task.id, agentId: agent.id, reason: `eligible_${agent.trustLevel}_capability_match`, missingCapabilities: [] }));
}

export function canDelegate(parent: AgentTask, child: AgentTask, policy: AgentNetworkPolicy): boolean {
  if (child.parentTaskId !== parent.id) return false;
  if (parent.maxDelegationDepth <= 0 || child.maxDelegationDepth !== parent.maxDelegationDepth - 1) return false;
  if (child.maxDelegationDepth > policy.maxDelegationDepth) return false;
  if (!child.requiredCapabilities.every((cap) => parent.requiredCapabilities.includes(cap))) return false;
  if (!child.allowedToolKeys.every((key) => parent.allowedToolKeys.includes(key) && policy.allowedToolKeys.includes(key))) return false;
  if (!child.contextGrantIds.every((id) => parent.contextGrantIds.includes(id))) return false;
  return child.privacyScope === parent.privacyScope && child.allowedTargets.every((target) => parent.allowedTargets.includes(target));
}
