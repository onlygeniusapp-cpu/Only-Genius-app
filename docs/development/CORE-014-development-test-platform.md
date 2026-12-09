# CORE-014 — GENIUS DEVELOPMENT & TEST PLATFORM

## Objective
Turn the source foundation into a reproducible, testable monorepo without connecting or changing production infrastructure.

## Included
- pnpm workspace with `apps/*` and `packages/*`.
- Next.js App Router web shell and non-sensitive health endpoint.
- Worker entrypoint intentionally disabled until a durable outbox adapter is implemented.
- TypeScript strict configuration and Vitest runner for existing package tests.
- Migration filename/order/transaction-boundary check (static check only).
- GitHub Actions CI for install, static checks, tests and web build.
- `.env.example` with no credentials.

## Environments
- `development`: local only, disposable Supabase project or local Supabase stack.
- `staging`: isolated project, synthetic data, verified secrets and migration rehearsal.
- `production`: separate project and credentials; protected deploy approvals and rollback plan.

Never reuse production credentials in local development or staging. Do not apply the prepared migrations to an existing Supabase project until the entire chain has been reviewed and tested against a disposable database.

## Commands
- `pnpm install`
- `pnpm check`
- `pnpm dev`
- `pnpm build`

## Boundaries
This scaffold does not provision Supabase, Vercel, GitHub repository settings, CI secrets, storage buckets, provider credentials or deployment environments. The worker does not poll the outbox. CI must use a committed lockfile; the repository owner should generate and commit `pnpm-lock.yaml` with the selected pnpm version.

## Release gates
1. Generate and commit lockfile.
2. Install dependencies and run `pnpm check` locally/CI.
3. Run Next.js production build.
4. Validate SQL chain in disposable PostgreSQL/Supabase with clean install and upgrade tests.
5. Add RLS/security integration tests and secret scanning.
6. Configure staging and verify migrations, backups and rollback.
7. Only then consider production deployment.
