/**
 * SPYLL Shared Academic Content Schema (spyll.pack.v1 & spyll.manifest.v1)
 * Strict runtime validation, sanitization, and version migration.
 * Never executes arbitrary scripts or raw HTML from imported content.
 */

export type SubjectStream = 'core' | 'elective-bp' | 'elective-dmnd';
export type ElectiveChoice = 'elective-bp' | 'elective-dmnd' | 'both';
export type QuestionType = 'mcq' | 'descriptive' | 'numerical' | 'code' | 'case_study';
export type QuestionOrigin = 'past_paper' | 'ia_paper' | 'question_bank' | 'senior_bank' | 'generated_practice';
export type PriorityLevel = 'high' | 'medium' | 'low';
export type DifficultyLevel = 'easy' | 'medium' | 'hard';
export type FlashcardKind = 'definition' | 'formula' | 'concept' | 'short_answer' | 'qa';

export interface InstitutionMeta {
  university: string;
  programme: string;
  admissionBatch: string;
  academicYear: string;
  semester: string;
  cohort: string;
  campaign: string;
  timezone: string;
}

export interface RubricCriterion {
  criterion: string;
  maxMarks: number;
}

export interface ExamSectionRule {
  name: string;
  marksPerQuestion: number;
  count: number;
  perModuleSpread: boolean;
}

export interface ExamTemplate {
  id: string;
  name: string;
  description: string;
  totalMarks: number;
  durationMinutes: number;
  officialPattern: boolean;
  evidenceNote: string;
  sections: ExamSectionRule[];
}

export interface TopicItem {
  id: string;
  moduleId: string;
  moduleNumber: number;
  order: number;
  title: string;
  priority: PriorityLevel;
  estimatedMinutes: number;
  prerequisites: string[];
  meaning: string;
  whyItMatters: string;
  detailedExplanation: string;
  simpleExplanation: string;
  example: string;
  headers: string[];
  definitions: string[];
  answerStructure: string;
  quickSummary: string;
  questionIds: string[];
  verificationStatus: string;
  sourceRefs: string[];
}

export interface ModuleItem {
  id: string;
  number: number;
  title: string;
  summary: string;
  estimatedMinutes: number;
  topics: TopicItem[];
}

export interface AlternateAnswer {
  sourceId: string;
  text: string;
}

export interface QuestionItem {
  id: string;
  aliases: string[];
  moduleId: string;
  moduleNumber: number;
  topicId: string;
  marks: number;
  type: QuestionType;
  question: string;
  modelAnswer: string;
  conciseAnswer: string | null;
  alternateAnswers: AlternateAnswer[];
  headers: string[];
  rubric: RubricCriterion[];
  options?: string[];
  correctOptionIndex?: number;
  numeric: boolean;
  difficulty: DifficultyLevel;
  priority: PriorityLevel;
  origin: QuestionOrigin;
  sourceLabel: string;
  provenance: string | null;
  paperRef: string | null;
  frequency: number;
  caution: string | null;
  verificationStatus: string;
}

export interface FlashcardItem {
  id: string;
  moduleId: string;
  moduleNumber: number;
  topicId: string;
  kind: FlashcardKind;
  front: string;
  back: string;
  hint: string;
  sourceQuestionId?: string;
}

export interface FormulaItem {
  id: string;
  name: string;
  formula: string;
  note: string;
}

export interface FrameworkItem {
  id: string;
  title: string;
  steps: string;
}

export interface GlossaryItem {
  id: string;
  term: string;
  definition: string;
}

export interface ComparisonRow {
  aspect: string;
  left: string;
  right: string;
}

export interface AcademicKnowledgeEntry {
  id: string;
  canonicalQuestion: string;
  alternatePhrasings: string[];
  keywords: string[];
  synonyms: string[];
  acronyms: string[];
  subjectId: string;
  moduleId: string;
  moduleNumber: number;
  topicId: string;
  instantAnswer?: string;
  shortAnswer?: string;
  simpleExplanation?: string;
  detailedExplanation?: string;
  examReadyAnswer?: string;
  headers: string[];
  markSpecificAnswers?: Record<string, string>; // e.g. { "2": "...", "5": "...", "10": "..." }
  workedExamples: string[];
  comparison?: { leftLabel: string; rightLabel: string; rows: ComparisonRow[] };
  stepByStep: string[];
  relatedConceptIds: string[];
  relatedQuestionIds: string[];
  sourceRefs: string[];
  verificationStatus: 'verified' | 'reviewed_supplementary' | 'generated_practice' | 'unverified_draft';
  contentVersion: string;
}

