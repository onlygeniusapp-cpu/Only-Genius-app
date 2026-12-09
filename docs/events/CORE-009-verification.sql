-- Run only in a disposable/dev database after applying CORE-001 and CORE-009.
select tablename, rowsecurity from pg_tables where schemaname='public'
 and tablename in ('event_outbox','user_notification_preferences','user_notifications','notification_delivery_attempts','user_push_endpoints')
order by tablename;

select policyname, tablename, roles, cmd from pg_policies where schemaname='public'
 and tablename in ('user_notification_preferences','user_notifications','notification_delivery_attempts','user_push_endpoints')
order by tablename, policyname;

-- Confirm client roles have no direct access to delivery attempts or outbox.
select grantee, table_name, privilege_type from information_schema.role_table_grants
where table_schema='public' and table_name in ('event_outbox','notification_delivery_attempts')
 and grantee in ('anon','authenticated') order by table_name, grantee, privilege_type;
