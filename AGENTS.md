# AGENTS.md — SPYLL Master Build Directive & Architecture Contract

Founder & Product Director: **SPYLEAN**  
Brand: **spyll.**  
Tagline: **Your syllabus. Decoded.**  
Campaign Headline: **Tomorrow's exam. Today's comeback.**  
Philosophy: **Build once. Publish every exam season.**

## 1. Current Release Scope (December 2026 Regular Examinations)
- **Institution**: JAIN (Deemed-to-be University), Bengaluru
- **Programme**: B.Tech Computer Science and Engineering (CSE / CSETWO)
- **Admission Batch**: 2024 | Third Year | Fifth Semester
- **Elective Streams**:
  - `23CSEDE11` — Back End Programming
  - `23CSEDE21` — Data Modelling with NoSQL Databases
- **Timezone**: `Asia/Kolkata` (IST, UTC+05:30). All examination states are calculated dynamically from ISO timestamps — never hardcode words like "tomorrow".
- **Upcoming Schedule (9:00 AM – 12:00 PM IST)**:
  1. `2026-12-15`: `22HSS203` — Research Methodology *(Immediate Release Priority)*
  2. `2026-12-17`: `22HSS101` — Business Communication and Story Telling
  3. `2026-12-18`: `23CSEDE11` — Back End Programming **OR** `23CSEDE21` — Data Modelling with NoSQL Databases
- **Completed Early Dec 2026 Archive** (never shown as upcoming priorities):
  - `2026-12-04`: `26SWGAI04` AI in Leadership and Governance
  - `2026-12-05`: `23CSE506` Essentials of Machine Learning
  - `2026-12-08`: `23CSE503` Advanced Computer Networks
  - `2026-12-10`: `23CSE530` Software Testing
  - `2026-12-12`: `24CSE505` Essentials of Artificial Intelligence
- **Out of Scope for V1**: Pricing pages, subscriptions, commercial payments, social feeds, leaderboards, heavy onboarding, runtime AI APIs.

## 2. Source Preservation & Academic Integrity
- Original files (`rm/`, `spyll_Semester_5_Study_System.html`, timetable PDF, brand ZIPs, reference PNGs) are preserved untouched outside `public/` and excluded via `.gitignore`.
- Never fabricate university exam questions or mislabel generated practice questions as past papers.
- Keep `origin` provenance explicit (`past_paper`, `ia_paper`, `question_bank`, `senior_bank`, `generated_practice`).
- Label unverified exam patterns honestly as practice examinations.
- Preserve source errata and cautions (e.g., RM IA2 data inconsistencies, DMND 2025 senior-bank caveats).
- Never claim automatic keyword-based grading of descriptive answers; use transparent rubric self-assessment for descriptive items and keep objective auto-graded scores strictly separate.

## 3. Visual Identity & Four Persistent Modes
- Use supplied SVG wordmarks (`spyll.` with trailing period), mascots, micro-graphics, and `currentColor` icons from `SPYLL_Web_Asset_Kit`. Never redraw the wordmark in an approximate font. No decorative emojis in UI chrome.
- Brand tokens: Cobalt `#1460FF`, Pink `#FFA3E8`, Mint `#B8F6D3`, Ink `#0B0F2A`, Cloud `#F8FAFF`, Lavender `#E8E5FF`, Study Yellow `#FFEEB3`, Peach `#FFD6D6`, Info Blue `#D6E9FF`, Reading Paper `#FAF5EA`.
- Four one-click persistent modes via `data-mode` on `<html>`:
  - `light`: Bright cloud-white default with cobalt accents & pastel sticky cards.
  - `dark`: Deep ink `#0B0F2A` low-glare surfaces with accessible high-contrast text.
  - `reading`: Warm paper `#FAF5EA`, serif reading typography, adjustable font size, 1.8 line-height, collapsible navigation, minimal decoration.
  - `stress`: Calm, simplified high-priority focus, single clear next action, optional countdown toggle, reduced motion, supportive microcopy — never flashing or anxiety-inducing.
- Mode switches must **never** reset an active exam, reading scroll, notes, or local progress.

## 4. Technical Architecture & Budgets
- **Stack**: Vite + React + Strict TypeScript + structured CSS tokens + IndexedDB + custom Service Worker PWA + Vitest + Playwright.
- **No external runtime dependencies**: No CDN fonts, no runtime AI APIs, no mandatory analytics.
- **Performance Budgets**:
  - Initial compressed JS: `< 150 KB`
  - Initial transferred app shell: `< 500 KB` (excluding optional subject pack downloads)
  - Route-level code splitting; `/studio` must be fully lazy-loaded and excluded from student startup bundle.
