export type EruditosRoomType = 'conversation_circle' | 'practice_pair' | 'reading_club' | 'structured_debate';
export type EruditosVisibility = 'private' | 'invite_only' | 'community';
export type EruditosRole = 'host' | 'participant' | 'observer' | 'moderator';

export interface EruditosSession {
  id: string;
  title: string;
  roomType: EruditosRoomType;
  visibility: EruditosVisibility;
  hostUserId: string;
  startsAt: string;
  endsAt?: string;
  skillFocusIds: string[];
  communityRulesVersion: string;
}

export interface EruditosParticipationPolicy {
  allowPersonalAttacks: false;
  allowHarassment: false;
  requireRespectfulTurnTaking: true;
  aiParticipation: 'explicit_invocation_only';
}

export const defaultParticipationPolicy: EruditosParticipationPolicy = {
  allowPersonalAttacks: false,
  allowHarassment: false,
  requireRespectfulTurnTaking: true,
  aiParticipation: 'explicit_invocation_only',
};
