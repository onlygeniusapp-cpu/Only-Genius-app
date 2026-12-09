import { describe, expect, it } from 'vitest';
import { createBudgetLedger, reserveBudget, settleBudget } from '../src/budget';
import { createPlan } from '../src/planner';
import { routeStep } from '../src/router';
import { readySteps, validatePlan } from '../src/scheduler';
import type { RouteCandidate } from '../src/contracts';

const request = {
  id: 'req-1', objective: 'Compare evidence', taskType: 'research' as const, complexity: 4 as const,
  executionMode: 'local_first' as const, allowLocal: true, allowCloud: true, allowParallel: true,
  maxParallelSteps: 3, budgetLimit: 0.1, explicitlyGrantedToolKeys: [], explicitlyGrantedContextIds: [],
};

describe('adaptive orchestrator', () => {
  it('creates a valid dependency plan and starts only roots', () => {
    const plan = createPlan(request);
    expect(validatePlan(plan)).toEqual([]);
    expect(readySteps(plan, {}, 0).map((step) => step.id)).toEqual(['understand']);
  });
  it('does not route to unverified or unmeasured candidates', () => {
    const plan = createPlan(request);
    const step = plan.steps[0];
    const candidates: RouteCandidate[] = [
      { id: 'bad', target: 'local', modelId: 'm1', capabilities: ['text.generate'], verified: false, eligible: true, estimatedCost: 0, estimatedLatencyMs: 5, qualityEvidence: 'measured', qualityScore: 0.9 },
      { id: 'unknown', target: 'cloud', modelId: 'm2', capabilities: ['text.generate'], verified: true, eligible: true, estimatedCost: 0, estimatedLatencyMs: 5, qualityEvidence: 'estimated', qualityScore: 0.9 },
    ];
    expect(routeStep(step, candidates, request, 1).candidateId).toBeUndefined();
  });
  it('enforces budget reservations and settles actual spend', () => {
    let ledger = createBudgetLedger(0.05);
    ledger = reserveBudget(ledger, 0.03)!;
    expect(reserveBudget(ledger, 0.03)).toBeNull();
    ledger = settleBudget(ledger, 0.03, 0.02);
    expect(ledger.spentMicros).toBe(20_000);
    expect(ledger.reservedMicros).toBe(0);
  });
  it('detects dependency cycles', () => {
    const plan = createPlan(request);
    plan.steps[0].dependsOn = ['synthesize'];
    expect(validatePlan(plan).some((error) => error.startsWith('dependency_cycle'))).toBe(true);
  });
});
