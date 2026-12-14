/**
 * SPYLL Learning Engine: EXAM
 * Deterministic seeded paper generation, zero unnecessary duplication,
 * explicit bank-coverage reporting, objective auto-grading, and transparent
 * descriptive rubric self-assessment (strictly separated scores).
 */
import type {
  DifficultyLevel,
  ExamSectionRule,
  QuestionItem,
  QuestionOrigin,
  QuestionType,
  SubjectPack,
} from '../schema/contentPack';
import type {
  DescriptiveSelfAssessment,
  ExamAttempt,
  ObjectiveGradeRecord,
} from '../lib/db';

export interface ExamGenerationConfig {
  title: string;
  templateId: string;
  officialPattern: boolean;
  sections: ExamSectionRule[];
  modules: number[]; // empty = all modules [1..5]
  origins?: QuestionOrigin[]; // empty = all origins
  types?: QuestionType[]; // empty = all types
  difficulties?: DifficultyLevel[]; // empty = all
  numericOnly?: boolean;
  excludeQuestionIds?: string[];
  timed: boolean;
  durationMinutes: number;
  seed: number;
}

export interface GeneratedPaperResult {
  questions: QuestionItem[];
  totalMarks: number;
  requestedMarks: number;
  satisfied: boolean;
  shortfalls: string[];
  seed: number;
}

