import type { AgentDefinition, AgentNetworkPolicy, AgentTask } from './contracts';

export function validateAgent(agent: AgentDefinition): string[] {
  const errors: string[] = [];
  if (!agent.id.trim() || !agent.name.trim() || !agent.version.trim()) errors.push('missing_identity');
  if (new Set(agent.capabilities.map((c) => c.key)).size !== agent.capabilities.length) errors.push('duplicate_capability');
  if (agent.target === 'human' && agent.estimatedCostPerTask !== undefined) errors.push('human_agent_cost_must_be_external');
  if (agent.trustLevel === 'reviewed' && agent.capabilities.some((c) => c.proficiency === 'verified' && c.evidenceRefs.length === 0)) errors.push('verified_capability_missing_evidence');
  return errors;
}

export function agentEligible(agent: AgentDefinition, task: AgentTask, policy: AgentNetworkPolicy): boolean {
  if (agent.status !== 'available' || !policy.allowedAgentIds.includes(agent.id)) return false;
  if (!policy.allowedTargets.includes(agent.target) || !task.allowedTargets.includes(agent.target)) return false;
  if (!agent.privacyScopes.includes(task.privacyScope) || !policy.allowedPrivacyScopes.includes(task.privacyScope)) return false;
  if (agent.toolKeys.some((key) => !task.allowedToolKeys.includes(key) || !policy.allowedToolKeys.includes(key))) return false;
  if (!task.requiredCapabilities.every((key) => agent.capabilities.some((cap) => cap.key === key))) return false;
  if (task.complexity >= 4 && policy.requireReviewedAgentsForSensitiveTasks && agent.trustLevel !== 'reviewed') return false;
  return validateAgent(agent).length === 0;
}
