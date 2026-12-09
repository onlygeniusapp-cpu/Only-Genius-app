-- CORE-018 GENIUS CONVERSATION CORE; prepared only, not applied.
begin;
create table if not exists public.conversations (
 id uuid primary key default gen_random_uuid(), owner_user_id uuid not null references auth.users(id) on delete cascade,
 module_key text not null default 'genius_ai' check (module_key ~ '^[a-z][a-z0-9_]{1,63}$'),
 title text not null default 'Nueva conversación' check (char_length(title) between 1 and 180),
 visibility text not null default 'private' check (visibility in ('private','collaborative')),
 status text not null default 'active' check (status in ('active','archived','deleted')),
 context_policy text not null default 'explicit_only' check (context_policy in ('none','explicit_only','authorized_memory')),
 created_at timestamptz not null default now(), updated_at timestamptz not null default now(), last_message_at timestamptz,
 deleted_at timestamptz, check ((status='deleted' and deleted_at is not null) or status<>'deleted')
);
create index if not exists conversations_owner_updated_idx on public.conversations(owner_user_id,updated_at desc) where status<>'deleted';
create table if not exists public.conversation_members (
 conversation_id uuid not null references public.conversations(id) on delete cascade,
 user_id uuid not null references auth.users(id) on delete cascade,
 role text not null check (role in ('owner','editor','viewer')), joined_at timestamptz not null default now(),
 primary key(conversation_id,user_id)
);
create table if not exists public.conversation_messages (
 id uuid primary key default gen_random_uuid(), conversation_id uuid not null references public.conversations(id) on delete cascade,
 sender_user_id uuid references auth.users(id) on delete set null,
 sender_type text not null check (sender_type in ('user','assistant','agent','system')), agent_key text,
 content text not null check (char_length(content)<=100000),
 content_format text not null default 'plain' check (content_format in ('plain','markdown','structured')),
 status text not null default 'complete' check (status in ('pending','streaming','complete','failed','redacted')),
 client_message_id text, model_key text, provider_key text,
 token_input integer check (token_input is null or token_input>=0), token_output integer check (token_output is null or token_output>=0),
 metadata jsonb not null default '{}'::jsonb check (jsonb_typeof(metadata)='object'), created_at timestamptz not null default now(), edited_at timestamptz,
 unique(conversation_id,sender_user_id,client_message_id)
);
create index if not exists conversation_messages_order_idx on public.conversation_messages(conversation_id,created_at,id);
create table if not exists public.conversation_attachments (
 id uuid primary key default gen_random_uuid(), conversation_id uuid not null references public.conversations(id) on delete cascade,
 message_id uuid not null references public.conversation_messages(id) on delete cascade,
 file_asset_id uuid not null references public.file_assets(id) on delete restrict,
 attached_by uuid not null references auth.users(id) on delete cascade, created_at timestamptz not null default now(), unique(message_id,file_asset_id)
);
create table if not exists public.conversation_exports (
 id uuid primary key default gen_random_uuid(), conversation_id uuid not null references public.conversations(id) on delete cascade,
 requested_by uuid not null references auth.users(id) on delete cascade,
 status text not null default 'requested' check (status in ('requested','processing','ready','failed','expired')),
 file_asset_id uuid references public.file_assets(id) on delete set null, created_at timestamptz not null default now(), expires_at timestamptz
);
alter table public.conversations enable row level security;
alter table public.conversation_members enable row level security;
alter table public.conversation_messages enable row level security;
alter table public.conversation_attachments enable row level security;
alter table public.conversation_exports enable row level security;
create policy conversations_select_owner on public.conversations for select to authenticated using(owner_user_id=(select auth.uid()));
create policy conversations_insert_owner on public.conversations for insert to authenticated with check(owner_user_id=(select auth.uid()));
create policy conversations_update_owner on public.conversations for update to authenticated using(owner_user_id=(select auth.uid())) with check(owner_user_id=(select auth.uid()));
create policy conversations_delete_owner on public.conversations for delete to authenticated using(owner_user_id=(select auth.uid()));
create policy conversation_members_select_self_or_owner on public.conversation_members for select to authenticated using(user_id=(select auth.uid()) or exists(select 1 from public.conversations c where c.id=conversation_id and c.owner_user_id=(select auth.uid())));
create policy conversation_messages_select_owner on public.conversation_messages for select to authenticated using(exists(select 1 from public.conversations c where c.id=conversation_id and c.owner_user_id=(select auth.uid())));
create policy conversation_messages_insert_user on public.conversation_messages for insert to authenticated with check(sender_user_id=(select auth.uid()) and sender_type='user' and exists(select 1 from public.conversations c where c.id=conversation_id and c.owner_user_id=(select auth.uid()) and c.status='active'));
create policy conversation_messages_update_user on public.conversation_messages for update to authenticated using(sender_user_id=(select auth.uid()) and sender_type='user' and exists(select 1 from public.conversations c where c.id=conversation_id and c.owner_user_id=(select auth.uid()))) with check(sender_user_id=(select auth.uid()) and sender_type='user');
create policy conversation_messages_delete_owner on public.conversation_messages for delete to authenticated using(exists(select 1 from public.conversations c where c.id=conversation_id and c.owner_user_id=(select auth.uid())));
create policy conversation_attachments_select_owner on public.conversation_attachments for select to authenticated using(exists(select 1 from public.conversations c where c.id=conversation_id and c.owner_user_id=(select auth.uid())));
create policy conversation_exports_select_owner on public.conversation_exports for select to authenticated using(requested_by=(select auth.uid()));
create policy conversation_exports_insert_owner on public.conversation_exports for insert to authenticated with check(requested_by=(select auth.uid()) and exists(select 1 from public.conversations c where c.id=conversation_id and c.owner_user_id=(select auth.uid())));
revoke all on public.conversations,public.conversation_members,public.conversation_messages,public.conversation_attachments,public.conversation_exports from anon;
grant select,insert,update,delete on public.conversations to authenticated;
grant select on public.conversation_members to authenticated;
grant select,insert,update,delete on public.conversation_messages to authenticated;
grant select on public.conversation_attachments to authenticated;
grant select,insert on public.conversation_exports to authenticated;
grant all on public.conversations,public.conversation_members,public.conversation_messages,public.conversation_attachments,public.conversation_exports to service_role;
commit;
