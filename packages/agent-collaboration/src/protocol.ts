import type { CollaborationMessage, CollaborationParticipant, CollaborationPolicy, DisputeRecord, ReviewRecord } from './contracts';

export function validateCollaboration(policy: CollaborationPolicy, participants: CollaborationParticipant[]): string[] {
  const errors: string[] = [];
  if (!Number.isInteger(policy.maxRounds) || policy.maxRounds < 1 || policy.maxRounds > 12) errors.push('invalid_round_limit');
  if (!Number.isInteger(policy.maxMessagesPerAgent) || policy.maxMessagesPerAgent < 1 || policy.maxMessagesPerAgent > 30) errors.push('invalid_message_limit');
  if (!Number.isInteger(policy.maxParticipants) || policy.maxParticipants < 1 || policy.maxParticipants > 12) errors.push('invalid_participant_limit');
  if (participants.length > policy.maxParticipants) errors.push('participant_limit_exceeded');
  if (new Set(participants.map((p) => p.agentId)).size !== participants.length) errors.push('duplicate_participant');
  if (participants.some((p) => !p.enabled || !p.agentId.trim() || !p.taskId.trim())) errors.push('invalid_participant');
  if (participants.filter((p) => p.role === 'synthesizer').length > 1) errors.push('multiple_synthesizers');
  return errors;
}

export function validateMessage(message: CollaborationMessage, policy: CollaborationPolicy, participants: CollaborationParticipant[], prior: CollaborationMessage[]): string[] {
  const errors: string[] = [];
  const participant = participants.find((p) => p.agentId === message.agentId && p.taskId === message.taskId && p.enabled);
  if (!participant) errors.push('sender_not_authorized');
  if (!message.content.trim()) errors.push('empty_message');
  if (!Number.isInteger(message.round) || message.round < 1 || message.round > policy.maxRounds) errors.push('round_out_of_bounds');
  if (prior.filter((m) => m.agentId === message.agentId).length >= policy.maxMessagesPerAgent) errors.push('agent_message_limit_exceeded');
  if (message.challengesMessageIds.some((id) => !prior.some((m) => m.id === id && m.collaborationId === message.collaborationId))) errors.push('challenge_target_not_found');
  if (message.challengesMessageIds.length && !policy.allowAgentToAgentQuestions && message.kind === 'question') errors.push('agent_questions_disabled');
  if (policy.requireEvidenceForFactualClaims && message.claimRefs.length > 0 && message.evidenceRefs.length === 0) errors.push('claim_without_evidence');
  if (prior.some((m) => m.id === message.id)) errors.push('duplicate_message_id');
  return errors;
}

export function validateReview(review: ReviewRecord, target: CollaborationMessage, participants: CollaborationParticipant[]): string[] {
  const errors: string[] = [];
  const reviewer = participants.find((p) => p.agentId === review.reviewerAgentId && p.enabled);
  if (!reviewer || !['reviewer', 'moderator'].includes(reviewer.role)) errors.push('reviewer_not_authorized');
  if (review.reviewerAgentId === target.agentId) errors.push('self_review_forbidden');
  if (review.targetMessageId !== target.id) errors.push('review_target_mismatch');
  const scores = Object.values(review.rubric);
  if (scores.some((score) => !Number.isFinite(score) || score < 0 || score > 5)) errors.push('rubric_score_out_of_range');
  if (review.decision === 'accept' && review.findings.length > 0 && review.evidenceRefs.length === 0) errors.push('acceptance_findings_need_evidence');
  return errors;
}

export function evaluateCollaboration(messages: CollaborationMessage[], disputes: DisputeRecord[], reviews: ReviewRecord[], policy: CollaborationPolicy): { acceptedMessageIds: string[]; revisionMessageIds: string[]; rejectedMessageIds: string[]; openDisputeIds: string[]; unresolvedLimitations: string[]; readyForSynthesis: boolean } {
  const decisions = new Map(reviews.map((r) => [r.targetMessageId, r.decision]));
  const acceptedMessageIds = messages.filter((m) => decisions.get(m.id) === 'accept').map((m) => m.id);
  const revisionMessageIds = messages.filter((m) => decisions.get(m.id) === 'revise').map((m) => m.id);
  const rejectedMessageIds = messages.filter((m) => decisions.get(m.id) === 'reject').map((m) => m.id);
  const openDisputeIds = disputes.filter((d) => !['resolved'].includes(d.status)).map((d) => d.id);
  const unresolvedLimitations = [...new Set(messages.flatMap((m) => m.limitations))];
  const independentReviewSatisfied = !policy.requireIndependentReview || acceptedMessageIds.every((id) => reviews.some((r) => r.targetMessageId === id));
  const readyForSynthesis = acceptedMessageIds.length > 0 && openDisputeIds.length === 0 && independentReviewSatisfied;
  return { acceptedMessageIds, revisionMessageIds, rejectedMessageIds, openDisputeIds, unresolvedLimitations, readyForSynthesis };
}
