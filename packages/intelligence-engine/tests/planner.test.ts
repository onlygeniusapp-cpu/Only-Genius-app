import { describe, expect, it } from 'vitest';
import { buildIntelligenceSystemPrompt, planIntelligence } from '../src';

describe('GENIUS Intelligence Engine planner', () => {
  it('infers research and explicitly forbids simulated browsing', () => {
    const plan = planIntelligence({ prompt: 'Investiga las tendencias actuales y aporta fuentes' });
    expect(plan.mode).toBe('research');
    expect(plan.needsExternalResearch).toBe(true);
    expect(buildIntelligenceSystemPrompt({ prompt: 'Investiga las tendencias actuales y aporta fuentes' })).toContain('no simules investigación');
  });
  it('selects debate mode without forcing consensus', () => {
    const prompt = 'Debate los argumentos a favor y en contra de esta propuesta';
    expect(planIntelligence({ prompt }).mode).toBe('debate');
    expect(buildIntelligenceSystemPrompt({ prompt })).toContain('No forzar consenso artificial');
  });
  it('rejects empty prompts and does not turn a normal question into a template', () => {
    expect(() => planIntelligence({ prompt: '  ' })).toThrow('EMPTY_PROMPT');
    const prompt = '¿Cómo puedo saber si alguien dice una cosa y hace otra?';
    const system = buildIntelligenceSystemPrompt({ prompt });
    expect(system).toContain('No sustituyas la pregunta por una plantilla genérica');
    expect(planIntelligence({ prompt }).mode).toBe('answer');
  });
  it('allows explicit mode override and constraints', () => {
    const system = buildIntelligenceSystemPrompt({ prompt: '¿Qué es esto?', mode: 'teach', constraints: ['Usa un ejemplo cotidiano'] });
    expect(system).toContain('MODO: teach');
    expect(system).toContain('Usa un ejemplo cotidiano');
  });
});
