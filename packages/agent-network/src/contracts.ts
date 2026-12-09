export type AgentRole = 'my_genius' | 'tutor' | 'researcher' | 'analyst' | 'debater' | 'evidence_analyst' | 'methodologist' | 'synthesizer' | 'moderator' | 'expert_reviewer' | 'custom';
export type AgentExecutionTarget = 'local' | 'cloud' | 'human';
export type AgentStatus = 'draft' | 'available' | 'busy' | 'paused' | 'disabled' | 'retired';
export type AgentTaskStatus = 'proposed' | 'queued' | 'running' | 'awaiting_review' | 'succeeded' | 'failed' | 'cancelled';

export interface AgentCapability { key: string; proficiency: 'basic' | 'intermediate' | 'advanced' | 'verified'; evidenceRefs: string[] }
export interface AgentDefinition {
  id: string; name: string; role: AgentRole; description: string; version: string;
  target: AgentExecutionTarget; status: AgentStatus; capabilities: AgentCapability[];
  supportedTaskTypes: string[]; maxContextTokens?: number; estimatedCostPerTask?: number;
  trustLevel: 'unverified' | 'tested' | 'reviewed'; ownerUserId?: string;
  privacyScopes: string[]; toolKeys: string[]; createdAt: string;
}
export interface AgentTask {
  id: string; objective: string; taskType: string; requiredCapabilities: string[];
  complexity: 1 | 2 | 3 | 4 | 5; privacyScope: string; allowedTargets: AgentExecutionTarget[];
  allowedToolKeys: string[]; contextGrantIds: string[]; requiresHumanApproval: boolean;
  maxDelegationDepth: number; parentTaskId?: string; status: AgentTaskStatus;
}
export interface AgentAssignment { taskId: string; agentId: string; reason: string; missingCapabilities: string[] }
export interface AgentContribution { agentId: string; taskId: string; summary: string; outputRef?: string; evidenceRefs: string[]; limitations: string[]; confidence: 'low' | 'medium' | 'high'; status: 'submitted' | 'accepted' | 'rejected' }
export interface AgentNetworkPolicy {
  allowedAgentIds: string[]; allowedTargets: AgentExecutionTarget[]; allowedToolKeys: string[];
  allowedPrivacyScopes: string[]; maxActiveAgents: number; maxDelegationDepth: number;
  requireReviewedAgentsForSensitiveTasks: boolean; humanApprovalRequiredForTools: boolean;
}
