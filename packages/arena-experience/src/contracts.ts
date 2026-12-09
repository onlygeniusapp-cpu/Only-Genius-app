export type ArenaMode = 'async_text' | 'live_text';
export type ArenaTransport = 'database' | 'realtime';
export type ArenaParticipantKind = 'human' | 'ai_agent';
export type ArenaMessageKind = 'argument' | 'question' | 'rebuttal' | 'evidence' | 'clarification' | 'moderation' | 'summary';
export type TranslationDisplay = 'original' | 'translated' | 'both';

export interface ArenaExperiencePolicy {
  defaultMode: ArenaMode;
  enabledModes: ArenaMode[];
  audioEnabled: false;
  videoEnabled: false;
  asyncParticipationEnabled: true;
  liveTextEnabled: boolean;
  translationEnabled: boolean;
  maxMessageCharacters: number;
  maxConcurrentTranslationsPerRoom: number;
}

export interface ArenaParticipantLanguage {
  participantId: string;
  preferredLanguage: string;
  translationDisplay: TranslationDisplay;
  autoTranslate: boolean;
}

export interface ArenaMessage {
  id: string;
  roomId: string;
  authorId: string;
  authorKind: ArenaParticipantKind;
  kind: ArenaMessageKind;
  originalLanguage: string;
  originalText: string;
  createdAt: string;
  editedAt?: string;
  revision: number;
  replyToMessageId?: string;
  evidenceIds?: string[];
}

export interface ArenaTranslationJob {
  idempotencyKey: string;
  roomId: string;
  messageId: string;
  messageRevision: number;
  recipientId: string;
  sourceLanguage: string;
  targetLanguage: string;
  status: 'queued' | 'processing' | 'completed' | 'failed' | 'stale';
}

export interface ArenaRoomCapabilities {
  mode: ArenaMode;
  transport: ArenaTransport;
  supportsHumanParticipants: true;
  supportsAIAgents: true;
  supportsThreadedReplies: true;
  supportsEvidence: true;
  supportsPerParticipantTranslation: true;
  requiresMicrophone: false;
  requiresCamera: false;
}