export interface SubjectMeta {
  id: string;
  code: string;
  shortCode: string;
  name: string;
  stream: SubjectStream;
  streamLabel: string;
  examDate: string;
  examStartIso: string;
  examEndIso: string;
  durationMinutes: number;
  credits: number;
  accentToken: 'cobalt' | 'pink' | 'mint' | 'lavender';
  tagline: string;
  verificationStatus: string;
  contentNotice: string;
  sourceWarnings: string[];
  hasCalculators: boolean;
}

export interface SubjectPack {
  schemaVersion: 'spyll.pack.v1';
  packVersion: string;
  publishedAt: string;
  institution: InstitutionMeta;
  subject: SubjectMeta;
  examTemplates: ExamTemplate[];
  modules: ModuleItem[];
  questions: QuestionItem[];
  flashcards: FlashcardItem[];
  formulas: FormulaItem[];
  frameworks: FrameworkItem[];
  glossary: GlossaryItem[];
  knowledgeEntries?: AcademicKnowledgeEntry[];
  stats: {
    moduleCount: number;
    topicCount: number;
    questionCount: number;
    flashcardCount: number;
    marksBreakdown: Record<string, number>;
    originBreakdown: Record<string, number>;
  };
}

export interface ManifestSubjectEntry {
  id: string;
  code: string;
  shortCode: string;
  name: string;
  stream: SubjectStream;
  streamLabel: string;
  examDate: string;
  examStartIso: string;
  examEndIso: string;
  durationMinutes: number;
  accentToken: 'cobalt' | 'pink' | 'mint' | 'lavender';
  tagline: string;
  verificationStatus: string;
  packVersion: string;
  publishedAt: string;
  url: string;
  bytes: number;
  sha256: string;
  counts: {
    modules: number;
    topics: number;
    questions: number;
    flashcards: number;
    mcqs?: number;
  };
}

export interface CompletedExamEntry {
  code: string;
  name: string;
  examDate: string;
  examStartIso: string;
  examEndIso: string;
}

export interface AnnouncementItem {
  id: string;
  title: string;
  body: string;
  severity: 'info' | 'notice' | 'update';
  publishedAt: string;
}

export interface ContentManifest {
  schemaVersion: 'spyll.manifest.v1';
  manifestVersion: string;
  updatedAt: string;
  cohort: InstitutionMeta;
  announcements: AnnouncementItem[];
  subjects: ManifestSubjectEntry[];
  completedArchive: CompletedExamEntry[];
}

export interface ValidationResult {
  valid: boolean;
  errors: string[];
  warnings: string[];
}

/**
 * Strips any executable HTML, script tags, event handlers, or javascript: URLs
 * from untrusted imported academic text while preserving readable math/code characters.
 */
