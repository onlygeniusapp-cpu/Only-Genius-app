export type EpistemicStatus =
  | 'established_fact'
  | 'provisional_evidence'
  | 'hypothesis'
  | 'scientific_theory'
  | 'interpretation'
  | 'opinion'
  | 'controversial'
  | 'refuted'
  | 'unknown';

export type ClaimType = 'descriptive' | 'causal' | 'predictive' | 'normative' | 'interpretive' | 'mathematical';
export type EvidenceRole = 'supports' | 'contradicts' | 'contextualizes' | 'methodological_limit' | 'replication';
export type RelationType = 'causal' | 'mathematical' | 'historical' | 'conceptual' | 'empirical' | 'contradicts' | 'supports' | 'part_of' | 'depends_on' | 'analogous' | 'hypothetical';

export interface KnowledgeClaim {
  id: string;
  claimText: string;
  claimType: ClaimType;
  epistemicStatus: EpistemicStatus;
  confidence?: number;
  confidenceBasis?: string;
  scopeNote?: string;
  version: number;
}

export interface KnowledgeEvidenceLink {
  claimId: string;
  sourceId: string;
  role: EvidenceRole;
  locator?: string;
  interpretation?: string;
  limitations?: string;
  qualityDimensions: Record<string, unknown>;
}

export interface KnowledgeRelation {
  fromConceptId: string;
  toConceptId: string;
  relationType: RelationType;
  directionality: 'directed' | 'symmetric';
  epistemicStatus: 'established' | 'supported' | 'provisional' | 'hypothetical' | 'disputed' | 'rejected';
}

export interface KnowledgeProposal {
  id: string;
  targetType: 'domain' | 'concept' | 'relation' | 'claim' | 'source' | 'evidence';
  operation: 'create' | 'update' | 'merge' | 'deprecate' | 'reclassify' | 'link_evidence';
  rationale: string;
  status: 'submitted' | 'under_review' | 'accepted' | 'rejected' | 'withdrawn' | 'superseded';
}
