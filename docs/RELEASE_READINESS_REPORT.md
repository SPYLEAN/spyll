# SPYLL — Operation Ship V1 Release-Readiness Report

- **Release Candidate Branch**: `release/v1-hardening`
- **Target Campaign**: JAIN (Deemed-to-be University), Bengaluru — B.Tech CSE / CSETWO Semester V (Batch 2024), December 2026 Regular Examinations (`Asia/Kolkata`)
- **Immediate Exam Priority**: `2026-12-15` `22HSS203` Research Methodology (followed by `2026-12-17` `22HSS101` BCST, and `2026-12-18` `23CSEDE11` Back End Programming OR `23CSEDE21` Data Modelling with NoSQL Databases)
- **Zero Runtime AI Dependencies**: Confirmed (`0` LLM/external API calls at runtime)

---

## 1. Independent Verification Summary (Verified vs Sandbox vs External Blockers)

| Area | Status | Evidence / Distinction |
|---|---|---|
| **Academic Packs & Schema** | **Independently Verified** | All 4 packs (`638` canonical Qs, `509` flashcards, `166` topics, `20` modules) pass SHA-256 & `spyll.pack.v1` validation; `0` empty answers/topics/broken `topicId`s. 9 RM punctuation-variant near-duplicate pairs protected against co-selection via `normalizeQuestionStem()`. |
| **Student OS (16 Screens + 4 Modes)** | **Independently Verified** | `38` screenshots captured & inspected across Desktop (`1366×900`), Tablet (`768×1024`), Mobile (`390×844`), and Light/Dark/Reading/Stress modes. `0` horizontal overflow issues across 9 viewports (`320px`–`1440px`). |
| **ASK Retrieval Quality (100-Query Benchmark)** | **Independently Verified** | `89/92` (`96.7%`) answerable accuracy (RM `100%`, BP `100%`, DMND `100%`), `8/8` (`100%`) honest abstention with **`0` false positives**, `8/8` contextual follow-ups passed, warm latency **P50 = `4.32 ms` / P95 = `20.12 ms` / Max = `47.62 ms`** (`< 100 ms` target). |
| **Continuous Journey & Offline Cold Reload** | **Independently Verified** | Full Playwright E2E journey (stream → DECODE → ASK → format switch → flashcard → closed-book exam → results → Mistake Vault → LOOP → CLUTCH → Offline Cold Reload → continue offline) + corrupted JSON pack rejection passed (`9/9` E2E specs green). |
| **Production Performance & Lazy Loading** | **Independently Verified** | Build gzip: **Initial JS = `88.60 KB`** (`< 150 KB`), **Initial Shell = `94.66 KB`** (`< 500 KB`). Real Chromium CDP wire transfer on `/`: **Initial JS = `95.31 KB`**, **Initial Shell = `130.61 KB`**. Slow-3G mobile load = `1674 ms`. `StudioPage`, `SpillPanel`, and `AskWorkspace` confirmed NOT loaded on startup. |
| **Security & Client Secret Audit** | **Independently Verified** | `scripts/check-security.mjs` scanned all `39` built `dist/` files: `0` server-secret leaks, `0` private source artifacts in `public/`/`dist/`, security headers verified in `vercel.json`. All `/api/studio/*` handlers unit-tested for `401`/`503` rejection. |
| **Live Supabase Auth, RLS, Storage & SPILL Delivery** | **Local Sandbox / Unit-Verified Only (Blocked on External Credentials)** | Durable PostgreSQL rate-limiting RPC (`check_api_rate_limit`), atomic Storage `manifest.json` sync on publish/rollback, and `spill_responses`/`spill_admin_notes`/`spill_status_history` persistence are implemented and typechecked, but **cannot be live-tested without real Supabase & Vercel environment credentials**. Local environment returns honest HTTP `503` and operates Studio in clearly labeled Local Sandbox Mode. |
| **Physical Device Testing (iPhone Safari / Android Chrome)** | **Not Yet Verified (External Device Needed)** | Automated testing verified Chromium desktop & mobile emulation (`320px`–`1440px`, touch, offline SW cold reload). Real iOS Safari PWA standalone install & Android Chrome install should be spot-checked on the Vercel Preview HTTPS URL before broad classmate sharing. |
| **Public Academic Distribution Permission** | **Policy Gate (Founder Sign-Off Required)** | Do not expose institutional question banks publicly without founder confirmation and cohort access controls (e.g., Vercel Deployment Protection). |

---

## 2. Visual QA & UI Polish Completed (Before → After)

Inspected `38` rendered production screenshots across Desktop (`1366×900`), Tablet (`768×1024`), and Mobile (`390×844`) against the official `spyll.` Brand Asset Kit:

