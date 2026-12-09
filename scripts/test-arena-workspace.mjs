import assert from 'node:assert/strict';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { execFileSync } from 'node:child_process';
import { createRequire } from 'node:module';
const root = resolve(import.meta.dirname, '..');
const out = mkdtempSync(join(tmpdir(), 'only-genius-arena-'));
try {
  execFileSync('tsc', ['--target','ES2022','--module','commonjs','--moduleResolution','node','--strict','--outDir',out,'packages/arena-experience/src/contracts.ts','packages/arena-experience/src/workspace.ts'], { cwd: root, stdio: 'inherit' });
  const require = createRequire(import.meta.url);
  const workspace = require(join(out, 'workspace.js'));
  let state = workspace.createArenaRoom(workspace.EMPTY_ARENA_WORKSPACE, { id:'room-1', ownerId:'user-1', ownerName:'Demo User', title:'IA y conocimiento', question:'¿Puede una IA producir conocimiento científico?', language:'es', now:'2026-12-06T12:00:00.000Z' });
  assert.equal(state.rooms[0].mode, 'async_text');
  assert.equal(state.members[0].role, 'owner');
  state = workspace.addArenaPost(state, { id:'post-1', roomId:'room-1', authorId:'user-1', text:'La reproducibilidad es fundamental.', language:'es', kind:'argument', now:'2026-12-06T12:01:00.000Z' });
  state = workspace.addArenaPost(state, { id:'post-2', roomId:'room-1', authorId:'user-1', text:'Consulta esta fuente.', language:'es', kind:'evidence', parentId:'post-1', evidenceLabel:'Artículo de ejemplo', evidenceUrl:'https://example.org/paper', now:'2026-12-06T12:02:00.000Z' });
  assert.equal(workspace.getArenaThread(state, 'room-1').length, 1);
  assert.equal(workspace.getArenaThread(state, 'room-1', 'post-1')[0].evidence.url, 'https://example.org/paper');
  assert.throws(() => workspace.addArenaPost(state, { id:'post-3', roomId:'room-1', authorId:'stranger', text:'No autorizado', language:'es', kind:'argument' }), /posting_not_allowed/);
  state = workspace.setArenaRoomStatus(state, 'room-1', 'user-1', 'paused');
  assert.throws(() => workspace.addArenaPost(state, { id:'post-4', roomId:'room-1', authorId:'user-1', text:'No se puede publicar', language:'es', kind:'argument' }), /room_not_open/);
  console.log('Arena workspace runtime: 7 assertions passed.');
} finally { rmSync(out, { recursive:true, force:true }); }
