-- Run manually in a non-production Supabase project after reviewing the migration.
select table_schema, table_name
from information_schema.tables
where table_schema = 'public'
  and table_name in ('memory_preferences','memory_items','memory_candidates','memory_agent_consents','memory_access_log')
order by table_name;

select c.relname as table_name, c.relrowsecurity as rls_enabled
from pg_class c
join pg_namespace n on n.oid = c.relnamespace
where n.nspname = 'public'
  and c.relname in ('memory_preferences','memory_items','memory_candidates','memory_agent_consents','memory_access_log')
order by c.relname;

select schemaname, tablename, policyname, roles, cmd
from pg_policies
where schemaname = 'public'
  and tablename like 'memory_%'
order by tablename, policyname;

-- Ensure no anonymous grants exist on memory tables.
select table_name, grantee, privilege_type
from information_schema.role_table_grants
where table_schema = 'public'
  and table_name like 'memory_%'
  and grantee = 'anon';
