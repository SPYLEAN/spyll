# SPYLL — Production Deployment, Operations & Recovery Guide (V1.0)

> **Scope**: JAIN (Deemed-to-be University), Bengaluru — B.Tech CSE / CSETWO Semester V (Batch 2024), December 2026 Regular Examinations.  
> **Architecture**: Static Offline-First React PWA (Vercel) + Supabase Auth / PostgreSQL / Storage (Admin Studio & SPILL backend) + Zero Runtime AI APIs.

---

## 0. Academic Distribution Permission Gate (Read Before Public Launch)

Do **not** deploy publicly accessible URLs containing institutional question banks, past papers, or course notes until appropriate distribution permission and cohort-access policy are confirmed by the founder (**SPYLEAN**).

- Original raw files (`rm/`, `spyll_Semester_5_Study_System.html`, timetable PDF, brand ZIPs) remain excluded from Git via `.gitignore` and are never copied into `public/` or `dist/`.
- If restricting access strictly to classmates, enable Vercel Deployment Protection (Password / Vercel Authentication) or an equivalent cohort access gate before sharing the link. An unlisted URL alone is not access control.

---

## 1. Local Development Setup

**Prerequisites**: Node.js `20+` (verified on `v24.19.0`), npm `10+`, Git.

```bash
# 1. Install dependencies
npm install

# 2. Validate compiled subject packs & manifest SHA-256 hashes
npm run validate:packs

# 3. Start Vite development server (http://localhost:5173)
npm run dev
```

Without `.env.local`, the Student OS runs 100% locally against `/content/manifest.json`, Studio operates in clearly labeled **Local Sandbox Mode**, and `/api/spill/submit` returns HTTP `503` (saving drafts locally as undelivered — never faking remote submission).

---

## 2. Environment Variables (`.env.local` & Vercel Project Settings)

Copy `.env.example` to `.env.local` for local testing, and add the exact variables in **Vercel → Project Settings → Environment Variables** (Production & Preview):

| Variable | Scope | Secret? | Purpose |
|---|---|---|---|
| `VITE_SUPABASE_URL` | Client + Server | Public | Supabase project URL (`https://<ref>.supabase.co`) |
| `VITE_SUPABASE_ANON_KEY` | Client | Public (RLS-protected) | Supabase anon/public key for Studio Auth sign-in only |
| `VITE_MANIFEST_URL` | Client (optional) | Public | Override live manifest URL (e.g. `https://<ref>.supabase.co/storage/v1/object/public/spyll-published-packs/manifest.json`) so published Studio updates are discovered without Vercel redeployment |
| `SUPABASE_URL` | Server (`/api/*`) | Server-only | Supabase project URL for Serverless Functions |
| `SUPABASE_SERVICE_ROLE_KEY` | Server (`/api/*`) | **STRICT SECRET** | Service role key used ONLY inside Vercel `/api/*` functions. **NEVER prefix with `VITE_` or expose to the browser.** |
| `STUDIO_ADMIN_EMAILS` | Server (`/api/*`) | Server-only | Comma-separated allowlist of authorized Studio admin emails (e.g. `founder@spyll.edu`) |
| `STUDIO_PUBLIC_BUCKET` | Server (`/api/*`) | Server-only | Public Storage bucket for immutable packs & `manifest.json` (default: `spyll-published-packs`) |
| `STUDIO_PRIVATE_BUCKET` | Server (`/api/*`) | Server-only | Private Storage bucket for raw source docs & SPILL student attachments (default: `spyll-private-sources`) |

---

## 3. Supabase Setup (Free-Tier Friendly)

1. **Create Project**: Create a free-tier Supabase project (region: **South Asia / Mumbai `ap-south-1`** recommended for Bengaluru latency).
2. **Apply Database Schema & RLS**:
   - Open **Supabase Dashboard → SQL Editor → New Query**.
   - Paste the complete contents of [`supabase/schema.sql`](../supabase/schema.sql) and click **Run**.
   - Verify all tables are created with Row-Level Security (`RLS`) enabled:
     - Studio tables: `studio_admins`, `campaigns`, `subjects`, `subject_pack_versions`, `source_documents`, `announcements`, `studio_audit_log`.
     - SPILL tables: `spill_submissions`, `spill_attachments`, `spill_status_history`, `spill_admin_notes`, `spill_responses`, `spill_changelog`.
     - Durable rate limiting: `api_rate_limits` + RPC `public.check_api_rate_limit(p_key, p_max, p_window_seconds)`.
3. **Create Storage Buckets**:
   - **Public bucket**: `spyll-published-packs` → toggle **Public bucket = ON** (read-only public access for immutable JSON subject packs & `manifest.json`; writes restricted to service role via `/api/studio/publish` and `/api/studio/rollback`).
   - **Private bucket**: `spyll-private-sources` → toggle **Public bucket = OFF** (stores private raw source PDFs and SPILL student attachments; never publicly readable).
