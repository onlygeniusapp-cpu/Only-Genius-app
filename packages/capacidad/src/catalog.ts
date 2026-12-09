export type SkillDomain = 'communication' | 'boundaries' | 'conflict' | 'relationships' | 'autonomy' | 'professional';
export type Difficulty = 'beginner' | 'intermediate' | 'advanced';

export interface Skill {
  id: string;
  domain: SkillDomain;
  title: string;
  objective: string;
  competencies: string[];
  difficulty: Difficulty;
}

export const skills: readonly Skill[] = [
  { id: 'assertive-no', domain: 'boundaries', title: 'Decir no con respeto y firmeza', objective: 'Rechazar una petición sin agredir ni ceder por presión.', competencies: ['identificar el propio límite', 'expresar una negativa clara', 'mantener la decisión ante insistencia'], difficulty: 'beginner' },
  { id: 'personal-boundaries', domain: 'boundaries', title: 'Comunicar límites personales', objective: 'Explicar qué conducta no se acepta y qué acción propia se tomará.', competencies: ['reconocer necesidades', 'formular límites concretos', 'comunicar consecuencias realistas'], difficulty: 'beginner' },
  { id: 'clear-speech', domain: 'communication', title: 'Expresarse con claridad', objective: 'Organizar ideas y transmitirlas de manera comprensible.', competencies: ['ordenar ideas', 'elegir palabras precisas', 'comprobar comprensión'], difficulty: 'beginner' },
  { id: 'respectful-disagreement', domain: 'conflict', title: 'Expresar desacuerdos', objective: 'Discrepar sin descalificar a la otra persona.', competencies: ['separar ideas de personas', 'argumentar con razones', 'escuchar objeciones'], difficulty: 'intermediate' },
  { id: 'difficult-conversation', domain: 'conflict', title: 'Conducir conversaciones difíciles', objective: 'Abordar un problema con claridad, respeto y propósito.', competencies: ['describir hechos', 'expresar impacto', 'proponer acuerdos'], difficulty: 'intermediate' },
  { id: 'workplace-communication', domain: 'professional', title: 'Comunicación profesional', objective: 'Participar con claridad en reuniones, entrevistas y acuerdos.', competencies: ['presentar ideas', 'formular preguntas', 'resumir compromisos'], difficulty: 'intermediate' },
] as const;

export function getSkill(id: string): Skill | undefined {
  return skills.find((skill) => skill.id === id);
}
