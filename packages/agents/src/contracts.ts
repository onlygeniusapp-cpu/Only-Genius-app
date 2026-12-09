export type AgentRisk = 'low' | 'medium' | 'high' | 'critical';
export type ContextScope = 'current_request' | 'current_resource' | 'explicitly_shared_memory' | 'public_knowledge';

export interface AgentDefinition {
  key: string;
  version: number;
  displayName: string;
  owningModule: string;
  enabled: boolean;
  riskLevel: AgentRisk;
  allowedTools: readonly string[];
  allowedContextScopes: readonly ContextScope[];
  requiresUserInvocation: boolean;
}

export interface AgentInvocation {
  requestId: string;
  actorUserId: string;
  agentKey: string;
  resourceRef?: string;
  requestedToolNames: readonly string[];
  context: readonly { ref: string; scope: ContextScope }[];
  userInvoked: boolean;
}

export function authorizeAgentInvocation(agent: AgentDefinition, invocation: AgentInvocation): void {
  if (!agent.enabled) throw new Error('AGENT_DISABLED');
  if (agent.key !== invocation.agentKey) throw new Error('AGENT_IDENTITY_MISMATCH');
  if (agent.requiresUserInvocation && !invocation.userInvoked) throw new Error('USER_INVOCATION_REQUIRED');
  if (invocation.requestedToolNames.some((tool) => !agent.allowedTools.includes(tool))) throw new Error('TOOL_NOT_ALLOWED');
  if (invocation.context.some((item) => !agent.allowedContextScopes.includes(item.scope))) throw new Error('CONTEXT_SCOPE_NOT_ALLOWED');
  if (invocation.context.some((item) => item.scope === 'explicitly_shared_memory') && !invocation.resourceRef) throw new Error('SHARED_MEMORY_REQUIRES_RESOURCE_SCOPE');
}
