-- ONLY GENIUS CORE-003: Identity & Access
-- Prepared for review. NOT applied to any Supabase project.
-- Depends on CORE-002 migration 20261205000100_core_foundation.sql.

begin;

create table if not exists public.user_settings (
  user_id uuid primary key references auth.users(id) on delete cascade,
  theme_preference text not null default 'system'
    check (theme_preference in ('system','light','dark')),
  language_preference text not null default 'es-MX',
  notification_settings jsonb not null default '{}'::jsonb,
  privacy_settings jsonb not null default '{}'::jsonb,
  updated_at timestamptz not null default now()
);

-- Store only an age band, not exact date of birth, in the foundation schema.
create table if not exists public.user_age_settings (
  user_id uuid primary key references auth.users(id) on delete cascade,
  age_band text not null check (age_band in ('under_13','13_15','16_17','18_plus','unknown')),
  age_assurance_status text not null default 'unverified'
    check (age_assurance_status in ('unverified','self_declared','guardian_consent_pending','guardian_consented','verified','restricted')),
  guardian_consent_required boolean not null default false,
  policy_region text not null default 'MX',
  reviewed_at timestamptz,
  updated_at timestamptz not null default now()
);

create table if not exists public.user_account_status_history (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  previous_status text,
  new_status text not null check (new_status in
    ('pending_verification','active','restricted','suspended','deletion_pending','deleted')),
  reason_code text not null,
  changed_by uuid references auth.users(id) on delete set null,
  changed_at timestamptz not null default now(),
  metadata jsonb not null default '{}'::jsonb
);
create index if not exists user_account_status_history_user_time_idx
  on public.user_account_status_history(user_id, changed_at desc);

create table if not exists public.user_deletion_requests (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete restrict,
  request_status text not null default 'requested'
    check (request_status in ('requested','identity_check','scheduled','processing','completed','cancelled','rejected')),
  requested_at timestamptz not null default now(),
  scheduled_for timestamptz,
  completed_at timestamptz,
  cancellation_requested_at timestamptz,
  reason_code text,
  metadata jsonb not null default '{}'::jsonb
);
create index if not exists user_deletion_requests_user_time_idx
  on public.user_deletion_requests(user_id, requested_at desc);

create table if not exists public.user_data_export_requests (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete restrict,
  request_status text not null default 'requested'
    check (request_status in ('requested','processing','ready','expired','failed','cancelled')),
  requested_at timestamptz not null default now(),
  ready_at timestamptz,
  expires_at timestamptz,
  storage_path text,
  failure_code text
);
create index if not exists user_data_export_requests_user_time_idx
  on public.user_data_export_requests(user_id, requested_at desc);

create table if not exists public.resource_access_grants (
  id uuid primary key default gen_random_uuid(),
  resource_type text not null,
  resource_id uuid not null,
  subject_user_id uuid not null references auth.users(id) on delete cascade,
  permission text not null check (permission in
    ('read','comment','contribute','edit','review','manage')),
  granted_by uuid not null references auth.users(id) on delete restrict,
  grant_status text not null default 'active' check (grant_status in ('active','revoked','expired')),
  expires_at timestamptz,
  created_at timestamptz not null default now(),
  revoked_at timestamptz,
  unique(resource_type, resource_id, subject_user_id, permission)
);
create index if not exists resource_access_grants_subject_idx
  on public.resource_access_grants(subject_user_id, grant_status, resource_type, resource_id);
create index if not exists resource_access_grants_resource_idx
  on public.resource_access_grants(resource_type, resource_id, grant_status);

alter table public.user_settings enable row level security;
alter table public.user_age_settings enable row level security;
alter table public.user_account_status_history enable row level security;
alter table public.user_deletion_requests enable row level security;
alter table public.user_data_export_requests enable row level security;
alter table public.resource_access_grants enable row level security;

create policy user_settings_select_own on public.user_settings
  for select to authenticated using ((select auth.uid()) = user_id);
create policy user_settings_insert_own on public.user_settings
  for insert to authenticated with check ((select auth.uid()) = user_id);
create policy user_settings_update_own on public.user_settings
  for update to authenticated using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

create policy user_age_settings_select_own on public.user_age_settings
  for select to authenticated using ((select auth.uid()) = user_id);
create policy user_account_status_history_select_own on public.user_account_status_history
  for select to authenticated using ((select auth.uid()) = user_id);
create policy user_deletion_requests_select_own on public.user_deletion_requests
  for select to authenticated using ((select auth.uid()) = user_id);
create policy user_data_export_requests_select_own on public.user_data_export_requests
  for select to authenticated using ((select auth.uid()) = user_id);
create policy resource_access_grants_select_subject on public.resource_access_grants
  for select to authenticated using ((select auth.uid()) = subject_user_id);

grant select, insert, update on public.user_settings to authenticated;
grant select on public.user_age_settings to authenticated;
grant select on public.user_account_status_history to authenticated;
grant select on public.user_deletion_requests to authenticated;
grant select on public.user_data_export_requests to authenticated;
grant select on public.resource_access_grants to authenticated;

revoke insert, update, delete on public.user_age_settings from authenticated;
revoke insert, update, delete on public.user_account_status_history from authenticated;
revoke insert, update, delete on public.user_deletion_requests from authenticated;
revoke insert, update, delete on public.user_data_export_requests from authenticated;
revoke insert, update, delete on public.resource_access_grants from authenticated;

