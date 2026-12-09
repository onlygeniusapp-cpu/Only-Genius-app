-- Run only in a non-production test project.
select c.relname as table_name, c.relrowsecurity as rls_enabled
from pg_class c join pg_namespace n on n.oid = c.relnamespace
where n.nspname = 'public' and c.relname in (
  'user_settings','user_age_settings','user_account_status_history',
  'user_deletion_requests','user_data_export_requests','resource_access_grants'
) order by c.relname;

select routine_schema, routine_name, security_type
from information_schema.routines
where routine_schema = 'app_private'
  and routine_name in ('handle_new_auth_user','create_collaboration_space','accept_collaboration_invitation')
order by routine_name;

select grantee, table_name, privilege_type
from information_schema.role_table_grants
where table_schema = 'public' and table_name in (
  'user_age_settings','user_account_status_history','user_deletion_requests',
  'user_data_export_requests','resource_access_grants'
) order by table_name, grantee, privilege_type;
