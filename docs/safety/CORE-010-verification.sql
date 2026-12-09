-- Run only in a disposable development database after migration.
select tablename, rowsecurity from pg_tables where schemaname='public' and tablename in (
 'safety_policy_versions','safety_reports','safety_decisions','safety_review_queue','safety_user_controls'
) order by tablename;

select grantee, table_name, privilege_type from information_schema.role_table_grants
where table_schema='public' and table_name like 'safety_%'
order by table_name, grantee, privilege_type;

-- Expected: RLS enabled on all five tables; anon/authenticated have no access to server-owned report/decision/queue/policy tables.
