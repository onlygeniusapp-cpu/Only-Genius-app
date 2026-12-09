(function (root, factory) {
  const api = factory();
  if (typeof module === 'object' && module.exports) module.exports = api;
  if (root) root.GeniusDemoEngine = api;
})(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  'use strict';
  function respond(input) {
    const text = String(input || '').trim();
    if (!text) return 'Escribe una pregunta para iniciar.';
    const lower = text.toLocaleLowerCase('es');
    const intent = /investiga|investigación|fuente|evidencia|hipótesis/.test(lower) ? 'research'
      : /aprende|explica|enséñame|estudiar|aprender/.test(lower) ? 'learning'
      : /debate|argumenta|contraargument|posición/.test(lower) ? 'debate'
      : /plan|organiza|pasos|proyecto/.test(lower) ? 'planning' : 'general';
    const intros = {
      research: 'Podemos tratarlo como una investigación. Para evitar conclusiones prematuras, separa la pregunta, la hipótesis y la evidencia.',
      learning: 'Vamos a convertirlo en aprendizaje progresivo. Primero identifica qué sabes y qué parte necesitas comprender.',
      debate: 'Podemos examinar la idea sin asumir que una postura gana por popularidad. Conviene reconstruir ambas posiciones con sus mejores argumentos.',
      planning: 'Podemos convertirlo en un plan verificable. Divide el objetivo en entregables pequeños y define cómo comprobar cada uno.',
      general: 'Puedo ayudarte a estructurar el problema y distinguir información, interpretación y preguntas pendientes.'
    };
    return [intros[intent], '', 'PROPUESTA DE TRABAJO',
      '1. Pregunta central: ¿qué necesitas resolver exactamente?',
      '2. Lo que sabemos: registra únicamente datos que puedas respaldar.',
      '3. Lo que falta: identifica supuestos, dudas y posibles explicaciones alternativas.',
      '4. Siguiente paso: elige una acción pequeña que permita comprobar o mejorar la idea.',
      '', 'Nota: estás usando el modo de demostración local. Esta respuesta procede de reglas de prueba, no de un modelo de IA conectado.'].join('\n');
  }
  function scoreText(text) {
    const value = String(text || '').trim();
    const words = value ? value.split(/\s+/).length : 0;
    const hasReason = /porque|debido|ya que|por lo tanto|por tanto/i.test(value);
    const hasExample = /por ejemplo|ejemplo|caso/i.test(value);
    const hasEvidence = /fuente|dato|evidencia|estudio|documento|referencia/i.test(value);
    const hasAction = /propongo|sugiero|podría|debería|paso|acción/i.test(value);
    const dimensions = [
      { key: 'desarrollo', label: 'Desarrollo', score: words >= 45 ? 3 : words >= 20 ? 2 : words >= 8 ? 1 : 0, note: 'Explica la idea con suficiente contexto.' },
      { key: 'razonamiento', label: 'Razonamiento', score: hasReason ? 3 : words >= 18 ? 1 : 0, note: 'Explicita por qué sostienes esa respuesta.' },
      { key: 'ejemplos', label: 'Ejemplos', score: hasExample ? 3 : 0, note: 'Añade un ejemplo concreto cuando sea útil.' },
      { key: 'evidencia', label: 'Evidencia', score: hasEvidence ? 3 : 0, note: 'Distingue una afirmación de la evidencia que la respalda.' },
      { key: 'aplicacion', label: 'Aplicación', score: hasAction ? 3 : 0, note: 'Cierra con una acción o implicación práctica.' }
    ];
    return { wordCount: words, dimensions, total: dimensions.reduce((sum, item) => sum + item.score, 0), max: 15,
      summary: words < 8 ? 'Tu respuesta es demasiado breve para valorar su desarrollo.' : 'Esta evaluación es orientativa y basada en señales de texto; no mide inteligencia ni sustituye una revisión humana.' };
  }
  function createResearchRecord(input) {
    const value = input || {};
    const question = String(value.question || '').trim();
    if (!question) throw new Error('La pregunta de investigación es obligatoria.');
    return { id: String(value.id || 'research-' + Date.now()), title: String(value.title || 'Investigación sin título').trim(),
      question, hypothesis: String(value.hypothesis || '').trim(), evidence: Array.isArray(value.evidence) ? value.evidence.map((item) => ({
        claim: String(item.claim || '').trim(), source: String(item.source || '').trim(), polarity: item.polarity === 'against' ? 'against' : 'supports'
      })).filter((item) => item.claim || item.source) : [], updatedAt: new Date().toISOString() };
  }
  return { respond, scoreText, createResearchRecord };
});
