-- ONLY GENIUS CORE-005: AI Router & Agent Core
-- Prepared for review. NOT applied to any Supabase project.
-- Provider credentials are deliberately NOT stored in PostgreSQL.

begin;

create table if not exists app_private.ai_provider_catalog (
  provider_key text primary key check (provider_key ~ '^[a-z0-9_-]{2,40}$'),
  display_name text not null,
  enabled boolean not null default false,
  operational_status text not null default 'unconfigured'
    check (operational_status in ('unconfigured','ready','degraded','disabled')),
  capabilities text[] not null default '{}',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists app_private.ai_model_catalog (
  model_key text primary key check (model_key ~ '^[a-zA-Z0-9._:-]{2,120}$'),
  provider_key text not null references app_private.ai_provider_catalog(provider_key),
  display_name text not null,
  enabled boolean not null default false,
  capabilities text[] not null default '{}',
  context_window_tokens integer check (context_window_tokens is null or context_window_tokens > 0),
  max_output_tokens integer check (max_output_tokens is null or max_output_tokens > 0),
  input_cost_per_million numeric(18,8) check (input_cost_per_million is null or input_cost_per_million >= 0),
  output_cost_per_million numeric(18,8) check (output_cost_per_million is null or output_cost_per_million >= 0),
  supports_streaming boolean not null default false,
  supports_json boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists ai_model_catalog_provider_idx on app_private.ai_model_catalog(provider_key, enabled);

create table if not exists app_private.ai_routing_policies (
  policy_key text primary key check (policy_key ~ '^[a-z0-9._-]{2,80}$'),
  module_key text not null,
  task_key text not null,
  enabled boolean not null default true,
  required_capabilities text[] not null default '{}',
  preferred_models text[] not null default '{}',
  fallback_models text[] not null default '{}',
  max_input_tokens integer not null check (max_input_tokens > 0),
  max_output_tokens integer not null check (max_output_tokens > 0),
  max_estimated_cost numeric(18,8) not null check (max_estimated_cost >= 0),
  timeout_ms integer not null check (timeout_ms between 1000 and 180000),
  allow_fallback boolean not null default true,
  policy_version integer not null default 1 check (policy_version > 0),
  updated_at timestamptz not null default now(),
  unique(module_key, task_key)
);

create table if not exists app_private.agent_registry (
  agent_key text primary key check (agent_key ~ '^[a-z0-9._-]{2,80}$'),
  display_name text not null,
  description text not null,
  owning_module text not null,
  enabled boolean not null default false,
  risk_level text not null default 'low' check (risk_level in ('low','medium','high','critical')),
  allowed_tools text[] not null default '{}',
  allowed_context_scopes text[] not null default '{}',
  requires_user_invocation boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists app_private.agent_versions (
  id uuid primary key default gen_random_uuid(),
  agent_key text not null references app_private.agent_registry(agent_key) on delete cascade,
  version integer not null check (version > 0),
  instruction_ref text not null,
  output_schema jsonb not null default '{}'::jsonb,
  evaluation_profile jsonb not null default '{}'::jsonb,
  status text not null default 'draft' check (status in ('draft','approved','active','retired')),
  approved_by uuid references auth.users(id) on delete set null,
  approved_at timestamptz,
  created_at timestamptz not null default now(),
  unique(agent_key, version)
);
create index if not exists agent_versions_active_idx on app_private.agent_versions(agent_key, status, version desc);

-- These are operational control-plane tables. No direct client access.
revoke all on app_private.ai_provider_catalog from public, anon, authenticated;
revoke all on app_private.ai_model_catalog from public, anon, authenticated;
revoke all on app_private.ai_routing_policies from public, anon, authenticated;
revoke all on app_private.agent_registry from public, anon, authenticated;
revoke all on app_private.agent_versions from public, anon, authenticated;

grant usage on schema app_private to service_role;
grant select, insert, update, delete on app_private.ai_provider_catalog to service_role;
grant select, insert, update, delete on app_private.ai_model_catalog to service_role;
grant select, insert, update, delete on app_private.ai_routing_policies to service_role;
grant select, insert, update, delete on app_private.agent_registry to service_role;
grant select, insert, update, delete on app_private.agent_versions to service_role;

commit;
