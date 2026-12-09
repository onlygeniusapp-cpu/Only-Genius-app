import type { DisputeRecord } from './contracts';

/** Disagreement is preserved unless a traceable resolution is supplied. */
export function resolveDispute(dispute: DisputeRecord, resolverAgentId: string, summary: string, evidenceRefs: string[]): DisputeRecord {
  if (!resolverAgentId.trim() || !summary.trim()) throw new Error('RESOLUTION_REQUIRES_ACTOR_AND_SUMMARY');
  if (dispute.status === 'resolved') throw new Error('DISPUTE_ALREADY_RESOLVED');
  if (dispute.status === 'escalated') throw new Error('ESCALATED_DISPUTE_REQUIRES_HUMAN_WORKFLOW');
  return { ...dispute, status: 'resolved', resolutionSummary: summary, resolvedByAgentId: resolverAgentId, evidenceRefs: [...new Set([...dispute.evidenceRefs, ...evidenceRefs])] };
}

export function escalateDispute(dispute: DisputeRecord): DisputeRecord {
  if (dispute.status === 'resolved') throw new Error('RESOLVED_DISPUTE_CANNOT_BE_ESCALATED');
  return { ...dispute, status: 'escalated' };
}
