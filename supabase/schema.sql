-- ============================================================================
-- SPYLL Studio — Supabase PostgreSQL Schema & Row-Level Security Policies
-- Target: Free-tier friendly metadata store; published JSON subject packs live
-- as immutable static objects in Storage/CDN so student traffic never wakes DB.
-- ============================================================================

create extension if not exists "pgcrypto";

-- 1. Authorized Studio Administrators
create table if not exists public.studio_admins (
  user_id uuid primary key references auth.users(id) on delete cascade,
  email text not null unique,
  role text not null check (role in ('owner', 'editor', 'reviewer')) default 'editor',
  created_at timestamptz not null default now()
);

-- 2. Examination Campaigns (e.g. JAIN B.Tech CSE Sem V Dec 2026)
create table if not exists public.campaigns (
  id text primary key,
  university text not null,
  programme text not null,
  admission_batch text not null,
  semester text not null,
  cohort text not null,
  title text not null,
  timezone text not null default 'Asia/Kolkata',
  active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- 3. Subjects Registry & Timetable Metadata
create table if not exists public.subjects (
  id text primary key,
  campaign_id text not null references public.campaigns(id) on delete cascade,
  code text not null,
  short_code text not null,
  name text not null,
  stream text not null check (stream in ('core', 'elective-bp', 'elective-dmnd')),
  exam_start_iso timestamptz not null,
  exam_end_iso timestamptz not null,
  active_version text,
  verification_status text not null default 'draft',
  updated_at timestamptz not null default now()
);

-- 4. Immutable Subject Pack Versions (Draft / Published / Rolled Back)
create table if not exists public.subject_pack_versions (
  id uuid primary key default gen_random_uuid(),
  subject_id text not null references public.subjects(id) on delete cascade,
  pack_version text not null,
  schema_version text not null default 'spyll.pack.v1',
  status text not null check (status in ('draft', 'published', 'rolled_back')),
  storage_path text not null,
  sha256 text not null,
  bytes integer not null check (bytes > 0 and bytes <= 5242880),
  change_note text not null default '',
  published_by uuid references auth.users(id),
  published_at timestamptz not null default now(),
  unique (subject_id, pack_version)
);

-- 5. Private Academic Source Document References (never publicly served)
create table if not exists public.source_documents (
  id uuid primary key default gen_random_uuid(),
  subject_id text not null references public.subjects(id) on delete cascade,
  filename text not null,
  mime_type text not null,
  storage_path text not null,
  bytes integer not null check (bytes > 0 and bytes <= 26214400),
  uploaded_by uuid references auth.users(id),
  uploaded_at timestamptz not null default now()
);

-- 6. Announcements
create table if not exists public.announcements (
  id text primary key,
  campaign_id text not null references public.campaigns(id) on delete cascade,
  title text not null,
  body text not null,
  severity text not null check (severity in ('info', 'notice', 'update')) default 'info',
  active boolean not null default true,
  published_at timestamptz not null default now()
);

-- 7. Studio Audit Log
create table if not exists public.studio_audit_log (
  id uuid primary key default gen_random_uuid(),
  actor_id uuid references auth.users(id),
  actor_email text not null,
  action text not null,
  target_id text not null,
  details jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);

-- ============================================================================
-- Row-Level Security (Strict Server & Admin Enforcement)
-- ============================================================================
alter table public.studio_admins enable row level security;
alter table public.campaigns enable row level security;
alter table public.subjects enable row level security;
alter table public.subject_pack_versions enable row level security;
alter table public.source_documents enable row level security;
alter table public.announcements enable row level security;
alter table public.studio_audit_log enable row level security;

create or replace function public.is_studio_admin()
returns boolean
language sql
stable
security definer
as $$
  select exists (
    select 1 from public.studio_admins where user_id = auth.uid()
  );
$$;

-- Only authenticated Studio admins can read or mutate administrative tables.
-- Public student traffic reads immutable static JSON from Storage/CDN, not DB rows.
create policy "studio_admins_self_read" on public.studio_admins
  for select using (user_id = auth.uid());

create policy "studio_admins_manage_campaigns" on public.campaigns
  for all using (public.is_studio_admin()) with check (public.is_studio_admin());

create policy "studio_admins_manage_subjects" on public.subjects
  for all using (public.is_studio_admin()) with check (public.is_studio_admin());

create policy "studio_admins_manage_versions" on public.subject_pack_versions
  for all using (public.is_studio_admin()) with check (public.is_studio_admin());

create policy "studio_admins_private_sources" on public.source_documents
  for all using (public.is_studio_admin()) with check (public.is_studio_admin());

create policy "studio_admins_manage_announcements" on public.announcements
  for all using (public.is_studio_admin()) with check (public.is_studio_admin());

create policy "studio_admins_audit_read_insert" on public.studio_audit_log
  for select using (public.is_studio_admin());
create policy "studio_admins_audit_insert" on public.studio_audit_log
  for insert with check (public.is_studio_admin());
