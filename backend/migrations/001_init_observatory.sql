-- Open Lens Observatory — PostGIS + Row-Level Security (RLS) Migration 001
-- Designed for self-hosted Postgres 16 + PostGIS or Supabase Postgres.

create extension if not exists postgis;
create extension if not exists pgcrypto;

-- 1. Community roles & site stewardship memberships
create table if not exists public.community_memberships (
  id bigint generated always as identity primary key,
  user_id uuid not null,
  site_id text not null,
  role text not null check (role in ('contributor', 'steward', 'researcher', 'admin')),
  created_at timestamptz not null default now(),
  unique (user_id, site_id)
);

create index if not exists community_memberships_user_site_idx
  on public.community_memberships (user_id, site_id);

-- 2. Provenance-separated epistemic annotations with PostGIS spatial geometry
create table if not exists public.epistemic_annotations (
  id uuid primary key default gen_random_uuid(),
  site_id text not null,
  author_user_id uuid,
  epistemic_tier text not null check (
    epistemic_tier in (
      'sensor_measurement',
      'scientific_interpretation',
      'situated_knowledge',
      'artistic_speculation'
    )
  ),
  governance_status text not null default 'community_review' check (
    governance_status in ('published', 'community_review', 'contested')
  ),
  title text not null check (char_length(trim(title)) >= 4),
  body text not null check (char_length(trim(body)) >= 15),
  what_view_cannot_see text not null check (char_length(trim(what_view_cannot_see)) >= 8),
  alternative_question text,
  linked_stac_item_id text,
  location geography(Point, 4326) not null,
  spatial_uncertainty_m double precision not null default 15 check (spatial_uncertainty_m >= 0),
  author_display text not null,
  author_role text not null default 'Community Contributor',
  methodology text not null,
  confidence_note text not null default 'Contributor-declared provenance.',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- Spatial GIST index + B-Tree indexes for site/tier/RLS lookups
create index if not exists epistemic_annotations_location_gix
  on public.epistemic_annotations using gist (location);

create index if not exists epistemic_annotations_site_tier_idx
  on public.epistemic_annotations (site_id, epistemic_tier, governance_status);

create index if not exists epistemic_annotations_author_idx
  on public.epistemic_annotations (author_user_id);

-- 3. Immutable append-only provenance & governance audit log
create table if not exists public.governance_audit_log (
  id bigint generated always as identity primary key,
  annotation_id uuid not null references public.epistemic_annotations (id) on delete cascade,
  actor_user_id uuid,
  actor_display text not null,
  action text not null,
  note text not null,
  created_at timestamptz not null default now()
);

create index if not exists governance_audit_log_annotation_idx
  on public.governance_audit_log (annotation_id, created_at);

-- Enforce append-only immutability on governance_audit_log
create or replace function public.prevent_audit_mutation()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  raise exception 'governance_audit_log is append-only and cannot be updated or deleted';
end;
$$;

drop trigger if exists trg_prevent_audit_mutation on public.governance_audit_log;
create trigger trg_prevent_audit_mutation
  before update or delete on public.governance_audit_log
  for each row execute function public.prevent_audit_mutation();

-- 4. Database-enforced Row-Level Security (RLS)
alter table public.community_memberships enable row level security;
alter table public.community_memberships force row level security;

alter table public.epistemic_annotations enable row level security;
alter table public.epistemic_annotations force row level security;

alter table public.governance_audit_log enable row level security;
alter table public.governance_audit_log force row level security;

-- Public read of published & contested annotations; authors/stewards see community_review items
create policy annotations_select_policy on public.epistemic_annotations
  for select
  using (
    governance_status in ('published', 'contested')
    or author_user_id = nullif((select current_setting('app.current_user_id', true)), '')::uuid
    or exists (
      select 1
      from public.community_memberships m
      where m.site_id = epistemic_annotations.site_id
        and m.user_id = nullif((select current_setting('app.current_user_id', true)), '')::uuid
        and m.role in ('steward', 'admin')
    )
  );

-- Authenticated contributors can insert annotations attributed to themselves
create policy annotations_insert_policy on public.epistemic_annotations
  for insert
  with check (
    author_user_id = nullif((select current_setting('app.current_user_id', true)), '')::uuid
  );

-- Only site stewards or admins can transition governance_status
create policy annotations_steward_update_policy on public.epistemic_annotations
  for update
  using (
    exists (
      select 1
      from public.community_memberships m
      where m.site_id = epistemic_annotations.site_id
        and m.user_id = nullif((select current_setting('app.current_user_id', true)), '')::uuid
        and m.role in ('steward', 'admin')
    )
  );

-- Public read of audit logs attached to readable annotations
create policy audit_log_select_policy on public.governance_audit_log
  for select
  using (
    exists (
      select 1
      from public.epistemic_annotations a
      where a.id = governance_audit_log.annotation_id
    )
  );

create policy audit_log_insert_policy on public.governance_audit_log
  for insert
  with check (
    actor_user_id = nullif((select current_setting('app.current_user_id', true)), '')::uuid
  );
