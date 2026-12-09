const fs = require('node:fs');
const runtime = fs.readFileSync('apps/web/lib/ai/runtime.ts', 'utf8');
const route = fs.readFileSync('apps/web/app/api/ai/chat/route.ts', 'utf8');
const status = fs.readFileSync('apps/web/app/api/ai/runtime/route.ts', 'utf8');
const env = fs.readFileSync('.env.local-engine.example', 'utf8');
const checks = [
  ['Jan local OpenAI-compatible endpoint', runtime.includes('JAN_BASE_URL') && runtime.includes('/chat/completions')],
  ['Cactus native executable adapter', runtime.includes('CACTUS_BIN') && runtime.includes('CACTUS_MODEL_PATH') && runtime.includes('execFileAsync')],
  ['Jan-first, Cactus fallback order', runtime.indexOf('generateWithJan') < runtime.indexOf('generateWithCactus')],
  ['Cloud provider opt-in only', runtime.includes("GENIUS_ALLOW_CLOUD_PROVIDER === 'true'")],
  ['Chat uses the local-first runtime', route.includes('generateAssistantReply')],
  ['Authenticated runtime status route', status.includes('supabase.auth.getUser') && status.includes('getLocalRuntimeStatus')],
  ['Telemetry disabled for Cactus child process', runtime.includes('CACTUS_TELEMETRY: \'0\'')],
  ['Local engine example documents configuration', env.includes('JAN_MODEL=') && env.includes('CACTUS_MODEL_PATH=')],
];
for (const [name, ok] of checks) console.log(`${ok ? 'PASS' : 'FAIL'} ${name}`);
if (checks.some(([, ok]) => !ok)) process.exit(1);
console.log(`${checks.length}/${checks.length} CORE-043 smoke checks passed`);
