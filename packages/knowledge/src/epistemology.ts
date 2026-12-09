import type { EpistemicStatus } from './contracts';

export const EPISTEMIC_LABELS: Record<EpistemicStatus, string> = {
  established_fact: 'Hecho establecido',
  provisional_evidence: 'Evidencia provisional',
  hypothesis: 'Hipótesis',
  scientific_theory: 'Teoría científica',
  interpretation: 'Interpretación',
  opinion: 'Opinión',
  controversial: 'Controvertido',
  refuted: 'Refutado',
  unknown: 'Desconocido',
};

export function canClaimBePresentedAsEstablished(status: EpistemicStatus): boolean {
  return status === 'established_fact';
}

export function validateConfidence(value: number | undefined): boolean {
  return value === undefined || (Number.isFinite(value) && value >= 0 && value <= 1);
}

export function evidenceBalance(roles: readonly ('supports' | 'contradicts' | 'contextualizes' | 'methodological_limit' | 'replication')[]) {
  return {
    supporting: roles.filter((r) => r === 'supports').length,
    contradicting: roles.filter((r) => r === 'contradicts').length,
    contextual: roles.filter((r) => r === 'contextualizes').length,
    limitations: roles.filter((r) => r === 'methodological_limit').length,
    replications: roles.filter((r) => r === 'replication').length,
  };
}
