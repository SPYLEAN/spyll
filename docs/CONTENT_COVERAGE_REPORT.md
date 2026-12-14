# SPYLL Content Coverage & Source Audit Report

- **Generated**: `2026-12-14T15:30:00+05:30`
- **Schema Version**: `spyll.pack.v1` | **Pack Version**: `1.0.0`
- **Cohort**: JAIN (Deemed-to-be University), Bengaluru — B.Tech Computer Science and Engineering (CSE / CSETWO, Batch 2024, Fifth Semester)
- **Authoritative Timetable**: `V & VII SEMESTER B.Tech -EXAM-DECEMBER 2026 (Regular).pdf` (Time: 9:00 AM – 12:00 PM `Asia/Kolkata`)

## 1. Upcoming Examination Coverage Summary

| Code | Subject | Exam Date (IST) | Stream | Modules | Topics | Raw Qs | Canonical Qs | Merged Dups | Past/IA Qs | Practice Qs | Flashcards | Status |
|---|---|---|---|---:|---:|---:|---:|---:|---:|---:|---:|---|
| `22HSS203` | Research Methodology | 2026-12-15 09:00 | Core (All CSE / CSETWO) | 5 | 56 | 285 | 216 | 69 | 105 | 10 | 202 | `verified_with_notes` |
| `22HSS101` | Business Communication and Story Telling | 2026-12-17 09:00 | Core (All CSE / CSETWO) | 5 | 37 | 121 | 119 | 2 | 39 | 56 | 100 | `verified_partial_practice` |
| `23CSEDE11` | Back End Programming | 2026-12-18 09:00 | Elective Stream A (23CSEDE11) | 5 | 37 | 157 | 151 | 6 | 26 | 56 | 98 | `verified_partial_practice` |
| `23CSEDE21` | Data Modelling with NoSQL Databases | 2026-12-18 09:00 | Elective Stream B (23CSEDE21) | 5 | 36 | 153 | 152 | 1 | 26 | 54 | 109 | `verified_with_caution` |

## 2. Deduplication & Conflicting Answers Audit

- **Total Raw Questions Inspected**: 716
- **Total Canonical Questions Published**: 638
- **Exact-Duplicate Groups Merged**: 78 (all secondary IDs preserved in `aliases[]`)
- **Differing Answer Variants Preserved**: 78 (longer detailed model answer stored in `modelAnswer`, concise alternate stored in `conciseAnswer` — no academic text discarded)

## 3. Provenance, Warnings & Gaps Requiring Academic Review

### Research Methodology (`22HSS203` — Dec 15, 2026)
- **Strengths**: Highest-evidence pack with Dec 2024, Sept 2024, Dec 2025 End-Sem provenance, 2025 IA1, 2026 IA2 Open Book Test, 56 module notes, 22 formulas, 6 answer frameworks, 10 statistical terms, and 47 numerical questions.
- **Merged Duplicates**: 69 exact duplicate questions between the base 100-question set (`RM-M*`) and the 185-question Consolidated Bank (`RM-C-*`) were merged cleanly while preserving both detailed & concise answers plus exact past-paper provenance.
- **IA2 Source Errata Flagged**: 6 verified errata from `rm/Research_Methodology_Revision_Notes.pdf` Page 6 are embedded directly in the pack (`sourceWarnings`).
- **Excluded from Public Bundle**: 185 raw base64 scan pages (`rmImages`, ~20.5 MB) and raw PDF dumps (`docs`) are intentionally kept out of `public/` for performance and copyright hygiene.

### Business Communication & Story Telling (`22HSS101` — Dec 17, 2026)
- **Provenance Split**: 26 all-module bank, 13 past-paper samples, 26 from 2026 IA papers (`spyll. answer outline`), and 56 `spyll. generated practice` (clearly tagged `generated_practice`, never labeled as past university questions).
- **Gap**: Scanned 2025 End-Sem PDF lacked OCR text; 50-mark IA pattern is verified while 100-mark full-syllabus exams are labelled Practice Examinations.

### Back End Programming (`23CSEDE11` — Dec 18, 2026 Elective A)
- **Provenance Split**: 75 from 2026 module question banks, 26 from 2026 IA papers (`spyll. answer outline`), and 56 `spyll. generated practice` (6 duplicates merged).
- **Gap**: Scanned 2023–2025 End-Sem PDFs lacked OCR text; 50-mark IA pattern is verified while 100-mark full-syllabus exams are labelled Practice Examinations.

### Data Modelling with NoSQL Databases (`23CSEDE21` — Dec 18, 2026 Elective B)
- **Provenance Split**: 72 from 2025 Senior Revision Bank (all tagged with explicit version-variance `caution`), 26 from 2026 IA papers, and 55 `spyll. generated practice` (1 duplicate merged).
- **Gap**: Scanned 2023–2025 End-Sem PDFs lacked OCR text; senior-bank questions require cross-checking against 2026 module notes where product versions differ.

### Objective (MCQ) Question Coverage
- All 716 source questions across the four Dec 2026 subjects are descriptive, numerical, code, or case-study questions (0 university MCQs supplied). SPYLL does **not** fabricate fake university MCQs. The Examination Engine fully supports both auto-graded MCQs and rubric-guided descriptive self-assessment so future packs or Studio imports with MCQs work out of the box.

### Completed Early Dec 2026 Archive (Not Upcoming Priorities)
- `26SWGAI04` (Dec 4), `23CSE506` (Dec 5), `23CSE503` (Dec 8), `23CSE530` (Dec 10), `24CSE505` (Dec 12): No verified study packs supplied; retained solely in the Completed Timetable Archive.


## 4. Operation Ship Deep Academic Content Audit (V1 Release Hardening)

- **Zero Empty Answers / Topics / Broken Links**: Verified across all 638 canonical questions and 166 topics across all 4 packs (`0` empty/short `< 40 char` model answers, `0` empty topic explanations, `0` broken `topicId` foreign keys).
- **RM Punctuation-Only Near-Duplicate Pairs (9 pairs preserved with stable IDs)**:
  - During the deep audit, 9 pairs in `rm-22hss203` were identified where the `RM-M*` question and `RM-C-*` consolidated bank question differ only in trailing punctuation (e.g., `RM-M2-B2` vs `RM-C-066`, `RM-M2-B3` vs `RM-C-067`, `RM-M3-C3` vs `RM-C-153`, `RM-M4-B5` vs `RM-C-089`, `RM-M4-C2` vs `RM-C-162`).
  - Rather than breaking stable V1 question IDs for students with existing IndexedDB progress, `src/engines/examEngine.ts` now applies `normalizeQuestionStem()` deduplication so no generated mock examination can ever pick both punctuation variants in the same paper (verified by unit test).
- **Unlinked Topics Requiring Optional Future Question Tagging (6 of 166 topics)**:
  - RM (`22HSS203`): `M1: Scientific method (C-114)`, `M3: Guttman and Thurstone (C-081)`, `M4: Observation and interviews (C-090, C-091)` (corresponding `RM-C-*` questions exist in the bank and remain retrievable via ASK and Question Bank search).
  - BCST (`22HSS101`): `M4: PESTLE for discussion`.
  - DMND (`23CSEDE21`): `M2: Sharding`, `M4: Read path`.
- **PDF Soft-Wrap Display Normalization**:
  - 90 source answers (72 DMND, 9 BP, 5 BCST, 4 RM) contained raw PDF soft-wrap leading spaces or mid-sentence hard line breaks. `src/lib/formatAnswer.ts` cleans prose-only wraps at display time while leaving code snippets, formulas, bullets, and tables completely verbatim — zero academic wording altered.
