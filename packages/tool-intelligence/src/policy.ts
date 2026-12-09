import type { ToolDecision, ToolDefinition, ToolExecutionPolicy, ToolInvocation } from './contracts';
import { validateArguments, invocationMatchesDefinition } from './validate';

export function evaluateToolInvocation(invocation: ToolInvocation, tool: ToolDefinition, policy: ToolExecutionPolicy, callsAlreadyMade: number): ToolDecision {
  const reasons: string[] = [];
  if (!invocationMatchesDefinition(invocation, tool)) reasons.push('tool_version_mismatch');
  if (tool.status !== 'available' || !policy.enabledToolKeys.includes(tool.key)) reasons.push('tool_not_enabled');
  if (!policy.allowedAgentIds.includes(invocation.agentId)) reasons.push('agent_not_allowed');
  if (!tool.risk || !policy.allowedRiskLevels.includes(tool.risk)) reasons.push('risk_not_allowed');
  if (!tool.scopes.every((scope) => policy.allowedScopes.includes(scope))) reasons.push('scope_not_allowed');
  if (!tool.requiredPermissions.every((permission) => invocation.requestedPermissions.includes(permission))) reasons.push('permission_missing');
  if (tool.executionTarget === 'server' && !policy.allowExternalNetwork && tool.scopes.includes('network:external')) reasons.push('external_network_disabled');
  if (tool.risk === 'destructive' && !policy.allowDestructive) reasons.push('destructive_action_disabled');
  if (callsAlreadyMade >= Math.min(tool.maxCallsPerTask, policy.maxCallsPerTask)) reasons.push('call_limit_reached');
  if (tool.timeoutMs > policy.maxTimeoutMs) reasons.push('timeout_exceeds_policy');
  if (tool.maxOutputBytes > policy.maxOutputBytes) reasons.push('output_limit_exceeds_policy');
  reasons.push(...validateArguments(tool, invocation.arguments));
  const requiresApproval = policy.approvalMode === 'always' || tool.approvalMode === 'always'
    || policy.requireApprovalForRisk.includes(tool.risk)
    || (policy.approvalMode === 'policy' && tool.approvalMode === 'policy');
  return { allowed: reasons.length === 0, requiresApproval: reasons.length === 0 && requiresApproval, reasons };
}
