import type { CollaborationMessage, CollaborationResult, DisputeRecord, ReviewRecord } from './contracts';

export interface SynthesisInput { messages: CollaborationMessage[]; disputes: DisputeRecord[]; reviews: ReviewRecord[]; result: CollaborationResult }
export interface SynthesisBrief { supportedContributions: Array<{ messageId: string; agentId: string; summary: string; evidenceRefs: string[] }>; disagreements: Array<{ disputeId: string; claimRef: string; status: string; reason: string }>; limitations: string[]; status: 'ready' | 'blocked' }

/** Produces an evidence-indexed brief, not hidden chain-of-thought or an automatic truth verdict. */
export function buildSynthesisBrief(input: SynthesisInput): SynthesisBrief {
  const supportedContributions = input.messages
    .filter((m) => input.result.acceptedMessageIds.includes(m.id))
    .map((m) => ({ messageId: m.id, agentId: m.agentId, summary: m.content, evidenceRefs: [...m.evidenceRefs] }));
  const disagreements = input.disputes.filter((d) => d.status !== 'resolved').map((d) => ({ disputeId: d.id, claimRef: d.claimRef, status: d.status, reason: d.reason }));
  return {
    supportedContributions,
    disagreements,
    limitations: [...new Set(input.result.unresolvedLimitations)],
    status: input.result.readyForSynthesis && supportedContributions.length > 0 ? 'ready' : 'blocked',
  };
}
