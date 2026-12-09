export type CollaborationMode = 'independent' | 'sequential' | 'cross_review' | 'structured_debate' | 'synthesis';
export type MessageKind = 'proposal' | 'evidence' | 'critique' | 'revision' | 'question' | 'response' | 'review' | 'synthesis';
export type DisputeStatus = 'open' | 'evidence_requested' | 'resolved' | 'unresolved' | 'escalated';
export type ReviewDecision = 'accept' | 'revise' | 'reject' | 'escalate_to_human';

export interface CollaborationPolicy {
  mode: CollaborationMode;
  maxRounds: number;
  maxMessagesPerAgent: number;
  maxParticipants: number;
  requireEvidenceForFactualClaims: boolean;
  requireIndependentReview: boolean;
  allowAgentToAgentQuestions: boolean;
}

export interface CollaborationParticipant {
  agentId: string;
  taskId: string;
  role: 'contributor' | 'reviewer' | 'synthesizer' | 'moderator';
  enabled: boolean;
}

export interface CollaborationMessage {
  id: string;
  collaborationId: string;
  taskId: string;
  agentId: string;
  round: number;
  kind: MessageKind;
  content: string;
  claimRefs: string[];
  evidenceRefs: string[];
  challengesMessageIds: string[];
  limitations: string[];
  rationaleSummary?: string;
  createdAt: string;
}

export interface DisputeRecord {
  id: string;
  collaborationId: string;
  claimRef: string;
  raisedByAgentId: string;
  againstMessageId: string;
  reason: string;
  evidenceRefs: string[];
  status: DisputeStatus;
  resolutionSummary?: string;
  resolvedByAgentId?: string;
}

export interface ReviewRecord {
  reviewerAgentId: string;
  targetMessageId: string;
  decision: ReviewDecision;
  rubric: { factualSupport: number; relevance: number; completeness: number; limitations: number };
  findings: string[];
  evidenceRefs: string[];
}

export interface CollaborationResult {
  acceptedMessageIds: string[];
  revisionMessageIds: string[];
  rejectedMessageIds: string[];
  openDisputeIds: string[];
  unresolvedLimitations: string[];
  readyForSynthesis: boolean;
}
