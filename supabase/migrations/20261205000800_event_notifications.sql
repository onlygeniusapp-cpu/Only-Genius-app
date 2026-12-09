-- CORE-009: Event Core & Notifications. Prepared only; do not apply without review.
begin;

create table if not exists public.user_notification_preferences (
  user_id uuid primary key references auth.users(id) on delete cascade,
  in_app_enabled boolean not null default true,
  push_enabled boolean not null default true,
  email_enabled boolean not null default true,
  quiet_hours jsonb not null default '{}'::jsonb,
  category_settings jsonb not null default '{}'::jsonb,
  updated_at timestamptz not null default now(),
  constraint notification_preferences_json_objects check (jsonb_typeof(quiet_hours)='object' and jsonb_typeof(category_settings)='object')
);

create table if not exists public.user_notifications (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  event_id uuid,
  category text not null,
  notification_type text not null,
  title text not null check (length(title) between 1 and 180),
  body text not null check (length(body) <= 2000),
  resource_type text,
  resource_id uuid,
  action_path text,
  priority smallint not null default 3 check (priority between 1 and 5),
  read_at timestamptz,
  created_at timestamptz not null default now(),
  expires_at timestamptz
);
create index if not exists user_notifications_inbox_idx on public.user_notifications(user_id, created_at desc) where read_at is null;
create index if not exists user_notifications_expiry_idx on public.user_notifications(expires_at) where expires_at is not null;

create table if not exists public.notification_delivery_attempts (
  id uuid primary key default gen_random_uuid(),
  notification_id uuid not null references public.user_notifications(id) on delete cascade,
  channel text not null check (channel in ('push','email')),
  provider text not null,
  provider_message_id text,
  status text not null check (status in ('queued','sent','delivered','failed','suppressed')),
  attempt_number integer not null check (attempt_number > 0),
  idempotency_key text not null unique,
  error_code text,
  attempted_at timestamptz not null default now(),
  delivered_at timestamptz,
  unique(notification_id, channel, attempt_number)
);

create table if not exists public.user_push_endpoints (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  endpoint_hash text not null unique,
  endpoint_ciphertext bytea not null,
  key_version integer not null check (key_version > 0),
  platform text not null check (platform in ('web','android','ios')),
  enabled boolean not null default true,
  created_at timestamptz not null default now(),
  last_seen_at timestamptz not null default now(),
  revoked_at timestamptz
);
create index if not exists user_push_endpoints_owner_idx on public.user_push_endpoints(user_id) where enabled = true and revoked_at is null;

alter table public.user_notification_preferences enable row level security;
alter table public.user_notifications enable row level security;
alter table public.notification_delivery_attempts enable row level security;
alter table public.user_push_endpoints enable row level security;

create policy notification_preferences_select_own on public.user_notification_preferences for select to authenticated using (user_id=(select auth.uid()));
create policy notification_preferences_insert_own on public.user_notification_preferences for insert to authenticated with check (user_id=(select auth.uid()));
create policy notification_preferences_update_own on public.user_notification_preferences for update to authenticated using (user_id=(select auth.uid())) with check (user_id=(select auth.uid()));
create policy notifications_select_own on public.user_notifications for select to authenticated using (user_id=(select auth.uid()));
create policy notifications_update_own on public.user_notifications for update to authenticated using (user_id=(select auth.uid())) with check (user_id=(select auth.uid()));
create policy push_endpoints_select_own on public.user_push_endpoints for select to authenticated using (user_id=(select auth.uid()));
create policy push_endpoints_insert_own on public.user_push_endpoints for insert to authenticated with check (user_id=(select auth.uid()));
create policy push_endpoints_update_own on public.user_push_endpoints for update to authenticated using (user_id=(select auth.uid())) with check (user_id=(select auth.uid()));
create policy push_endpoints_delete_own on public.user_push_endpoints for delete to authenticated using (user_id=(select auth.uid()));
-- Delivery attempts and notification creation are server-only; clients cannot forge deliveries.
revoke all on public.notification_delivery_attempts from anon, authenticated;
revoke insert, delete on public.user_notifications from anon, authenticated;
revoke all on public.user_notification_preferences from anon;
revoke all on public.user_notifications from anon;
revoke all on public.user_push_endpoints from anon;
grant select, insert, update on public.user_notification_preferences to authenticated;
grant select, update on public.user_notifications to authenticated;
grant select, insert, update, delete on public.user_push_endpoints to authenticated;
grant all on public.user_notification_preferences, public.user_notifications, public.notification_delivery_attempts, public.user_push_endpoints to service_role;

commit;
