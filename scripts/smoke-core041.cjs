const fs = require('node:fs');
const path = require('node:path');
const root = path.resolve(__dirname, '..');
const html = fs.readFileSync(path.join(root, 'public/only-genius-demo/index.html'), 'utf8');
const app = fs.readFileSync(path.join(root, 'public/only-genius-demo/app.js'), 'utf8');
const css = fs.readFileSync(path.join(root, 'public/only-genius-demo/styles.css'), 'utf8');
const sql = fs.readFileSync(path.join(root, 'supabase/migrations/20261206000500_arena_workspace.sql'), 'utf8');
const checks = [
  ['Arena navigation exists', html.includes('data-view="arena"')],
  ['Arena view is routed', app.includes("if (view === 'arena') renderArena()")],
  ['Room creation flow exists', app.includes('arena-room-form') && app.includes('Crear Arena')],
  ['Thread replies exist', app.includes('data-reply') && app.includes('parentId')],
  ['Evidence references are supported', app.includes('arena-evidence-url') && app.includes('noopener noreferrer')],
  ['Room pause and close controls exist', app.includes('pause-arena') && app.includes('close-arena')],
  ['Mobile Arena layout exists', css.includes('.arena-layout') && css.includes('@media(max-width:850px)')],
  ['Database RLS is enabled', /alter table public\.arena_rooms enable row level security/i.test(sql) && /alter table public\.arena_messages enable row level security/i.test(sql)],
  ['AI-agent spoofing is blocked for client inserts', /author_kind = 'human' and author_user_id = \(select auth\.uid\(\)\)/i.test(sql)],
  ['Private owner-membership trigger exists', sql.includes('private.add_arena_room_owner') && sql.includes('security definer')],
  ['Audio and video remain out of scope', fs.readFileSync(path.join(root,'docs/arena/CORE-041-arena-workspace.md'),'utf8').includes('No call, audio or video infrastructure is required')],
];
for (const [label, ok] of checks) console.log(`${ok ? 'PASS' : 'FAIL'} ${label}`);
if (checks.some(([,ok]) => !ok)) process.exit(1);
console.log(`CORE-041 smoke checks passed (${checks.length}).`);
