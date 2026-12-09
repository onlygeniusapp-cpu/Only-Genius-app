-- Run after applying the migration in an isolated development project.
select schemaname, tablename, rowsecurity
from pg_tables
where schemaname = 'public'
  and tablename in (
    'profiles','user_preferences','user_consents','collaboration_spaces',
    'collaboration_members','collaboration_invitations','user_security_events',
    'audit_events','event_outbox','user_usage_ledger'
  )
order by tablename;

select schemaname, tablename, policyname, roles, cmd
from pg_policies
where schemaname = 'public'
  and tablename in (
    'profiles','user_preferences','user_consents','collaboration_spaces',
    'collaboration_members','collaboration_invitations','user_security_events',
    'audit_events','event_outbox','user_usage_ledger'
  )
order by tablename, policyname;