-- Provision identity rows when Supabase Auth creates a user.
create or replace function app_private.handle_new_auth_user()
returns trigger language plpgsql security definer set search_path = '' as $$
begin
  insert into public.profiles (id, display_name, account_status)
  values (
    new.id,
    nullif(trim(coalesce(new.raw_user_meta_data ->> 'display_name', '')), ''),
    case when new.email_confirmed_at is not null or new.phone_confirmed_at is not null
      then 'active' else 'pending_verification' end
  ) on conflict (id) do nothing;

  insert into public.user_preferences (user_id) values (new.id) on conflict (user_id) do nothing;
  insert into public.user_settings (user_id) values (new.id) on conflict (user_id) do nothing;
  insert into public.user_age_settings (user_id, age_band) values (new.id, 'unknown') on conflict (user_id) do nothing;
  return new;
end;
$$;
revoke all on function app_private.handle_new_auth_user() from public, anon, authenticated;

-- Maintain an immutable status history whenever the server changes profile status.
create or replace function app_private.track_profile_status_change()
returns trigger language plpgsql security definer set search_path = '' as $$
begin
  if tg_op = 'INSERT' or new.account_status is distinct from old.account_status then
    insert into public.user_account_status_history
      (user_id, previous_status, new_status, reason_code, changed_by)
    values (
      new.id,
      case when tg_op = 'INSERT' then null else old.account_status end,
      new.account_status,
      case when tg_op = 'INSERT' then 'account_created' else 'status_changed' end,
      auth.uid()
    );
  end if;
  return new;
end;
$$;
revoke all on function app_private.track_profile_status_change() from public, anon, authenticated;

drop trigger if exists on_profile_status_changed_only_genius on public.profiles;
create trigger on_profile_status_changed_only_genius
  after insert or update of account_status on public.profiles
  for each row execute function app_private.track_profile_status_change();

drop trigger if exists on_auth_user_created_only_genius on auth.users;
create trigger on_auth_user_created_only_genius
  after insert on auth.users for each row execute function app_private.handle_new_auth_user();

-- Atomically create a resource collaboration space and its owner membership.
create or replace function app_private.create_collaboration_space(
  p_resource_type text, p_resource_id uuid, p_title text, p_visibility text default 'private'
)
returns uuid language plpgsql security definer set search_path = '' as $$
declare
  v_user_id uuid := auth.uid();
  v_space_id uuid;
begin
  if v_user_id is null then raise exception 'authentication_required' using errcode = '28000'; end if;
  if length(trim(coalesce(p_resource_type,''))) = 0 or length(trim(coalesce(p_title,''))) = 0 then
    raise exception 'invalid_resource_metadata' using errcode = '22023';
  end if;
  if p_visibility not in ('private','invite_only','public_read') then
    raise exception 'invalid_visibility' using errcode = '22023';
  end if;
  insert into public.collaboration_spaces (owner_user_id, resource_type, resource_id, title, visibility)
  values (v_user_id, p_resource_type, p_resource_id, p_title, p_visibility)
  returning id into v_space_id;
  insert into public.collaboration_members (space_id, user_id, member_role, member_status, joined_at)
  values (v_space_id, v_user_id, 'owner', 'active', now());
  return v_space_id;
end;
$$;
revoke all on function app_private.create_collaboration_space(text, uuid, text, text) from public, anon;
grant usage on schema app_private to authenticated;
grant execute on function app_private.create_collaboration_space(text, uuid, text, text) to authenticated;

-- Accept only a live invitation addressed to this account or its matching email.
create or replace function app_private.accept_collaboration_invitation(p_invitation_id uuid)
returns uuid language plpgsql security definer set search_path = '' as $$
declare
  v_user_id uuid := auth.uid();
  v_invitation public.collaboration_invitations%rowtype;
  v_auth_email text;
begin
  if v_user_id is null then raise exception 'authentication_required' using errcode = '28000'; end if;
  select * into v_invitation from public.collaboration_invitations
    where id = p_invitation_id for update;
  if not found then raise exception 'invitation_not_found' using errcode = 'P0002'; end if;
  if v_invitation.invitation_status <> 'pending' or v_invitation.expires_at <= now() then
    raise exception 'invitation_not_active' using errcode = '22023';
  end if;
  select lower(email) into v_auth_email from auth.users
    where id = v_user_id
      and (email_confirmed_at is not null or phone_confirmed_at is not null);
  if not found then
    raise exception 'verified_account_required' using errcode = '42501';
  end if;
  if v_invitation.invitee_user_id is not null and v_invitation.invitee_user_id <> v_user_id then
    raise exception 'invitation_account_mismatch' using errcode = '42501';
  end if;
  if v_invitation.invitee_email is not null and lower(v_invitation.invitee_email) <> coalesce(v_auth_email,'') then
    raise exception 'invitation_email_mismatch' using errcode = '42501';
  end if;
  insert into public.collaboration_members (space_id, user_id, member_role, member_status, joined_at)
  values (v_invitation.space_id, v_user_id, v_invitation.proposed_role, 'active', now())
  on conflict (space_id, user_id) do nothing;
  update public.collaboration_invitations
    set invitation_status = 'accepted', invitee_user_id = v_user_id, responded_at = now()
    where id = p_invitation_id;
  return v_invitation.space_id;
end;
$$;
revoke all on function app_private.accept_collaboration_invitation(uuid) from public, anon;
grant execute on function app_private.accept_collaboration_invitation(uuid) to authenticated;

commit;
