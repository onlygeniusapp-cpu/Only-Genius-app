-- Run in disposable development database after applying CORE-001..011.
select to_regclass('public.billing_plans') as billing_plans,
       to_regclass('public.billing_entitlements') as billing_entitlements,
       to_regclass('public.user_subscriptions') as user_subscriptions,
       to_regclass('public.usage_reservations') as usage_reservations,
       to_regclass('public.user_usage_ledger') as canonical_usage_ledger,
       to_regclass('public.billing_provider_events') as provider_events,
       to_regclass('public.billing_transactions') as billing_transactions;

select c.relname, c.relrowsecurity
from pg_class c join pg_namespace n on n.oid=c.relnamespace
where n.nspname='public' and c.relname in ('billing_plans','billing_entitlements','user_subscriptions','usage_reservations','billing_provider_events','billing_transactions','user_usage_ledger')
order by c.relname;

select grantee, table_name, privilege_type
from information_schema.role_table_grants
where table_schema='public' and table_name in ('usage_reservations','billing_provider_events','billing_transactions','user_usage_ledger')
order by table_name,grantee,privilege_type;
