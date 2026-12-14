# SPYLL — Persistent Build Log & Implementation Checklist

## Phase 0: Workspace Audit & Content Architecture
- [x] Recursively audit workspace files, ZIP kits, timetable PDF, Semester 5 HTML export, RM folder, and branding boards
- [x] Verify official Dec 2026 JAIN University B.Tech V Sem CSE/CSETWO timetable (`22HSS203`, `22HSS101`, `23CSEDE11`, `23CSEDE21`)
- [x] Create `AGENTS.md`, `.gitignore`, and persistent `CHECKLIST.md`
- [x] Write versioned Subject Pack schema (`spyll.pack.v1`) & compiler (`scripts/compile-packs.py`)
- [x] Compile verified packs for RM (`22HSS203`), BCST (`22HSS101`), BP (`23CSEDE11`), DMND (`23CSEDE21`) with deduplication & provenance tracking
- [x] Generate human-readable (`docs/CONTENT_COVERAGE_REPORT.md`) & machine-readable (`public/content/coverage-report.json`) coverage reports

## Phase A: Immediate Exam-Ready Release (RM Priority + Core App)
- [x] Scaffold Vite + React + Strict TypeScript project
- [x] Copy selected optimized SVG/PNG brand assets from `SPYLL_Web_Asset_Kit` to `public/assets/` & inline 27 kit icons
- [x] Implement semantic 4-mode theme system (`light`, `dark`, `reading`, `stress`) with reduced-motion & persistence
- [x] Implement IndexedDB storage engine, atomic pack downloader, update deferral, local search, and backup export/import
- [x] Implement dynamic `Asia/Kolkata` timetable & cohort/elective stream manager
- [x] Build all 16 student screens (Landing, Dashboard, Library, Subject Overview, Decode Reader + Calculators, Question Bank, Mock Config, Exam Attempt, Results & Rubric Self-Assessment, Mistake Vault, Adaptive Loop, Recall Flashcards, Clutch Planner, Score Analytics, Offline Downloads, Settings & Backup)
- [x] Build custom Service Worker (`public/sw.js`) & PWA manifest (`public/manifest.webmanifest`)

## Phase B: Complete December 2026 Campaign
- [x] Integrate RM (`22HSS203`), BCST (`22HSS101`), BP (`23CSEDE11`), and DMND (`23CSEDE21`) verified packs
- [x] Verify elective stream filtering hides unselected elective from upcoming priorities while keeping switcher effortless
- [x] Verify completed Dec 4–12 exams stay archived and out of upcoming priorities

## Phase C: Live Content Management (`spyll. studio`)
- [x] Build lazy-loaded `/studio` route (`5.2 KB` gzipped separate chunk, zero student startup impact)
- [x] Implement Campaign/Timetable editor, Subject/Question/Model-Answer editor, JSON Import + Validator + Preview, Coverage Validator, Versioning, Publish, Rollback, Export
- [x] Add Supabase PostgreSQL schema + RLS policies (`supabase/schema.sql`)
- [x] Add Vercel Serverless API endpoints (`api/studio/*.ts`, `api/_lib/auth.ts`) with real JWT + admin authorization, sanitization, rate limiting & upload size caps
- [x] Add `vercel.json` with SPA rewrites, SW headers, and immutable pack cache headers

## Phase D: Testing, Hardening & Documentation
- [x] Write and pass Vitest unit tests (schema, deduplication, exam selection/duplication/marks, objective & descriptive scoring, loop, clutch, flashcards, IST dates, calculators, migrations, deferred updates, rollback, backup, server auth/rate-limiting, SPILL routing/validation/offline-queue/insights)
- [x] Verify production build & real bundle budgets (initial JS gzip < 150 KB; initial shell gzip < 500 KB)
- [x] Pass Playwright E2E tests against production build across viewports (320px–1440px), 4 modes, autosave/recovery, offline cold reload, Studio publish/rollback, and SPILL workflows
- [x] Complete `README.md`, `docs/ARCHITECTURE.md`, `docs/CONTENT_SCHEMA.md`, `docs/SPILL_ROADMAP.md`, `.env.example`
- [x] Initialize Git repository and commit verified milestones cleanly (excluding private sources/ZIPs/PDFs)

## Phase E: SPILL Feature & Student Solutions Ecosystem Extension
- [x] Branded global `"Spill."` launcher (custom vector icon, lazy-loaded panel, hidden during active timed exams, 4-mode & mobile safe-area support)
- [x] Responsive desktop side panel & mobile bottom sheet with 12 categories, pre-submission local resource suggestions, transparent context preview, attachments, anonymous option & privacy notice
- [x] Honest offline draft persistence, duplicate-safe retry queue, and unconfigured-backend handling (never simulates delivery)
- [x] Serverless endpoints (`/api/spill/submit`, `/api/spill/status`, `/api/studio/spills`) & Supabase SPILL schema + RLS policies
- [x] `spyll. studio` SPILL Inbox, queue triage, conversion workflow, duplicate grouping, real SPILL Insights & `"You spilled. We built."` changelog publisher (`/updates`)

## Phase F: ASK — Intelligent Academic Answer Engine
- [x] Extend shared `spyll.pack.v1` schema with optional `knowledgeEntries` (`AcademicKnowledgeEntry`) & distinct `StudyMode` + `askPreferredFormat` settings
- [x] Build deterministic local retrieval & 8-format presentation engine (`src/engines/askEngine.ts`) with curated academic aliases, bounded typo tolerance, ambiguity detection, contextual follow-ups & `< 100 ms` local latency
- [x] Build dedicated `/ask` workspace (`AskPage.tsx` + `AskWorkspace.tsx`) and contextual `AskDrawer.tsx` integrated into Module Reader, Subject Overview, Question Bank, Dashboard & Global Search
- [x] Enforce closed-book timed mock exam lock on ASK while allowing untimed learning practice
- [x] Wire `"Spill this question."` and `"Report an incorrect answer"` ASK → SPILL handoff + `"Turn into a flashcard"` offline persistence
- [x] Add `Academic Knowledge (ASK)` authoring tab in `spyll. studio` (`KnowledgeStudioTab.tsx`)
- [x] Pass Vitest unit tests (`tests/unit/ask.test.ts`) & Playwright E2E tests verifying retrieval, formats, follow-ups, offline search, ASK→SPILL & exam lock
