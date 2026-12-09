-- CORE-017: personal profile extensions and self-owned learning goals.
-- Depends on CORE-001 profiles/user_preferences and CORE-003 user_settings.
begin;

create table if not exists public.user_learning_goals (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  title text not null check (length(trim(title)) between 2 and 120),
  domain text not null check (domain in ('communication','personal_boundaries','conflict_resolution','critical_thinking','professional','other')),
  status text not null default 'active' check (status in ('active','completed','paused','archived')),
  target_date date,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists user_learning_goals_owner_status_idx on public.user_learning_goals(user_id,status,created_at desc);
alter table public.user_learning_goals enable row level security;
create policy user_learning_goals_select_own on public.user_learning_goals for select to authenticated using (user_id = (select auth.uid()));
create policy user_learning_goals_insert_own on public.user_learning_goals for insert to authenticated with check (user_id = (select auth.uid()));
create policy user_learning_goals_update_own on public.user_learning_goals for update to authenticated using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));
create policy user_learning_goals_delete_own on public.user_learning_goals for delete to authenticated using (user_id = (select auth.uid()));
grant select, insert, update, delete on public.user_learning_goals to authenticated;
revoke all on public.user_learning_goals from anon;
commit;
