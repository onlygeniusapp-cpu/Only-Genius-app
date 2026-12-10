-- CORE-053: persistent, atomic provider spend authorization and settlement.
-- Prepared on a feature branch only. Do NOT apply to production without review.
begin;

create table if not exists app_private.ai_provider_authorizations (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  provider_key text not null check (provider_key ~ '^[a-z0-9_-]{2,40}$'),
  enabled boolean not null default false,
  approved_by uuid references auth.users(id) on delete set null,
  approved_at timestamptz,
  valid_from timestamptz not null,
  valid_until timestamptz not null,
  period_starts_at timestamptz not null,
  period_ends_at timestamptz not null,
  max_period_spend_usd numeric(18,8) not null check (max_period_spend_usd >= 0),
  max_per_request_usd numeric(18,8) not null check (max_per_request_usd >= 0),
  allowed_models text[] not null default '{}',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique(user_id, provider_key),
  check (valid_until > valid_from),
  check (period_ends_at > period_starts_at)
);

create table if not exists app_private.ai_provider_spend_reservations (
  id uuid primary key default gen_random_uuid(),
  authorization_id uuid not null references app_private.ai_provider_authorizations(id) on delete restrict,
  user_id uuid not null references auth.users(id) on delete cascade,
  provider_key text not null,
  model_key text not null,
  request_id text not null,
  idempotency_key text not null,
  reserved_usd numeric(18,8) not null check (reserved_usd > 0),
  actual_cost_usd numeric(18,8) check (actual_cost_usd is null or actual_cost_usd >= 0),
  status text not null default 'reserved'
    check (status in ('reserved','committed','released','expired')),
  created_at timestamptz not null default now(),
  expires_at timestamptz not null,
  settled_at timestamptz,
  unique(user_id, provider_key, request_id),
  unique(user_id, idempotency_key)
);
create index if not exists ai_provider_spend_reservations_period_idx
  on app_private.ai_provider_spend_reservations(authorization_id, created_at, status);
create index if not exists ai_provider_spend_reservations_expiry_idx
  on app_private.ai_provider_spend_reservations(expires_at) where status='reserved';

alter table app_private.ai_provider_authorizations enable row level security;
alter table app_private.ai_provider_spend_reservations enable row level security;
revoke all on app_private.ai_provider_authorizations, app_private.ai_provider_spend_reservations
  from public, anon, authenticated;
grant usage on schema app_private to service_role;
grant select, insert, update, delete on app_private.ai_provider_authorizations to service_role;
grant select, insert, update on app_private.ai_provider_spend_reservations to service_role;

create or replace function public.get_ai_provider_authorization(
  p_user_id uuid,
  p_provider_key text
)
returns table (
  id uuid, user_id uuid, provider_key text, enabled boolean,
  approved_by uuid, approved_at timestamptz, valid_from timestamptz,
  valid_until timestamptz, period_starts_at timestamptz, period_ends_at timestamptz,
  max_period_spend_usd numeric, max_per_request_usd numeric, allowed_models text[]
)
language plpgsql
security definer
set search_path=''
as $$
begin
  if auth.role() <> 'service_role' then raise exception 'FORBIDDEN'; end if;
  return query
    select a.id, a.user_id, a.provider_key, a.enabled, a.approved_by, a.approved_at,
      a.valid_from, a.valid_until, a.period_starts_at, a.period_ends_at,
      a.max_period_spend_usd, a.max_per_request_usd, a.allowed_models
    from app_private.ai_provider_authorizations a
    where a.user_id=p_user_id and a.provider_key=p_provider_key;
end;
$$;

create or replace function public.reserve_ai_provider_spend(
  p_authorization_id uuid,
  p_user_id uuid,
  p_request_id text,
  p_idempotency_key text,
  p_provider_key text,
  p_model_key text
)
returns table (
  reservation_id uuid,
  duplicate boolean,
  reserved_usd numeric,
  created_at timestamptz,
  expires_at timestamptz
)
language plpgsql
security definer
set search_path=''
as $$
declare
  v_auth app_private.ai_provider_authorizations%rowtype;
  v_existing app_private.ai_provider_spend_reservations%rowtype;
  v_used numeric(18,8);
  v_reservation_id uuid;
  v_expires timestamptz := now() + interval '15 minutes';
