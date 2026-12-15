# How spyll. was built

[Back to the project](../README.md) · [Product tour](PRODUCT_TOUR.md) · [Quality evidence](V2_QUALITY_EVIDENCE.md)

## Architecture in one view

```mermaid
flowchart TD
    A["Course sources and supplementary practice"] --> B["Structured academic packs"]
    B --> C["Schema validation + versioned manifest"]
    C --> D["Static content distribution"]
    D --> E["Pack manager / integrity check"]
    E --> F["IndexedDB: packs and local progress"]
    F --> G["Deterministic learning engines"]
    G --> H["React / TypeScript study workspace"]
    H --> F
    I["Service worker"] --> H
    I --> D
    J["Optional Studio and Supabase publishing"] -. future live provisioning .-> C
    K["Optional external video providers"] -. user opt-in .-> H
```

The core architecture separates academic content from interface code and student progress. The student app does not depend on a paid hosted LLM or live cloud database for core downloaded study workflows.

## 1. Academic data is a first-class system

The [manifest](../public/content/manifest.json) is the catalogue. It points to versioned packs containing topics, canonical questions, flashcards, exam templates, formulas, knowledge entries and provenance. The [schema](../src/schema/contentPack.ts) and [validation script](../scripts/validate-packs.mjs) enforce structural requirements and referential integrity.

Current v1.2.0 packs include 824 questions, of which 186 are supplementary MCQs, and 509 flashcards across 166 topics. Generated practice is distinguished from institutional source questions. A content update is versioned rather than silently replacing the meaning of an old exam attempt.

Read [content schema](CONTENT_SCHEMA.md), [coverage report](CONTENT_COVERAGE_REPORT.md), and [pack compiler](../scripts/compile-packs.py).

## 2. Offline storage and consistency

[packManager.ts](../src/lib/packManager.ts) downloads and validates subject packs, compares SHA-256 hashes where the browser's crypto implementation is available, and stages updates while the subject has an active exam. Published ASK retrieval requires a matching digest. [db.ts](../src/lib/db.ts) defines the IndexedDB storage model for packs, progress, attempts, settings and backups. [Service worker](../public/sw.js) and [precache injection](../scripts/inject-sw-precache.mjs) handle the application shell and offline assets.

**Trade-off:** browser storage avoids a mandatory cloud backend, but local data can be evicted by browsers or operating systems. Students should use backup export; offline capability requires installed content and does not include external video streaming.

## 3. Learning engines are separable from UI

| Engine | Core mechanism | Source |
| --- | --- | --- |
| EXAM | Seeded shuffle, normalized question stems, template-aware paper generation, separate objective/descriptive scores | [examEngine.ts](../src/engines/examEngine.ts) |
| LOOP | Extract mistakes, prioritize weak items, prefer alternates, two confident passes for mastery | [loopEngine.ts](../src/engines/loopEngine.ts) |
| RECALL | SM-2 style scheduled flashcard review and confidence ratings | [recallEngine.ts](../src/engines/recallEngine.ts) |
| CLUTCH | Time budgets, priorities, prerequisites and realistic preparation scope | [clutchEngine.ts](../src/engines/clutchEngine.ts) |
| ASK | Normalized queries, scoped retrieval, grounded answers and multiple formats | [askEngine.ts](../src/engines/askEngine.ts) |
| LENS | Topic feature indexing, similarity, coverage and contextual conversation | [lensModel.ts](../src/engines/lensModel.ts) · [lensConversation.ts](../src/engines/lensConversation.ts) |
| Study Spaces | Editable plans, timer integration and saved reading state | [studySpaces.ts](../src/engines/studySpaces.ts) |

These mechanisms are designed to make behavior inspectable rather than promising a mysterious AI score. The optional [local model pilot](LENS_LOCAL_MODEL.md) is not a publicly hosted model service.

## 4. Design engineering

The interface uses React, TypeScript, semantic CSS, original mascot assets and a shared visual language across desktop/mobile. The goal is progressive disclosure: a simple first action, deeper controls when requested.

The [V2 guide engine](../src/engines/guideV2.ts) maps steps to contexts. [GuideV2.tsx](../src/components/GuideV2.tsx) measures the live viewport and target geometry; spotlight and connector placement, motion preferences, focus, dismissal and replay are handled in the actual application. The landscape regression test asserts the first guide card does not overlap its highlighted action.

The [welcome and walkthrough test](../tests/e2e/v2-release-welcome.spec.ts) exercises five viewport sizes, replay, keyboard dismissal and reduced motion. See the [real screenshot gallery](showcase/README.md).

## 5. Privacy, reliability and performance

- Video embeds load only after a deliberate click; direct links include safe external-link attributes. [Consent regression](../tests/e2e/signature-experience.spec.ts).
- Student backups, pack version pinning and recovery aim to preserve progress.
- [Security check](../scripts/check-security.mjs) scans built assets for forbidden server-only tokens and private-source artifacts, and validates configured headers.
- [Bundle budget](../scripts/check-budget.mjs) enforces an initial compressed JavaScript budget below 150 KB.
- [Lighthouse script](../scripts/quality-lighthouse.mjs) enforces a 90+ threshold per tested quality category.

No test suite proves universal safety or performance. See [quality evidence](V2_QUALITY_EVIDENCE.md).

## 6. Release engineering and what is intentionally deferred

[PR #36](https://github.com/SPYLEAN/spyll/pull/36) integrates the V2 academic, study-workspace, performance, security and guide changes. The final verified candidate is c89ed86; its application tree matched merge commit 7e2aacb. Documentation updates after that do not represent new application functionality.

The Vercel build runs content validation, tests, production build and security checks. V2 welcome is controlled by the build-time flag `VITE_V2_WELCOME=true`. Supabase publishing/feedback provisioning and a public independent AI deployment are not prerequisites for core study and remain deferred.

[Deployment guide](DEPLOYMENT_GUIDE.md) · [Release notes](V2_RELEASE_NOTES.md).

## 7. Explore the repository by responsibility

| Location | Responsibility |
| --- | --- |
| [src/pages](../src/pages) | Route-level product workflows |
| [src/components](../src/components) | Shared UI, guide, visual lessons, companion and focus tools |
| [src/engines](../src/engines) | Deterministic learning and planning logic |
| [src/lib](../src/lib) | Persistence, pack handling, resource mapping and utilities |
| [src/schema](../src/schema) | Academic and feedback data contracts |
| [public/content](../public/content) | Versioned syllabus manifests and packs |
| [public/assets](../public/assets) | Actual spyll. brand assets |
| [tests](../tests) | Unit and browser verification |
| [scripts](../scripts) | Pack validation, performance, audio and security tooling |

The deepest way to understand spyll. is to trace a topic from its manifest entry to its pack, then through an engine into the student interface.
