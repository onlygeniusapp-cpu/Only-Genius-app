export type SafetyRisk = 'none'|'abuse'|'privacy'|'age_safety'|'self_harm'|'violence'|'sexual_safety'|'cybersecurity'|'integrity'|'unknown';
export type SafetyDecision = 'allow'|'warn'|'limit'|'block'|'escalate'|'human_review';
export type SafetyActor = 'automated_rule'|'ai_classifier'|'human_reviewer'|'system';
export interface SafetyAssessmentInput {
  subjectUserId?: string;
  targetType: 'user'|'message'|'agent_output'|'file'|'room'|'tool_call'|'other';
  targetRef?: string;
  risk: SafetyRisk;
  policyKey: string;
  policyVersion: string;
  rationaleCode: string;
  actorType: SafetyActor;
  correlationId?: string;
  requiresHumanReview?: boolean;
}
export interface SafetyAssessment { decision: SafetyDecision; risk: SafetyRisk; rationaleCode: string; appealAvailable: boolean; }
export interface AgentToolSafetyContext { userVerified: boolean; accountActive: boolean; toolExplicitlyGranted: boolean; resourcePermissionGranted: boolean; ageEligible: boolean; } 
