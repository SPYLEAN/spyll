# spyll. V2 release notes

**Target:** 15 December 2026, 10:30 PM IST (subject to hosting deployment availability).

**Code:** PR [#36](https://github.com/SPYLEAN/spyll/pull/36), merged into master at [7e2aacb](https://github.com/SPYLEAN/spyll/commit/7e2aacb6841dec1f0adff0cee79b893287160c6a). Verified release candidate: [c89ed86](https://github.com/SPYLEAN/spyll/commit/c89ed869451b7e0d2caa531c5ad38cf89cac90e9).

## What's new

- Education-first learning paths with topic-level explanations and practice.
- Illustrated coverage across all 166 syllabus topics.
- Updated Research Methodology formula explanations and post-exam self-review.
- Enhanced study spaces, reading checkpoints and adaptive revision.
- Contextual LENS feature annotations, replayable welcome, reduced-motion support.
- Mobile and desktop improvements, offline caching and progress safety.
- Curated video mappings with privacy-enhanced opt-in embeds, direct publisher links and alternatives.
- Supplementary practice MCQs in versioned packs, distinct from official questions.

## Academic snapshot

Four subjects, 20 modules, 166 topics, 824 questions (including 186 supplementary MCQs), 509 flashcards. Source: current `public/content/manifest.json`.

## Verification

[Final CI run](https://github.com/SPYLEAN/spyll/actions/runs/49581853719): 123 unit tests, 60 core E2E and 10 welcome E2E tests per browser engine, dependency and application security checks, and Lighthouse quality gates passed.

Playback is an advisory dependency: actual external playback is not certified. The audit records restrictions and unverified entries without representing them as passes. Physical-device and manual post-launch verification remain recommended.

## Deployment

The production build requires `VITE_V2_WELCOME=true` to activate the V2 welcome and contextual walkthrough. Existing production code and domain remain available during deployment. Full V2 activation is pending a quota-permitted production build; launch timing is a target, not a guarantee.

## Not part of this release

Live Supabase provisioning, public hosted independent-model deployment and broader university/cohort coverage. Core studying works without a paid hosted LLM; optional external services are not required for the core workflow.

This project is supplementary and independently built, not an official university product. Practice scores and content do not guarantee exam outcomes.
