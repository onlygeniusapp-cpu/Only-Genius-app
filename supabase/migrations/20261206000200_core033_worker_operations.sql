-- CORE-033: worker registry, heartbeats and fenced atomic event-outbox claims.
-- Prepared only. Requires CORE-032; review and apply in a dedicated development project first.
begin;

alter table public.genius_event_outbox
  add column if not exists lease_generation bigint not null default 0 check (lease_generation >= 0);

create table if not exists public.genius_workers (
  worker_id text primary key check (length(worker_id) between 1 and 160),
  instance_id text not null check (length(instance_id) between 1 and 180),
  capabilities text[] not null check (cardinality(capabilities) between 1 and 12),
  status text not null default 'starting' check (status in ('starting','healthy','draining','unhealthy','stopped')),
  max_concurrency integer not null check (max_concurrency between 1 and 256),
  active_leases integer not null default 0 check (active_leases between 0 and max_concurrency),
  last_heartbeat_at timestamptz,
  metadata jsonb not null default '{}'::jsonb check (jsonb_typeof(metadata) = 'object'),
  registered_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists genius_workers_eligibility_idx
  on public.genius_workers(status, updated_at)
  where status = 'healthy';

alter table public.genius_workers enable row level security;
revoke all on public.genius_workers from anon, authenticated;
grant all on public.genius_workers to service_role;

-- Only a trusted worker process using service_role may register or heartbeat.
create or replace function public.genius_worker_heartbeat(
  p_worker_id text,
  p_instance_id text,
  p_capabilities text[],
  p_max_concurrency integer,
  p_metadata jsonb default '{}'::jsonb
) returns public.genius_workers
language plpgsql security definer set search_path = public, pg_temp as $$
declare v_worker public.genius_workers;
begin
  if length(coalesce(p_worker_id,'')) not between 1 and 160
    or length(coalesce(p_instance_id,'')) not between 1 and 180
    or cardinality(coalesce(p_capabilities, array[]::text[])) not between 1 and 12
    or p_max_concurrency not between 1 and 256
    or jsonb_typeof(coalesce(p_metadata, '{}'::jsonb)) <> 'object' then
    raise exception 'invalid_worker_registration' using errcode = '22023';
  end if;
  insert into public.genius_workers(worker_id, instance_id, capabilities, status, max_concurrency, active_leases, last_heartbeat_at, metadata, updated_at)
  values (p_worker_id, p_instance_id, p_capabilities, 'healthy', p_max_concurrency, 0, now(), coalesce(p_metadata, '{}'::jsonb), now())
  on conflict (worker_id) do update set
    instance_id = excluded.instance_id,
    capabilities = excluded.capabilities,
    status = case when genius_workers.status = 'draining' then 'draining' else 'healthy' end,
    max_concurrency = excluded.max_concurrency,
    last_heartbeat_at = now(),
    metadata = excluded.metadata,
    updated_at = now()
  returning * into v_worker;
  return v_worker;
end; $$;

-- Atomic SKIP LOCKED claim. lease_generation is a fencing token; stale workers cannot ack/retry.
create or replace function public.genius_claim_event_outbox(p_worker_id text, p_lease_ms integer)
returns setof public.genius_event_outbox
language plpgsql security definer set search_path = public, pg_temp as $$
declare v_worker public.genius_workers; v_candidate public.genius_event_outbox; v_old_owner text;
begin
  if p_lease_ms not between 1000 and 300000 then
    raise exception 'invalid_lease_duration' using errcode = '22023';
  end if;
  select * into v_candidate from public.genius_event_outbox
  where ((status in ('pending','failed') and available_at <= now())
     or (status = 'publishing' and lease_until <= now()))
    and attempts < max_attempts
  order by available_at, created_at
  for update skip locked limit 1;
  if not found then return; end if;

  -- Lock order is always outbox row, then worker row (also used by ack/retry).
  select * into v_worker from public.genius_workers
  where worker_id = p_worker_id for update;
  if not found or v_worker.status <> 'healthy'
    or not ('event_dispatch' = any(v_worker.capabilities))
    or (v_worker.active_leases >= v_worker.max_concurrency and not (v_candidate.lease_owner = p_worker_id and v_candidate.lease_until <= now()))
    or v_worker.last_heartbeat_at is null
    or v_worker.last_heartbeat_at <= now() - interval '45 seconds' then return; end if;
  v_old_owner := v_candidate.lease_owner;

  update public.genius_event_outbox
  set status = 'publishing', lease_owner = p_worker_id,
      lease_until = now() + make_interval(secs => p_lease_ms::double precision / 1000),
      lease_generation = lease_generation + 1,
      attempts = attempts + 1, updated_at = now()
  where id = v_candidate.id returning * into v_candidate;

  if v_old_owner is not null and v_old_owner <> p_worker_id then
    update public.genius_workers set active_leases = greatest(0, active_leases - 1), updated_at = now()
    where worker_id = v_old_owner;
  end if;
  if v_old_owner is distinct from p_worker_id then
    update public.genius_workers set active_leases = active_leases + 1, updated_at = now()
    where worker_id = p_worker_id;
  end if;
  return next v_candidate;
end; $$;

create or replace function public.genius_renew_event_outbox(
  p_event_id uuid, p_worker_id text, p_generation bigint, p_lease_ms integer
) returns boolean language plpgsql security definer set search_path = public, pg_temp as $$
declare v_count integer;
begin
  if p_lease_ms not between 1000 and 300000 then
    raise exception 'invalid_lease_duration' using errcode = '22023';
  end if;
  update public.genius_event_outbox
  set lease_until = now() + make_interval(secs => p_lease_ms::double precision / 1000), updated_at = now()
  where event_id = p_event_id and status = 'publishing'
    and lease_owner = p_worker_id and lease_generation = p_generation
    and lease_until > now();
  get diagnostics v_count = row_count;
  return v_count = 1;
end; $$;

create or replace function public.genius_ack_event_outbox(p_event_id uuid, p_worker_id text, p_generation bigint)
returns boolean language plpgsql security definer set search_path = public, pg_temp as $$
declare v_count integer;
begin
  update public.genius_event_outbox
  set status = 'published', published_at = now(), lease_owner = null, lease_until = null,
      last_error_code = null, updated_at = now()
  where event_id = p_event_id and status = 'publishing'
    and lease_owner = p_worker_id and lease_generation = p_generation
    and lease_until > now();
  get diagnostics v_count = row_count;
  if v_count = 1 then
    update public.genius_workers set active_leases = greatest(0, active_leases - 1), updated_at = now() where worker_id = p_worker_id;
  end if;
  return v_count = 1;
end; $$;

create or replace function public.genius_retry_event_outbox(
  p_event_id uuid, p_worker_id text, p_generation bigint, p_error_code text, p_delay_ms integer
) returns text language plpgsql security definer set search_path = public, pg_temp as $$
declare v_row public.genius_event_outbox;
begin
  if length(coalesce(p_error_code,'')) not between 1 and 120 or p_delay_ms not between 0 and 900000 then
    raise exception 'invalid_retry_metadata' using errcode = '22023';
  end if;
  update public.genius_event_outbox
  set status = case when attempts >= max_attempts then 'dead_letter' else 'failed' end,
      available_at = now() + make_interval(secs => p_delay_ms::double precision / 1000),
      lease_owner = null, lease_until = null, last_error_code = p_error_code, updated_at = now()
  where event_id = p_event_id and status = 'publishing'
    and lease_owner = p_worker_id and lease_generation = p_generation
    and lease_until > now()
  returning * into v_row;
  if not found then return 'stale'; end if;
  update public.genius_workers set active_leases = greatest(0, active_leases - 1), updated_at = now() where worker_id = p_worker_id;
  if v_row.status = 'dead_letter' then
    insert into public.genius_event_dead_letters(source_outbox_id, event_id, event_type, payload, error_code, attempts)
    values (v_row.id, v_row.event_id, v_row.event_type, v_row.payload, p_error_code, v_row.attempts);
    return 'dead_lettered';
  end if;
  return 'retry_scheduled';
end; $$;

revoke all on function public.genius_worker_heartbeat(text,text,text[],integer,jsonb) from public, anon, authenticated;
revoke all on function public.genius_claim_event_outbox(text,integer) from public, anon, authenticated;
revoke all on function public.genius_renew_event_outbox(uuid,text,bigint,integer) from public, anon, authenticated;
revoke all on function public.genius_ack_event_outbox(uuid,text,bigint) from public, anon, authenticated;
revoke all on function public.genius_retry_event_outbox(uuid,text,bigint,text,integer) from public, anon, authenticated;
grant execute on function public.genius_worker_heartbeat(text,text,text[],integer,jsonb) to service_role;
grant execute on function public.genius_claim_event_outbox(text,integer) to service_role;
grant execute on function public.genius_renew_event_outbox(uuid,text,bigint,integer) to service_role;
grant execute on function public.genius_ack_event_outbox(uuid,text,bigint) to service_role;
grant execute on function public.genius_retry_event_outbox(uuid,text,bigint,text,integer) to service_role;

commit;
