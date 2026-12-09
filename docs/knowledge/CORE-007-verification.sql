-- Run manually in a disposable Supabase development project after applying migration.
select tablename, rowsecurity
from pg_tables
where schemaname = 'public'
  and tablename like 'knowledge_%'
order by tablename;

select column_name, data_type
from information_schema.columns
where table_schema = 'public' and table_name = 'knowledge_claims'
order by ordinal_position;

select conname, pg_get_constraintdef(oid)
from pg_constraint
where conrelid = 'public.knowledge_claims'::regclass
order by conname;

select policyname, tablename, cmd
from pg_policies
where schemaname = 'public' and tablename like 'knowledge_%'
order by tablename, policyname;
