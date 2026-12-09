-- CORE-021 AI Router runtime controls. Provider keys remain in server secret storage.
begin;
create table if not exists app_private.ai_provider_health(provider_key text primary key references app_private.ai_provider_catalog(provider_key) on delete cascade,consecutive_failures integer not null default 0 check(consecutive_failures>=0),circuit_state text not null default 'closed' check(circuit_state in('closed','open','half_open')),opened_at timestamptz,last_success_at timestamptz,last_failure_at timestamptz,updated_at timestamptz not null default now());
create table if not exists app_private.ai_spend_limits(user_id uuid primary key references auth.users(id) on delete cascade,monthly_limit_usd numeric(18,8) not null check(monthly_limit_usd>=0),enabled boolean not null default false,updated_at timestamptz not null default now());
create table if not exists app_private.ai_spend_reservations(id uuid primary key default gen_random_uuid(),user_id uuid not null references auth.users(id) on delete cascade,idempotency_key text not null,module_key text not null,task_key text not null,reserved_usd numeric(18,8) not null check(reserved_usd>=0),actual_usd numeric(18,8),status text not null default 'reserved' check(status in('reserved','committed','released','expired')),created_at timestamptz not null default now(),expires_at timestamptz not null,settled_at timestamptz,unique(user_id,idempotency_key),check(actual_usd is null or actual_usd>=0));
create index if not exists ai_spend_reservations_period_idx on app_private.ai_spend_reservations(user_id,created_at,status);
create table if not exists app_private.ai_request_attempts(id uuid primary key default gen_random_uuid(),request_id text not null,user_id uuid not null references auth.users(id) on delete cascade,provider_key text not null references app_private.ai_provider_catalog(provider_key),model_key text not null references app_private.ai_model_catalog(model_key),attempt_no integer not null check(attempt_no>0),status text not null check(status in('started','succeeded','failed','timed_out','budget_rejected')),error_code text,duration_ms integer check(duration_ms is null or duration_ms>=0),created_at timestamptz not null default now(),unique(request_id,attempt_no));
create or replace function app_private.reserve_ai_spend(p_user_id uuid,p_idempotency_key text,p_module_key text,p_task_key text,p_reserved_usd numeric,p_expires_at timestamptz) returns uuid language plpgsql security definer set search_path='' as $$
declare v_limit numeric(18,8);v_used numeric(18,8);v_id uuid;
begin
 if auth.role()<>'service_role' then raise exception 'FORBIDDEN';end if;
 if p_reserved_usd<0 or p_reserved_usd>100 or p_expires_at<=now() or p_expires_at>now()+interval '15 minutes' then raise exception 'INVALID_RESERVATION';end if;
 perform pg_advisory_xact_lock(hashtextextended(p_user_id::text||date_trunc('month',now())::text,0));
 select monthly_limit_usd into v_limit from app_private.ai_spend_limits where user_id=p_user_id and enabled=true for update;
 if v_limit is null then raise exception 'SPEND_LIMIT_NOT_CONFIGURED';end if;
 select coalesce(sum(case when status='committed' then coalesce(actual_usd,reserved_usd) when status='reserved' and expires_at>now() then reserved_usd else 0 end),0) into v_used from app_private.ai_spend_reservations where user_id=p_user_id and created_at>=date_trunc('month',now());
 if v_used+p_reserved_usd>v_limit then raise exception 'SPEND_LIMIT_EXCEEDED';end if;
 insert into app_private.ai_spend_reservations(user_id,idempotency_key,module_key,task_key,reserved_usd,expires_at) values(p_user_id,p_idempotency_key,p_module_key,p_task_key,p_reserved_usd,p_expires_at) on conflict(user_id,idempotency_key) do update set idempotency_key=excluded.idempotency_key returning id into v_id;
 return v_id;
end;$$;
create or replace function app_private.settle_ai_spend(p_reservation_id uuid,p_actual_usd numeric,p_status text) returns void language plpgsql security definer set search_path='' as $$
begin
 if auth.role()<>'service_role' then raise exception 'FORBIDDEN';end if;
 if p_actual_usd<0 or p_status not in('committed','released') then raise exception 'INVALID_SETTLEMENT';end if;
 update app_private.ai_spend_reservations set actual_usd=case when p_status='committed' then p_actual_usd else null end,status=p_status,settled_at=now() where id=p_reservation_id and status='reserved';
 if not found then raise exception 'RESERVATION_NOT_SETTLEABLE';end if;
end;$$;
revoke all on app_private.ai_provider_health,app_private.ai_spend_limits,app_private.ai_spend_reservations,app_private.ai_request_attempts from public,anon,authenticated;
revoke all on function app_private.reserve_ai_spend(uuid,text,text,text,numeric,timestamptz) from public,anon,authenticated;
revoke all on function app_private.settle_ai_spend(uuid,numeric,text) from public,anon,authenticated;
grant usage on schema app_private to service_role;
grant select,insert,update,delete on app_private.ai_provider_health,app_private.ai_spend_limits,app_private.ai_spend_reservations,app_private.ai_request_attempts to service_role;
grant execute on function app_private.reserve_ai_spend(uuid,text,text,text,numeric,timestamptz) to service_role;
grant execute on function app_private.settle_ai_spend(uuid,numeric,text) to service_role;
commit;
