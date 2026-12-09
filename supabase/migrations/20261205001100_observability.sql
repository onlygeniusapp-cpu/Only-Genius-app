-- CORE-012 GENIUS AUDIT & OBSERVABILITY
-- Prepared for review only. Not applied to Supabase.
begin;

-- Correlation records deliberately exclude prompts, message bodies, tokens,
-- file contents, credentials and other user payloads.
create table if not exists public.operation_traces (
  id uuid primary key default gen_random_uuid(),
  correlation_id uuid not null,
  parent_span_id uuid,
  actor_user_id uuid references auth.users(id) on delete set null,
  module_key text not null check (length(trim(module_key)) between 1 and 80),
  operation_key text not null check (length(trim(operation_key)) between 1 and 120),
  provider_key text,
  model_key text,
  status text not null check (status in ('started','succeeded','failed','denied','cancelled','timed_out')),
  started_at timestamptz not null,
  finished_at timestamptz,
  duration_ms integer check (duration_ms is null or duration_ms >= 0),
  input_units bigint check (input_units is null or input_units >= 0),
  output_units bigint check (output_units is null or output_units >= 0),
  estimated_cost numeric(18,8) check (estimated_cost is null or estimated_cost >= 0),
  actual_cost numeric(18,8) check (actual_cost is null or actual_cost >= 0),
  error_code text,
  deployment_environment text not null check (deployment_environment in ('development','staging','production')),
  attributes jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now(),
  check (finished_at is null or finished_at >= started_at),
  check (duration_ms is null or finished_at is not null)
);
create index if not exists operation_traces_correlation_idx on public.operation_traces(correlation_id, started_at);
create index if not exists operation_traces_actor_idx on public.operation_traces(actor_user_id, started_at desc);
create index if not exists operation_traces_module_idx on public.operation_traces(module_key, started_at desc);
create index if not exists operation_traces_status_idx on public.operation_traces(status, started_at desc);

create table if not exists public.operational_incidents (
  id uuid primary key default gen_random_uuid(),
  incident_key text not null unique,
  severity text not null check (severity in ('low','medium','high','critical')),
  status text not null default 'open' check (status in ('open','investigating','mitigated','resolved','closed')),
  title text not null check (length(trim(title)) between 1 and 180),
  summary text not null check (length(trim(summary)) between 1 and 4000),
  affected_module text,
  started_at timestamptz not null default now(),
  detected_at timestamptz not null default now(),
  mitigated_at timestamptz,
  resolved_at timestamptz,
  owner_ref text,
  related_correlation_ids uuid[] not null default '{}',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  check (mitigated_at is null or mitigated_at >= started_at),
  check (resolved_at is null or resolved_at >= started_at)
);
create index if not exists operational_incidents_status_idx on public.operational_incidents(status, severity, detected_at desc);

create table if not exists public.metric_rollups (
  id bigint generated always as identity primary key,
  metric_key text not null,
  dimension_key text not null default 'global',
  window_start timestamptz not null,
  window_seconds integer not null check (window_seconds in (60,300,900,3600,86400)),
  sample_count bigint not null default 0 check (sample_count >= 0),
  value_sum numeric(24,6) not null default 0,
  value_min numeric(24,6),
  value_max numeric(24,6),
  value_p50 numeric(24,6),
  value_p95 numeric(24,6),
  value_p99 numeric(24,6),
  computed_at timestamptz not null default now(),
  unique(metric_key, dimension_key, window_start, window_seconds)
);
create index if not exists metric_rollups_lookup_idx on public.metric_rollups(metric_key, window_start desc);

create table if not exists public.audit_event_reviews (
  id uuid primary key default gen_random_uuid(),
  audit_event_id uuid not null references public.audit_events(id) on delete restrict,
  reviewer_ref text not null,
  review_status text not null check (review_status in ('pending','confirmed','false_positive','needs_follow_up')),
  notes text,
  reviewed_at timestamptz,
  created_at timestamptz not null default now()
);
create index if not exists audit_event_reviews_event_idx on public.audit_event_reviews(audit_event_id, created_at desc);

alter table public.operation_traces enable row level security;
alter table public.operational_incidents enable row level security;
alter table public.metric_rollups enable row level security;
alter table public.audit_event_reviews enable row level security;

-- Operational telemetry is server-only. No anon/authenticated policies or grants.
revoke all on public.operation_traces, public.operational_incidents, public.metric_rollups, public.audit_event_reviews from anon, authenticated;
grant select, insert, update on public.operation_traces to service_role;
grant select, insert, update on public.operational_incidents to service_role;
grant select, insert, update on public.metric_rollups to service_role;
grant select, insert, update on public.audit_event_reviews to service_role;
grant usage, select on sequence public.metric_rollups_id_seq to service_role;

commit;
