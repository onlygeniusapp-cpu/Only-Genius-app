import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { spawnSync } from 'node:child_process';
import { pathToFileURL } from 'node:url';

const root = resolve(new URL('..', import.meta.url).pathname);
const out = mkdtempSync(join(tmpdir(), 'og-core038-'));
const files = [
  'packages/language-intelligence/src/contracts.ts',
  'packages/language-intelligence/src/policy.ts',
  'packages/language-intelligence/src/protected-spans.ts',
  'packages/language-intelligence/src/engine.ts',
];
const compile = spawnSync('tsc', [
  '--strict', '--target', 'ES2022', '--module', 'commonjs', '--moduleResolution', 'node',
  '--outDir', out, ...files,
], { cwd: root, encoding: 'utf8' });
if (compile.status !== 0) {
  process.stderr.write(compile.stdout + compile.stderr);
  process.exit(1);
}
const enginePath = pathToFileURL(join(out, 'engine.js')).href;
const { TranslationEngine } = await import(enginePath);
const provider = {
  capabilities: { providerKey: 'mock', supportedPairs: [{ source: '*', target: 'es' }], supportsGlossaries: false, supportsContext: false, supportsStructuredContent: false },
  async translate(request) {
    return { requestId: request.requestId, contentId: request.contentId, contentVersion: request.contentVersion,
      sourceLocale: request.sourceLocale, targetLocale: request.targetLocale,
      translatedText: `Traducido: ${request.text}`, status: 'complete', quality: 'machine', providerKey: 'mock',
      createdAt: new Date(0).toISOString(), warnings: [], protectedSpansRestored: false };
  },
};
const engine = new TranslationEngine({ list: () => [provider] });
const result = await engine.translate({
  request: { requestId: 'smoke-1', contentId: 'msg-1', contentVersion: 1, sourceLocale: 'en', targetLocale: 'es',
    contentKind: 'message', text: 'Use `foo()` at https://example.org [12]', requesterId: 'user-1' },
  policy: { enabled: true, allowedProviders: ['mock'], allowExternalProcessing: true, requireConsentForSensitiveContent: true,
    maxCharacters: 1000, cacheTtlSeconds: 60, requireHumanReviewFor: [] },
  hasSensitiveConsent: true,
});
if (result.kind !== 'translated' || !result.result.translatedText.includes('`foo()`') || !result.result.translatedText.includes('https://example.org') || !result.result.translatedText.includes('[12]')) {
  throw new Error(`CORE-038 smoke failed: ${JSON.stringify(result)}`);
}
console.log('CORE-038 smoke passed: strict compilation + translation + protected-span restoration.');
rmSync(out, { recursive: true, force: true });
