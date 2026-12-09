import type { AgentToolSafetyContext, SafetyAssessment, SafetyAssessmentInput } from './contracts';

// Deterministic guardrails only. This is not a semantic content classifier.
export function assessSafety(input: SafetyAssessmentInput): SafetyAssessment {
  if (input.requiresHumanReview || input.risk === 'unknown') return { decision: 'human_review', risk: input.risk, rationaleCode: input.rationaleCode, appealAvailable: true };
  if (input.risk === 'none') return { decision: 'allow', risk: input.risk, rationaleCode: input.rationaleCode, appealAvailable: false };
  if (input.risk === 'privacy' || input.risk === 'age_safety' || input.risk === 'sexual_safety') return { decision: 'limit', risk: input.risk, rationaleCode: input.rationaleCode, appealAvailable: true };
  if (input.risk === 'violence' || input.risk === 'self_harm' || input.risk === 'cybersecurity') return { decision: 'escalate', risk: input.risk, rationaleCode: input.rationaleCode, appealAvailable: true };
  return { decision: 'warn', risk: input.risk, rationaleCode: input.rationaleCode, appealAvailable: true };
}

export function canInvokeAgentTool(ctx: AgentToolSafetyContext): boolean {
  return ctx.userVerified && ctx.accountActive && ctx.toolExplicitlyGranted && ctx.resourcePermissionGranted && ctx.ageEligible;
}
