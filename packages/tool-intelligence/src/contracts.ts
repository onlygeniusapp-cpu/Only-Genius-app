export type ToolRisk = 'read' | 'write' | 'external_side_effect' | 'financial' | 'destructive';
export type ToolStatus = 'draft' | 'available' | 'paused' | 'disabled' | 'retired';
export type ToolApprovalMode = 'never' | 'policy' | 'always';
export type ToolRunStatus = 'proposed' | 'awaiting_approval' | 'authorized' | 'running' | 'succeeded' | 'failed' | 'denied' | 'cancelled' | 'timed_out';

export interface ToolParameter { name: string; type: 'string' | 'number' | 'boolean' | 'object' | 'array'; required: boolean; maxLength?: number; enum?: Array<string | number | boolean> }
export interface ToolDefinition {
  key: string; version: string; description: string; status: ToolStatus; risk: ToolRisk;
  input: ToolParameter[]; outputDescription: string; allowedAgentRoles: string[];
  requiredPermissions: string[]; scopes: string[]; approvalMode: ToolApprovalMode;
  timeoutMs: number; maxCallsPerTask: number; maxOutputBytes: number;
  executionTarget: 'server' | 'local' | 'client' | 'human'; idempotent: boolean;
  provenance: { owner: string; source: string; reviewedAt?: string; checksum?: string };
}
export interface ToolInvocation {
  id: string; taskId: string; agentId: string; toolKey: string; toolVersion: string;
  arguments: Record<string, unknown>; requestedAt: string; requestedPermissions: string[];
  contextGrantIds: string[]; status: ToolRunStatus;
}
export interface ToolExecutionPolicy {
  enabledToolKeys: string[]; allowedRiskLevels: ToolRisk[]; allowedScopes: string[];
  allowedAgentIds: string[]; maxCallsPerTask: number; maxTimeoutMs: number;
  maxOutputBytes: number; requireApprovalForRisk: ToolRisk[]; approvalMode: ToolApprovalMode;
  allowExternalNetwork: boolean; allowDestructive: boolean;
}
export interface ToolDecision { allowed: boolean; requiresApproval: boolean; reasons: string[] }
export interface ToolResultEnvelope {
  invocationId: string; status: 'succeeded' | 'failed'; output?: unknown; outputBytes: number;
  untrusted: true; receivedAt: string; errorCode?: string;
}
