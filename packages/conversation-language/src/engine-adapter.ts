import type { TranslationPolicy } from '../../language-intelligence/src/contracts';
import { TranslationEngine } from '../../language-intelligence/src/engine';
import type { ParticipantTranslationExecutor } from './runner';

export interface RecipientTranslationAuthorization {
  policy: TranslationPolicy;
  hasSensitiveConsent: boolean;
}

export function createTranslationEngineExecutor(input: {
  engine: TranslationEngine;
  authorizationForRecipient: (userId: string) => Promise<RecipientTranslationAuthorization>;
}): ParticipantTranslationExecutor {
  return async (job) => {
    const authorization = await input.authorizationForRecipient(job.recipientUserId);
    const outcome = await input.engine.translate({
      request: {
        requestId: job.jobKey,
        contentId: job.messageId,
        contentVersion: job.sourceVersion,
        sourceLocale: job.sourceLocale,
        targetLocale: job.targetLocale,
        contentKind: job.contentKind,
        text: job.content,
        requesterId: job.recipientUserId,
      },
      policy: authorization.policy,
      hasSensitiveConsent: authorization.hasSensitiveConsent,
    });
    if (outcome.kind !== 'translated') throw new Error(`translation_${outcome.kind}`);
    const result = outcome.result;
    return {
      messageId: job.messageId,
      viewerUserId: job.recipientUserId,
      sourceVersion: job.sourceVersion,
      sourceLocale: result.sourceLocale,
      targetLocale: result.targetLocale,
      translatedText: result.translatedText,
      status: result.status,
      quality: result.quality,
    };
  };
}
