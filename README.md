# spyll. — Your syllabus. Decoded.

> **Tomorrow's exam. Today's comeback.**  
> **Build once. Publish every exam season.**  
> Founded by **SPYLEAN**

An offline-first, lightweight, zero-runtime-AI academic preparation platform built for **JAIN (Deemed-to-be University)** B.Tech Computer Science and Engineering (Batch 2024, Third Year, Fifth Semester, CSE / CSETWO) for the **December 2026 Regular End-Semester Examinations**.

---

## December 2026 Release Scope (Asia/Kolkata)

| Date (IST) | Time | Code | Subject | Stream | Pack Status |
|---|---|---|---|---|---|
| 15 Dec 2026 | 09:00 – 12:00 | `22HSS203` | Research Methodology *(Immediate Priority)* | Core (All CSE) | 5 mods, 56 topics, 216 Qs, 202 flashcards, 22 formulas, 8 calculators |
| 17 Dec 2026 | 09:00 – 12:00 | `22HSS101` | Business Communication & Story Telling | Core (All CSE) | 5 mods, 37 topics, 119 Qs, 100 flashcards |
| 18 Dec 2026 | 09:00 – 12:00 | `23CSEDE11` | Back End Programming | Elective A | 5 mods, 37 topics, 151 Qs, 98 flashcards |
| 18 Dec 2026 | 09:00 – 12:00 | `23CSEDE21` | Data Modelling with NoSQL Databases | Elective B | 5 mods, 36 topics, 152 Qs, 109 flashcards, Quorum calculator |

Earlier December 2026 papers (`26SWGAI04`, `23CSE506`, `23CSE503`, `23CSE530`, `24CSE505`) are preserved in the Completed Timetable Archive and never displayed as upcoming priorities.

---

## Core Learning Engines & Four Modes

- **DECODE**: Layered module & topic notes (`Learn from Zero`, `Full Exam Prep`, `Quick Revision`, `Headers Only`, `Definitions & Formulas`, `Important Questions`), personal on-device notes, and interactive RM/DMND numerical calculators.
- **EXAM**: Seeded deterministic paper generation, zero unnecessary duplication, explicit bank-shortfall reporting, IndexedDB autosave & crash/reload recovery, objective MCQ auto-grading, and transparent descriptive rubric self-assessment (kept strictly separate from auto-graded scores).
- **LOOP**: Adaptive mistake-revision engine capturing wrong, skipped, partial, and low-confidence answers; links concepts to explanations, prefers unseen alternate questions on the same weak topic, requires 2 consecutive confident passes before graduation, and tracks retention checks.
- **CLUTCH**: Deterministic time-budgeted preparation planner (`15 min`, `30 min`, `1 hr`, `2 hr`, `3 hr`, `6 hr`, `1 day`, or custom) with prerequisite ordering, mistake priority, breaks/sleep on long schedules, skip-and-recalculate, and honest scope limits.
- **RECALL**: Offline SM-2 spaced-repetition flashcards with keyboard shortcuts (`Space`, `1`–`4`).
- **SCORE**: Real local analytics with zero fabricated readiness scores or pass guarantees.
- **Four One-Click Persistent Modes**: `Light`, `Dark`, `Reading Mode` (warm paper, serif typography, adjustable font size & spacing, collapsible sidebar), and `Stress Mode` (calm single-priority action, optional countdown, reduced motion, zero anxiety triggers). Switching modes never resets exams or progress.
- **ASK ("Ask anything from your syllabus.")**: Instant, deterministic, offline-first academic retrieval & multi-format answer presentation engine (`/ask` + contextual `"Ask about this topic"` drawer). Supports 8 answer formats (`Instant`, `Short`, `Simple`, `Detailed`, `Exam Ready`, `Headers Only`, `Step by Step`, `Compare`), Study Modes vs Display Modes precedence, curated syllabus acronyms & typo tolerance, contextual follow-ups, one-tap flashcard creation, grounded source reference panels, automatic closed-book timed exam lock, and seamless `"Spill this question."` handoff to SPILL.
- **SPILL ("Just spill it.")**: Zero-AI direct student-to-team communication, feedback, doubt, and problem-discovery system. Accessible via a branded `"Spill."` launcher (hidden during active timed exams), featuring 12 deterministically routed categories, pre-submission local library suggestions, transparent context snapshots, optional attachments, anonymous status tracking, offline draft persistence & duplicate-safe retries, Studio triage/insights, and the anonymized `"You spilled. We built."` changelog (`/updates`).
- **spyll. studio (`/studio`)**: Code-split administrator CMS supporting Supabase Auth + PostgreSQL + immutable versioned publishing, rollback, SPILL Inbox & Insights, plus an honest Local Authoring Sandbox when remote env vars are not configured.

