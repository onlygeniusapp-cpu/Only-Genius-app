# CORE-036 — ONLY GENIUS Interactive Product Preview

## Objective
Respond to the product-readiness priority by shipping a usable experience now, rather than adding another isolated architecture package. This milestone creates a self-contained local-first preview that can be opened without credentials or a backend.

## Included
- `public/only-genius-demo/`: responsive dark/champagne-gold workspace, navigation and four modules.
- `engine.js`: deterministic local demo behavior for conversation scaffolding, text-signal feedback and research-record validation.
- `app.js`: client-side module flows and local persistence.
- `sw.js` and `manifest.webmanifest`: installable/offline-shell foundations; the service worker caches assets after the first successful load over HTTP(S).
- Public landing page links directly to the preview.
- `scripts/test-demo-engine.mjs` and `scripts/check-demo-assets.mjs` provide runnable Node assertions.

## User-testable flows
1. Open GENIUS AI and submit one of the example prompts; the local engine organizes a response and labels it as a simulation.
2. Open Learning Engine, select a skill, write a response and inspect heuristic feedback across five dimensions.
3. Open Research Lab, write a research question and provisional hypothesis, add supporting/contradictory evidence, save and export JSON.
4. Open Genius Challenge, answer a prompt and inspect the same transparent heuristic rubric.
5. Refresh the page and confirm that local demo data persists; clear it from the sidebar when finished.

## Data and privacy
- Data is stored in browser `localStorage` under `only-genius-demo-v1`.
- No account, remote database, external API, analytics, tracking or provider credential is used by the preview.
- Clearing demo data removes the local key from this browser only.
- Research JSON export is generated locally.

## Explicit limitations
- GENIUS AI demo chat is deterministic rule-based scaffolding, not GPT/Claude/Gemini or a connected model.
- No web search, source verification, model orchestration, agent collaboration, real adaptive teaching or voice is performed.
- Learning and challenge scores are text heuristics only; they are not an IQ score, proof of mastery or expert evaluation.
- Local browser storage is not encrypted cloud storage and does not sync across devices.
- This preview is not yet the authenticated production app.

## Verification
Run from repository root:
- `node --check public/only-genius-demo/engine.js`
- `node --check public/only-genius-demo/app.js`
- `node --check public/only-genius-demo/sw.js`
- `pnpm test:demo`

A Next.js production build, browser automation and device-level PWA installation still require installing the workspace dependencies and running in a browser. No Supabase migration, provider setup or deployment is performed by this milestone.
