import type { SupportedLocale, TranslationMode } from '../../language-intelligence/src/contracts';

export type ConversationTranslationView = 'original' | 'translated' | 'both';

export interface ConversationParticipantLanguage {
  userId: string;
  contentLocale: SupportedLocale;
  translationMode: TranslationMode;
  showOriginalByDefault: boolean;
  active: boolean;
}

export interface ConversationMessageForTranslation {
  messageId: string;
  conversationId: string;
  authorUserId: string;
  sourceLocale: SupportedLocale | 'und';
  sourceVersion: number;
  content: string;
  contentKind: 'message' | 'document' | 'lesson' | 'research' | 'caption' | 'transcript';
}

export interface ParticipantTranslationJob {
  jobKey: string;
  messageId: string;
  conversationId: string;
  recipientUserId: string;
  sourceLocale: SupportedLocale | 'und';
  targetLocale: SupportedLocale;
  sourceVersion: number;
  content: string;
  contentKind: ConversationMessageForTranslation['contentKind'];
  requestedBy: string;
  trigger: 'automatic' | 'on_demand';
}

export interface TranslationVariant {
  messageId: string;
  viewerUserId: string;
  sourceVersion: number;
  sourceLocale: SupportedLocale | 'und';
  targetLocale: SupportedLocale;
  translatedText: string;
  status: 'complete' | 'needs_review' | 'failed' | 'processing' | 'requested';
  quality?: 'machine' | 'reviewed' | 'human';
}

export interface ConversationMessageDisplay {
  messageId: string;
  view: ConversationTranslationView;
  original: { text: string; locale: SupportedLocale | 'und' };
  translated?: { text: string; locale: SupportedLocale; quality?: TranslationVariant['quality'] };
  translationPending: boolean;
  staleTranslation: boolean;
}