---

## Local Development & Verification

### Prerequisites
- Node.js 20+ (verified on Node v24.19.0)
- Python 3.10+ (only if recompiling packs from original source exports)

### Setup & Run
```bash
npm install
npm run dev
```
Open `http://localhost:5173`.

### Compile & Validate Subject Packs (from untouched source files)
```bash
npm run compile:packs
npm run validate:packs
```

### Typecheck, Unit Tests, Production Build & Budget Check
```bash
npm run typecheck
npm run test
npm run build
```

### End-to-End Browser Tests (against Production Build)
```bash
npx playwright install chromium
npm run test:e2e
```

---

## Deployment (Vercel + Optional Live Studio on Supabase)

1. Copy `.env.example` to `.env.local` if connecting live **spyll. studio**. (The student app works 100% locally and offline without any environment variables.)
2. Run `supabase/schema.sql` in your Supabase SQL Editor and create Storage buckets (`spyll-published-packs`, `spyll-private-sources`).
3. Configure Vercel project environment variables:
   - Client-safe: `VITE_SUPABASE_URL`, `VITE_SUPABASE_ANON_KEY`, `VITE_CONTENT_MANIFEST_URL`
   - Server-only (NEVER prefix with `VITE_`): `SUPABASE_URL`, `SUPABASE_SERVICE_ROLE_KEY`, `STUDIO_ADMIN_EMAILS`
4. `vercel.json` configures SPA rewrites, Service Worker `no-cache` headers, manifest `stale-while-revalidate`, and `immutable` 1-year caching for `/content/packs/*`.
5. **Publication Notice**: Verify academic copyright/distribution authorization and cohort access permissions before publishing publicly on the open web.

---

## Documentation
- [AGENTS.md](./AGENTS.md) — Master Build Directive & Architecture Contract
- [CHECKLIST.md](./CHECKLIST.md) — Persistent Implementation Checklist
- [docs/CONTENT_COVERAGE_REPORT.md](./docs/CONTENT_COVERAGE_REPORT.md) — Complete Source Audit, Deduplication & Errata Report
- [docs/ARCHITECTURE.md](./docs/ARCHITECTURE.md) — System Architecture, Offline-First Design & Studio Publishing Flow
- [docs/CONTENT_SCHEMA.md](./docs/CONTENT_SCHEMA.md) — `spyll.pack.v1` & `spyll.manifest.v1` Schema & Import Guide
- [docs/SPILL_ROADMAP.md](./docs/SPILL_ROADMAP.md) — SPILL Architecture & Future Student Solutions Ecosystem Roadmap

---

## Known Limitations
- All 716 source questions across the four December 2026 subjects are descriptive, numerical, code, or case-study questions (0 supplied university MCQs). SPYLL intentionally does not fabricate fake MCQs; the Exam Engine and Studio fully support MCQs whenever authored or imported.
- Official 2023–2025 End-Semester PDFs for BCST, BP, and DMND contained scanned images without extractable text; their 100-mark full-syllabus papers are explicitly labelled as Practice Examinations while 50-mark IA papers use the verified 2026 IA distribution.
- Browser IndexedDB storage can be evicted by OS/browser storage pressure (especially Safari ITP after prolonged inactivity); students should use **Settings → Export Backup JSON** periodically.
- Automated Playwright tests verify Chromium desktop & mobile viewports; manual verification on physical iPhone Safari and Android Chrome is recommended before final cohort rollout.
