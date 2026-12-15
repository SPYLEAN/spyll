# spyll.

**Your syllabus. Decoded.**

An education-first, offline-capable exam preparation workspace, built by [SPYLEAN](https://spylean.vercel.app/) for students who need a clearer way to study.

[Explore spyll.](https://spyll-sooty.vercel.app/) · [V2 release notes](docs/V2_RELEASE_NOTES.md) · [Verified V2 CI](https://github.com/SPYLEAN/spyll/actions/runs/49581853719)

> **V2 launch target: 15 December 2026, 10:30 PM IST.** Source is merged and tested. Full production activation is subject to Vercel deployment availability.

## Why spyll. exists

Exam preparation shouldn't require juggling dozens of PDFs, videos, notes and question banks. spyll. brings them into a focused study workflow: understand a topic, practise it, identify mistakes, revisit weak areas, and prepare within the time you actually have.

## The December 2026 release

Current academic scope: **JAIN (Deemed-to-be University), B.Tech Computer Science and Engineering, Batch 2024, Year 3, Semester 5**, including the Back End Programming and NoSQL elective streams. Other cohorts and institutions are not yet supported.

| Subject | Modules | Topics | Practice questions* | Flashcards | MCQs* |
| --- | ---: | ---: | ---: | ---: | ---: |
| Research Methodology | 5 | 56 | 277 | 202 | 61 |
| Business Communication and Story Telling | 5 | 37 | 161 | 100 | 42 |
| Back End Programming | 5 | 37 | 193 | 98 | 42 |
| Data Modelling with NoSQL Databases | 5 | 36 | 193 | 109 | 41 |
| **Total** | **20** | **166** | **824** | **509** | **186** |

*MCQs are included in the 824 question total. Supplementary practice MCQs are not official university exam questions. Counts come from the [versioned content manifest](public/content/manifest.json), pack v1.2.0.*

## Study your way

| Experience | What it does |
| --- | --- |
| **Decode** | Layered topic notes, definitions, formulas, illustrated explanations, quick revision and headers-only review. |
| **Exam** | Seeded mock papers, objective grading, descriptive self-assessment, autosave and recovery. |
| **Loop** | Mistake-focused revision and alternate questions, with retention checks. |
| **Clutch** | Time-budgeted study plans based on topic priority and prerequisites. |
| **Recall** | Spaced-repetition flashcards and offline progress. |
| **Score** | Local study analytics without fabricated readiness guarantees. |
| **Lens** | Contextual syllabus-grounded help and optional interactive feature guides. |
| **Watch** | Curated resources mapped to all 166 topics, with explicit consent before embedding and external alternatives. |
| **Study Spaces** | Personal study organisation, reading checkpoints, focus timer and music. |
| **Study modes** | Light, Dark, Reading and Stress Mode, designed for different study contexts. |

## Engineering

- React 19, TypeScript, Vite, IndexedDB and service worker caching.
- Versioned academic packs with SHA-256 checks, schema validation and explicit source/practice distinctions.
- Offline-capable core study workflows after required content is downloaded.
- Syllabus-grounded deterministic retrieval; no paid hosted LLM required for core study workflows. Optional local-model experimentation is separate.
- Optional Supabase-backed Studio and feedback infrastructure; live cloud configuration is deferred. Local sandbox remains available.
- Responsive browser verification with Chromium and WebKit, reduced-motion support and keyboard interactions.

## Quality evidence

The final V2 candidate [c89ed86](https://github.com/SPYLEAN/spyll/commit/c89ed869451b7e0d2caa531c5ad38cf89cac90e9) passed [CI run 49581853719](https://github.com/SPYLEAN/spyll/actions/runs/49581853719), with:

- 123 unit tests across 29 files.
- 60 core browser tests and 10 release-welcome tests per engine (Chromium and WebKit).
- Lighthouse 90+ quality gates with welcome enabled and disabled.
- Dependency and built-client security audits with zero detected vulnerabilities/secret leaks in those checks.
- All 166 topic resource mappings validated; real external playback is not certified due to provider restrictions. See the [advisory playback policy](docs/V2_EXTERNAL_VIDEO_RELEASE_POLICY.md).

These are automated results, not a guarantee of exam performance, security or compatibility on every physical device.

## Run locally

Node.js 22 is the CI baseline. Python 3 is required for audio preparation and pack compilation.

```bash
npm ci
npm run dev
```

Open http://localhost:5173.

To enable the V2 welcome and walkthrough, create a local environment file with:

```env
VITE_V2_WELCOME=true
```

Restart Vite after changing this build-time flag.

```bash
npm run validate:packs
npm test
npm run build
npm run check:security
npx playwright install chromium webkit
npm run test:e2e
```

## Documentation

- [V2 release notes and limitations](docs/V2_RELEASE_NOTES.md)
- [Architecture](docs/ARCHITECTURE.md)
- [Content schema](docs/CONTENT_SCHEMA.md)
- [Content coverage report](docs/CONTENT_COVERAGE_REPORT.md)
- [External video release policy](docs/V2_EXTERNAL_VIDEO_RELEASE_POLICY.md)
- [Implementation checklist](CHECKLIST.md)
- [Project engineering guide](AGENTS.md)

## Feedback and future scope

Try the study experience, share feedback through the in-app feedback channel or GitHub Issues, and tell us what would make exam preparation easier. Please do not post private student records, credentials or copyrighted course materials in public issues.

Current cohort only; expansion to additional years, semesters and institutions is a future goal. No affiliation or endorsement by JAIN University is implied. This is a supplementary student project, not an official exam service.

Academic materials and third-party resources remain subject to their respective rights and permissions. Public repository access does not itself grant an open-source license or permission to redistribute institutional materials.

**Built by [SPYLEAN](https://spylean.vercel.app/).**
