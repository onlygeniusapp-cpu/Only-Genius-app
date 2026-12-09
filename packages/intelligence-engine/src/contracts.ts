export type IntelligenceMode = 'answer' | 'reason' | 'research' | 'teach' | 'debate' | 'plan' | 'create';
export type ConfidenceLevel = 'high' | 'medium' | 'low' | 'unknown';
export interface IntelligenceRequest {
  prompt: string;
  mode?: IntelligenceMode;
  locale?: string;
  audience?: 'general' | 'beginner' | 'advanced' | 'expert';
  context?: string;
  constraints?: readonly string[];
}
export interface IntelligencePlan {
  mode: IntelligenceMode;
  intent: string;
  requiredBehaviors: readonly string[];
  responseShape: readonly string[];
  needsExternalResearch: boolean;
  needsClarification: boolean;
}
export interface IntelligenceResponseEnvelope {
  answer: string;
  confidence: ConfidenceLevel;
  evidenceStatus: 'provided' | 'externally_verified' | 'reasoned' | 'insufficient';
  assumptions: readonly string[];
  openQuestions: readonly string[];
  nextActions: readonly string[];
}
