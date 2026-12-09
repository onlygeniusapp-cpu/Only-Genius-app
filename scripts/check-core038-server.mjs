import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { spawnSync } from 'node:child_process';

const root = resolve(new URL('..', import.meta.url).pathname);
const temp = mkdtempSync(join(tmpdir(), 'og-core038-server-'));
const declarations = join(temp, 'external.d.ts');
writeFileSync(declarations, `
declare const process: { env: Record<string, string | undefined> };
declare module 'server-only';
declare module 'node:crypto' { export function randomUUID(): string; }
declare module 'next/server' { export class NextResponse extends Response { static json(body: unknown, init?: ResponseInit): NextResponse; } }
declare module 'next/headers' { export function cookies(): Promise<any>; }
declare module '@supabase/ssr' { export function createServerClient(url: string, key: string, options: { cookies: { getAll(): any; setAll(cookiesToSet: Array<{ name: string; value: string; options: any }>): void } }): any; }
`);
const files = [
  declarations,
  'packages/language-intelligence/src/contracts.ts',
  'packages/language-intelligence/src/policy.ts',
  'packages/language-intelligence/src/protected-spans.ts',
  'packages/language-intelligence/src/engine.ts',
  'packages/language-intelligence/src/locale-registry.ts',
  'apps/web/lib/ai/runtime.ts',
  'apps/web/lib/language/provider.ts',
  'apps/web/lib/supabase/server.ts',
  'apps/web/app/api/translate/route.ts',
];
const result = spawnSync('tsc', ['--noEmit', '--strict', '--skipLibCheck', '--target', 'ES2022', '--lib', 'ES2022,DOM', '--module', 'ESNext', '--moduleResolution', 'Bundler', ...files], { cwd: root, encoding: 'utf8' });
if (result.status !== 0) {
  process.stderr.write(result.stdout + result.stderr);
  process.exit(1);
}
console.log('CORE-038 server typecheck passed (strict TS with external framework declarations).');
rmSync(temp, { recursive: true, force: true });
