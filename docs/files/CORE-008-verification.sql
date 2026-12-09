-- Run only in isolated staging after applying CORE-008.
select table_name from information_schema.tables where table_schema='public' and table_name in
('file_assets','file_versions','file_access_grants','file_processing_jobs','file_extractions','file_resource_links','file_audit_logs') order by table_name;
select tablename, rowsecurity from pg_tables where schemaname='public' and tablename like 'file_%' order by tablename;
select id,name,public,file_size_limit from storage.buckets where id='genius-private-files';
select tablename,policyname,cmd from pg_policies where schemaname='public' and tablename like 'file_%' order by tablename,policyname;
