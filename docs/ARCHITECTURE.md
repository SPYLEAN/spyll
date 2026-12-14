# SPYLL System Architecture

## 1. Design Principles
- **Zero Runtime AI**: All explanations, rubrics, papers, mistake loops, and schedules are powered by structured versioned content packs and deterministic client-side algorithms.
- **Offline-First PWA**: Static app shell precached by `public/sw.js`; immutable subject packs downloaded atomically with SHA-256 verification and stored in IndexedDB (`spyll-academic-os`).
- **Low-Load Bundle**: React + Strict TypeScript + semantic CSS variables; zero external CDN fonts, zero heavy UI frameworks, route-level `React.lazy` splitting, and `/studio` isolated so student startup JS stays far below 150 KB gzipped.
- **Decoupled Content Publication**: Public students discover subjects from `/content/manifest.json` and download immutable `/content/packs/<subjectId>/<version>/pack.json` files. Ordinary academic updates never require a frontend redeployment or student DB queries.

## 2. High-Level Data Flow

```
College Materials → External Authoring (ChatGPT High) → Structured spyll.pack.v1 JSON
                                                              │
                                                              ▼
                                                  spyll. studio (/studio)
                                           [Supabase Auth + /api/studio/* JWT]
                                                              │
                                         Validate Schema + Sanitize + SHA-256
                                                              │
                                       ┌──────────────────────┴──────────────────────┐
                                       ▼                                             ▼
                          Supabase Storage (Immutable)                  Supabase PostgreSQL (RLS)
                      packs/<subjectId>/<version>/pack.json          campaigns, subjects, versions,
                                 + manifest.json                      private source refs, audit log
                                       │
                        (CDN / Static — Zero DB load)
                                       ▼
                        Student PWA (Browser + Service Worker)
                    Atomic Download → Schema Verify → IndexedDB
                                       │
             ┌────────────┬────────────┼────────────┬────────────┐
             ▼            ▼            ▼            ▼            ▼
          DECODE        EXAM         LOOP        CLUTCH       RECALL/SCORE
```

## 3. Storage & Active-Exam Version Pinning
- IndexedDB stores packs under `${subjectId}@${packVersion}` alongside an `activePackVersions` pointer.
- Every `ExamAttempt` records the exact `packVersion` active when the student began.
- If a newer version is downloaded while an exam is `in_progress`, activation is staged in `deferredPackUpdates` and applied automatically once the attempt completes.

## 4. Security Boundaries
- `api/studio/*` verifies Bearer tokens against Supabase Auth (`/auth/v1/user`) and checks administrator allowlist / `public.studio_admins` using server-only `SUPABASE_SERVICE_ROLE_KEY`.
- `api/spill/submit` enforces rate limiting, honeypot spam filtering, strict attachment MIME/size caps, idempotent `clientSubmissionId` deduplication, private bucket attachment storage, and returns HTTP 503 honestly when unconfigured.
- `api/spill/status` verifies anonymous reference codes + SHA-256 hashed status tokens and exposes only safe public status fields and human admin replies.
- `supabase/schema.sql` enforces Row-Level Security on all administrative and SPILL tables.
- All imported academic content and SPILL submissions pass through `sanitizeAcademicText` before entering storage or rendering; React renders text nodes safely without `dangerouslySetInnerHTML`.
- Original private PDFs, ZIP design archives, and raw exports remain excluded from `public/` and `.gitignore`.

## 5. SPILL Architecture (Zero-AI Direct Student Support)
- `SpillLauncher` sits in the root shell (~1 KB gzipped), hides automatically during active timed examinations (`/exam/:id`), and dynamically lazy-loads `SpillPanel` on first open.
- Offline drafts and retry queues live in IndexedDB (`spyll-academic-os` v2 stores: `spillQueue`, `spillHistory`, `spillStudioInbox`, `spillChangelog`).
- `SpillStudioTab` lives inside the lazy-loaded `/studio` chunk for unified triage, insights, conversion workflows, and publishing anonymized `"You spilled. We built."` updates.
