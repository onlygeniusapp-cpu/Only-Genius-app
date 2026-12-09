-- CORE-005 verification queries. Run only after the migration is intentionally applied
-- to a dedicated development/staging project, never blindly against production.
select to_regclass('app_private.ai_provider_catalog') as provider_catalog,
       to_regclass('app_private.ai_model_catalog') as model_catalog,
       to_regclass('app_private.ai_routing_policies') as routing_policies,
       to_regclass('app_private.agent_registry') as agent_registry,
       to_regclass('app_private.agent_versions') as agent_versions;

select table_schema, table_name, grantee, privilege_type
from information_schema.role_table_grants
where table_schema = 'app_private'
  and table_name in ('ai_provider_catalog','ai_model_catalog','ai_routing_policies','agent_registry','agent_versions')
order by table_name, grantee, privilege_type;

-- Expected: no anon/authenticated grants on these private control-plane tables.
select routine_schema, routine_name
from information_schema.routines
where routine_schema = 'app_private'
  and routine_name like '%ai%';
