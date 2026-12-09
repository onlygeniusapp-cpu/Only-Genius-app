import { describe, expect, it } from 'vitest';
import { getSkill } from '../src/catalog';
import { buildPracticeBrief, validateFeedback, scenarios, type PracticeFeedback } from '../src/practice';

describe('CAPACIDAD practice engine', () => {
  it('builds a safe and skill-aligned practice brief', () => {
    const skill = getSkill('assertive-no')!;
    const scenario = scenarios.find((item) => item.id === 'repeated-request')!;
    expect(buildPracticeBrief(skill, scenario)).toContain('prioriza alejarte');
  });
  it('rejects a scenario linked to a different skill', () => {
    expect(() => buildPracticeBrief(getSkill('clear-speech')!, scenarios[0])).toThrow();
  });
  it('validates bounded rubric scores', () => {
    const feedback: PracticeFeedback = { scores: { clarity: 4, respect: 5, assertiveness: 3, reasoning: 4, listening: 4 }, strengths: ['Fue claro'], improvements: ['Explicar el motivo'], rubricVersion: '1.0' };
    expect(validateFeedback(feedback)).toBe(true);
    feedback.scores.respect = 8;
    expect(validateFeedback(feedback)).toBe(false);
  });
});
