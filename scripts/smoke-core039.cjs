const assert = require('node:assert/strict');
const { execFileSync } = require('node:child_process');
const os = require('node:os');
const path = require('node:path');
const fs = require('node:fs');
const out = path.join(os.tmpdir(), 'only-genius-core039-smoke');
fs.rmSync(out, { recursive: true, force: true });
execFileSync('tsc', ['--strict', '--target', 'ES2022', '--module', 'commonjs', '--moduleResolution', 'node', '--outDir', out,
  'packages/language-intelligence/src/contracts.ts',
  'packages/conversation-language/src/contracts.ts',
  'packages/conversation-language/src/planner.ts',
  'packages/conversation-language/src/display.ts',
  'packages/language-intelligence/src/policy.ts',
  'packages/language-intelligence/src/protected-spans.ts',
  'packages/language-intelligence/src/engine.ts',
  'packages/conversation-language/src/runner.ts',
  'packages/conversation-language/src/engine-adapter.ts',
  'packages/conversation-language/src/index.ts'], { stdio: 'inherit' });
const { buildConversationMessageDisplay, executeParticipantTranslationJobs, planParticipantTranslations, resolveParticipantView } = require(path.join(out, 'conversation-language/src/index.js'));

(async () => {
  const message = { messageId: 'm1', conversationId: 'c1', authorUserId: 'host', sourceLocale: 'es', sourceVersion: 3, content: 'Hola', contentKind: 'message' };
  const participants = [
    { userId: 'host', contentLocale: 'es', translationMode: 'automatic', showOriginalByDefault: true, active: true },
    { userId: 'en-user', contentLocale: 'en', translationMode: 'automatic', showOriginalByDefault: false, active: true },
    { userId: 'ja-user', contentLocale: 'ja', translationMode: 'on_demand', showOriginalByDefault: true, active: true },
    { userId: 'off-user', contentLocale: 'fr', translationMode: 'off', showOriginalByDefault: true, active: true },
  ];
  const automatic = planParticipantTranslations({ message, participants });
  assert.deepEqual(automatic.map((job) => job.recipientUserId), ['en-user']);
  const onDemand = planParticipantTranslations({ message, participants, explicitRequestBy: 'ja-user' });
  assert.deepEqual(onDemand.map((job) => job.recipientUserId), ['en-user', 'ja-user']);
  assert.equal(onDemand[1].trigger, 'on_demand');

  const execution = await executeParticipantTranslationJobs({
    jobs: onDemand,
    maxConcurrency: 1,
    execute: async (job) => ({ messageId: job.messageId, viewerUserId: job.recipientUserId, sourceVersion: job.sourceVersion, sourceLocale: job.sourceLocale, targetLocale: job.targetLocale, translatedText: `translated-${job.targetLocale}`, status: 'complete', quality: 'machine' }),
  });
  assert.equal(execution.length, 2);
  assert.ok(execution.every((item) => item.outcome === 'complete'));

  const stale = buildConversationMessageDisplay({ messageId: 'm1', sourceVersion: 3, originalText: 'Hola', sourceLocale: 'es', targetLocale: 'en', view: 'both', translation: { messageId: 'm1', viewerUserId: 'en-user', sourceVersion: 2, sourceLocale: 'es', targetLocale: 'en', translatedText: 'Hello', status: 'complete', quality: 'machine' } });
  assert.equal(stale.translated, undefined);
  assert.equal(stale.staleTranslation, true);
  assert.equal(resolveParticipantView({ showOriginalByDefault: true }), 'both');
  console.log('CORE-039 smoke: 10 assertions passed');
})().catch((error) => { console.error(error); process.exit(1); });
