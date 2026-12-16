# The spyll. product tour

[Back to the project](../README.md) · [Screenshot gallery](showcase/README.md) · [Engineering deep dive](ENGINEERING_DEEP_DIVE.md)

**One syllabus. Multiple ways to learn.**

These descriptions refer to the verified V2 candidate, not conceptual mockups. The [gallery](showcase/README.md) documents genuine screenshots from CI run 49581853719, with the welcome flag enabled, using a fresh browser profile. Screens showing sample progress are not user adoption metrics.

## 01 / Arrive at your study desk

A timetable-aware dashboard prioritises the next exam, while Learn, Revise, Practise and Ask lead into different learning activities. Headers, mock exams and Study Spaces are reachable without searching through multiple pages.

Start with [DashboardPage](../src/pages/DashboardPage.tsx) and [AppShell](../src/components/AppShell.tsx).

## 02 / Learn a concept at your own depth

A topic has meaning, context, explanation, examples, definitions, recall headers, linked questions and source references. Switch from the full explanation to quick revision when time is tight. Illustrated lessons and numerical review tools supplement the text.

Explore [ModuleReaderPage](../src/pages/ModuleReaderPage.tsx), [VisualLesson](../src/components/VisualLesson.tsx), [ReviewFormula](../src/components/ReviewFormula.tsx) and [HeadersPage](../src/pages/HeadersPage.tsx).

## 03 / Practise and assess

Choose mock examinations or supplementary MCQs. An objective answer can be graded automatically; a descriptive response is assessed through a separate rubric-based self-review. A timed closed-book session is protected from answer-assistance interruptions.

Explore [MockLibraryPage](../src/pages/MockLibraryPage.tsx), [ExamConfigPage](../src/pages/ExamConfigPage.tsx), [ExamAttemptPage](../src/pages/ExamAttemptPage.tsx), [ExamResultsPage](../src/pages/ExamResultsPage.tsx), and [McqPracticePage](../src/pages/McqPracticePage.tsx).

## 04 / Make mistakes useful

The mistake vault records weak answers. LOOP prioritises unresolved mistakes, prefers alternate practice when available, and requires two confident passes to graduate a mistake. Flashcards support scheduled recall; CLUTCH allocates a realistic time budget to priorities and prerequisites.

Explore [AdaptiveLoopPage](../src/pages/AdaptiveLoopPage.tsx), [MistakeVaultPage](../src/pages/MistakeVaultPage.tsx), [FlashcardsPage](../src/pages/FlashcardsPage.tsx), and [ClutchPlannerPage](../src/pages/ClutchPlannerPage.tsx).

## 05 / Ask LENS, stay within the syllabus

LENS and ASK use structured academic material rather than unrestricted hosted text generation. The companion supports syllabus-grounded questions and contextual follow-ups. The separate V2 walkthrough highlights actual controls and offers skip, replay, pause and opt-out interactions.

Explore [LensCompanion](../src/components/LensCompanion.tsx), [AskWorkspace](../src/components/AskWorkspace.tsx), [GuideV2](../src/components/GuideV2.tsx), and the [welcome design](V2_RELEASE_WELCOME.md).

## 06 / Focus without losing your place

Study Spaces preserve individual plans and reading checkpoints. Study With Me offers a focus timer and music controls; Reading and Stress Mode simplify the interface. Offline downloads allow installed academic content to remain useful without a connection.

The Focus Room has a dedicated LENS walkthrough covering the nine-track radio, individual music/rain/wind controls, sound presets, timer and movable overlay. Display modes are introduced in the dashboard tour and mobile menu. [Focus Room and display modes](FOCUS_ROOM_GUIDE.md).

Explore [StudySpacesPage](../src/pages/StudySpacesPage.tsx), [StudyWithMe](../src/components/StudyWithMe.tsx), [ModeSwitcher](../src/components/ModeSwitcher.tsx), and [OfflineDownloadsPage](../src/pages/OfflineDownloadsPage.tsx).

## 07 / Go beyond the notes

Curated resources are mapped to every topic. Video embeds are opt-in; direct publisher links and alternative searches are available. External playback may depend on provider restrictions and network access.

Explore [TopicWatch](../src/components/TopicWatch.tsx), [studyVideos](../src/lib/studyVideos.ts) and the [playback policy](V2_EXTERNAL_VIDEO_RELEASE_POLICY.md).

## What comes next?

Broader academic coverage, cloud provisioning and further physical-device testing are future work. The product is designed to evolve by listening to students rather than claiming universal exam readiness.

[Explore the full architecture](ENGINEERING_DEEP_DIVE.md).
