-- CORE-020 GENIUS MULTI-AGENT SYSTEM
-- Control-plane records are server-only. No agent is activated by this migration.
begin;
create table if not exists app_private.agent_task_runs (
 id uuid primary key default gen_random_uuid(), user_id uuid not null references auth.users(id) on delete cascade,
 conversation_id uuid not null references public.conversations(id) on delete cascade,
 task_key text not null check (task_key ~ '^[a-z][a-z0-9_]{1,63}$'), requested_agent_keys text[] not null default '{}',
 status text not null default 'queued' check (status in ('queued','planning','running','completed','failed','cancelled')),
 orchestration_mode text not null default 'single' check (orchestration_mode in ('single','sequential','parallel','review')),
 max_agents integer not null default 2 check (max_agents between 1 and 5), max_steps integer not null default 6 check (max_steps between 1 and 20),
 max_estimated_cost numeric(18,8) not null default 0 check (max_estimated_cost >= 0), actual_cost numeric(18,8) not null default 0 check (actual_cost >= 0),
 context_grant_ids uuid[] not null default '{}', idempotency_key text not null check (char_length(idempotency_key) between 8 and 120),
 failure_code text, created_at timestamptz not null default now(), started_at timestamptz, completed_at timestamptz,
 unique(user_id,idempotency_key)
);
create index if not exists agent_task_runs_user_created_idx on app_private.agent_task_runs(user_id,created_at desc);
create index if not exists agent_task_runs_conversation_idx on app_private.agent_task_runs(conversation_id,created_at desc);
create table if not exists app_private.agent_task_steps (
 id uuid primary key default gen_random_uuid(), run_id uuid not null references app_private.agent_task_runs(id) on delete cascade,
 sequence_no integer not null check (sequence_no between 1 and 20), agent_key text not null references app_private.agent_registry(agent_key),
 agent_version_id uuid references app_private.agent_versions(id) on delete restrict,
 status text not null default 'queued' check (status in ('queued','running','completed','failed','skipped')),
 input_ref jsonb not null default '{}'::jsonb check (jsonb_typeof(input_ref)='object'),
 output_message_id uuid references public.conversation_messages(id) on delete set null, model_key text,
 estimated_cost numeric(18,8) not null default 0 check (estimated_cost >= 0), actual_cost numeric(18,8) not null default 0 check (actual_cost >= 0),
 started_at timestamptz, completed_at timestamptz, failure_code text, unique(run_id,sequence_no)
);
create index if not exists agent_task_steps_run_idx on app_private.agent_task_steps(run_id,sequence_no);
create table if not exists app_private.agent_context_grants (
 id uuid primary key default gen_random_uuid(), user_id uuid not null references auth.users(id) on delete cascade,
 conversation_id uuid not null references public.conversations(id) on delete cascade,
 agent_key text not null references app_private.agent_registry(agent_key) on delete cascade,
 resource_type text not null check (resource_type in ('memory_item','file_asset','knowledge_item','research_project','conversation_message')),
 resource_id uuid not null, purpose text not null check (char_length(purpose) between 3 and 240),
 granted_at timestamptz not null default now(), expires_at timestamptz, revoked_at timestamptz,
 check (expires_at is null or expires_at > granted_at)
);
create index if not exists agent_context_grants_lookup_idx on app_private.agent_context_grants(user_id,conversation_id,agent_key) where revoked_at is null;
revoke all on app_private.agent_task_runs, app_private.agent_task_steps, app_private.agent_context_grants from public, anon, authenticated;
grant usage on schema app_private to service_role;
grant select, insert, update, delete on app_private.agent_task_runs to service_role;
grant select, insert, update, delete on app_private.agent_task_steps to service_role;
grant select, insert, update, delete on app_private.agent_context_grants to service_role;
commit;
