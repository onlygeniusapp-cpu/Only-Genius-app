import assert from 'node:assert/strict';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { execFileSync } from 'node:child_process';
const root = process.cwd();
const out = mkdtempSync(join(tmpdir(), 'og-core042-'));
try {
  execFileSync('tsc', ['--strict','--target','ES2022','--module','commonjs','--moduleResolution','node','--outDir',out,'packages/intelligence-engine/src/contracts.ts','packages/intelligence-engine/src/planner.ts','packages/intelligence-engine/src/index.ts'], { cwd: root, stdio:'inherit' });
  const { planIntelligence, buildIntelligenceSystemPrompt } = await import(`file://${join(out,'planner.js')}`);
  const cases = [
    ['Investiga tendencias actuales y fuentes','research',true],
    ['Debate los argumentos a favor y en contra','debate',false],
    ['Enséñame a resolver ecuaciones','teach',false],
    ['Analiza por qué esta hipótesis falla','reason',false],
    ['Crea un plan de implementación','plan',false],
    ['¿Cómo puedo saber si alguien dice una cosa y hace otra?','answer',false],
  ];
  for (const [prompt, mode, research] of cases) { const p=planIntelligence({prompt}); assert.equal(p.mode,mode); assert.equal(p.needsExternalResearch,research); }
  const prompt='¿Cómo puedo saber si alguien dice una cosa y hace otra?';
  const system=buildIntelligenceSystemPrompt({prompt});
  assert.match(system,/No sustituyas la pregunta por una plantilla genérica/);
  assert.match(system,/no simules investigación/);
  assert.throws(()=>planIntelligence({prompt:'  '}),/EMPTY_PROMPT/);
  assert.match(buildIntelligenceSystemPrompt({prompt:'¿Qué es?',mode:'teach',constraints:['Ejemplo cotidiano']}),/Ejemplo cotidiano/);
  console.log('CORE-042: 11 assertions passed.');
} finally { rmSync(out,{recursive:true,force:true}); }
