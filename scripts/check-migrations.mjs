import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
const dir = join(process.cwd(), 'supabase', 'migrations');
const files = readdirSync(dir).filter((f) => f.endsWith('.sql')).sort();
const errors = [];
let previous = '';
for (const file of files) {
  const prefix = file.match(/^(\d{14})_/)?.[1];
  if (!prefix) errors.push(`${file}: invalid timestamp prefix`);
  if (prefix && previous && prefix <= previous) errors.push(`${file}: migration order is not strictly increasing`);
  if (prefix) previous = prefix;
  const sql = readFileSync(join(dir, file), 'utf8').trim();
  if (!sql) errors.push(`${file}: empty migration`);
}
if (errors.length) { console.error(errors.join('\n')); process.exit(1); }
console.log(`Migration naming/order check passed (${files.length} files). This does not parse or execute SQL.`);