/** Deterministic Mulberry32 PRNG */
export function createSeededRng(seed: number): () => number {
  let s = seed >>> 0;
  return () => {
    s = (s + 0x6d2b79f5) | 0;
    let t = Math.imul(s ^ (s >>> 15), 1 | s);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function seededShuffle<T>(items: readonly T[], rng: () => number): T[] {
  const arr = [...items];
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    const tmp = arr[i]!;
    arr[i] = arr[j]!;
    arr[j] = tmp;
  }
  return arr;
}

/**
 * Normalizes a question stem by stripping trailing punctuation/whitespace/case
 * so punctuation-only near-duplicate pairs across banks (e.g. "Define research." vs
 * "Define research") can never both be selected into the same mock examination.
 */
export function normalizeQuestionStem(text: string): string {
  return text
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

export function generateDeterministicPaper(
  pack: SubjectPack,
  config: ExamGenerationConfig
): GeneratedPaperResult {
  const rng = createSeededRng(config.seed);
  const excluded = new Set(config.excludeQuestionIds ?? []);
  const allowedModules = config.modules.length > 0 ? new Set(config.modules) : null;
  const allowedOrigins = config.origins && config.origins.length > 0 ? new Set(config.origins) : null;
  const allowedTypes = config.types && config.types.length > 0 ? new Set(config.types) : null;
  const allowedDiffs = config.difficulties && config.difficulties.length > 0 ? new Set(config.difficulties) : null;

  const eligiblePool = pack.questions.filter((q) => {
    if (excluded.has(q.id)) return false;
    if (allowedModules && !allowedModules.has(q.moduleNumber)) return false;
    if (allowedOrigins && !allowedOrigins.has(q.origin)) return false;
    if (allowedTypes && !allowedTypes.has(q.type)) return false;
    if (allowedDiffs && !allowedDiffs.has(q.difficulty)) return false;
    if (config.numericOnly && !q.numeric) return false;
    return true;
  });

  const usedIds = new Set<string>();
  const usedStems = new Set<string>();
  const selected: QuestionItem[] = [];
  const shortfalls: string[] = [];
  let requestedMarks = 0;

  for (const section of config.sections) {
    if (section.count <= 0) continue;
    requestedMarks += section.count * section.marksPerQuestion;
    const candidates = eligiblePool.filter(
      (q) =>
        q.marks === section.marksPerQuestion &&
        !usedIds.has(q.id) &&
        !usedStems.has(normalizeQuestionStem(q.question))
    );

    const picked: QuestionItem[] = [];

    if (section.perModuleSpread) {
      // Group by module and pick round-robin across modules for balanced syllabus coverage
      const byMod = new Map<number, QuestionItem[]>();
      for (const q of candidates) {
        const list = byMod.get(q.moduleNumber) ?? [];
        list.push(q);
        byMod.set(q.moduleNumber, list);
      }
      const modOrder = seededShuffle([...byMod.keys()].sort((a, b) => a - b), rng);
      for (const [m, list] of byMod) {
        byMod.set(m, seededShuffle(list, rng));
      }

      const modCursor = new Map<number, number>();
      for (const m of modOrder) modCursor.set(m, 0);

      while (picked.length < section.count) {
        let addedInRound = false;
        for (const m of modOrder) {
          if (picked.length >= section.count) break;
          const list = byMod.get(m);
          let idx = modCursor.get(m) ?? 0;
          while (list && idx < list.length) {
            const q = list[idx++]!;
            const stem = normalizeQuestionStem(q.question);
            if (!usedIds.has(q.id) && !usedStems.has(stem)) {
              usedIds.add(q.id);
              usedStems.add(stem);
              picked.push(q);
              addedInRound = true;
              break;
            }
          }
          modCursor.set(m, idx);
        }
        if (!addedInRound) break;
      }
    } else {
      const shuffled = seededShuffle(candidates, rng);
      for (const q of shuffled) {
        if (picked.length >= section.count) break;
        const stem = normalizeQuestionStem(q.question);
        if (!usedIds.has(q.id) && !usedStems.has(stem)) {
          usedIds.add(q.id);
          usedStems.add(stem);
          picked.push(q);
        }
      }
    }

    if (picked.length < section.count) {
      shortfalls.push(
        `${section.name}: requested ${section.count} × ${section.marksPerQuestion}M, only ${picked.length} unique matching questions available in the bank.`
      );
    }

    selected.push(...picked);
  }

  const totalMarks = selected.reduce((sum, q) => sum + q.marks, 0);
  return {
    questions: selected,
    totalMarks,
    requestedMarks,
    satisfied: shortfalls.length === 0 && selected.length > 0,
    shortfalls,
    seed: config.seed,
  };
}

export function createExamAttempt(
  pack: SubjectPack,
  paper: GeneratedPaperResult,
  config: Pick<ExamGenerationConfig, 'title' | 'templateId' | 'officialPattern' | 'timed' | 'durationMinutes'>
): ExamAttempt {
  const now = new Date().toISOString();
  const id = `exam-${pack.subject.shortCode.toLowerCase()}-${Date.now().toString(36)}-${Math.floor(Math.random() * 999)}`;
  return {
    id,
    subjectId: pack.subject.id,
    subjectCode: pack.subject.code,
    subjectName: pack.subject.name,
    packVersion: pack.packVersion,
    templateId: config.templateId,
    title: config.title,
    officialPattern: config.officialPattern,
    seed: paper.seed,
    questionIds: paper.questions.map((q) => q.id),
    totalMarks: paper.totalMarks,
    timed: config.timed,
    durationMinutes: config.durationMinutes,
    elapsedSeconds: 0,
    startedAt: now,
    updatedAt: now,
    phase: 'in_progress',
    currentIndex: 0,
    answers: {},
    objectiveGrades: {},
    descriptiveAssessments: {},
  };
}

/**
 * Automatically grades objective (MCQ) questions ONLY.
 * Descriptive questions are never auto-graded via keyword matching.
 */
export function gradeObjectiveQuestions(
  attempt: ExamAttempt,
  pack: SubjectPack
): Record<string, ObjectiveGradeRecord> {
  const byId = new Map(pack.questions.map((q) => [q.id, q]));
  const grades: Record<string, ObjectiveGradeRecord> = {};

  for (const qId of attempt.questionIds) {
    const q = byId.get(qId);
    if (!q || q.type !== 'mcq' || typeof q.correctOptionIndex !== 'number') continue;
    const ans = attempt.answers[qId];
    const selected = ans?.selectedOptionIndex;
    const isCorrect = selected === q.correctOptionIndex;
    grades[qId] = {
      questionId: qId,
      selectedOptionIndex: selected,
      correctOptionIndex: q.correctOptionIndex,
      isCorrect,
      awardedMarks: isCorrect ? q.marks : 0,
      maxMarks: q.marks,
    };
  }
  return grades;
}

export interface SeparatedExamScoreSummary {
  objectiveCount: number;
  objectiveEarned: number;
  objectiveMax: number;
  objectivePct: number | null;
  descriptiveCount: number;
  descriptiveAssessedCount: number;
  descriptiveEarned: number;
  descriptiveMax: number;
  descriptivePct: number | null;
  combinedEarned: number;
  combinedMax: number;
  skippedCount: number;
  allDescriptiveAssessed: boolean;
}

export function computeSeparatedScores(
  attempt: ExamAttempt,
  pack: SubjectPack
): SeparatedExamScoreSummary {
  const byId = new Map(pack.questions.map((q) => [q.id, q]));
  let objectiveCount = 0;
  let objectiveEarned = 0;
  let objectiveMax = 0;
  let descriptiveCount = 0;
  let descriptiveAssessedCount = 0;
  let descriptiveEarned = 0;
  let descriptiveMax = 0;
  let skippedCount = 0;

  for (const qId of attempt.questionIds) {
    const q = byId.get(qId);
    if (!q) continue;
    const ans = attempt.answers[qId];

    if (q.type === 'mcq') {
      objectiveCount++;
      objectiveMax += q.marks;
      if (ans?.selectedOptionIndex === undefined) skippedCount++;
      const g = attempt.objectiveGrades[qId];
      if (g) objectiveEarned += g.awardedMarks;
    } else {
      descriptiveCount++;
      descriptiveMax += q.marks;
      if (!ans?.textAnswer?.trim()) skippedCount++;
      const a: DescriptiveSelfAssessment | undefined = attempt.descriptiveAssessments[qId];
      if (a) {
        descriptiveAssessedCount++;
        descriptiveEarned += Math.min(q.marks, Math.max(0, a.awardedMarks));
      }
    }
  }

  return {
    objectiveCount,
    objectiveEarned,
    objectiveMax,
    objectivePct: objectiveMax > 0 ? Math.round((objectiveEarned / objectiveMax) * 100) : null,
    descriptiveCount,
    descriptiveAssessedCount,
    descriptiveEarned,
    descriptiveMax,
    descriptivePct:
      descriptiveMax > 0 && descriptiveAssessedCount > 0
        ? Math.round((descriptiveEarned / descriptiveMax) * 100)
        : null,
    combinedEarned: objectiveEarned + descriptiveEarned,
    combinedMax: objectiveMax + descriptiveMax,
    skippedCount,
    allDescriptiveAssessed: descriptiveAssessedCount >= descriptiveCount,
  };
}