1. **Landing Navigation Wordmark Contrast**: Replaced low-contrast pink wordmark on light cloud surfaces with mode-aware `<Wordmark mode={settings.mode} />` (Cobalt on Light/Stress, Ink on Reading, Pink on Dark) matching the Brand Asset Kit.
2. **Hero Underline Placement**: Scoped the hand-drawn pink underline cleanly under `"comeback."` with proper aspect fill (`max-width: 280px; height: 14px`).
3. **Mobile Module Reader Above-the-Fold UX**: Defaulted the topic outline to collapsed below `1080px` (`window.innerWidth >= 1080`) with a crisp `"Show topics"` toggle, bringing topic content immediately above the fold on mobile, and changed the topic action row from `.row` to `.row-wrap` to eliminate button clipping on `390px` viewports.
4. **Desktop Sidebar Deduplication**: Removed the duplicate compact 4-mode grid from the desktop sidebar footer (keeping the crisp pill switcher in the desktop topbar and the compact switcher inside the mobile drawer) and replaced it with a clean `Offline Ready · X/4` pack status pill.
5. **SPILL Panel & Launcher Ergonomics**: Added desktop/mobile bottom clearance on `.app-main` (`92px` desktop / `+76px` mobile) so the floating `Spill.` pill never obscures bottom-right buttons; tightened SPILL category chips, single-row nowrap mobile tabs, and textarea height so the primary `"Spill it."` CTA is visible above the fold on desktop.
6. **Closed-Book Exam Topbar Clarity**: Replaced the topbar Search trigger with a `"Closed-book exam active — search & ASK paused"` indicator while a timed exam is running (and hid the mobile header search button).
7. **Academic Answer Prose Reflow**: Implemented `src/lib/formatAnswer.ts` (`formatReadableAnswerText`) to tidy PDF soft-wrap indents and mid-sentence prose line breaks across ASK, Module Reader, Question Bank, Exam Results, Mistake Vault, and Adaptive Loop while leaving code blocks, formulas, bullets, and tables verbatim.
8. **ASK Startup Lazy-Loading & Hydration Race Fix**: Lazy-loaded `AskWorkspace` inside `AskDrawer.tsx` (saving `14.86 KB` wire transfer on every initial page load!) and added automatic re-retrieval in `AskWorkspace.tsx` when offline packs finish hydrating from IndexedDB.

---

## 3. ASK 100-Query Independent Retrieval Evaluation Results

Suite: [`tests/unit/ask_eval.test.ts`](../tests/unit/ask_eval.test.ts) — `25` queries × `4` subjects (`100` total) spanning exact, rephrased, acronyms, misspellings, multi-concept, ambiguous, unsupported, follow-up, mark-specific, and missing answer variants:

| Metric | Measured Result | Target |
|---|---|---|
| **Overall Answerable Accuracy** | **89 / 92 (96.7%)** | `>= 92%` |
| — Research Methodology (`22HSS203`) | **25 / 25 (100.0%)** | — |
| — Back End Programming (`23CSEDE11`) | **25 / 25 (100.0%)** | — |
| — Data Modelling with NoSQL (`23CSEDE21`) | **25 / 25 (100.0%)** | — |
| — Business Comm & Storytelling (`22HSS101`) | **22 / 25 (88.0%)** *(3 misses: `BCST-06` interview phrasing, `BCST-08` "7Cs" not in supplied BCST notes, `BCST-16` business proposal vs report)* | — |
| **Unsupported Honest Abstention** | **8 / 8 (100.0%)** | `100%` |
| **False Positives on Unsupported Queries** | **0 / 8 (0.0%)** | `0` |
| **Contextual Follow-Ups Passed** | **8 / 8 (100.0%)** | `100%` |
| **Warm Retrieval Latency (P50 / P95 / Max)** | **4.32 ms / 20.12 ms / 47.62 ms** | `< 100 ms` |

---

## 4. Full Regression Test Results

- **Pack & Manifest Validation (`npm run validate:packs`)**: `4/4` packs + `manifest.json` SHA-256 & schema **PASSED**.
- **Strict TypeScript (`npm run typecheck`)**: **0 errors**.
- **Vitest Unit Suite (`npm run test`)**: **6/6 files, 32/32 tests PASSED**:
  - `tests/unit/schema_and_import.test.ts` (4/4)
  - `tests/unit/engines.test.ts` (8/8)
  - `tests/unit/spill.test.ts` (6/6)
  - `tests/unit/ask.test.ts` (5/5)
  - `tests/unit/ask_eval.test.ts` (1/1 — 100-query benchmark)
  - `tests/unit/persistence_and_security.test.ts` (8/8 — including `/api/studio/*` `401`/`503` handler tests, RM near-duplicate stem prevention, and answer prose reflow)
- **Playwright Production E2E (`npx playwright test --reporter=list`)**: **9/9 tests PASSED** against production `vite preview`:
  1. Landing zero horizontal overflow across all 9 viewports (`320`–`1440px`)
  2. Elective stream filtering (`23CSEDE11` vs `23CSEDE21`)
  3. Full RM study journey + 4-mode switching without exam reset
  4. Offline cold reload in airplane mode
  5. Studio Local Sandbox edit, publish `v1.0.1`, and rollback to `v1.0.0`
  6. SPILL launcher, mobile sheet, active-exam hiding, honest offline draft queue & Studio triage
  7. ASK preference prompt, multi-format switching, flashcard creation, ASK→SPILL handoff, contextual topic drawer & closed-book timed exam lock
  8. Operation Ship continuous end-to-end student journey + lazy-chunk startup verification + offline cold reload
  9. Corrupted JSON subject pack rejection safety

