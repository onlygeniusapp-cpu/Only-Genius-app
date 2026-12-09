import { readFileSync, existsSync } from 'node:fs';
import assert from 'node:assert/strict';
const base = new URL('../public/only-genius-demo/', import.meta.url);
for (const file of ['index.html','styles.css','engine.js','app.js','manifest.webmanifest','sw.js']) assert.ok(existsSync(new URL(file, base)), `Missing demo asset: ${file}`);
const html = readFileSync(new URL('index.html', base), 'utf8');
for (const marker of ['GENIUS AI','Learning Engine','Research Lab','Challenge','GENIUS OPEN ARENA','app.js','engine.js']) assert.ok(html.toLowerCase().includes(marker.toLowerCase()), `Missing UI marker: ${marker}`);
const app = readFileSync(new URL('app.js', base), 'utf8');
for (const marker of ['renderGenius','renderLearning','renderResearch','renderChallenge','renderArena','localStorage','preferred-language','show-original-language','arena-room-form']) assert.ok(app.includes(marker), `Missing behavior: ${marker}`);
console.log('CORE-036 demo assets: 18 assertions passed.');
