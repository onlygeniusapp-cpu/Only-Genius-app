import { describe, expect, it } from 'vitest';
import { CORE_035_SCENARIOS } from '../src/scenarios';

describe('CORE-035 integration coverage catalog', () => {
  it('defines unique scenario identifiers', () => {
    const ids = CORE_035_SCENARIOS.map((scenario) => scenario.id);
    expect(new Set(ids).size).toBe(ids.length);
  });
  it('includes critical cross-boundary invariants', () => {
    const critical = CORE_035_SCENARIOS.filter((scenario) => scenario.risk === 'critical');
    expect(critical.length).toBeGreaterThanOrEqual(5);
    expect(CORE_035_SCENARIOS.some((scenario) => scenario.id === 'RECV-001')).toBe(true);
    expect(CORE_035_SCENARIOS.some((scenario) => scenario.id === 'EXEC-003')).toBe(true);
  });
});