4. **Seed Initial Storage Manifest & Packs** (for zero-redeploy live updates):
   - Upload `public/content/manifest.json` to `spyll-published-packs/manifest.json` (with each subject `url` pointing to its Supabase public object path) and upload the 4 initial packs under `packs/<subjectId>/1.0.0/pack.json`.
   - Set `VITE_MANIFEST_URL=https://<ref>.supabase.co/storage/v1/object/public/spyll-published-packs/manifest.json` in Vercel.
5. **Free-Tier Inactivity Hygiene**:
   - Student traffic reads immutable static JSON from CDN/Storage, never waking PostgreSQL.
   - Note that Supabase Free Tier pauses inactive databases after 7 days with zero DB traffic; open Studio or run a lightweight admin health check before exam week begins.

---

## 4. Administrator Account Creation

1. In **Supabase Dashboard → Authentication → Users**, click **Add User** (or disable public sign-ups under **Authentication → Providers → Email** so strangers cannot register).
2. Create the founder/admin account with a strong password and copy the generated user `UUID`.
3. Insert the admin into `public.studio_admins`:
   ```sql
   insert into public.studio_admins (user_id, email, role)
   values ('<AUTH_USER_UUID>', 'founder@spyll.edu', 'owner')
   on conflict (user_id) do nothing;
   ```
4. Also add the email to `STUDIO_ADMIN_EMAILS` in Vercel Environment Variables.
5. Verify unauthorized protection:
   - Calling `GET /api/studio/session` without a Bearer token must return **HTTP `401`**.
   - Calling `GET /api/studio/session` with a non-admin Supabase user JWT must return **HTTP `403`**.

---

## 5. Vercel Configuration & Preview Deployment

[`vercel.json`](../vercel.json) is preconfigured with:
- SPA fallback rewrite (`/(.*)` → `/index.html`, excluding `/api/*`, `/assets/*`, `/content/*`, `/sw.js`, `/manifest.webmanifest`).
- Immutable caching for `/assets/*` and `/content/packs/*` (`max-age=31536000, immutable`).
- Short revalidation (`max-age=60, must-revalidate`) for `/content/manifest.json` and `no-cache` for `/sw.js`.
- Security headers (`X-Content-Type-Options: nosniff`, `X-Frame-Options: DENY`, `Referrer-Policy: strict-origin-when-cross-origin`).

**Deploy Steps**:
1. Push branch to GitHub (`git push -u origin release/v1-hardening` or merge to `main`).
2. Import repository in Vercel → Framework Preset: **Vite**, Build Command: `npm run build`, Output Directory: `dist`.
3. Configure all environment variables from Section 2.
4. Deploy to a **Preview URL** first and verify:
   - Service Worker registers at scope `/` over HTTPS.
   - `/dashboard`, `/subject/rm-22hss203`, `/ask`, `/studio` load cleanly on hard refresh (SPA rewrites working).
   - Downloading a subject pack and switching device to Airplane Mode keeps reading, ASK, mock exams, flashcards, and progress fully functional.
   - Submitting a test SPILL returns `HTTP 201` with `SPL-2026-XXXXXX` reference, appears in `/studio` → **SPILL Inbox & Insights**, and shows human replies in student status lookup.

---

## 6. Academic Content Importing & Zero-Redeploy Publishing

**Workflow**: `College materials → External preparation/review → Validated JSON (spyll.pack.v1) → Studio Import → Review → Publish`

1. Sign in at `/studio` with your authorized Supabase Admin credentials.
2. Open **Import JSON** to upload a `spyll.pack.v1` file, or select an existing subject to edit modules, topics, questions, model answers, flashcards, or **Academic Knowledge (ASK)** entries.
3. Click **Validate Schema** to confirm zero structural errors and verify sanitized text.
4. Increment `packVersion` (e.g., `1.0.0` → `1.0.1`), add a `changeNote`, and click **Publish New Version**.
5. `/api/studio/publish` verifies your admin JWT, sanitizes the pack, uploads `packs/<subjectId>/<version>/pack.json` immutably (`x-upsert: false`), updates PostgreSQL `subject_pack_versions` & `subjects.active_version`, atomically synchronizes `manifest.json` in Storage, and writes `studio_audit_log`.
6. **Student Discovery**: Students automatically discover the updated pack version on next manifest check — **no Vercel frontend redeployment required**. Active in-progress examinations stay pinned to their starting pack version and defer activation until submission.

---

## 7. Rollback, Backup & Recovery

- **Instant Content Rollback**: In `/studio` → **Versions & Rollback**, select any previous verified immutable version and click **Roll Back**. `/api/studio/rollback` verifies the target version exists in `subject_pack_versions`, updates `subjects.active_version`, synchronizes `manifest.json`, and logs the rollback in `studio_audit_log`.
- **Administrator Export**: Use **Export Subject Pack JSON** in Studio to archive local snapshots before major edits.
- **Student Device Backup**: Students can export their entire local IndexedDB state (exam attempts, mistake vault, SM-2 flashcard schedules, studied topics, notes, ASK bookmarks, preferences) as a single JSON file in **Settings & Backup** and restore it on another device or after clearing browser data.
- **Database Recovery**: Enable Supabase scheduled backups (or run periodic `pg_dump` exports of `studio_admins`, `subjects`, `subject_pack_versions`, `spill_submissions`, `spill_responses`, and `spill_changelog`).