---

## 5. Production Performance Measurements

Measured against production `vite build` + `vite preview` via both `scripts/check-budget.mjs` and Chromium DevTools Protocol (CDP):

| Metric | Measured | Budget | Status |
|---|---|---|---|
| Entry JS bundle (`index` + `react-vendor`) | **88.60 KB gzip** (`283.7 KB` raw) | `< 150 KB` | **PASS** |
| Initial App Shell (`HTML` + `CSS` + entry `JS`) | **94.66 KB gzip** | `< 500 KB` | **PASS** |
| Real Browser CDP Wire Transfer — Initial JS on `/` | **95.31 KB** (incl. `LandingPage` + `StreamSelector` + `1.3 KB` `AskDrawer`) | `< 150 KB` | **PASS** |
| Real Browser CDP Wire Transfer — Initial Shell on `/` | **130.61 KB** (incl. SVG logos, mascot, micro-graphics, favicon, `manifest.json`) | `< 500 KB` | **PASS** |
| Lazy-loaded Chunks (`StudioPage` `10.6 KB`, `SpillPanel` `5.7 KB`, `AskWorkspace` `13.4 KB`) | **0 KB fetched on startup** | Lazy-loaded | **PASS** |
| `DOMContentLoaded` / `load` (Desktop local preview) | **534 ms / 536 ms** | `< 2500 ms` | **PASS** |
| Slow-3G Mobile Simulation (`750 Kbps`, `100 ms RTT`) | **1674 ms load** | `< 2500 ms` | **PASS** |
| Service Worker Precache | `30` student shell/route assets (excludes `/studio`) | Offline-first | **PASS** |

---

## 6. Security Verification Report

- **Bundle Secret Scan (`node scripts/check-security.mjs`)**: Scanned `39` production client files in `dist/` — **0 occurrences** of `SUPABASE_SERVICE_ROLE_KEY`, `STUDIO_ADMIN_EMAILS`, `STUDIO_PRIVATE_BUCKET`, `spyll-private-sources`, or `service_role`.
- **Source & Privacy Isolation**: `rm/`, `spyll_Semester_5_Study_System.html`, `SPYLL_Master_Build_Kit/`, `SPYLL_Web_Asset_Kit/`, timetable PDF, and design ZIPs are excluded via `.gitignore` and absent from `public/` and `dist/`.
- **Server-Side Authorization**: Verified `api/studio/session.ts`, `api/studio/publish.ts`, `api/studio/rollback.ts`, and `api/studio/spills.ts` reject missing/malformed Bearer tokens with `401`, non-admin authenticated tokens with `403`, and unconfigured environments with `503`.
- **Durable Rate Limiting**: `public.api_rate_limits` + `public.check_api_rate_limit()` SQL RPC implemented in `supabase/schema.sql` and wired into all `/api/*` handlers via `checkDurableRateLimit()` (with safe per-instance fallback locally).
- **Content & Attachment Safety**: Strict schema validation + HTML/script/iframe/event-handler sanitization on imported packs, SPILL messages, and ASK queries; 2 MB attachment cap with MIME allowlist stored exclusively in private Storage bucket; honeypot spam filter + idempotent `clientSubmissionId` deduplication; security headers (`X-Content-Type-Options`, `X-Frame-Options`, `Referrer-Policy`) configured in `vercel.json`.

---

## 7. Remaining Deployment Blockers & Required External Configuration Steps

Before flipping live for classmates, the founder must complete these external steps (detailed step-by-step in [`docs/DEPLOYMENT_GUIDE.md`](./DEPLOYMENT_GUIDE.md)):

1. **Academic Distribution Permission & Access Gate**: Confirm permission to share JAIN Sem V materials and decide whether to enable Vercel Deployment Protection (password/cohort access) on the preview/production URL.
2. **Supabase Project Provisioning**: Create the Supabase project (Mumbai `ap-south-1`), run [`supabase/schema.sql`](../supabase/schema.sql), create `spyll-published-packs` (public) and `spyll-private-sources` (private) buckets, and seed initial `manifest.json` + 4 packs in Storage.
3. **Administrator Account Creation**: Create the founder user in Supabase Auth, insert the UUID into `public.studio_admins`, and disable public self-signup.
4. **Vercel Environment Variables & Preview Verification**: Set `VITE_SUPABASE_URL`, `VITE_SUPABASE_ANON_KEY`, `VITE_MANIFEST_URL`, `SUPABASE_URL`, `SUPABASE_SERVICE_ROLE_KEY`, `STUDIO_ADMIN_EMAILS`, `STUDIO_PUBLIC_BUCKET`, and `STUDIO_PRIVATE_BUCKET` in Vercel, deploy a Preview URL, and run a 5-minute live smoke test (Studio sign-in → publish `v1.0.1` → verify student update without redeploy → rollback → SPILL submit & reply).
5. **Physical Mobile Device Spot-Check**: Open the HTTPS Vercel Preview URL on a real iPhone (Safari) and Android phone (Chrome) to verify Add-to-Home-Screen PWA installation and Airplane Mode reload.
