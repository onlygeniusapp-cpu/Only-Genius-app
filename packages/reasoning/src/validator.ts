import type { EvidenceRecord, ValidationReport } from './contracts';
export function validateReasoningOutput(input: { answer: string; evidence: EvidenceRecord[]; unresolvedQuestions?: string[] }): ValidationReport {
  const checks = [
    { key:'non_empty_answer', passed:input.answer.trim().length > 0, explanation:'La respuesta contiene contenido.' },
    { key:'claims_have_traceability', passed:input.evidence.every(e => e.claim.trim().length > 0 && e.limitations.every(x => typeof x === 'string')), explanation:'Las afirmaciones registradas tienen descripción y limitaciones explícitas.' },
    { key:'no_claims_mislabeled_as_sources', passed:input.evidence.every(e => e.evidenceType !== 'model_inference' || !e.sourceRef), explanation:'Una inferencia del modelo no se etiqueta como fuente externa.' },
  ];
  const unresolvedQuestions = input.unresolvedQuestions ?? [];
  const grounded = input.evidence.filter(e => e.evidenceType === 'source' || e.evidenceType === 'tool_result');
  const unknown = input.evidence.some(e => e.supports === 'unknown' || e.supports === 'mixed');
  const confidenceLabel = grounded.length === 0 ? 'insufficient' : unknown || unresolvedQuestions.length ? 'moderate' : 'high';
  return { passed:checks.every(c => c.passed), checks, unresolvedQuestions, confidenceLabel };
}
