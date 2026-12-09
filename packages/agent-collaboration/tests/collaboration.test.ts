import { describe, expect, it } from 'vitest';
import { buildSynthesisBrief, evaluateCollaboration, escalateDispute, resolveDispute, validateMessage, validateReview, type CollaborationMessage, type CollaborationParticipant, type CollaborationPolicy, type DisputeRecord, type ReviewRecord } from '../src';

const policy: CollaborationPolicy = { mode: 'cross_review', maxRounds: 4, maxMessagesPerAgent: 5, maxParticipants: 4, requireEvidenceForFactualClaims: true, requireIndependentReview: true, allowAgentToAgentQuestions: true };
const participants: CollaborationParticipant[] = [
  { agentId: 'a', taskId: 't', role: 'contributor', enabled: true },
  { agentId: 'b', taskId: 't', role: 'reviewer', enabled: true },
];
const message: CollaborationMessage = { id: 'm1', collaborationId: 'c', taskId: 't', agentId: 'a', round: 1, kind: 'proposal', content: 'Conclusión provisional', claimRefs: ['claim:1'], evidenceRefs: ['source:1'], challengesMessageIds: [], limitations: ['Muestra pequeña'], createdAt: '2026-12-05T00:00:00Z' };
const review: ReviewRecord = { reviewerAgentId: 'b', targetMessageId: 'm1', decision: 'accept', rubric: { factualSupport: 4, relevance: 5, completeness: 3, limitations: 4 }, findings: [], evidenceRefs: ['source:1'] };
const dispute: DisputeRecord = { id: 'd1', collaborationId: 'c', claimRef: 'claim:1', raisedByAgentId: 'b', againstMessageId: 'm1', reason: 'Fuente alternativa pendiente', evidenceRefs: [], status: 'open' };

describe('agent collaboration', () => {
  it('requires evidence for factual claims', () => expect(validateMessage({ ...message, evidenceRefs: [] }, policy, participants, [])).toContain('claim_without_evidence'));
  it('prevents self-review and invalid rubric scores', () => {
    expect(validateReview({ ...review, reviewerAgentId: 'a' }, message, participants)).toContain('reviewer_not_authorized');
    expect(validateReview({ ...review, rubric: { ...review.rubric, relevance: 8 } }, message, participants)).toContain('rubric_score_out_of_range');
  });
  it('blocks synthesis while a dispute remains open', () => {
    const result = evaluateCollaboration([message], [dispute], [review], policy);
    expect(result.readyForSynthesis).toBe(false);
    expect(buildSynthesisBrief({ messages: [message], disputes: [dispute], reviews: [review], result }).status).toBe('blocked');
  });
  it('resolves disputes with an accountable summary and preserves evidence refs', () => {
    const resolved = resolveDispute(dispute, 'b', 'Se acepta la limitación y se reduce el alcance de la conclusión.', ['source:2']);
    expect(resolved.status).toBe('resolved');
    expect(resolved.evidenceRefs).toEqual(['source:2']);
  });
  it('does not let an agent resolve an escalated dispute', () => expect(() => resolveDispute(escalateDispute(dispute), 'a', 'Cerrado', [])).toThrow('ESCALATED_DISPUTE_REQUIRES_HUMAN_WORKFLOW'));
});
