import { describe, expect, it } from 'vitest';
import { DEFAULT_ARENA_POLICY, isTranslationCurrent, planRecipientTranslations, validateArenaMessage } from '../src';
import type { ArenaMessage } from '../src';

const message: ArenaMessage = {
  id: 'm1', roomId: 'r1', authorId: 'u1', authorKind: 'human', kind: 'argument',
  originalLanguage: 'es', originalText: 'La hipótesis necesita evidencia.', createdAt: '2026-12-06T00:00:00Z', revision: 1,
};

describe('GENIUS OPEN ARENA text-first policy', () => {
  it('defaults to asynchronous text and does not require audio or video', () => {
    expect(DEFAULT_ARENA_POLICY.defaultMode).toBe('async_text');
    expect(DEFAULT_ARENA_POLICY.audioEnabled).toBe(false);
    expect(DEFAULT_ARENA_POLICY.videoEnabled).toBe(false);
    expect(DEFAULT_ARENA_POLICY.asyncParticipationEnabled).toBe(true);
  });

  it('validates message identity, language, revision and size', () => {
    expect(validateArenaMessage(message)).toEqual([]);
    expect(validateArenaMessage({ ...message, originalText: '' })).toContain('empty_message');
  });

  it('creates recipient-specific translations without translating for the author', () => {
    const jobs = planRecipientTranslations(message, [
      { participantId: 'u1', preferredLanguage: 'es', translationDisplay: 'original', autoTranslate: true },
      { participantId: 'u2', preferredLanguage: 'en', translationDisplay: 'both', autoTranslate: true },
      { participantId: 'u3', preferredLanguage: 'es', translationDisplay: 'original', autoTranslate: true },
      { participantId: 'u4', preferredLanguage: 'ja', translationDisplay: 'translated', autoTranslate: false },
    ], true);
    expect(jobs).toHaveLength(1);
    expect(jobs[0].recipientId).toBe('u2');
    expect(jobs[0].targetLanguage).toBe('en');
  });

  it('marks translations for edited messages as stale', () => {
    const job = planRecipientTranslations(message, [
      { participantId: 'u2', preferredLanguage: 'en', translationDisplay: 'both', autoTranslate: true },
    ], true)[0];
    expect(isTranslationCurrent(job, { ...message, revision: 2 })).toBe(false);
  });
});