begin
  if auth.role() <> 'service_role' then raise exception 'FORBIDDEN'; end if;
  if p_user_id is null or p_authorization_id is null
     or length(trim(coalesce(p_request_id,''))) < 8
     or length(trim(coalesce(p_idempotency_key,''))) < 8
     or length(trim(coalesce(p_provider_key,''))) = 0
     or length(trim(coalesce(p_model_key,''))) = 0 then
    raise exception 'INVALID_RESERVATION';
  end if;

  perform pg_advisory_xact_lock(hashtextextended(
    p_user_id::text || ':' || p_provider_key || ':' || p_authorization_id::text, 0
  ));

  select * into v_auth
  from app_private.ai_provider_authorizations a
  where a.id=p_authorization_id and a.user_id=p_user_id and a.provider_key=p_provider_key
  for update;
  if not found then raise exception 'AUTHORIZATION_MISSING'; end if;
  if not v_auth.enabled then raise exception 'AUTHORIZATION_DISABLED'; end if;
  if v_auth.approved_by is null or v_auth.approved_at is null then raise exception 'AUTHORIZATION_UNAPPROVED'; end if;
  if now() < v_auth.valid_from then raise exception 'AUTHORIZATION_NOT_YET_VALID'; end if;
  if now() >= v_auth.valid_until then raise exception 'AUTHORIZATION_EXPIRED'; end if;
  if now() < v_auth.period_starts_at or now() >= v_auth.period_ends_at then raise exception 'AUTHORIZATION_PERIOD_INACTIVE'; end if;
  if not (p_model_key = any(v_auth.allowed_models)) then raise exception 'MODEL_NOT_ALLOWED'; end if;
  if v_auth.max_period_spend_usd <= 0 or v_auth.max_per_request_usd <= 0 then raise exception 'BUDGET_NOT_CONFIGURED'; end if;

  select * into v_existing
  from app_private.ai_provider_spend_reservations r
  where r.user_id=p_user_id and r.provider_key=p_provider_key
    and (r.request_id=p_request_id or r.idempotency_key=p_idempotency_key)
  for update;
  if found then
    if v_existing.request_id <> p_request_id
       or v_existing.idempotency_key <> p_idempotency_key
       or v_existing.model_key <> p_model_key
       or v_existing.authorization_id <> p_authorization_id then
      raise exception 'IDEMPOTENCY_KEY_REUSED';
    end if;
    return query select v_existing.id, true, v_existing.reserved_usd,
      v_existing.created_at, v_existing.expires_at;
    return;
  end if;

  update app_private.ai_provider_spend_reservations r
  set status='expired', settled_at=now()
  where r.authorization_id=p_authorization_id and r.status='reserved' and r.expires_at <= now();

  select coalesce(sum(
    case when r.status='committed' then coalesce(r.actual_cost_usd, r.reserved_usd)
         when r.status='reserved' and r.expires_at > now() then r.reserved_usd
         else 0 end
  ),0)
  into v_used
  from app_private.ai_provider_spend_reservations r
  where r.authorization_id=p_authorization_id
    and r.created_at >= v_auth.period_starts_at
    and r.created_at < v_auth.period_ends_at;

  if v_used + v_auth.max_per_request_usd > v_auth.max_period_spend_usd then
    raise exception 'BUDGET_EXHAUSTED';
  end if;

  insert into app_private.ai_provider_spend_reservations(
    authorization_id,user_id,provider_key,model_key,request_id,idempotency_key,
    reserved_usd,expires_at
  ) values (
    p_authorization_id,p_user_id,p_provider_key,p_model_key,p_request_id,
    p_idempotency_key,v_auth.max_per_request_usd,v_expires
  ) returning id into v_reservation_id;

  return query select v_reservation_id, false, v_auth.max_per_request_usd, now(), v_expires;
end;
$$;

create or replace function public.settle_ai_provider_spend(
  p_reservation_id uuid,
  p_actual_cost_usd numeric,
  p_outcome text
)
returns boolean
language plpgsql
security definer
set search_path=''
as $$
declare
  v_res app_private.ai_provider_spend_reservations%rowtype;
  v_auth app_private.ai_provider_authorizations%rowtype;
  v_used numeric(18,8);
begin
  if auth.role() <> 'service_role' then raise exception 'FORBIDDEN'; end if;
  if p_reservation_id is null or p_actual_cost_usd is null or p_actual_cost_usd < 0
     or p_outcome not in ('succeeded','failed') then
    raise exception 'INVALID_SETTLEMENT';
  end if;
  if p_outcome='failed' and p_actual_cost_usd <> 0 then
    raise exception 'FAILED_REQUEST_MUST_RELEASE_SPEND';
  end if;

  select * into v_res
  from app_private.ai_provider_spend_reservations
  where id=p_reservation_id;
  if not found then raise exception 'RESERVATION_NOT_FOUND'; end if;

  -- Consistent lock order: advisory lock -> authorization row -> reservation row.
  perform pg_advisory_xact_lock(hashtextextended(
    v_res.user_id::text || ':' || v_res.provider_key || ':' || v_res.authorization_id::text, 0
  ));
  select * into v_auth
  from app_private.ai_provider_authorizations
  where id=v_res.authorization_id
  for update;
  if not found then raise exception 'AUTHORIZATION_MISSING'; end if;

  select * into v_res
  from app_private.ai_provider_spend_reservations
  where id=p_reservation_id
  for update;
  if not found or v_res.status <> 'reserved' then raise exception 'RESERVATION_NOT_SETTLEABLE'; end if;

  update app_private.ai_provider_spend_reservations
  set actual_cost_usd=case when p_outcome='succeeded' then p_actual_cost_usd else null end,
      status=case when p_outcome='succeeded' then 'committed' else 'released' end,
      settled_at=now()
  where id=p_reservation_id;

  select coalesce(sum(
    case when r.status='committed' then coalesce(r.actual_cost_usd, r.reserved_usd)
         when r.status='reserved' and r.expires_at > now() then r.reserved_usd
         else 0 end
  ),0)
  into v_used
  from app_private.ai_provider_spend_reservations r
  where r.authorization_id=v_auth.id
    and r.created_at >= v_auth.period_starts_at
    and r.created_at < v_auth.period_ends_at;

  return v_used <= v_auth.max_period_spend_usd;
end;
$$;

revoke all on function public.get_ai_provider_authorization(uuid,text)
  from public, anon, authenticated;
revoke all on function public.reserve_ai_provider_spend(uuid,uuid,text,text,text,text)
  from public, anon, authenticated;
revoke all on function public.settle_ai_provider_spend(uuid,numeric,text)
  from public, anon, authenticated;
grant execute on function public.get_ai_provider_authorization(uuid,text)
  to service_role;
grant execute on function public.reserve_ai_provider_spend(uuid,uuid,text,text,text,text)
  to service_role;
grant execute on function public.settle_ai_provider_spend(uuid,numeric,text)
  to service_role;

commit;
