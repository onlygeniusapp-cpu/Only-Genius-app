-- CORE-010 Safety & Trust. Prepared for review; NOT applied.
begin;

create table if not exists public.safety_policy_versions (
  id uuid primary key default gen_random_uuid(),
  policy_key text not null,
  version text not null,
  status text not null default 'draft' check (status in ('draft','active','retired')),
  effective_at timestamptz,
  created_at timestamptz not null default now(),
  unique(policy_key, version)
);

create table if not exists public.safety_reports (
  id uuid primary key default gen_random_uuid(),
  reporter_user_id uuid references auth.users(id) on delete set null,
  target_type text not null check (target_type in ('user','message','agent_output','file','room','other')),
  target_ref text not null,
  category text not null check (category in ('harassment','threat','privacy','sexual_safety','self_harm_concern','child_safety','spam','impersonation','malicious_content','other')),
  description_ciphertext bytea,
  status text not null default 'received' check (status in ('received','triaged','investigating','actioned','dismissed','closed')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists safety_reports_status_created_idx on public.safety_reports(status, created_at desc);
create index if not exists safety_reports_reporter_idx on public.safety_reports(reporter_user_id, created_at desc);

create table if not exists public.safety_decisions (
  id uuid primary key default gen_random_uuid(),
  subject_user_id uuid references auth.users(id) on delete set null,
  target_type text not null check (target_type in ('user','message','agent_output','file','room','tool_call','other')),
  target_ref text,
  decision_type text not null check (decision_type in ('allow','warn','limit','block','escalate','human_review')),
  risk_category text not null check (risk_category in ('none','abuse','privacy','age_safety','self_harm','violence','sexual_safety','cybersecurity','integrity','unknown')),
  policy_key text not null,
  policy_version text not null,
  rationale_code text not null,
  actor_type text not null check (actor_type in ('automated_rule','ai_classifier','human_reviewer','system')),
  actor_ref text,
  correlation_id uuid,
  appeal_available boolean not null default false,
  created_at timestamptz not null default now()
);
create index if not exists safety_decisions_subject_created_idx on public.safety_decisions(subject_user_id, created_at desc);
create index if not exists safety_decisions_correlation_idx on public.safety_decisions(correlation_id);

create table if not exists public.safety_review_queue (
  id uuid primary key default gen_random_uuid(),
  decision_id uuid references public.safety_decisions(id) on delete set null,
  report_id uuid references public.safety_reports(id) on delete set null,
  priority smallint not null default 3 check (priority between 1 and 5),
  queue_status text not null default 'pending' check (queue_status in ('pending','claimed','resolved','cancelled')),
  assigned_reviewer uuid references auth.users(id) on delete set null,
  resolution_code text,
  created_at timestamptz not null default now(),
  resolved_at timestamptz
);
create index if not exists safety_review_queue_pending_idx on public.safety_review_queue(priority desc, created_at) where queue_status in ('pending','claimed');

create table if not exists public.safety_user_controls (
  user_id uuid primary key references auth.users(id) on delete cascade,
  discoverability text not null default 'limited' check (discoverability in ('private','limited','public')),
  direct_messages text not null default 'approved_only' check (direct_messages in ('nobody','approved_only','members')),
  allow_ai_voice boolean not null default true,
  updated_at timestamptz not null default now()
);

-- Server-owned records: no client write access. User controls are self-managed.
alter table public.safety_policy_versions enable row level security;
alter table public.safety_reports enable row level security;
alter table public.safety_decisions enable row level security;
alter table public.safety_review_queue enable row level security;
alter table public.safety_user_controls enable row level security;

create policy safety_user_controls_select_own on public.safety_user_controls for select to authenticated using (user_id = (select auth.uid()));
create policy safety_user_controls_insert_own on public.safety_user_controls for insert to authenticated with check (user_id = (select auth.uid()));
create policy safety_user_controls_update_own on public.safety_user_controls for update to authenticated using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));

revoke all on public.safety_policy_versions, public.safety_reports, public.safety_decisions, public.safety_review_queue from anon, authenticated;
revoke all on public.safety_user_controls from anon;
grant select, insert, update on public.safety_user_controls to authenticated;
grant all on public.safety_policy_versions, public.safety_reports, public.safety_decisions, public.safety_review_queue, public.safety_user_controls to service_role;

commit;
