-- Run only in an isolated development database after CORE-001/002/003/004 migrations.
select to_regclass('app_private.api_rate_limit_buckets') as rate_limit_table;
select p.proname, n.nspname, p.prosecdef
from pg_proc p join pg_namespace n on n.oid = p.pronamespace
where n.nspname = 'app_private' and p.proname = 'consume_api_rate_limit';
select grantee, privilege_type
from information_schema.routine_privileges
where routine_schema = 'app_private' and routine_name = 'consume_api_rate_limit'
order by grantee, privilege_type;
select has_table_privilege('anon', 'app_private.api_rate_limit_buckets', 'SELECT') as anon_can_read,
       has_table_privilege('authenticated', 'app_private.api_rate_limit_buckets', 'SELECT') as user_can_read;
select has_function_privilege('anon', 'app_private.consume_api_rate_limit(text,integer,integer)', 'EXECUTE') as anon_can_execute,
       has_function_privilege('authenticated', 'app_private.consume_api_rate_limit(text,integer,integer)', 'EXECUTE') as user_can_execute,
       has_function_privilege('service_role', 'app_private.consume_api_rate_limit(text,integer,integer)', 'EXECUTE') as service_role_can_execute;
select schemaname, tablename, rowsecurity
from pg_tables where schemaname = 'public' and tablename = 'event_outbox';
