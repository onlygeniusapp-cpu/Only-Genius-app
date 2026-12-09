-- ONLY GENIUS CORE-002 foundation schema.
-- Prepared for review. NOT applied to any Supabase project.

create schema if not exists app_private;

create extension if not exists pgcrypto with schema extensions;

create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  handle text unique,
  display_name text,
  avatar_path text,
  bio text,
  account_status text not null default 'pending_verification'
    check (account_status in ('pending_verification','active','restricted','suspended','deletion_pending','deleted')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint profiles_handle_format check (handle is null or handle ~ '^[a-zA-Z0-9_]{3,30}$')
);

create table if not exists public.user_preferences (
  user_id uuid primary key references auth.users(id) on delete cascade,
  locale text not null default 'es-MX',
  timezone text not null default 'America/Hermosillo',
  communication_preferences jsonb not null default '{}'::jsonb,
  accessibility_preferences jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.user_consents (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  consent_type text not null,
  policy_version text not null,
  granted boolean not null,
  recorded_at timestamptz not null default now(),
  revoked_at timestamptz,
  metadata jsonb not null default '{}'::jsonb,
  constraint user_consents_type_nonempty check (length(trim(consent_type)) > 0),
  constraint user_consents_version_nonempty check (length(trim(policy_version)) > 0)
);
create index if not exists user_consents_user_type_idx on public.user_consents(user_id, consent_type, recorded_at desc);

create table if not exists public.collaboration_spaces (
  id uuid primary key default gen_random_uuid(),
  owner_user_id uuid not null references auth.users(id) on delete restrict,
  resource_type text not null,
  resource_id uuid not null,
  title text not null,
  visibility text not null default 'private' check (visibility in ('private','invite_only','public_read')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique(resource_type, resource_id),
  constraint collaboration_spaces_title_nonempty check (length(trim(title)) > 0)
);
create index if not exists collaboration_spaces_owner_idx on public.collaboration_spaces(owner_user_id);

create table if not exists public.collaboration_members (
  space_id uuid not null references public.collaboration_spaces(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  member_role text not null check (member_role in ('owner','admin','editor','contributor','reviewer','observer')),
  member_status text not null default 'active' check (member_status in ('invited','active','suspended','removed')),
  joined_at timestamptz,
  created_at timestamptz not null default now(),
  primary key(space_id, user_id)
);
create index if not exists collaboration_members_user_idx on public.collaboration_members(user_id, member_status);

create table if not exists public.collaboration_invitations (
  id uuid primary key default gen_random_uuid(),
  space_id uuid not null references public.collaboration_spaces(id) on delete cascade,
  invited_by uuid not null references auth.users(id) on delete restrict,
  invitee_user_id uuid references auth.users(id) on delete cascade,
  invitee_email text,
  proposed_role text not null check (proposed_role in ('admin','editor','contributor','reviewer','observer')),
  token_hash text unique,
  invitation_status text not null default 'pending' check (invitation_status in ('pending','accepted','declined','revoked','expired')),
  expires_at timestamptz not null,
  created_at timestamptz not null default now(),
  responded_at timestamptz,
  constraint invitation_target_present check (invitee_user_id is not null or invitee_email is not null)
);
create index if not exists collaboration_invitations_space_status_idx on public.collaboration_invitations(space_id, invitation_status);

create table if not exists public.user_security_events (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references auth.users(id) on delete set null,
  event_type text not null,
  severity text not null default 'info' check (severity in ('info','warning','high','critical')),
  source text not null default 'application',
  correlation_id uuid,
  metadata jsonb not null default '{}'::jsonb,
  occurred_at timestamptz not null default now()
);
create index if not exists user_security_events_user_time_idx on public.user_security_events(user_id, occurred_at desc);

create table if not exists public.audit_events (
  id uuid primary key default gen_random_uuid(),
  actor_user_id uuid references auth.users(id) on delete set null,
  action text not null,
  resource_type text not null,
  resource_id uuid,
  outcome text not null check (outcome in ('success','denied','failure')),
  correlation_id uuid,
  metadata jsonb not null default '{}'::jsonb,
  occurred_at timestamptz not null default now()
);
create index if not exists audit_events_resource_idx on public.audit_events(resource_type, resource_id, occurred_at desc);
create index if not exists audit_events_actor_idx on public.audit_events(actor_user_id, occurred_at desc);

create table if not exists public.event_outbox (
  id uuid primary key default gen_random_uuid(),
  event_type text not null,
  aggregate_type text not null,
  aggregate_id uuid not null,
  payload jsonb not null,
  idempotency_key text not null unique,
  status text not null default 'pending' check (status in ('pending','processing','published','failed')),
  attempts integer not null default 0 check (attempts >= 0),
  available_at timestamptz not null default now(),
  locked_at timestamptz,
  published_at timestamptz,
  last_error_code text,
  created_at timestamptz not null default now()
);
create index if not exists event_outbox_dispatch_idx on public.event_outbox(status, available_at) where status in ('pending','failed');

create table if not exists public.user_usage_ledger (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete restrict,
  module text not null,
  operation text not null,
  provider text,
  model text,
  quantity numeric(18,6) not null default 0 check (quantity >= 0),
  unit text not null,
  estimated_cost numeric(18,8) not null default 0 check (estimated_cost >= 0),
  actual_cost numeric(18,8) check (actual_cost is null or actual_cost >= 0),
  idempotency_key text not null unique,
  correlation_id uuid,
  metadata jsonb not null default '{}'::jsonb,
  recorded_at timestamptz not null default now()
);
create index if not exists user_usage_ledger_user_time_idx on public.user_usage_ledger(user_id, recorded_at desc);

-- RLS is enabled on every public application table from the first migration.
alter table public.profiles enable row level security;
alter table public.user_preferences enable row level security;
alter table public.user_consents enable row level security;
alter table public.collaboration_spaces enable row level security;
alter table public.collaboration_members enable row level security;
alter table public.collaboration_invitations enable row level security;
alter table public.user_security_events enable row level security;
alter table public.audit_events enable row level security;
alter table public.event_outbox enable row level security;
alter table public.user_usage_ledger enable row level security;

-- Private account records: only the authenticated owner can access their row.
create policy profiles_select_own on public.profiles for select to authenticated using ((select auth.uid()) = id);
create policy profiles_insert_own on public.profiles for insert to authenticated with check ((select auth.uid()) = id);
create policy profiles_update_own on public.profiles for update to authenticated using ((select auth.uid()) = id) with check ((select auth.uid()) = id);

create policy user_preferences_select_own on public.user_preferences for select to authenticated using ((select auth.uid()) = user_id);
create policy user_preferences_insert_own on public.user_preferences for insert to authenticated with check ((select auth.uid()) = user_id);
create policy user_preferences_update_own on public.user_preferences for update to authenticated using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);

create policy user_consents_select_own on public.user_consents for select to authenticated using ((select auth.uid()) = user_id);
create policy user_consents_insert_own on public.user_consents for insert to authenticated with check ((select auth.uid()) = user_id);

-- Collaboration: only active members can see the resource's collaboration metadata.
create policy collaboration_spaces_select_member on public.collaboration_spaces for select to authenticated
  using (owner_user_id = (select auth.uid()) or exists (
    select 1 from public.collaboration_members m
    where m.space_id = id and m.user_id = (select auth.uid()) and m.member_status = 'active'
  ));
create policy collaboration_spaces_insert_owner on public.collaboration_spaces for insert to authenticated
  with check (owner_user_id = (select auth.uid()));
create policy collaboration_spaces_update_owner on public.collaboration_spaces for update to authenticated
  using (owner_user_id = (select auth.uid())) with check (owner_user_id = (select auth.uid()));

-- Members can read their own membership row. A server-authorized endpoint can
-- provide a filtered roster later without introducing recursive RLS policies.
create policy collaboration_members_select_own on public.collaboration_members for select to authenticated
  using (user_id = (select auth.uid()));

create policy collaboration_invitations_select_participant on public.collaboration_invitations for select to authenticated
  using (invited_by = (select auth.uid()) or invitee_user_id = (select auth.uid()));

-- Deliberately no client policies for audit, security, outbox or usage ledger.
-- These tables are written/read through trusted server-side operations only.

-- Explicit client grants for the small set of self-service operations. RLS remains
-- the row-level authorization boundary. Sensitive operational tables receive no
-- client grants and must be accessed through trusted server-side operations.
grant usage on schema public to authenticated;
grant select on public.profiles to authenticated;
revoke insert, update on public.profiles from authenticated;
grant insert (id, handle, display_name, avatar_path, bio) on public.profiles to authenticated;
grant update (handle, display_name, avatar_path, bio) on public.profiles to authenticated;
grant select, insert, update on public.user_preferences to authenticated;
grant select, insert on public.user_consents to authenticated;
grant select, insert, update on public.collaboration_spaces to authenticated;
grant select on public.collaboration_members to authenticated;
grant select on public.collaboration_invitations to authenticated;
revoke all on public.user_security_events, public.audit_events, public.event_outbox, public.user_usage_ledger from anon, authenticated;
