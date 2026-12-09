import type { ArenaExperiencePolicy, ArenaMessage, ArenaParticipantLanguage, ArenaTranslationJob } from './contracts';

export const DEFAULT_ARENA_POLICY: ArenaExperiencePolicy = {
  defaultMode: 'async_text',
  enabledModes: ['async_text', 'live_text'],
  audioEnabled: false,
  videoEnabled: false,
  asyncParticipationEnabled: true,
  liveTextEnabled: true,
  translationEnabled: true,
  maxMessageCharacters: 12000,
  maxConcurrentTranslationsPerRoom: 8,
};

export function validateArenaMessage(message: ArenaMessage, policy = DEFAULT_ARENA_POLICY): string[] {
  const errors: string[] = [];
  if (!message.id.trim() || !message.roomId.trim() || !message.authorId.trim()) errors.push('missing_identity');
  if (!message.originalText.trim()) errors.push('empty_message');
  if (message.originalText.length > policy.maxMessageCharacters) errors.push('message_too_long');
  if (!/^[a-z]{2,3}(?:-[A-Z]{2})?$/.test(message.originalLanguage)) errors.push('invalid_language_tag');
  if (!Number.isInteger(message.revision) || message.revision < 1) errors.push('invalid_revision');
  return errors;
}

export function planRecipientTranslations(
  message: ArenaMessage,
  participants: ArenaParticipantLanguage[],
  enabled: boolean,
): ArenaTranslationJob[] {
  if (!enabled) return [];
  return participants
    .filter((p) => p.participantId !== message.authorId && p.autoTranslate && p.preferredLanguage !== message.originalLanguage)
    .map((p) => ({
      idempotencyKey: `${message.id}:${message.revision}:${p.participantId}:${p.preferredLanguage}`,
      roomId: message.roomId,
      messageId: message.id,
      messageRevision: message.revision,
      recipientId: p.participantId,
      sourceLanguage: message.originalLanguage,
      targetLanguage: p.preferredLanguage,
      status: 'queued' as const,
    }));
}

export function isTranslationCurrent(job: ArenaTranslationJob, message: ArenaMessage): boolean {
  return job.messageId === message.id && job.messageRevision === message.revision;
}
