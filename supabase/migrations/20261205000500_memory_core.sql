-- ONLY GENIUS CORE-006: Memory Core
-- Prepared for review. NOT applied to Supabase. Payloads must be encrypted by the application.
begin;

create table if not exists public.memory_preferences (
  user_id uuid primary key references auth.users(id) on delete cascade,
  memory_enabled boolean not null default true,
  auto_capture_enabled boolean not null default false,
  learning_memory_enabled boolean not null default true,
  project_memory_enabled boolean not null default true,
  retention_days integer not null default 365 check (retention_days between 1 and 3650),
  updated_at timestamptz not null default now()
);

create table if not exists public.memory_items (
  id uuid primary key default gen_random_uuid(),
  owner_user_id uuid not null references auth.users(id) on delete cascade,
  memory_type text not null check (memory_type in ('preference','goal','learning','project_context','interaction_pattern','user_note')),
  scope text not null check (scope in ('personal','learning','project')),
  resource_id uuid,
  title_ciphertext bytea,
  payload_ciphertext bytea not null,
  encryption_key_version integer not null check (encryption_key_version > 0),
  content_hash text not null check (content_hash ~ '^[a-f0-9]{64}$'),
  source_kind text not null check (source_kind in ('user_explicit','user_approved_summary','learning_event','project_event')),
  source_ref text,
  confidence numeric(4,3) not null default 1 check (confidence between 0 and 1),
  importance smallint not null default 3 check (importance between 1 and 5),
  status text not null default 'active' check (status in ('active','superseded','archived','pending_deletion')),
  consent_recorded_at timestamptz not null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  expires_at timestamptz,
  deleted_at timestamptz,
  check ((scope = 'project' and resource_id is not null) or (scope <> 'project' and resource_id is null))
);
create index if not exists memory_items_owner_status_idx on public.memory_items(owner_user_id, status, updated_at desc);
create index if not exists memory_items_owner_scope_idx on public.memory_items(owner_user_id, scope, memory_type);
create index if not exists memory_items_expiry_idx on public.memory_items(expires_at) where expires_at is not null and status = 'active';

create table if not exists public.memory_candidates (
  id uuid primary key default gen_random_uuid(),
  owner_user_id uuid not null references auth.users(id) on delete cascade,
  proposed_type text not null check (proposed_type in ('preference','goal','learning','project_context','interaction_pattern','user_note')),
  proposed_scope text not null check (proposed_scope in ('personal','learning','project')),
  resource_id uuid,
  encrypted_summary bytea not null,
  encryption_key_version integer not null check (encryption_key_version > 0),
  source_kind text not null check (source_kind in ('user_explicit','user_approved_summary','learning_event','project_event')),
  source_ref text,
  status text not null default 'awaiting_review' check (status in ('awaiting_review','approved','rejected','expired')),
  created_at timestamptz not null default now(),
  decided_at timestamptz,
  check ((proposed_scope = 'project' and resource_id is not null) or (proposed_scope <> 'project' and resource_id is null))
);
create index if not exists memory_candidates_owner_status_idx on public.memory_candidates(owner_user_id, status, created_at desc);

create table if not exists public.memory_access_log (
  id bigint generated always as identity primary key,
  owner_user_id uuid not null references auth.users(id) on delete cascade,
  requesting_user_id uuid references auth.users(id) on delete set null,
  agent_key text,
  module_key text not null,
  purpose text not null,
  memory_item_ids uuid[] not null default '{}',
  decision text not null check (decision in ('allowed','denied','empty')),
  created_at timestamptz not null default now()
);
create index if not exists memory_access_log_owner_created_idx on public.memory_access_log(owner_user_id, created_at desc);

create table if not exists public.memory_agent_consents (
  id uuid primary key default gen_random_uuid(),
  owner_user_id uuid not null references auth.users(id) on delete cascade,
  agent_key text not null,
  allowed_scopes text[] not null default '{}',
  allowed_purposes text[] not null default '{}',
  granted_at timestamptz not null default now(),
  expires_at timestamptz,
  revoked_at timestamptz,
  unique(owner_user_id, agent_key),
  check (allowed_scopes <@ array['personal','learning','project']::text[])
);
create index if not exists memory_agent_consents_owner_idx on public.memory_agent_consents(owner_user_id, agent_key) where revoked_at is null;

alter table public.memory_preferences enable row level security;
alter table public.memory_items enable row level security;
alter table public.memory_candidates enable row level security;
alter table public.memory_access_log enable row level security;
alter table public.memory_agent_consents enable row level security;

create policy memory_preferences_select_own on public.memory_preferences for select to authenticated using (user_id = (select auth.uid()));
create policy memory_preferences_insert_own on public.memory_preferences for insert to authenticated with check (user_id = (select auth.uid()));
create policy memory_preferences_update_own on public.memory_preferences for update to authenticated using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));

create policy memory_items_select_own on public.memory_items for select to authenticated using (owner_user_id = (select auth.uid()));
create policy memory_items_insert_own on public.memory_items for insert to authenticated with check (owner_user_id = (select auth.uid()));
create policy memory_items_update_own on public.memory_items for update to authenticated using (owner_user_id = (select auth.uid())) with check (owner_user_id = (select auth.uid()));
create policy memory_items_delete_own on public.memory_items for delete to authenticated using (owner_user_id = (select auth.uid()));

create policy memory_candidates_select_own on public.memory_candidates for select to authenticated using (owner_user_id = (select auth.uid()));
create policy memory_candidates_insert_own on public.memory_candidates for insert to authenticated with check (owner_user_id = (select auth.uid()));
create policy memory_candidates_update_own on public.memory_candidates for update to authenticated using (owner_user_id = (select auth.uid())) with check (owner_user_id = (select auth.uid()));
create policy memory_candidates_delete_own on public.memory_candidates for delete to authenticated using (owner_user_id = (select auth.uid()));

create policy memory_access_log_select_own on public.memory_access_log for select to authenticated using (owner_user_id = (select auth.uid()));
create policy memory_agent_consents_select_own on public.memory_agent_consents for select to authenticated using (owner_user_id = (select auth.uid()));
create policy memory_agent_consents_insert_own on public.memory_agent_consents for insert to authenticated with check (owner_user_id = (select auth.uid()));
create policy memory_agent_consents_update_own on public.memory_agent_consents for update to authenticated using (owner_user_id = (select auth.uid())) with check (owner_user_id = (select auth.uid()));
create policy memory_agent_consents_delete_own on public.memory_agent_consents for delete to authenticated using (owner_user_id = (select auth.uid()));

revoke all on public.memory_access_log from anon, authenticated;
grant select on public.memory_access_log to authenticated;
grant usage, select on sequence public.memory_access_log_id_seq to service_role;
grant insert, select on public.memory_access_log to service_role;
revoke all on public.memory_preferences, public.memory_items, public.memory_candidates, public.memory_agent_consents from anon;
grant select, insert, update on public.memory_preferences to authenticated;
grant select, insert, update, delete on public.memory_items to authenticated;
grant select, insert, update, delete on public.memory_candidates to authenticated;
grant select, insert, update, delete on public.memory_agent_consents to authenticated;
grant all on public.memory_preferences, public.memory_items, public.memory_candidates, public.memory_agent_consents to service_role;

commit;
