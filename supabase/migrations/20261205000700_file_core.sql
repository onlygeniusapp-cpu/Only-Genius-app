-- CORE-008 GENIUS FILE CORE. Prepared for review; do not apply without staging validation.
begin;

create table if not exists public.file_assets (
  id uuid primary key default gen_random_uuid(),
  owner_user_id uuid not null references auth.users(id) on delete cascade,
  display_name text not null check (length(display_name) between 1 and 240),
  declared_mime_type text not null,
  detected_mime_type text,
  extension text not null check (length(extension) between 1 and 12),
  size_bytes bigint not null check (size_bytes between 0 and 104857600),
  sha256_hex text not null check (sha256_hex ~ '^[a-f0-9]{64}$'),
  storage_bucket text not null default 'genius-private-files',
  storage_path text not null unique,
  classification text not null default 'private' check (classification in ('private','shared_resource','public_release')),
  status text not null default 'pending_scan' check (status in ('pending_upload','pending_scan','quarantined','available','processing','failed','deleted')),
  source_module text,
  source_resource_id uuid,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  deleted_at timestamptz,
  check ((classification = 'private') or source_module is not null)
);
create index if not exists file_assets_owner_status_idx on public.file_assets(owner_user_id,status,created_at desc);
create index if not exists file_assets_hash_idx on public.file_assets(owner_user_id,sha256_hex);

create table if not exists public.file_versions (
  id uuid primary key default gen_random_uuid(),
  file_id uuid not null references public.file_assets(id) on delete cascade,
  version_number integer not null check (version_number > 0),
  storage_path text not null unique,
  size_bytes bigint not null check (size_bytes between 0 and 104857600),
  sha256_hex text not null check (sha256_hex ~ '^[a-f0-9]{64}$'),
  detected_mime_type text not null,
  scan_status text not null default 'pending' check (scan_status in ('pending','clean','suspicious','malicious','error')),
  created_by uuid not null references auth.users(id),
  created_at timestamptz not null default now(),
  unique(file_id,version_number)
);

create table if not exists public.file_access_grants (
  id uuid primary key default gen_random_uuid(),
  file_id uuid not null references public.file_assets(id) on delete cascade,
  owner_user_id uuid not null references auth.users(id) on delete cascade,
  grantee_user_id uuid not null references auth.users(id) on delete cascade,
  permission text not null check (permission in ('view','download','comment','manage')),
  granted_by uuid not null references auth.users(id),
  expires_at timestamptz,
  created_at timestamptz not null default now(),
  unique(file_id,grantee_user_id,permission),
  check(owner_user_id <> grantee_user_id)
);
create index if not exists file_access_grants_grantee_idx on public.file_access_grants(grantee_user_id,file_id);

create table if not exists public.file_processing_jobs (
  id uuid primary key default gen_random_uuid(),
  file_id uuid not null references public.file_assets(id) on delete cascade,
  file_version_id uuid references public.file_versions(id) on delete cascade,
  job_type text not null check (job_type in ('malware_scan','mime_detection','text_extraction','ocr','metadata_extraction','thumbnail','embedding')),
  status text not null default 'queued' check (status in ('queued','running','succeeded','retrying','failed','dead_letter','cancelled')),
  idempotency_key text not null unique,
  attempts smallint not null default 0 check (attempts between 0 and 20),
  available_at timestamptz not null default now(),
  started_at timestamptz,
  completed_at timestamptz,
  safe_error_code text,
  created_at timestamptz not null default now()
);
create index if not exists file_processing_jobs_queue_idx on public.file_processing_jobs(status,available_at) where status in ('queued','retrying');

create table if not exists public.file_extractions (
  id uuid primary key default gen_random_uuid(),
  file_id uuid not null references public.file_assets(id) on delete cascade,
  file_version_id uuid not null references public.file_versions(id) on delete cascade,
  extraction_type text not null check (extraction_type in ('text','ocr','metadata')),
  status text not null check (status in ('available','partial','failed')),
  content_storage_path text,
  content_sha256_hex text check (content_sha256_hex is null or content_sha256_hex ~ '^[a-f0-9]{64}$'),
  language_code text,
  page_count integer check (page_count is null or page_count >= 0),
  extractor_name text not null,
  extractor_version text not null,
  created_at timestamptz not null default now(),
  unique(file_version_id,extraction_type,extractor_name,extractor_version)
);

