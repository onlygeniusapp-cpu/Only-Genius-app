-- CORE-032: durable event outbox/inbox and versioned workflow control plane.
-- Prepared only. Review and apply to a dedicated development project before production.
begin;

create table if not exists public.genius_event_outbox (
  id uuid primary key default gen_random_uuid(),
  event_id uuid not null unique,
  event_type text not null check (length(event_type) between 1 and 180),
  schema_version integer not null check (schema_version > 0),
  occurred_at timestamptz not null,
  aggregate_type text not null check (length(aggregate_type) between 1 and 100),
  aggregate_id text not null check (length(aggregate_id) between 1 and 180),
  actor_user_id uuid references auth.users(id) on delete set null,
  correlation_id uuid not null,
  causation_id uuid,
  idempotency_key text not null unique,
  payload jsonb not null check (jsonb_typeof(payload) = 'object'),
  status text not null default 'pending' check (status in ('pending','publishing','published','failed','dead_letter')),
  attempts integer not null default 0 check (attempts >= 0),
  max_attempts integer not null default 8 check (max_attempts between 1 and 20),
  available_at timestamptz not null default now(),
  lease_owner text,
  lease_until timestamptz,
  published_at timestamptz,
  last_error_code text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  check ((status = 'publishing') = (lease_until is not null and lease_owner is not null)),
  check (published_at is null or status = 'published')
);
create index if not exists genius_event_outbox_dispatch_idx
  on public.genius_event_outbox(available_at, created_at)
  where status in ('pending','failed');
create index if not exists genius_event_outbox_expired_lease_idx
  on public.genius_event_outbox(lease_until)
  where status = 'publishing';
create index if not exists genius_event_outbox_correlation_idx
  on public.genius_event_outbox(correlation_id, occurred_at);

create table if not exists public.genius_event_inbox (
  id uuid primary key default gen_random_uuid(),
  consumer_key text not null check (length(consumer_key) between 1 and 160),
  event_id uuid not null,
  event_type text not null,
  schema_version integer not null check (schema_version > 0),
  status text not null default 'received' check (status in ('received','processing','processed','failed','dead_letter')),
  attempts integer not null default 0 check (attempts >= 0),
  received_at timestamptz not null default now(),
  processed_at timestamptz,
  last_error_code text,
  unique (consumer_key, event_id)
);
create index if not exists genius_event_inbox_pending_idx
  on public.genius_event_inbox(consumer_key, received_at)
  where status in ('received','failed');

create table if not exists public.genius_workflow_definitions (
  id uuid primary key default gen_random_uuid(),
  workflow_key text not null check (length(workflow_key) between 1 and 120),
  version integer not null check (version > 0),
  definition jsonb not null check (jsonb_typeof(definition) = 'object'),
  enabled boolean not null default false,
  created_by uuid references auth.users(id) on delete set null,
  created_at timestamptz not null default now(),
  published_at timestamptz,
  unique (workflow_key, version)
);
create index if not exists genius_workflow_enabled_idx
  on public.genius_workflow_definitions(workflow_key, version desc)
  where enabled = true;

create table if not exists public.genius_workflow_runs (
  id uuid primary key default gen_random_uuid(),
  definition_id uuid not null references public.genius_workflow_definitions(id) on delete restrict,
  trigger_event_id uuid not null,
  correlation_id uuid not null,
  status text not null default 'queued' check (status in ('queued','running','waiting','succeeded','failed','cancelled','timed_out')),
  created_at timestamptz not null default now(),
  started_at timestamptz,
  finished_at timestamptz,
  deadline_at timestamptz not null,
  error_code text,
  unique (definition_id, trigger_event_id)
);
create index if not exists genius_workflow_runs_status_idx
  on public.genius_workflow_runs(status, created_at)
  where status in ('queued','running','waiting');
create index if not exists genius_workflow_runs_correlation_idx
  on public.genius_workflow_runs(correlation_id, created_at);

create table if not exists public.genius_workflow_node_runs (
  id uuid primary key default gen_random_uuid(),
  workflow_run_id uuid not null references public.genius_workflow_runs(id) on delete cascade,
  node_key text not null check (length(node_key) between 1 and 160),
  node_kind text not null check (node_kind in ('task','condition','emit_event')),
  status text not null default 'blocked' check (status in ('blocked','ready','running','waiting','succeeded','failed','skipped','cancelled')),
  attempt integer not null default 0 check (attempt >= 0),
  input jsonb not null default '{}'::jsonb check (jsonb_typeof(input) = 'object'),
  output jsonb,
  error_code text,
  started_at timestamptz,
  finished_at timestamptz,
  unique (workflow_run_id, node_key)
);
create index if not exists genius_workflow_node_runs_ready_idx
  on public.genius_workflow_node_runs(status, workflow_run_id)
  where status in ('ready','waiting');

create table if not exists public.genius_event_dead_letters (
  id uuid primary key default gen_random_uuid(),
  source_outbox_id uuid references public.genius_event_outbox(id) on delete set null,
  consumer_key text,
  event_id uuid not null,
  event_type text not null,
  payload jsonb not null check (jsonb_typeof(payload) = 'object'),
  error_code text not null,
  attempts integer not null check (attempts > 0),
  quarantined_at timestamptz not null default now(),
  replayed_at timestamptz,
  replayed_by uuid references auth.users(id) on delete set null
);
create index if not exists genius_event_dead_letters_unresolved_idx
  on public.genius_event_dead_letters(quarantined_at)
  where replayed_at is null;

alter table public.genius_event_outbox enable row level security;
alter table public.genius_event_inbox enable row level security;
alter table public.genius_workflow_definitions enable row level security;
alter table public.genius_workflow_runs enable row level security;
alter table public.genius_workflow_node_runs enable row level security;
alter table public.genius_event_dead_letters enable row level security;

-- Control-plane tables are server-only. No client can publish, claim, mutate, or replay events.
revoke all on public.genius_event_outbox, public.genius_event_inbox,
  public.genius_workflow_definitions, public.genius_workflow_runs,
  public.genius_workflow_node_runs, public.genius_event_dead_letters
  from anon, authenticated;
grant all on public.genius_event_outbox, public.genius_event_inbox,
  public.genius_workflow_definitions, public.genius_workflow_runs,
  public.genius_workflow_node_runs, public.genius_event_dead_letters
  to service_role;

commit;
