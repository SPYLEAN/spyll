<div align="center">

<img src="public/assets/logos/spyll-wordmark-cobalt.svg" alt="spyll." width="180">

# Your syllabus. Less serious.

**An entire study workflow, not another folder of notes.**

<img src="public/assets/mascots/spyll-campus-v2.svg" alt="spyll. campus character" width="70"> <img src="public/assets/mascots/spyll-practise-v2.svg" alt="spyll. practice character" width="70"> <img src="public/assets/mascots/spyll-ask-v2.svg" alt="spyll. learning character" width="70">

[**Explore the app**](https://spyll-sooty.vercel.app/) · [Product tour](docs/PRODUCT_TOUR.md) · [How it's built](docs/ENGINEERING_DEEP_DIVE.md) · [V2 release notes](docs/V2_RELEASE_NOTES.md)

**4 subjects · 166 topics · 824 questions · 509 flashcards**

[![V2 verified candidate](https://img.shields.io/badge/V2-CI%20verified-165DFF?style=flat-square)](https://github.com/SPYLEAN/spyll/actions/runs/49581853719) ![React](https://img.shields.io/badge/React-19-165DFF?style=flat-square) ![TypeScript](https://img.shields.io/badge/TypeScript-strict-165DFF?style=flat-square) ![Offline capable](https://img.shields.io/badge/Offline-capable-FF4F9A?style=flat-square)

</div>

<!-- SHOWCASE_HERO -->
![Actual spyll. V2 study desk and LENS annotations](docs/showcase/guide-1440x900.png)

[Explore desktop, mobile, tablet and landscape screenshots](docs/showcase/README.md)
<!-- /SHOWCASE_HERO -->

> V2 source is merged and CI-verified. The full welcome and walkthrough experience requires a production build with its activation flag enabled. [Release status and caveats](docs/V2_RELEASE_NOTES.md).

## Start exploring

| I want to... | Start here |
| --- | --- |
| See what a student experiences | [Product walkthrough and screenshots](docs/PRODUCT_TOUR.md) |
| Understand the technical decisions | [Engineering deep dive](docs/ENGINEERING_DEEP_DIVE.md) |
| Inspect academic coverage and question provenance | [Academic content pipeline](docs/CONTENT_SCHEMA.md) · [Source audit](docs/CONTENT_COVERAGE_REPORT.md) |
| Check what actually passed | [Quality evidence](docs/V2_QUALITY_EVIDENCE.md) |
| Run the application myself | [Local setup](#run-locally) |
| See what is new or not yet supported | [Release notes](docs/V2_RELEASE_NOTES.md) |

## The idea

Students rarely struggle because there is no material. They struggle to decide what to read, what to remember, and what to do with the time remaining.

spyll. brings the syllabus, explanations, practice, revision and study planning into one workspace. The same academic topic can be learned from zero, reviewed as headers, practised in a mock exam and returned to through a mistake loop.

![The spyll. study journey: learn, practise, diagnose, revise, repeat](docs/showcase/learning-loop.svg)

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

## Inside the product

| Experience | What makes it useful |
| --- | --- |
| **Decode** | Structured notes, illustrations, definitions, formulas, headers-only and quick revision. |
| **Exam** | Deterministic papers, objective scoring, separated descriptive self-review, recovery and autosave. |
| **Loop** | Revisits wrong, skipped, partial and low-confidence answers; alternate questions reinforce concepts. |
| **Clutch** | Time-budgeted plans that prioritise weak concepts and prerequisites. |
| **Recall** | Spaced-repetition flashcards with Again, Hard, Good and Easy ratings. |
| **Lens** | Syllabus-grounded retrieval, contextual help and replayable feature annotations. |
| **Study Spaces** | Personal workspaces, reading checkpoints, focus timer and music. |
| **Focus Room** | Nine lo-fi tracks, movable radio, master and independent music/rain/wind volumes, sound presets and replayable guidance. |
| **Watch** | Resources mapped to 166 topics; opt-in embeds, direct links and alternatives. |
| **Study modes** | Light, Dark, Reading and Stress Mode. |

[Explore the feature-by-feature guide](docs/PRODUCT_TOUR.md) · [Focus Room and display modes](docs/FOCUS_ROOM_GUIDE.md).

## Built deliberately

React 19 + TypeScript + Vite. IndexedDB stores local academic packs and progress. A service worker provides offline-capable study workflows after content download. Deterministic learning engines operate over versioned content; paid hosted AI is not required for core study. Supabase-backed publishing and feedback infrastructure are optional and live provisioning is deferred.

[Read the architecture and trade-offs](docs/ENGINEERING_DEEP_DIVE.md).

## Evidence, not just feature claims

| Verified candidate | Result |
| --- | --- |
| Unit tests | 123 passed across 29 files |
| Chromium | 60 core + 10 welcome tests passed |
| WebKit | 60 core + 10 welcome tests passed |
| Lighthouse | 90+ gates, welcome enabled and disabled |
| Dependency and built-client audits | Zero detected vulnerabilities / secret leaks in those checks |

[Final CI run](https://github.com/SPYLEAN/spyll/actions/runs/49581853719) · [What the checks prove and don't prove](docs/V2_QUALITY_EVIDENCE.md). Third-party playback is advisory, not certified. Physical-device validation remains a separate task.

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

## Further reading

[Architecture](docs/ARCHITECTURE.md) · [Content schema](docs/CONTENT_SCHEMA.md) · [Study with me](docs/STUDY_WITH_ME.md) · [LENS local-model pilot](docs/LENS_LOCAL_MODEL.md) · [Post-exam review](docs/POST_EXAM_REVIEW.md) · [Project engineering guide](AGENTS.md)

## Built with students in mind

Current coverage is limited to JAIN B.Tech CSE, Batch 2024, Semester 5, and the named electives. Other cohorts and institutions are future scope, not a live feature. spyll. is an independent supplementary project, not an official university product or guarantee of exam outcomes.

Feedback and constructive criticism are welcome through [GitHub Issues](https://github.com/SPYLEAN/spyll/issues) or the in-app feedback channel. Please don't publish private student records, credentials or copyrighted course material. Public repository access does not itself grant an open-source license or redistribution rights.

<div align="center">

**Built by [SPYLEAN](https://spylean.vercel.app/). Built for students.**

[Open spyll.](https://spyll-sooty.vercel.app/) · [Product tour](docs/PRODUCT_TOUR.md) · [Engineering](docs/ENGINEERING_DEEP_DIVE.md)

</div>
