-- ONLY GENIUS CORE-007: Knowledge Core
-- Prepared for review; NOT applied to Supabase. Claims are distinct from evidence and sources.
begin;

create table if not exists public.knowledge_domains (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique check (slug ~ '^[a-z0-9][a-z0-9-]{1,79}$'),
  name text not null check (length(trim(name)) between 1 and 160),
  description text,
  parent_domain_id uuid references public.knowledge_domains(id) on delete set null,
  visibility text not null default 'public' check (visibility in ('public','private')),
  created_by uuid references auth.users(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.knowledge_concepts (
  id uuid primary key default gen_random_uuid(),
  domain_id uuid references public.knowledge_domains(id) on delete set null,
  canonical_label text not null check (length(trim(canonical_label)) between 1 and 240),
  definition text not null check (length(trim(definition)) > 0),
  language_code text not null default 'es',
  visibility text not null default 'public' check (visibility in ('public','private','unlisted')),
  owner_user_id uuid references auth.users(id) on delete set null,
  lifecycle_status text not null default 'active' check (lifecycle_status in ('active','merged','deprecated','archived')),
  merged_into uuid references public.knowledge_concepts(id) on delete set null,
  version integer not null default 1 check (version > 0),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  check ((visibility = 'public' and owner_user_id is null) or visibility <> 'public')
);
create index if not exists knowledge_concepts_domain_idx on public.knowledge_concepts(domain_id, canonical_label);
create index if not exists knowledge_concepts_owner_idx on public.knowledge_concepts(owner_user_id, updated_at desc);

create table if not exists public.knowledge_concept_aliases (
  id uuid primary key default gen_random_uuid(),
  concept_id uuid not null references public.knowledge_concepts(id) on delete cascade,
  alias text not null check (length(trim(alias)) between 1 and 240),
  language_code text not null default 'es',
  created_at timestamptz not null default now(),
  unique(concept_id, alias, language_code)
);

create table if not exists public.knowledge_relations (
  id uuid primary key default gen_random_uuid(),
  from_concept_id uuid not null references public.knowledge_concepts(id) on delete cascade,
  to_concept_id uuid not null references public.knowledge_concepts(id) on delete cascade,
  relation_type text not null check (relation_type in ('causal','mathematical','historical','conceptual','empirical','contradicts','supports','part_of','depends_on','analogous','hypothetical')),
  directionality text not null default 'directed' check (directionality in ('directed','symmetric')),
  rationale text,
  epistemic_status text not null default 'proposed' check (epistemic_status in ('established','supported','provisional','hypothetical','disputed','rejected')),
  visibility text not null default 'public' check (visibility in ('public','private')),
  owner_user_id uuid references auth.users(id) on delete set null,
  created_at timestamptz not null default now(),
  check (from_concept_id <> to_concept_id)
);
create index if not exists knowledge_relations_from_idx on public.knowledge_relations(from_concept_id, relation_type);
create index if not exists knowledge_relations_to_idx on public.knowledge_relations(to_concept_id, relation_type);

create table if not exists public.knowledge_claims (
  id uuid primary key default gen_random_uuid(),
  concept_id uuid references public.knowledge_concepts(id) on delete set null,
  claim_text text not null check (length(trim(claim_text)) between 1 and 12000),
  claim_type text not null check (claim_type in ('descriptive','causal','predictive','normative','interpretive','mathematical')),
  epistemic_status text not null default 'unknown' check (epistemic_status in ('established_fact','provisional_evidence','hypothesis','scientific_theory','interpretation','opinion','controversial','refuted','unknown')),
  confidence numeric(4,3) check (confidence between 0 and 1),
  confidence_basis text,
  scope_note text,
  visibility text not null default 'public' check (visibility in ('public','private','unlisted')),
  owner_user_id uuid references auth.users(id) on delete set null,
  version integer not null default 1 check (version > 0),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists knowledge_claims_concept_idx on public.knowledge_claims(concept_id, epistemic_status);
create index if not exists knowledge_claims_owner_idx on public.knowledge_claims(owner_user_id, updated_at desc);

create table if not exists public.knowledge_sources (
  id uuid primary key default gen_random_uuid(),
  source_type text not null check (source_type in ('book','journal_article','preprint','dataset','website','official_record','report','media','interview','other')),
  title text not null check (length(trim(title)) between 1 and 1000),
  authors jsonb not null default '[]'::jsonb check (jsonb_typeof(authors) = 'array'),
  publisher text,
  publication_date date,
  url text,
  doi text,
  isbn text,
  language_code text,
  source_version text,
  access_date timestamptz,
  metadata jsonb not null default '{}'::jsonb,
  created_by uuid references auth.users(id) on delete set null,
  created_at timestamptz not null default now(),
  check (url is null or url ~ '^https?://')
);
create index if not exists knowledge_sources_doi_idx on public.knowledge_sources(doi) where doi is not null;

create table if not exists public.knowledge_evidence (
  id uuid primary key default gen_random_uuid(),
  claim_id uuid not null references public.knowledge_claims(id) on delete cascade,
  source_id uuid not null references public.knowledge_sources(id) on delete restrict,
  evidence_role text not null check (evidence_role in ('supports','contradicts','contextualizes','methodological_limit','replication')),
  excerpt_or_locator text,
  interpretation text,
  limitations text,
  quality_dimensions jsonb not null default '{}'::jsonb check (jsonb_typeof(quality_dimensions) = 'object'),
  added_by uuid references auth.users(id) on delete set null,
  created_at timestamptz not null default now(),
  unique(claim_id, source_id, evidence_role)
);
create index if not exists knowledge_evidence_claim_idx on public.knowledge_evidence(claim_id, created_at desc);

create table if not exists public.knowledge_proposals (
  id uuid primary key default gen_random_uuid(),
  proposer_user_id uuid not null references auth.users(id) on delete cascade,
  target_type text not null check (target_type in ('domain','concept','relation','claim','source','evidence')),
  target_id uuid,
  operation text not null check (operation in ('create','update','merge','deprecate','reclassify','link_evidence')),
  proposed_payload jsonb not null check (jsonb_typeof(proposed_payload) = 'object'),
  rationale text not null check (length(trim(rationale)) > 0),
  status text not null default 'submitted' check (status in ('submitted','under_review','accepted','rejected','withdrawn','superseded')),
  created_at timestamptz not null default now(),
  decided_at timestamptz
);
create index if not exists knowledge_proposals_status_idx on public.knowledge_proposals(status, created_at desc);

create table if not exists public.knowledge_reviews (
  id uuid primary key default gen_random_uuid(),
  proposal_id uuid not null references public.knowledge_proposals(id) on delete cascade,
  reviewer_user_id uuid not null references auth.users(id) on delete restrict,
  reviewer_role text not null check (reviewer_role in ('community','expert','editorial','system')),
  recommendation text not null check (recommendation in ('accept','reject','revise','abstain')),
  rationale text not null check (length(trim(rationale)) > 0),
  conflict_declared boolean not null default false,
  created_at timestamptz not null default now(),
  unique(proposal_id, reviewer_user_id)
);

create table if not exists public.knowledge_versions (
  id uuid primary key default gen_random_uuid(),
  entity_type text not null check (entity_type in ('domain','concept','relation','claim','source')),
  entity_id uuid not null,
  version integer not null check (version > 0),
  snapshot jsonb not null check (jsonb_typeof(snapshot) = 'object'),
  change_reason text not null,
  changed_by uuid references auth.users(id) on delete set null,
  created_at timestamptz not null default now(),
  unique(entity_type, entity_id, version)
);
create index if not exists knowledge_versions_entity_idx on public.knowledge_versions(entity_type, entity_id, version desc);

alter table public.knowledge_domains enable row level security;
alter table public.knowledge_concepts enable row level security;
alter table public.knowledge_concept_aliases enable row level security;
alter table public.knowledge_relations enable row level security;
alter table public.knowledge_claims enable row level security;
alter table public.knowledge_sources enable row level security;
alter table public.knowledge_evidence enable row level security;
alter table public.knowledge_proposals enable row level security;
alter table public.knowledge_reviews enable row level security;
alter table public.knowledge_versions enable row level security;

create policy knowledge_domains_read on public.knowledge_domains for select to authenticated using (visibility = 'public' or created_by = (select auth.uid()));
create policy knowledge_concepts_read on public.knowledge_concepts for select to authenticated using (visibility = 'public' or owner_user_id = (select auth.uid()));
create policy knowledge_concepts_insert_own on public.knowledge_concepts for insert to authenticated with check (visibility <> 'public' and owner_user_id = (select auth.uid()));
create policy knowledge_concepts_update_own on public.knowledge_concepts for update to authenticated using (owner_user_id = (select auth.uid())) with check (owner_user_id = (select auth.uid()));
create policy knowledge_aliases_read on public.knowledge_concept_aliases for select to authenticated using (exists(select 1 from public.knowledge_concepts c where c.id = concept_id and (c.visibility = 'public' or c.owner_user_id = (select auth.uid()))));
create policy knowledge_relations_read on public.knowledge_relations for select to authenticated using (visibility = 'public' or owner_user_id = (select auth.uid()));
create policy knowledge_relations_insert_own on public.knowledge_relations for insert to authenticated with check (visibility = 'private' and owner_user_id = (select auth.uid()));
create policy knowledge_claims_read on public.knowledge_claims for select to authenticated using (visibility = 'public' or owner_user_id = (select auth.uid()));
create policy knowledge_claims_insert_own on public.knowledge_claims for insert to authenticated with check (visibility <> 'public' and owner_user_id = (select auth.uid()));
create policy knowledge_claims_update_own on public.knowledge_claims for update to authenticated using (owner_user_id = (select auth.uid())) with check (owner_user_id = (select auth.uid()));
create policy knowledge_sources_read on public.knowledge_sources for select to authenticated using (true);
create policy knowledge_sources_insert_auth on public.knowledge_sources for insert to authenticated with check (created_by = (select auth.uid()));
create policy knowledge_evidence_read on public.knowledge_evidence for select to authenticated using (exists(select 1 from public.knowledge_claims c where c.id = claim_id and (c.visibility = 'public' or c.owner_user_id = (select auth.uid()))));
create policy knowledge_proposals_read_participant on public.knowledge_proposals for select to authenticated using (proposer_user_id = (select auth.uid()));
create policy knowledge_proposals_insert_own on public.knowledge_proposals for insert to authenticated with check (proposer_user_id = (select auth.uid()));
create policy knowledge_reviews_read_own on public.knowledge_reviews for select to authenticated using (reviewer_user_id = (select auth.uid()));
create policy knowledge_versions_read_entity on public.knowledge_versions for select to authenticated using (
  (entity_type = 'concept' and exists(select 1 from public.knowledge_concepts c where c.id = entity_id and (c.visibility = 'public' or c.owner_user_id = (select auth.uid())))) or
  (entity_type = 'claim' and exists(select 1 from public.knowledge_claims c where c.id = entity_id and (c.visibility = 'public' or c.owner_user_id = (select auth.uid())))) or
  (entity_type = 'relation' and exists(select 1 from public.knowledge_relations r where r.id = entity_id and (r.visibility = 'public' or r.owner_user_id = (select auth.uid())))
);

revoke all on public.knowledge_domains, public.knowledge_concepts, public.knowledge_concept_aliases, public.knowledge_relations, public.knowledge_claims, public.knowledge_sources, public.knowledge_evidence, public.knowledge_proposals, public.knowledge_reviews, public.knowledge_versions from anon;
grant select on public.knowledge_domains, public.knowledge_concepts, public.knowledge_concept_aliases, public.knowledge_relations, public.knowledge_claims, public.knowledge_sources, public.knowledge_evidence, public.knowledge_proposals, public.knowledge_reviews, public.knowledge_versions to authenticated;
grant insert, update on public.knowledge_concepts, public.knowledge_relations, public.knowledge_claims, public.knowledge_sources, public.knowledge_proposals to authenticated;
grant insert on public.knowledge_concept_aliases, public.knowledge_evidence to authenticated;
grant all on public.knowledge_domains, public.knowledge_concepts, public.knowledge_concept_aliases, public.knowledge_relations, public.knowledge_claims, public.knowledge_sources, public.knowledge_evidence, public.knowledge_proposals, public.knowledge_reviews, public.knowledge_versions to service_role;

commit;
