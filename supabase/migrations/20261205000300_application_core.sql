-- ONLY GENIUS CORE-004: API & Application Core
-- Prepared for review. NOT applied to any Supabase project.
-- Depends on CORE-002 event_outbox and app_private schema.

begin;

create table if not exists app_private.api_rate_limit_buckets (
  bucket_key text not null,
  window_started_at timestamptz not null,
  request_count integer not null default 0 check (request_count >= 0),
  expires_at timestamptz not null,
  updated_at timestamptz not null default now(),
  primary key (bucket_key, window_started_at)
);
create index if not exists api_rate_limit_buckets_expiry_idx
  on app_private.api_rate_limit_buckets(expires_at);

-- Atomic fixed-window limiter. bucket_key must be a server-generated opaque digest,
-- never a raw IP address, email, phone number, token or other personal identifier.
create or replace function app_private.consume_api_rate_limit(
  p_bucket_key text,
  p_window_seconds integer,
  p_max_requests integer
)
returns boolean
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_window_start timestamptz;
  v_count integer;
begin
  if p_bucket_key is null or length(p_bucket_key) < 32 or length(p_bucket_key) > 128 then
    raise exception 'invalid rate limit bucket key' using errcode = '22023';
  end if;
  if p_window_seconds is null or p_window_seconds < 1 or p_window_seconds > 86400 then
    raise exception 'invalid rate limit window' using errcode = '22023';
  end if;
  if p_max_requests is null or p_max_requests < 1 or p_max_requests > 100000 then
    raise exception 'invalid rate limit maximum' using errcode = '22023';
  end if;

  v_window_start := to_timestamp(
    floor(extract(epoch from clock_timestamp()) / p_window_seconds) * p_window_seconds
  );

  insert into app_private.api_rate_limit_buckets as b
    (bucket_key, window_started_at, request_count, expires_at, updated_at)
  values
    (p_bucket_key, v_window_start, 1,
     v_window_start + make_interval(secs => p_window_seconds * 2), clock_timestamp())
  on conflict (bucket_key, window_started_at)
  do update set
    request_count = b.request_count + 1,
    updated_at = clock_timestamp()
  returning request_count into v_count;

  return v_count <= p_max_requests;
end;
$$;

revoke all on schema app_private from public, anon, authenticated;
revoke all on app_private.api_rate_limit_buckets from public, anon, authenticated;
revoke all on function app_private.consume_api_rate_limit(text, integer, integer) from public, anon, authenticated;
grant usage on schema app_private to service_role;
grant execute on function app_private.consume_api_rate_limit(text, integer, integer) to service_role;

commit;
