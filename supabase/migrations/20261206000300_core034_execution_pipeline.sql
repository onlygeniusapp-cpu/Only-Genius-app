-- CORE-034: durable pipeline runs, steps and append-only execution attempts.
-- Prepared only. Review and apply in a dedicated development project first.
begin;

create table if not exists public.genius_pipeline_runs (
  run_id text primary key check (length(run_id) between 1 and 180),
  request_id text not null unique check (length(request_id) between 1 and 180),
  correlation_id text not null check (length(correlation_id) between 1 and 180),
  status text not null check (status in ('accepted','awaiting_approval','queued','running','succeeded','failed','cancelled')),
  plan jsonb not null check (jsonb_typeof(plan) = 'object'),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists genius_pipeline_runs_active_idx
  on public.genius_pipeline_runs(status, created_at)
  where status in ('accepted','awaiting_approval','queued','running');
create index if not exists genius_pipeline_runs_correlation_idx
  on public.genius_pipeline_runs(correlation_id, created_at);

create table if not exists public.genius_pipeline_steps (
  run_id text not null references public.genius_pipeline_runs(run_id) on delete cascade,
  step_id text not null check (length(step_id) between 1 and 180),
  depends_on text[] not null default '{}',
  required_capabilities text[] not null default '{}',
  requires_human_approval boolean not null default false,
  status text not null check (status in ('blocked','ready','running','succeeded','failed','skipped','awaiting_approval')),
  idempotency_key text not null unique check (length(idempotency_key) between 1 and 240),
  output_ref text,
  error_code text,
  lease_owner text,
  lease_until timestamptz,
  lease_generation bigint not null default 0 check (lease_generation >= 0),
  attempt integer not null default 0 check (attempt >= 0),
  updated_at timestamptz not null default now(),
  primary key (run_id, step_id),
  check ((status = 'running') = (lease_owner is not null and lease_until is not null))
);
create index if not exists genius_pipeline_steps_ready_idx
  on public.genius_pipeline_steps(status, updated_at)
  where status = 'ready';
create index if not exists genius_pipeline_steps_lease_idx
  on public.genius_pipeline_steps(lease_until)
  where status = 'running';

create table if not exists public.genius_pipeline_attempts (
  id uuid primary key default gen_random_uuid(),
  run_id text not null,
  step_id text not null,
  attempt integer not null check (attempt > 0),
  worker_id text not null,
  lease_generation bigint not null check (lease_generation > 0),
  status text not null check (status in ('claimed','succeeded','failed','stale','cancelled')),
  started_at timestamptz not null default now(),
  finished_at timestamptz,
  error_code text,
  output_ref text,
  unique (run_id, step_id, attempt),
  foreign key (run_id, step_id) references public.genius_pipeline_steps(run_id, step_id) on delete cascade
);
create index if not exists genius_pipeline_attempts_step_idx
  on public.genius_pipeline_attempts(run_id, step_id, attempt desc);

alter table public.genius_pipeline_runs enable row level security;
alter table public.genius_pipeline_steps enable row level security;
alter table public.genius_pipeline_attempts enable row level security;
revoke all on public.genius_pipeline_runs, public.genius_pipeline_steps, public.genius_pipeline_attempts from anon, authenticated;
grant all on public.genius_pipeline_runs, public.genius_pipeline_steps, public.genius_pipeline_attempts to service_role;

commit;
