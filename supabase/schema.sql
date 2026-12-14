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

-- ============================================================================
-- SPILL — Student Support, Feedback & Problem-Discovery Ecosystem Tables
-- Private by default; never published publicly without explicit admin summary.
-- ============================================================================

create table if not exists public.spill_submissions (
  id uuid primary key default gen_random_uuid(),
  reference_code text not null unique,
  client_submission_id text not null unique,
  status_token_hash text not null,
  category text not null check (category in (
    'academic_doubt', 'incorrect_answer', 'missing_material', 'mock_exam_request',
    'website_feedback', 'bug_report', 'feature_request', 'project_help',
    'hackathon_help', 'technical_help', 'student_life', 'something_else'
  )),
  queue text not null check (queue in (
    'academic_support', 'content_verification', 'development_issues',
    'product_roadmap', 'future_opportunities', 'general_feedback'
  )),
  ecosystem_pillar text not null default 'academics',
  priority text not null check (priority in ('low', 'medium', 'high', 'urgent')) default 'medium',
  status text not null check (status in (
    'received', 'under_review', 'more_info_needed', 'planned',
    'in_progress', 'resolved', 'closed'
  )) default 'received',
  message text not null check (char_length(message) between 5 and 5000),
  is_anonymous boolean not null default true,
  contact_info text,
  project_brief text,
  context_json jsonb,
  tags text[] not null default '{}',
  duplicate_of text,
  conversion_type text,
  conversion_note text,
  retention_expires_at timestamptz default (now() + interval '365 days'),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_spill_queue_status on public.spill_submissions (queue, status, created_at desc);
create index if not exists idx_spill_category on public.spill_submissions (category);

create table if not exists public.spill_attachments (
  id uuid primary key default gen_random_uuid(),
  submission_id uuid not null references public.spill_submissions(id) on delete cascade,
  filename text not null,
  mime_type text not null,
  bytes integer not null check (bytes > 0 and bytes <= 2097152),
  storage_path text not null,
  created_at timestamptz not null default now()
);

create table if not exists public.spill_status_history (
  id uuid primary key default gen_random_uuid(),
  submission_id uuid not null references public.spill_submissions(id) on delete cascade,
  status text not null,
  changed_by text not null,
  note text,
  changed_at timestamptz not null default now()
);

create table if not exists public.spill_admin_notes (
  id uuid primary key default gen_random_uuid(),
  submission_id uuid not null references public.spill_submissions(id) on delete cascade,
  author_id uuid references auth.users(id),
  author_email text not null,
  body text not null,
  created_at timestamptz not null default now()
);

create table if not exists public.spill_responses (
  id uuid primary key default gen_random_uuid(),
  submission_id uuid not null references public.spill_submissions(id) on delete cascade,
  author_id uuid references auth.users(id),
  author_label text not null default 'SPYLL Team',
  body text not null,
  created_at timestamptz not null default now()
);

create table if not exists public.spill_changelog (
  id text primary key,
  title text not null,
  summary text not null,
  category text not null,
  related_submission_ids uuid[] not null default '{}',
  approved boolean not null default false,
  published_by uuid references auth.users(id),
  published_at timestamptz not null default now()
);

alter table public.spill_submissions enable row level security;
alter table public.spill_attachments enable row level security;
alter table public.spill_status_history enable row level security;
alter table public.spill_admin_notes enable row level security;
alter table public.spill_responses enable row level security;
alter table public.spill_changelog enable row level security;

-- Submissions, attachments, notes, history & responses are strictly admin-only via RLS.
-- Public student writes & anonymous token-verified reads run through rate-limited /api/spill/* serverless endpoints.
create policy "studio_admins_manage_spills" on public.spill_submissions
  for all using (public.is_studio_admin()) with check (public.is_studio_admin());

create policy "studio_admins_manage_spill_attachments" on public.spill_attachments
  for all using (public.is_studio_admin()) with check (public.is_studio_admin());

create policy "studio_admins_manage_spill_history" on public.spill_status_history
  for all using (public.is_studio_admin()) with check (public.is_studio_admin());

create policy "studio_admins_manage_spill_notes" on public.spill_admin_notes
  for all using (public.is_studio_admin()) with check (public.is_studio_admin());

create policy "studio_admins_manage_spill_responses" on public.spill_responses
  for all using (public.is_studio_admin()) with check (public.is_studio_admin());

create policy "public_read_approved_changelog" on public.spill_changelog
  for select using (approved = true);
create policy "studio_admins_manage_changelog" on public.spill_changelog
  for all using (public.is_studio_admin()) with check (public.is_studio_admin());

-- ============================================================================
-- Durable Cross-Invocation API Rate Limiting (Vercel Serverless + Supabase)
-- RLS enabled with no public policies -> only callable via service role / RPC.
-- ============================================================================
create table if not exists public.api_rate_limits (
  bucket_key text primary key,
  request_count integer not null default 1,
  window_reset_at timestamptz not null
);

alter table public.api_rate_limits enable row level security;

create or replace function public.check_api_rate_limit(
  p_key text,
  p_max integer default 30,
  p_window_seconds integer default 60
)
returns table (allowed boolean, retry_after_sec integer)
language plpgsql
security definer
as $$
declare
  v_now timestamptz := now();
  v_reset timestamptz := v_now + make_interval(secs => p_window_seconds);
  v_count integer;
  v_existing_reset timestamptz;
begin
  insert into public.api_rate_limits (bucket_key, request_count, window_reset_at)
  values (p_key, 1, v_reset)
  on conflict (bucket_key) do update
    set request_count = case
          when public.api_rate_limits.window_reset_at <= v_now then 1
          else public.api_rate_limits.request_count + 1
        end,
        window_reset_at = case
          when public.api_rate_limits.window_reset_at <= v_now then v_reset
          else public.api_rate_limits.window_reset_at
        end
  returning request_count, window_reset_at into v_count, v_existing_reset;

  if v_count > p_max then
    return query select false, greatest(1, ceil(extract(epoch from (v_existing_reset - v_now)))::integer);
  else
    return query select true, 0;
  end if;
end;
$$;
