import { describe, expect, it } from 'vitest';
import { EMPTY_ARENA_WORKSPACE, addArenaPost, createArenaRoom, getArenaThread, setArenaRoomStatus } from './workspace';

const base = createArenaRoom(EMPTY_ARENA_WORKSPACE, { id: 'room-1', ownerId: 'u1', ownerName: 'Shar', title: 'IA y conocimiento', question: '¿Puede una IA producir conocimiento científico?', language: 'es', now: '2026-12-06T10:00:00Z' });

describe('Arena workspace lifecycle', () => {
  it('creates an asynchronous room and owner membership atomically', () => {
    expect(base.rooms[0].mode).toBe('async_text');
    expect(base.members[0].role).toBe('owner');
  });
  it('rejects invalid or duplicate rooms', () => {
    expect(() => createArenaRoom(base, { id: 'room-2', ownerId: 'u1', ownerName: 'Shar', title: 'IA', question: 'Short', language: 'es' })).toThrow('invalid_title');
    expect(() => createArenaRoom(base, { id: 'room-1', ownerId: 'u1', ownerName: 'Shar', title: 'IA y conocimiento', question: '¿Puede una IA producir conocimiento científico?', language: 'es' })).toThrow('duplicate_room');
  });
  it('requires membership and an open room to post', () => {
    expect(() => addArenaPost(base, { id: 'p1', roomId: 'room-1', authorId: 'u2', text: 'Argumento', language: 'es', kind: 'argument' })).toThrow('posting_not_allowed');
    const paused = setArenaRoomStatus(base, 'room-1', 'u1', 'paused');
    expect(() => addArenaPost(paused, { id: 'p1', roomId: 'room-1', authorId: 'u1', text: 'Argumento', language: 'es', kind: 'argument' })).toThrow('room_not_open');
  });
  it('creates a reply thread and preserves evidence references', () => {
    const first = addArenaPost(base, { id: 'p1', roomId: 'room-1', authorId: 'u1', text: 'La reproducibilidad importa.', language: 'es', kind: 'argument', now: '2026-12-06T10:01:00Z' });
    const second = addArenaPost(first, { id: 'p2', roomId: 'room-1', authorId: 'u1', text: 'Aquí hay un estudio.', language: 'es', kind: 'evidence', parentId: 'p1', evidenceLabel: 'Estudio de ejemplo', evidenceUrl: 'https://example.org/paper', now: '2026-12-06T10:02:00Z' });
    expect(getArenaThread(second, 'room-1')).toHaveLength(1);
    expect(getArenaThread(second, 'room-1', 'p1')[0].evidence?.url).toBe('https://example.org/paper');
  });
  it('allows owner to pause and close, but closed rooms are terminal', () => {
    const closed = setArenaRoomStatus(base, 'room-1', 'u1', 'closed');
    expect(closed.rooms[0].status).toBe('closed');
    expect(() => setArenaRoomStatus(closed, 'room-1', 'u1', 'open')).toThrow('closed_room_is_terminal');
  });
});
