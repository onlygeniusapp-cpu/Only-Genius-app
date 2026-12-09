import type { SupportedLocale } from '../../language-intelligence/src/contracts';
import type {
  ConversationMessageForTranslation,
  ConversationParticipantLanguage,
  ParticipantTranslationJob,
} from './contracts';

function stableJobKey(message: ConversationMessageForTranslation, recipient: string, target: SupportedLocale): string {
  // Stable idempotency key, not a security hash. Persistence must enforce uniqueness too.
  return `convmsg:${message.messageId}:v${message.sourceVersion}:viewer:${recipient}:to:${target}`;
}

export function planParticipantTranslations(input: {
  message: ConversationMessageForTranslation;
  participants: readonly ConversationParticipantLanguage[];
  explicitRequestBy?: string;
}): ParticipantTranslationJob[] {
  const { message, participants, explicitRequestBy } = input;
  if (!message.messageId || !message.conversationId || !message.authorUserId || message.sourceVersion < 1 || !message.content.trim()) return [];

  const jobs: ParticipantTranslationJob[] = [];
  for (const participant of participants) {
    if (!participant.active || participant.userId === message.authorUserId) continue;
    const explicitlyRequested = explicitRequestBy === participant.userId;
    if (participant.translationMode === 'off') continue;
    if (participant.translationMode === 'on_demand' && !explicitlyRequested) continue;
    if (message.sourceLocale !== 'und' && participant.contentLocale === message.sourceLocale) continue;
    jobs.push({
      jobKey: stableJobKey(message, participant.userId, participant.contentLocale),
      messageId: message.messageId,
      conversationId: message.conversationId,
      recipientUserId: participant.userId,
      sourceLocale: message.sourceLocale,
      targetLocale: participant.contentLocale,
      sourceVersion: message.sourceVersion,
      content: message.content,
      contentKind: message.contentKind,
      requestedBy: participant.userId,
      trigger: explicitlyRequested ? 'on_demand' : 'automatic',
    });
  }
  return jobs;
}
