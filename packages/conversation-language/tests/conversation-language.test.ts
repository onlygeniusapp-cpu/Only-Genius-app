import { describe, expect, it } from 'vitest';
import { buildConversationMessageDisplay, executeParticipantTranslationJobs, planParticipantTranslations, resolveParticipantView } from '../src';
import type { ConversationMessageForTranslation, ConversationParticipantLanguage, TranslationVariant } from '../src';

const message: ConversationMessageForTranslation = {
  messageId: 'm-1', conversationId: 'c-1', authorUserId: 'author', sourceLocale: 'es', sourceVersion: 2,
  content: 'Hola a todos', contentKind: 'message',
};
const participants: ConversationParticipantLanguage[] = [
  { userId: 'author', contentLocale: 'es', translationMode: 'automatic', showOriginalByDefault: true, active: true },
  { userId: 'alice', contentLocale: 'en', translationMode: 'automatic', showOriginalByDefault: false, active: true },
  { userId: 'bob', contentLocale: 'ja', translationMode: 'on_demand', showOriginalByDefault: true, active: true },
  { userId: 'carol', contentLocale: 'fr', translationMode: 'off', showOriginalByDefault: true, active: true },
  { userId: 'dave', contentLocale: 'de', translationMode: 'automatic', showOriginalByDefault: true, active: false },
  { userId: 'eva', contentLocale: 'es', translationMode: 'automatic', showOriginalByDefault: true, active: true },
];

describe('universal conversation translation', () => {
  it('plans automatic translations only for active recipients who need them', () => {
    const jobs = planParticipantTranslations({ message, participants });
    expect(jobs.map((job) => job.recipientUserId)).toEqual(['alice']);
    expect(jobs[0].targetLocale).toBe('en');
    expect(jobs[0].trigger).toBe('automatic');
  });

  it('creates an on-demand translation only for the requesting participant', () => {
    const jobs = planParticipantTranslations({ message, participants, explicitRequestBy: 'bob' });
    expect(jobs.map((job) => job.recipientUserId)).toEqual(['alice', 'bob']);
    expect(jobs[1].trigger).toBe('on_demand');
  });

  it('uses stable recipient-scoped idempotency keys', () => {
    const a = planParticipantTranslations({ message, participants })[0];
    const b = planParticipantTranslations({ message, participants })[0];
    expect(a.jobKey).toBe(b.jobKey);
    expect(a.jobKey).toContain('viewer:alice');
  });

  it('never displays a translation from an older message version', () => {
    const stale: TranslationVariant = { messageId: 'm-1', viewerUserId: 'alice', sourceVersion: 1, sourceLocale: 'es', targetLocale: 'en', translatedText: 'Hello', status: 'complete', quality: 'machine' };
    const display = buildConversationMessageDisplay({ messageId: 'm-1', sourceVersion: 2, originalText: 'Hola a todos', sourceLocale: 'es', targetLocale: 'en', view: 'both', translation: stale });
    expect(display.translated).toBeUndefined();
    expect(display.staleTranslation).toBe(true);
    expect(display.original.text).toBe('Hola a todos');
  });

  it('keeps original and translated versions independently selectable', () => {
    const translation: TranslationVariant = { messageId: 'm-1', viewerUserId: 'alice', sourceVersion: 2, sourceLocale: 'es', targetLocale: 'en', translatedText: 'Hello everyone', status: 'complete', quality: 'machine' };
    const display = buildConversationMessageDisplay({ messageId: 'm-1', sourceVersion: 2, originalText: 'Hola a todos', sourceLocale: 'es', targetLocale: 'en', view: 'both', translation });
    expect(display.original.text).toBe('Hola a todos');
    expect(display.translated?.text).toBe('Hello everyone');
    expect(display.translationPending).toBe(false);
  });

  it('does not request translation when source and target languages match', () => {
    const display = buildConversationMessageDisplay({ messageId: 'm-1', sourceVersion: 2, originalText: 'Hola', sourceLocale: 'es', targetLocale: 'es', view: 'translated' });
    expect(display.view).toBe('original');
    expect(display.translationPending).toBe(false);
  });

  it('executes jobs with bounded concurrency and rejects cross-recipient results', async () => {
    const jobs = planParticipantTranslations({ message, participants });
    const result = await executeParticipantTranslationJobs({ jobs, maxConcurrency: 2, execute: async (job) => ({
      messageId: job.messageId, viewerUserId: 'someone-else', sourceVersion: job.sourceVersion, sourceLocale: job.sourceLocale,
      targetLocale: job.targetLocale, translatedText: 'Hello', status: 'complete', quality: 'machine',
    }) });
    expect(result[0].outcome).toBe('failed');
    if (result[0].outcome === 'failed') expect(result[0].reason).toBe('invalid_result');
  });

  it('resolves per-user default display preference', () => {
    expect(resolveParticipantView({ showOriginalByDefault: true })).toBe('both');
    expect(resolveParticipantView({ showOriginalByDefault: false })).toBe('translated');
    expect(resolveParticipantView({ showOriginalByDefault: true, requestedView: 'original' })).toBe('original');
  });
});
