import { describe, expect, it } from 'vitest';
import { createReasoningPlan } from '../src/planner';
import { validateReasoningOutput } from '../src/validator';
const base = { objective:'Evaluar una hipótesis', executionMode:'hybrid' as const, availableBudgetUsd:0.1, allowLocalRuntime:true, allowCloudRuntime:true, explicitlyGrantedToolKeys:[], explicitlyGrantedContextIds:[] };
describe('reasoning planner', () => {
  it('adds evidence and challenge stages for research', () => {
    const plan = createReasoningPlan({...base,taskType:'research'});
    expect(plan.steps.map(s=>s.stage)).toContain('gather_evidence');
    expect(plan.steps.map(s=>s.stage)).toContain('challenge');
  });
  it('never invents context or tools', () => {
    const plan = createReasoningPlan({...base,taskType:'analysis'});
    expect(plan.contextIds).toEqual([]); expect(plan.toolKeys).toEqual([]);
  });
  it('rejects absent runtime and invalid budget', () => {
    expect(()=>createReasoningPlan({...base,taskType:'general',allowLocalRuntime:false,allowCloudRuntime:false})).toThrow('NO_RUNTIME_AVAILABLE');
    expect(()=>createReasoningPlan({...base,taskType:'general',availableBudgetUsd:-1})).toThrow('INVALID_BUDGET');
  });
});
describe('reasoning output validation', () => {
  it('marks answer without source/tool evidence as insufficient', () => {
    expect(validateReasoningOutput({answer:'Análisis',evidence:[]} ).confidenceLabel).toBe('insufficient');
  });
  it('does not treat model inference as an external source', () => {
    const report = validateReasoningOutput({answer:'Conclusión',evidence:[{claim:'Inferencia',evidenceType:'model_inference',supports:'unknown',limitations:['No verificada']}]});
    expect(report.checks.find(c=>c.key==='no_claims_mislabeled_as_sources')?.passed).toBe(true);
    expect(report.confidenceLabel).toBe('insufficient');
  });
});
