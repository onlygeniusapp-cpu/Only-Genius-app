import type { Difficulty, Skill } from './catalog';

export interface PracticeScenario {
  id: string;
  skillId: string;
  title: string;
  situation: string;
  counterpartPrompt: string;
  safetyNote?: string;
  difficulty: Difficulty;
}

export const scenarios: readonly PracticeScenario[] = [
  {
    id: 'repeated-request', skillId: 'assertive-no', title: 'Insistencia después de una negativa',
    situation: 'Una persona te pide que asumas una tarea que no puedes aceptar. Ya dijiste que no y vuelve a insistir.',
    counterpartPrompt: 'Interpreta a alguien que insiste una vez más, sin insultos, amenazas ni escalada intimidatoria.',
    safetyNote: 'Si la situación implica amenazas, violencia o riesgo de represalias, prioriza alejarte y buscar apoyo; no practiques una confrontación peligrosa.', difficulty: 'beginner',
  },
  {
    id: 'interrupted-meeting', skillId: 'respectful-disagreement', title: 'Desacuerdo en una reunión',
    situation: 'En una reunión alguien propone una solución con la que no estás de acuerdo y tienes evidencia para cuestionarla.',
    counterpartPrompt: 'Interpreta a un colega que defiende su propuesta y está dispuesto a escuchar razones.', difficulty: 'intermediate',
  },
];

export type FeedbackDimension = 'clarity' | 'respect' | 'assertiveness' | 'reasoning' | 'listening';
export interface PracticeFeedback {
  scores: Record<FeedbackDimension, number>;
  strengths: string[];
  improvements: string[];
  suggestedRewrite?: string;
  rubricVersion: '1.0';
}

export function validateFeedback(feedback: PracticeFeedback): boolean {
  const dimensions: FeedbackDimension[] = ['clarity', 'respect', 'assertiveness', 'reasoning', 'listening'];
  return feedback.rubricVersion === '1.0'
    && dimensions.every((key) => Number.isInteger(feedback.scores[key]) && feedback.scores[key] >= 1 && feedback.scores[key] <= 5)
    && feedback.strengths.length <= 5
    && feedback.improvements.length <= 5;
}

export function buildPracticeBrief(skill: Skill, scenario: PracticeScenario): string {
  if (scenario.skillId !== skill.id) throw new Error('Scenario does not belong to the selected skill');
  return [
    `Objetivo: ${skill.objective}`,
    `Situación: ${scenario.situation}`,
    `Competencias a practicar: ${skill.competencies.join('; ')}.`,
    scenario.safetyNote ? `Seguridad: ${scenario.safetyNote}` : '',
    'Evalúa la conducta observable, no la personalidad. No confundas firmeza con agresividad ni cortesía con sumisión.',
  ].filter(Boolean).join('\n');
}
