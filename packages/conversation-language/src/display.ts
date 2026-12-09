import type { ConversationMessageDisplay, ConversationTranslationView, TranslationVariant } from './contracts';
import type { SupportedLocale } from '../../language-intelligence/src/contracts';

export function buildConversationMessageDisplay(input: {
  messageId: string;
  sourceVersion: number;
  originalText: string;
  sourceLocale: SupportedLocale | 'und';
  targetLocale: SupportedLocale;
  view: ConversationTranslationView;
  translation?: TranslationVariant;
}): ConversationMessageDisplay {
  const current = input.translation
    && input.translation.messageId === input.messageId
    && input.translation.sourceVersion === input.sourceVersion
    && input.translation.targetLocale === input.targetLocale;
  const ready = current && (input.translation?.status === 'complete' || input.translation?.status === 'needs_review')
    && !!input.translation.translatedText?.trim();
  const translated = ready ? {
    text: input.translation!.translatedText,
    locale: input.translation!.targetLocale,
    quality: input.translation!.quality,
  } : undefined;
  const effectiveView = input.sourceLocale === input.targetLocale ? 'original' : input.view;
  return {
    messageId: input.messageId,
    view: effectiveView,
    original: { text: input.originalText, locale: input.sourceLocale },
    translated,
    translationPending: effectiveView !== 'original' && !translated,
    staleTranslation: !!input.translation && !current,
  };
}

export function resolveParticipantView(input: {
  requestedView?: ConversationTranslationView;
  showOriginalByDefault: boolean;
}): ConversationTranslationView {
  if (input.requestedView) return input.requestedView;
  return input.showOriginalByDefault ? 'both' : 'translated';
}
