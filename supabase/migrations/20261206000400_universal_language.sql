-- CORE-037 GENIUS UNIVERSAL LANGUAGE. Prepared only; review in disposable DB before applying.
begin;

alter table public.user_preferences
  add column if not exists content_locale text,
  add column if not exists additional_locales text[] not null default '{}',
  add column if not exists translation_mode text not null default 'on_demand',
  add column if not exists show_original_by_default boolean not null default true;

update public.user_preferences set content_locale = locale where content_locale is null;
alter table public.user_preferences alter column content_locale set default 'es-MX';
alter table public.user_preferences alter column content_locale set not null;

alter table public.user_preferences
  drop constraint if exists user_preferences_translation_mode_check;
alter table public.user_preferences
  add constraint user_preferences_translation_mode_check
  check (translation_mode in ('off','on_demand','automatic'));

create table if not exists public.message_translations (
  id uuid primary key default gen_random_uuid(),
  message_id uuid not null references public.conversation_messages(id) on delete cascade,
  requested_by uuid not null references auth.users(id) on delete cascade,
  source_locale text not null,
  target_locale text not null,
  source_version integer not null default 1 check (source_version > 0),
  translated_content text,
  status text not null default 'requested' check (status in ('requested','processing','complete','failed','needs_review')),
  quality text check (quality in ('machine','reviewed','human')),
  provider_key text,
  model_key text,
  warnings jsonb not null default '[]'::jsonb check (jsonb_typeof(warnings)='array'),
  created_at timestamptz not null default now(),
  expires_at timestamptz,
  unique(message_id,target_locale,source_version,requested_by),
  check ((status='complete' and translated_content is not null and quality is not null) or status<>'complete')
);
create index if not exists message_translations_lookup_idx
  on public.message_translations(message_id,target_locale,source_version,status);
create index if not exists message_translations_expiry_idx
  on public.message_translations(expires_at) where expires_at is not null;

alter table public.message_translations enable row level security;
create policy message_translations_select_member on public.message_translations
  for select to authenticated using (
    requested_by=(select auth.uid()) or exists (
      select 1 from public.conversations c
      where c.id=(select cm.conversation_id from public.conversation_messages cm where cm.id=message_id)
        and (c.owner_user_id=(select auth.uid()) or exists (
          select 1 from public.conversation_members m where m.conversation_id=c.id and m.user_id=(select auth.uid())
        ))
    )
  );
create policy message_translations_insert_requester on public.message_translations
  for insert to authenticated with check (
    requested_by=(select auth.uid()) and exists (
      select 1 from public.conversation_messages cm join public.conversations c on c.id=cm.conversation_id
      where cm.id=message_id and (c.owner_user_id=(select auth.uid()) or exists (
        select 1 from public.conversation_members m where m.conversation_id=c.id and m.user_id=(select auth.uid())
      ))
    )
  );
revoke all on public.message_translations from anon;
grant select,insert on public.message_translations to authenticated;
grant all on public.message_translations to service_role;

commit;