export function sanitizeAcademicText(input: unknown): string {
  if (typeof input !== 'string') return '';
  return input
    .replace(/<script[\s\S]*?<\/script>/gi, '[removed script]')
    .replace(/<iframe[\s\S]*?<\/iframe>/gi, '[removed iframe]')
    .replace(/<object[\s\S]*?<\/object>/gi, '[removed object]')
    .replace(/<embed[^>]*>/gi, '')
    .replace(/\son[a-z]+\s*=\s*(?:"[^"]*"|'[^']*'|[^\s>]+)/gi, '')
    .replace(/javascript\s*:/gi, 'blocked:')
    .trim();
}

export function sanitizeSubjectPack(pack: SubjectPack): SubjectPack {
  return {
    ...pack,
    subject: {
      ...pack.subject,
      name: sanitizeAcademicText(pack.subject.name),
      tagline: sanitizeAcademicText(pack.subject.tagline),
      contentNotice: sanitizeAcademicText(pack.subject.contentNotice),
      sourceWarnings: (pack.subject.sourceWarnings || []).map(sanitizeAcademicText),
    },
    modules: pack.modules.map((m) => ({
      ...m,
      title: sanitizeAcademicText(m.title),
      summary: sanitizeAcademicText(m.summary),
      topics: m.topics.map((t) => ({
        ...t,
        title: sanitizeAcademicText(t.title),
        meaning: sanitizeAcademicText(t.meaning),
        whyItMatters: sanitizeAcademicText(t.whyItMatters),
        detailedExplanation: sanitizeAcademicText(t.detailedExplanation),
        simpleExplanation: sanitizeAcademicText(t.simpleExplanation),
        example: sanitizeAcademicText(t.example),
        headers: (t.headers || []).map(sanitizeAcademicText),
        definitions: (t.definitions || []).map(sanitizeAcademicText),
        answerStructure: sanitizeAcademicText(t.answerStructure),
        quickSummary: sanitizeAcademicText(t.quickSummary),
      })),
    })),
    questions: pack.questions.map((q) => ({
      ...q,
      question: sanitizeAcademicText(q.question),
      modelAnswer: sanitizeAcademicText(q.modelAnswer),
      conciseAnswer: q.conciseAnswer ? sanitizeAcademicText(q.conciseAnswer) : null,
      headers: (q.headers || []).map(sanitizeAcademicText),
      provenance: q.provenance ? sanitizeAcademicText(q.provenance) : null,
      caution: q.caution ? sanitizeAcademicText(q.caution) : null,
      options: q.options ? q.options.map(sanitizeAcademicText) : undefined,
    })),
    flashcards: pack.flashcards.map((fc) => ({
      ...fc,
      front: sanitizeAcademicText(fc.front),
      back: sanitizeAcademicText(fc.back),
      hint: sanitizeAcademicText(fc.hint),
    })),
    knowledgeEntries: pack.knowledgeEntries?.map((ke) => ({
      ...ke,
      canonicalQuestion: sanitizeAcademicText(ke.canonicalQuestion),
      alternatePhrasings: (ke.alternatePhrasings || []).map(sanitizeAcademicText),
      keywords: (ke.keywords || []).map(sanitizeAcademicText),
      synonyms: (ke.synonyms || []).map(sanitizeAcademicText),
      acronyms: (ke.acronyms || []).map(sanitizeAcademicText),
      instantAnswer: ke.instantAnswer ? sanitizeAcademicText(ke.instantAnswer) : undefined,
      shortAnswer: ke.shortAnswer ? sanitizeAcademicText(ke.shortAnswer) : undefined,
      simpleExplanation: ke.simpleExplanation ? sanitizeAcademicText(ke.simpleExplanation) : undefined,
      detailedExplanation: ke.detailedExplanation ? sanitizeAcademicText(ke.detailedExplanation) : undefined,
      examReadyAnswer: ke.examReadyAnswer ? sanitizeAcademicText(ke.examReadyAnswer) : undefined,
      headers: (ke.headers || []).map(sanitizeAcademicText),
      workedExamples: (ke.workedExamples || []).map(sanitizeAcademicText),
      stepByStep: (ke.stepByStep || []).map(sanitizeAcademicText),
      sourceRefs: (ke.sourceRefs || []).map(sanitizeAcademicText),
    })),
  };
}

/**
 * Migrates older draft pack payloads (e.g. legacy v0) into spyll.pack.v1 when feasible.
 */
export function migrateSubjectPack(raw: unknown): unknown {
  if (!raw || typeof raw !== 'object') return raw;
  const obj = raw as Record<string, unknown>;
  if (obj.schemaVersion === 'spyll.pack.v0') {
    return {
      ...obj,
      schemaVersion: 'spyll.pack.v1',
      formulas: Array.isArray(obj.formulas) ? obj.formulas : [],
      frameworks: Array.isArray(obj.frameworks) ? obj.frameworks : [],
      glossary: Array.isArray(obj.glossary) ? obj.glossary : [],
    };
  }
  return raw;
}

export function validateSubjectPack(rawInput: unknown): ValidationResult {
  const errors: string[] = [];
  const warnings: string[] = [];
  const raw = migrateSubjectPack(rawInput);

  if (!raw || typeof raw !== 'object') {
    return { valid: false, errors: ['Pack payload must be a JSON object.'], warnings };
  }

  const p = raw as Partial<SubjectPack>;
  if (p.schemaVersion !== 'spyll.pack.v1') {
    errors.push(`Unsupported schemaVersion: ${String(p.schemaVersion)} (expected spyll.pack.v1).`);
  }
  if (!p.packVersion || typeof p.packVersion !== 'string') {
    errors.push('Missing packVersion string.');
  }
  if (!p.subject || typeof p.subject !== 'object') {
    errors.push('Missing subject metadata object.');
  } else {
    if (!p.subject.id) errors.push('Missing subject.id.');
    if (!p.subject.code) errors.push('Missing subject.code.');
    if (!p.subject.name) errors.push('Missing subject.name.');
    if (!p.subject.examStartIso || Number.isNaN(Date.parse(p.subject.examStartIso))) {
      errors.push('Invalid or missing subject.examStartIso ISO date.');
    }
  }

  const moduleIds = new Set<string>();
  const topicIds = new Set<string>();

  if (!Array.isArray(p.modules) || p.modules.length === 0) {
    errors.push('Pack must contain at least one module.');
  } else {
    for (const mod of p.modules) {
      if (!mod.id || !mod.title) {
        errors.push(`Module missing id or title.`);
        continue;
      }
      if (moduleIds.has(mod.id)) errors.push(`Duplicate module id: ${mod.id}`);
      moduleIds.add(mod.id);
      if (!Array.isArray(mod.topics) || mod.topics.length === 0) {
        warnings.push(`Module ${mod.id} has no topics.`);
      } else {
        for (const t of mod.topics) {
          if (!t.id || !t.title) {
            errors.push(`Topic in ${mod.id} missing id or title.`);
            continue;
          }
          if (topicIds.has(t.id)) errors.push(`Duplicate topic id: ${t.id}`);
          topicIds.add(t.id);
        }
      }
    }
  }

  const questionIds = new Set<string>();
  if (!Array.isArray(p.questions) || p.questions.length === 0) {
    errors.push('Pack must contain at least one question.');
  } else {
    for (const q of p.questions) {
      if (!q.id) {
        errors.push('Question missing id.');
        continue;
      }
      if (questionIds.has(q.id)) errors.push(`Duplicate question id: ${q.id}`);
      questionIds.add(q.id);
      if (!q.question || !q.modelAnswer) {
        errors.push(`Question ${q.id} missing question prompt or modelAnswer.`);
      }
      if (typeof q.marks !== 'number' || q.marks <= 0) {
        errors.push(`Question ${q.id} has invalid marks: ${String(q.marks)}.`);
      }
      if (moduleIds.size > 0 && !moduleIds.has(q.moduleId)) {
        errors.push(`Question ${q.id} references unknown moduleId: ${q.moduleId}`);
      }
      if (topicIds.size > 0 && !topicIds.has(q.topicId)) {
        errors.push(`Question ${q.id} references unknown topicId: ${q.topicId}`);
      }
      if (q.type === 'mcq') {
        if (!Array.isArray(q.options) || q.options.length < 2) {
          errors.push(`MCQ ${q.id} must define at least 2 options.`);
        } else if (
          typeof q.correctOptionIndex !== 'number' ||
          q.correctOptionIndex < 0 ||
          q.correctOptionIndex >= q.options.length
        ) {
          errors.push(`MCQ ${q.id} has invalid correctOptionIndex.`);
        }
      }
    }
  }

  if (Array.isArray(p.flashcards)) {
    const fcIds = new Set<string>();
    for (const fc of p.flashcards) {
      if (!fc.id || !fc.front || !fc.back) {
        errors.push(`Flashcard missing id, front, or back.`);
      } else if (fcIds.has(fc.id)) {
        errors.push(`Duplicate flashcard id: ${fc.id}`);
      } else {
        fcIds.add(fc.id);
      }
    }
  } else {
    warnings.push('No flashcards array supplied.');
  }

  if (!Array.isArray(p.examTemplates) || p.examTemplates.length === 0) {
    warnings.push('No examTemplates configured; students will use custom exam configuration.');
  }

  return { valid: errors.length === 0, errors, warnings };
}

export function validateManifest(raw: unknown): ValidationResult {
  const errors: string[] = [];
  const warnings: string[] = [];
  if (!raw || typeof raw !== 'object') {
    return { valid: false, errors: ['Manifest must be an object.'], warnings };
  }
  const m = raw as Partial<ContentManifest>;
  if (m.schemaVersion !== 'spyll.manifest.v1') {
    errors.push(`Invalid manifest schemaVersion: ${String(m.schemaVersion)}`);
  }
  if (!Array.isArray(m.subjects) || m.subjects.length === 0) {
    errors.push('Manifest contains no subjects.');
  } else {
    const ids = new Set<string>();
    for (const s of m.subjects) {
      if (!s.id || !s.code || !s.url || !s.packVersion) {
        errors.push(`Manifest entry incomplete: ${JSON.stringify(s)}`);
      } else if (ids.has(s.id)) {
        errors.push(`Duplicate subject in manifest: ${s.id}`);
      } else {
        ids.add(s.id);
      }
    }
  }
  return { valid: errors.length === 0, errors, warnings };
}
