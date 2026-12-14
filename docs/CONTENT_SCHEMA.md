# SPYLL Academic Content Schema (`spyll.pack.v1` & `spyll.manifest.v1`)

## 1. Content Manifest (`public/content/manifest.json`)
- `schemaVersion`: `"spyll.manifest.v1"`
- `manifestVersion`: monotonic release string (e.g., `"2026.12.14.1"`)
- `cohort`: `{ university, programme, admissionBatch, academicYear, semester, cohort, campaign, timezone }`
- `announcements[]`: `{ id, title, body, severity, publishedAt }`
- `subjects[]`: lightweight catalog entries with `id`, `code`, `shortCode`, `name`, `stream` (`core | elective-bp | elective-dmnd`), `examStartIso`, `examEndIso`, `packVersion`, `url`, `bytes`, `sha256`, `counts`
- `completedArchive[]`: previously completed exams retained for timetable history only

## 2. Subject Pack (`public/content/packs/<subjectId>/<version>/pack.json`)
- `schemaVersion`: `"spyll.pack.v1"` (legacy `"spyll.pack.v0"` auto-migrates via `migrateSubjectPack`)
- `packVersion`: SemVer string (immutable once published)
- `subject`: `{ id, code, shortCode, name, stream, examStartIso, examEndIso, durationMinutes, verificationStatus, contentNotice, sourceWarnings[], hasCalculators }`
- `examTemplates[]`: `{ id, name, totalMarks, durationMinutes, officialPattern, evidenceNote, sections[] }`
- `modules[]`: 5 modules, each containing ordered `topics[]`:
  - `id`, `moduleId`, `moduleNumber`, `order`, `title`, `priority`, `estimatedMinutes`, `prerequisites[]`, `meaning`, `whyItMatters`, `detailedExplanation`, `simpleExplanation`, `example`, `headers[]`, `definitions[]`, `answerStructure`, `quickSummary`, `questionIds[]`, `verificationStatus`, `sourceRefs[]`
- `questions[]`: deduplicated canonical bank:
  - `id`, `aliases[]`, `moduleId`, `moduleNumber`, `topicId`, `marks`, `type` (`mcq | descriptive | numerical | code | case_study`), `question`, `modelAnswer`, `conciseAnswer`, `alternateAnswers[]`, `headers[]`, `rubric[]`, `options?`, `correctOptionIndex?`, `numeric`, `difficulty`, `priority`, `origin` (`past_paper | ia_paper | question_bank | senior_bank | generated_practice`), `sourceLabel`, `provenance`, `frequency`, `caution`, `verificationStatus`
- `flashcards[]`: `{ id, moduleId, moduleNumber, topicId, kind, front, back, hint, sourceQuestionId? }`
- `formulas[]`, `frameworks[]`, `glossary[]`
- `knowledgeEntries[]` *(optional ASK structured entries)*: `{ id, canonicalQuestion, alternatePhrasings[], keywords[], synonyms[], acronyms[], subjectId, moduleId, moduleNumber, topicId, instantAnswer?, shortAnswer?, simpleExplanation?, detailedExplanation?, examReadyAnswer?, headers[], markSpecificAnswers?, workedExamples[], comparison?, stepByStep[], relatedConceptIds[], relatedQuestionIds[], sourceRefs[], verificationStatus, contentVersion }`

## 3. Importing New Academic Content (Zero Code Changes)
1. Prepare structured JSON matching `spyll.pack.v1` (or edit an existing exported draft).
2. Validate via CLI (`npm run validate:packs`) or directly in **spyll. studio → JSON Pack Importer** or **Offline Downloads → Import Local Subject Pack**.
3. Validation enforces unique IDs, valid ISO dates, referential integrity (`moduleId`, `topicId`), valid MCQ keys, and strips unsafe HTML/script tags automatically.
4. Publish in Studio to emit the next immutable version and update the manifest pointer — students discover the update automatically via **Check for Updates**.
