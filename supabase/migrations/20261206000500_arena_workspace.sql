-- CORE-041 GENIUS OPEN ARENA workspace persistence. Prepared; not applied.
begin;
create table if not exists public.arena_rooms (
  id uuid primary key default gen_random_uuid(),
  owner_user_id uuid not null references auth.users(id) on delete cascade,
  title text not null check (char_length(title) between 4 and 140),
  central_question text not null check (char_length(central_question) between 12 and 2000),
  description text not null default '' check (char_length(description) <= 2000),
  mode text not null default 'async_text' check (mode in ('async_text','live_text')),
  status text not null default 'open' check (status in ('open','paused','closed')),
  original_language text not null check (original_language ~ '^[a-z]{2,3}(-[A-Z]{2})?$'),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  closed_at timestamptz,
  check ((status = 'closed' and closed_at is not null) or (status <> 'closed' and closed_at is null))
);
create index if not exists arena_rooms_owner_updated_idx on public.arena_rooms(owner_user_id, updated_at desc);

-- Create the owner's membership as part of room creation; function is private and not callable through the Data API.
create schema if not exists private;
revoke all on schema private from public, anon, authenticated;
create or replace function private.add_arena_room_owner()
returns trigger
language plpgsql
security definer
set search_path = pg_catalog, public
as $$
begin
  insert into public.arena_participants(room_id, user_id, role, preferred_language, auto_translate, translation_display)
  values (new.id, new.owner_user_id, 'owner', new.original_language, false, 'both');
  return new;
end;
$$;
revoke all on function private.add_arena_room_owner() from public, anon, authenticated;
create trigger arena_room_owner_membership_after_insert
after insert on public.arena_rooms
for each row execute function private.add_arena_room_owner();

create table if not exists public.arena_participants (
  room_id uuid not null references public.arena_rooms(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  role text not null check (role in ('owner','moderator','contributor','observer')),
  preferred_language text not null check (preferred_language ~ '^[a-z]{2,3}(-[A-Z]{2})?$'),
  auto_translate boolean not null default false,
  translation_display text not null default 'both' check (translation_display in ('original','translated','both')),
  joined_at timestamptz not null default now(),
  primary key(room_id,user_id)
);
create index if not exists arena_participants_user_idx on public.arena_participants(user_id, joined_at desc);

create table if not exists public.arena_messages (
  id uuid primary key default gen_random_uuid(),
  room_id uuid not null references public.arena_rooms(id) on delete cascade,
  author_user_id uuid references auth.users(id) on delete set null,
  author_kind text not null default 'human' check (author_kind in ('human','ai_agent')),
  agent_key text,
  parent_message_id uuid references public.arena_messages(id) on delete cascade,
  message_kind text not null check (message_kind in ('argument','question','rebuttal','evidence','clarification','moderation','summary')),
  original_language text not null check (original_language ~ '^[a-z]{2,3}(-[A-Z]{2})?$'),
  original_text text not null check (char_length(original_text) between 1 and 12000),
  revision integer not null default 1 check (revision > 0),
  evidence jsonb not null default '[]'::jsonb check (jsonb_typeof(evidence) = 'array'),
  created_at timestamptz not null default now(),
  client_message_key text,
  check ((author_kind = 'human' and author_user_id is not null and agent_key is null) or (author_kind = 'ai_agent' and agent_key is not null))
);
create index if not exists arena_messages_room_order_idx on public.arena_messages(room_id, created_at, id);
create index if not exists arena_messages_parent_idx on public.arena_messages(parent_message_id, created_at) where parent_message_id is not null;
create unique index if not exists arena_messages_client_dedupe_idx on public.arena_messages(room_id, author_user_id, client_message_key) where client_message_key is not null;

create table if not exists public.arena_translation_variants (
  message_id uuid not null references public.arena_messages(id) on delete cascade,
  message_revision integer not null check (message_revision > 0),
  recipient_user_id uuid not null references auth.users(id) on delete cascade,
  source_language text not null,
  target_language text not null,
  translated_text text not null,
  quality text not null default 'machine' check (quality in ('machine','reviewed','human')),
  status text not null default 'complete' check (status in ('complete','needs_review','failed')),
  created_at timestamptz not null default now(),
  primary key(message_id,message_revision,recipient_user_id,target_language)
);

alter table public.arena_rooms enable row level security;
alter table public.arena_participants enable row level security;
alter table public.arena_messages enable row level security;
alter table public.arena_translation_variants enable row level security;

create policy arena_rooms_select_member on public.arena_rooms for select to authenticated
using (exists (select 1 from public.arena_participants p where p.room_id = id and p.user_id = (select auth.uid())));
create policy arena_rooms_insert_owner on public.arena_rooms for insert to authenticated
with check (owner_user_id = (select auth.uid()));
create policy arena_participants_select_self on public.arena_participants for select to authenticated
using (user_id = (select auth.uid()));
create policy arena_participants_update_self_preferences on public.arena_participants for update to authenticated
using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));
create policy arena_messages_select_member on public.arena_messages for select to authenticated
using (exists (select 1 from public.arena_participants p where p.room_id = arena_messages.room_id and p.user_id = (select auth.uid())));
create policy arena_messages_insert_human_contributor on public.arena_messages for insert to authenticated
with check (
  author_kind = 'human' and author_user_id = (select auth.uid()) and agent_key is null
  and exists (select 1 from public.arena_rooms r where r.id = room_id and r.status = 'open')
  and exists (select 1 from public.arena_participants p where p.room_id = arena_messages.room_id and p.user_id = (select auth.uid()) and p.role in ('owner','moderator','contributor'))
);
create policy arena_translation_select_recipient on public.arena_translation_variants for select to authenticated
using (recipient_user_id = (select auth.uid()));

revoke all on public.arena_rooms, public.arena_participants, public.arena_messages, public.arena_translation_variants from anon;
grant select, insert on public.arena_rooms to authenticated;
grant select on public.arena_participants to authenticated;
grant update (preferred_language, auto_translate, translation_display) on public.arena_participants to authenticated;
grant select, insert on public.arena_messages to authenticated;
grant select on public.arena_translation_variants to authenticated;
grant all on public.arena_rooms, public.arena_participants, public.arena_messages, public.arena_translation_variants to service_role;
commit;
