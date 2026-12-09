-- CORE-011 GENIUS BILLING & USAGE. Prepared only; do not apply to production.
begin;

create table if not exists public.billing_plans (
  id uuid primary key default gen_random_uuid(),
  plan_key text not null unique check (plan_key ~ '^[a-z0-9][a-z0-9_-]{1,49}$'),
  display_name text not null,
  description text,
  billing_interval text not null check (billing_interval in ('monthly','yearly','one_time','none')),
  currency char(3) not null default 'MXN',
  price_minor bigint not null default 0 check (price_minor >= 0),
  is_active boolean not null default false,
  is_public boolean not null default false,
  version integer not null default 1 check (version > 0),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.billing_entitlements (
  id uuid primary key default gen_random_uuid(),
  plan_id uuid not null references public.billing_plans(id) on delete cascade,
  entitlement_key text not null,
  limit_value numeric(18,6),
  unit text,
  enabled boolean not null default true,
  rules jsonb not null default '{}'::jsonb,
  unique(plan_id, entitlement_key),
  check (limit_value is null or limit_value >= 0)
);

create table if not exists public.user_subscriptions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete restrict,
  plan_id uuid not null references public.billing_plans(id) on delete restrict,
  status text not null check (status in ('trialing','active','past_due','paused','canceled','expired','incomplete')),
  provider text,
  provider_customer_ref text,
  provider_subscription_ref text,
  current_period_start timestamptz,
  current_period_end timestamptz,
  cancel_at_period_end boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique(provider, provider_subscription_ref)
);
create index if not exists user_subscriptions_user_status_idx on public.user_subscriptions(user_id,status,created_at desc);

create table if not exists public.usage_reservations (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete restrict,
  module_key text not null,
  operation_key text not null,
  idempotency_key text not null unique,
  reserved_quantity numeric(18,6) not null check (reserved_quantity > 0),
  unit text not null,
  status text not null default 'reserved' check (status in ('reserved','committed','released','expired')),
  expires_at timestamptz not null,
  committed_ledger_id uuid references public.user_usage_ledger(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists usage_reservations_user_status_idx on public.usage_reservations(user_id,status,expires_at);

create table if not exists public.billing_provider_events (
  id uuid primary key default gen_random_uuid(),
  provider text not null,
  provider_event_ref text not null,
  event_type text not null,
  payload_digest text not null check (payload_digest ~ '^[a-f0-9]{64}$'),
  processing_status text not null default 'received' check (processing_status in ('received','processing','processed','ignored','failed')),
  received_at timestamptz not null default now(),
  processed_at timestamptz,
  error_code text,
  unique(provider,provider_event_ref)
);

create table if not exists public.billing_transactions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete restrict,
  subscription_id uuid references public.user_subscriptions(id) on delete set null,
  provider text not null,
  provider_transaction_ref text,
  transaction_type text not null check (transaction_type in ('charge','refund','adjustment')),
  status text not null check (status in ('pending','succeeded','failed','refunded','partially_refunded')),
  amount_minor bigint not null check (amount_minor >= 0),
  currency char(3) not null,
  idempotency_key text not null unique,
  occurred_at timestamptz,
  created_at timestamptz not null default now(),
  unique(provider,provider_transaction_ref)
);
create index if not exists billing_transactions_user_time_idx on public.billing_transactions(user_id,created_at desc);

-- Existing CORE-001 usage ledger remains the canonical immutable usage record.
-- Server-only operational tables; users receive no direct mutation grants.
alter table public.user_usage_ledger enable row level security;
alter table public.billing_plans enable row level security;
alter table public.billing_entitlements enable row level security;
alter table public.user_subscriptions enable row level security;
alter table public.usage_reservations enable row level security;
alter table public.billing_provider_events enable row level security;
alter table public.billing_transactions enable row level security;

create policy billing_plans_public_active_read on public.billing_plans for select to authenticated using (is_active and is_public);
create policy billing_entitlements_public_read on public.billing_entitlements for select to authenticated using (enabled and exists(select 1 from public.billing_plans p where p.id=plan_id and p.is_active and p.is_public));
create policy subscriptions_read_own on public.user_subscriptions for select to authenticated using (user_id=(select auth.uid()));
create policy transactions_read_own on public.billing_transactions for select to authenticated using (user_id=(select auth.uid()));

revoke all on public.billing_plans,public.billing_entitlements,public.user_subscriptions,public.usage_reservations,public.billing_provider_events,public.billing_transactions,public.user_usage_ledger from anon,authenticated;
grant select on public.billing_plans,public.billing_entitlements,public.user_subscriptions,public.billing_transactions to authenticated;
grant all on public.billing_plans,public.billing_entitlements,public.user_subscriptions,public.usage_reservations,public.billing_provider_events,public.billing_transactions,public.user_usage_ledger to service_role;

commit;
