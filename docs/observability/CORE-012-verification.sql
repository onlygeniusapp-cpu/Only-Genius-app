-- Run only in a disposable development database after applying CORE-001..012 in order.
select to_regclass('public.operation_traces') as operation_traces,
       to_regclass('public.operational_incidents') as operational_incidents,
       to_regclass('public.metric_rollups') as metric_rollups,
       to_regclass('public.audit_event_reviews') as audit_event_reviews;

select c.relname, c.relrowsecurity
from pg_class c
join pg_namespace n on n.oid = c.relnamespace
where n.nspname = 'public'
  and c.relname in ('operation_traces','operational_incidents','metric_rollups','audit_event_reviews');

select table_name, grantee, privilege_type
from information_schema.role_table_grants
where table_schema = 'public'
  and table_name in ('operation_traces','operational_incidents','metric_rollups','audit_event_reviews')
order by table_name, grantee, privilege_type;