create table if not exists public.file_resource_links (
  id uuid primary key default gen_random_uuid(),
  file_id uuid not null references public.file_assets(id) on delete cascade,
  owner_user_id uuid not null references auth.users(id) on delete cascade,
  module_key text not null,
  resource_id uuid not null,
  relation_type text not null check (relation_type in ('attachment','evidence','source','dataset','submission','learning_material','reference')),
  created_by uuid not null references auth.users(id),
  created_at timestamptz not null default now(),
  unique(file_id,module_key,resource_id,relation_type)
);
create index if not exists file_resource_links_resource_idx on public.file_resource_links(module_key,resource_id);

create table if not exists public.file_audit_logs (
  id bigint generated always as identity primary key,
  file_id uuid references public.file_assets(id) on delete set null,
  actor_user_id uuid references auth.users(id) on delete set null,
  action text not null,
  outcome text not null check (outcome in ('allowed','denied','completed','failed')),
  request_id text,
  safe_metadata jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);
create index if not exists file_audit_logs_file_created_idx on public.file_audit_logs(file_id,created_at desc);

alter table public.file_assets enable row level security;
alter table public.file_versions enable row level security;
alter table public.file_access_grants enable row level security;
alter table public.file_processing_jobs enable row level security;
alter table public.file_extractions enable row level security;
alter table public.file_resource_links enable row level security;
alter table public.file_audit_logs enable row level security;

create policy file_assets_owner_select on public.file_assets for select to authenticated using (owner_user_id=(select auth.uid()));
create policy file_assets_owner_insert on public.file_assets for insert to authenticated with check (owner_user_id=(select auth.uid()) and status='pending_upload' and classification='private');
-- Asset lifecycle fields (status, storage path, scan state) are server-managed.
create policy file_assets_owner_delete on public.file_assets for delete to authenticated using (owner_user_id=(select auth.uid()));

create policy file_versions_owner_select on public.file_versions for select to authenticated using (exists(select 1 from public.file_assets a where a.id=file_id and a.owner_user_id=(select auth.uid())));
create policy file_access_grants_owner_select on public.file_access_grants for select to authenticated using (owner_user_id=(select auth.uid()) or grantee_user_id=(select auth.uid()));
create policy file_access_grants_owner_manage on public.file_access_grants for all to authenticated using (owner_user_id=(select auth.uid())) with check (owner_user_id=(select auth.uid()) and granted_by=(select auth.uid()));
create policy file_processing_jobs_owner_select on public.file_processing_jobs for select to authenticated using (exists(select 1 from public.file_assets a where a.id=file_id and a.owner_user_id=(select auth.uid())));
create policy file_extractions_owner_select on public.file_extractions for select to authenticated using (exists(select 1 from public.file_assets a where a.id=file_id and a.owner_user_id=(select auth.uid())));
create policy file_resource_links_owner_select on public.file_resource_links for select to authenticated using (owner_user_id=(select auth.uid()));
create policy file_resource_links_owner_manage on public.file_resource_links for all to authenticated using (owner_user_id=(select auth.uid())) with check (owner_user_id=(select auth.uid()) and created_by=(select auth.uid()));
create policy file_audit_owner_select on public.file_audit_logs for select to authenticated using (exists(select 1 from public.file_assets a where a.id=file_id and a.owner_user_id=(select auth.uid())));

revoke all on public.file_versions,public.file_processing_jobs,public.file_extractions,public.file_audit_logs from anon,authenticated;
revoke all on public.file_assets,public.file_access_grants,public.file_resource_links from anon;
grant select,insert,delete on public.file_assets to authenticated;
grant select on public.file_versions,public.file_processing_jobs,public.file_extractions,public.file_audit_logs to authenticated;
grant select,insert,update,delete on public.file_access_grants,public.file_resource_links to authenticated;
grant all on public.file_assets,public.file_versions,public.file_access_grants,public.file_processing_jobs,public.file_extractions,public.file_resource_links,public.file_audit_logs to service_role;
grant usage,select on sequence public.file_audit_logs_id_seq to service_role;

-- Private storage bucket. Upload/download Storage policies are deliberately not broad;
-- signed URLs must be issued by a trusted server after resource-level authorization.
insert into storage.buckets(id,name,public,file_size_limit,allowed_mime_types)
values ('genius-private-files','genius-private-files',false,104857600,
  array['application/pdf','text/plain','text/markdown','application/rtf',
        'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
        'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
        'application/vnd.openxmlformats-officedocument.presentationml.presentation',
        'image/jpeg','image/png','image/webp','image/tiff','audio/mpeg','audio/wav','audio/mp4','video/mp4'])
on conflict(id) do update set public=false,file_size_limit=excluded.file_size_limit,allowed_mime_types=excluded.allowed_mime_types;

commit;