- **Offline-First**:
  - Immutable versioned subject packs discovered via `/content/manifest.json`.
  - Atomic download with progress, schema validation before IndexedDB commit, interrupted download recovery, and active-exam update deferral.
  - Full JSON backup export & import.

## 5. Live Content Management (`spyll. studio`) & SPILL Ecosystem
- Target infra: Vercel hosting + Supabase PostgreSQL + Supabase Auth + Storage + Vercel Serverless Functions (`/api/*`).
- Real server-side JWT & admin authorization in `/api/*` and Supabase RLS policies (`supabase/schema.sql`).
- Never expose `SUPABASE_SERVICE_ROLE_KEY` in client code.
- Treat all imported HTML/JSON/text as untrusted; sanitize strictly and never execute imported HTML/scripts.
- When Supabase env vars are not configured locally, Studio operates transparently in clearly labeled Local Sandbox Mode without faking remote publication.
- **spyll. Student Feedback Box (Publicly branded `spyll.` — "What's on your mind?" / "Big ideas, small doubts and everything in between." — Real people. Real problems. Real solutions.)**:
  - Permanent direct student-to-team communication, feedback, doubt, and problem-discovery feature (NOT an AI chatbot; internal DB tables & `/api/spill/*` endpoints preserved).
  - Global branded lowercase `"spyll."` launcher using custom rounded vector speech-container icon; hidden during active timed examinations (`/exam/:id`) and inside `/studio`; lazy-loads `SpillPanel` to keep initial JS under budget.
  - 12 deterministic routed categories (`academic_support`, `content_verification`, `development_issues`, `product_roadmap`, `future_opportunities`, `general_feedback`) + transparent non-sensitive context attachment + optional attachments (2 MB max, allowlisted MIME types) + anonymous submission default + pre-submission local library suggestions (explicitly labeled non-human).
  - Offline-first draft & duplicate-safe queue: NEVER shows `"Spilled. We're listening."` until backend acknowledges receipt; when offline or unconfigured (HTTP 503), saves drafts locally and labels delivery honestly as undelivered.
  - Integrated into `spyll. studio` (`spyll. Inbox & Insights`, conversion workflows, duplicate grouping, internal notes, human responses, real demand analytics, and anonymized `"You spilled. We built."` changelog).
  - Architected for future student solutions ecosystem pillars: Projects, Hackathons, Technology, Careers, and Student Entrepreneurship (demand discovery only in V1; no fake incomplete services).
- **ASK ("Ask anything from your syllabus." — Your questions. Your answers. Your way.)**:
  - Deterministic, zero-AI, offline-first academic retrieval and multi-format answer presentation engine grounded strictly in published SPYLL packs (`< 100 ms` local retrieval target).
  - Supports 8 answer formats (`instant`, `short`, `simple`, `detailed`, `exam_ready`, `headers_only`, `step_by_step`, `compare`) with preference precedence (`Explicit format > Active Study/Display Mode > Saved Preference > "How would you like your answer?" prompt`).
  - Distinct Study Modes (`standard`, `focus`, `simple`, `exam_prep`) alongside Visual Display Modes (`light`, `dark`, `reading`, `stress`).
  - Curated academic aliases/acronyms + bounded typo tolerance + cross-subject ambiguity clarification + contextual follow-ups + full source reference panel + honest `"We haven't covered this question yet."` fallback with `"Spill this question."` prefill to SPILL.
  - Disabled automatically during active timed closed-book mock examinations; enabled during untimed learning practice.
  - Extended in `spyll. studio` (`Academic Knowledge (ASK)` tab) to author canonical multi-format entries and publish via versioned packs without redeployment.

## 6. Verification Checklist
- `npm run typecheck`
- `npm run test` (Vitest unit suite covering schema, deduplication, exam selection/duplication/marks, objective & descriptive grading, mistake loop, clutch scheduler, flashcard SM-2, timetable IST date calculations, migrations, rollback, sanitization, studio auth)
- `npm run build` (verify real compressed bundle sizes vs `<150 KB` JS and `<500 KB` transfer budgets)
- `npm run test:e2e` (Playwright against production `vite preview` across 320, 360, 375, 390, 430, 768, 1024, 1280, 1440px, all 4 modes, exam autosave/recovery, offline cold reload, backup export/import, Studio route)
