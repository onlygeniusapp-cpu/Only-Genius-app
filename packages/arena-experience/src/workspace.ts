import type { ArenaMessageKind, ArenaParticipantKind, ArenaMode } from './contracts';

export type ArenaRoomStatus = 'open' | 'paused' | 'closed';
export type ArenaMemberRole = 'owner' | 'moderator' | 'contributor' | 'observer';
export interface ArenaRoomRecord {
  id: string; title: string; question: string; description: string; mode: ArenaMode;
  status: ArenaRoomStatus; ownerId: string; language: string; createdAt: string; updatedAt: string;
}
export interface ArenaMemberRecord {
  roomId: string; participantId: string; displayName: string; kind: ArenaParticipantKind;
  role: ArenaMemberRole; preferredLanguage: string; autoTranslate: boolean;
}
export interface ArenaPostRecord {
  id: string; roomId: string; authorId: string; authorName: string; authorKind: ArenaParticipantKind;
  kind: ArenaMessageKind; language: string; text: string; parentId?: string;
  createdAt: string; revision: number; evidence?: { label: string; url?: string };
}
export interface ArenaWorkspaceState { rooms: ArenaRoomRecord[]; members: ArenaMemberRecord[]; posts: ArenaPostRecord[]; }
export interface CreateArenaRoomInput { id: string; ownerId: string; ownerName: string; title: string; question: string; description?: string; language: string; now?: string; }
export interface AddArenaPostInput { id: string; roomId: string; authorId: string; text: string; language: string; kind: ArenaMessageKind; parentId?: string; evidenceLabel?: string; evidenceUrl?: string; now?: string; }

export const EMPTY_ARENA_WORKSPACE: ArenaWorkspaceState = { rooms: [], members: [], posts: [] };

export function createArenaRoom(state: ArenaWorkspaceState, input: CreateArenaRoomInput): ArenaWorkspaceState {
  const title = input.title.trim(); const question = input.question.trim();
  if (!input.id.trim() || !input.ownerId.trim()) throw new Error('missing_identity');
  if (title.length < 4 || title.length > 140) throw new Error('invalid_title');
  if (question.length < 12 || question.length > 2000) throw new Error('invalid_question');
  if (!/^[a-z]{2,3}(?:-[A-Z]{2})?$/.test(input.language)) throw new Error('invalid_language');
  if (state.rooms.some((room) => room.id === input.id)) throw new Error('duplicate_room');
  const now = input.now ?? new Date().toISOString();
  const room: ArenaRoomRecord = { id: input.id, title, question, description: (input.description ?? '').trim().slice(0, 2000), mode: 'async_text', status: 'open', ownerId: input.ownerId, language: input.language, createdAt: now, updatedAt: now };
  const owner: ArenaMemberRecord = { roomId: room.id, participantId: input.ownerId, displayName: input.ownerName.trim().slice(0, 80) || 'Owner', kind: 'human', role: 'owner', preferredLanguage: input.language, autoTranslate: false };
  return { ...state, rooms: [...state.rooms, room], members: [...state.members, owner] };
}

export function addArenaPost(state: ArenaWorkspaceState, input: AddArenaPostInput): ArenaWorkspaceState {
  const room = state.rooms.find((item) => item.id === input.roomId);
  if (!room) throw new Error('room_not_found');
  if (room.status !== 'open') throw new Error('room_not_open');
  const member = state.members.find((item) => item.roomId === input.roomId && item.participantId === input.authorId);
  if (!member || !['owner', 'moderator', 'contributor'].includes(member.role)) throw new Error('posting_not_allowed');
  const text = input.text.trim();
  if (!text) throw new Error('empty_post');
  if (text.length > 12000) throw new Error('post_too_long');
  if (input.parentId && !state.posts.some((post) => post.id === input.parentId && post.roomId === input.roomId)) throw new Error('invalid_parent');
  if (state.posts.some((post) => post.id === input.id)) throw new Error('duplicate_post');
  const post: ArenaPostRecord = {
    id: input.id, roomId: input.roomId, authorId: input.authorId, authorName: member.displayName,
    authorKind: member.kind, kind: input.kind, language: input.language, text,
    ...(input.parentId ? { parentId: input.parentId } : {}), createdAt: input.now ?? new Date().toISOString(), revision: 1,
    ...(input.evidenceLabel?.trim() ? { evidence: { label: input.evidenceLabel.trim().slice(0, 240), ...(input.evidenceUrl?.trim() ? { url: input.evidenceUrl.trim().slice(0, 1000) } : {}) } } : {}),
  };
  return { ...state, posts: [...state.posts, post], rooms: state.rooms.map((item) => item.id === room.id ? { ...item, updatedAt: post.createdAt } : item) };
}

export function setArenaRoomStatus(state: ArenaWorkspaceState, roomId: string, actorId: string, status: ArenaRoomStatus, now = new Date().toISOString()): ArenaWorkspaceState {
  const room = state.rooms.find((item) => item.id === roomId);
  if (!room) throw new Error('room_not_found');
  const actor = state.members.find((item) => item.roomId === roomId && item.participantId === actorId);
  if (!actor || !['owner', 'moderator'].includes(actor.role)) throw new Error('status_change_not_allowed');
  if (room.status === 'closed' && status !== 'closed') throw new Error('closed_room_is_terminal');
  return { ...state, rooms: state.rooms.map((item) => item.id === roomId ? { ...item, status, updatedAt: now } : item) };
}

export function getArenaThread(state: ArenaWorkspaceState, roomId: string, parentId?: string): ArenaPostRecord[] {
  return state.posts.filter((post) => post.roomId === roomId && (parentId ? post.parentId === parentId : !post.parentId)).sort((a, b) => a.createdAt.localeCompare(b.createdAt));
}
