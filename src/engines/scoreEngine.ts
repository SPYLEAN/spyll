/**
 * SPYLL Learning Engine: SCORE (Honest Progress & Mastery Analytics)
 * Computes real metrics directly from local IndexedDB data.
 * Keeps auto-graded objective accuracy strictly separated from self-assessed descriptive marks.
 * Never fabricates placeholder analytics or guarantees exam passing.
 */
import type { SubjectPack, TopicItem } from '../schema/contentPack';
import type {
  ExamAttempt,
  FlashcardProgress,
  MistakeRecord,
  StudentProgressState,
} from '../lib/db';
import { computeSeparatedScores } from './examEngine';

export interface SubjectScoreReport {
  subjectId: string;
  subjectCode: string;
  subjectName: string;
  totalTopics: number;
  studiedTopics: number;
  masteredTopics: number;
  syllabusCoveragePct: number;
  totalQuestions: number;
  masteredQuestions: number;
  unresolvedMistakes: number;
  masteredMistakes: number;
  completedAttempts: number;
  objectiveAccuracyPct: number | null;
  objectiveQuestionsGraded: number;
  selfAssessedDescriptivePct: number | null;
  descriptiveQuestionsAssessed: number;
  flashcardsReviewed: number;
  flashcardsTotal: number;
  flashcardRetentionPct: number | null;
  recurringWeakTopics: Array<{ topicId: string; title: string; moduleNumber: number; mistakeCount: number }>;
  recommendedNextTopic: TopicItem | null;
  recommendedReason: string;
}

export function computeSubjectScore(
  pack: SubjectPack,
  progress: StudentProgressState,
  attempts: ExamAttempt[],
  mistakes: MistakeRecord[],
  flashcards: FlashcardProgress[]
): SubjectScoreReport {
  const allTopics = pack.modules.flatMap((m) => m.topics);
  const topicById = new Map(allTopics.map((t) => [t.id, t]));
  const subjectMistakes = mistakes.filter((m) => m.subjectId === pack.subject.id);
  const unresolvedByTopic = new Map<string, number>();

  let unresolvedMistakes = 0;
  let masteredMistakes = 0;
  for (const m of subjectMistakes) {
    if (m.status === 'mastered') {
      masteredMistakes++;
    } else {
      unresolvedMistakes++;
      unresolvedByTopic.set(m.topicId, (unresolvedByTopic.get(m.topicId) ?? 0) + 1);
    }
  }

  let studiedTopics = 0;
  let masteredTopics = 0;
  for (const t of allTopics) {
    const studied = Boolean(progress.studiedTopicIds[t.id]);
    if (studied) studiedTopics++;
    const hasOpenMistake = (unresolvedByTopic.get(t.id) ?? 0) > 0;
    const hasMasteredLinkedQ = t.questionIds.some((qid) => Boolean(progress.masteredQuestionIds[qid]));
    if (studied && !hasOpenMistake && (hasMasteredLinkedQ || t.questionIds.length === 0)) {
      masteredTopics++;
    }
  }

  const masteredQuestions = pack.questions.filter((q) => Boolean(progress.masteredQuestionIds[q.id])).length;

  // Exam history scores — strictly separated objective vs self-assessed descriptive
  const subjectAttempts = attempts.filter(
    (a) => a.subjectId === pack.subject.id && a.phase === 'completed'
  );
  let objEarned = 0;
  let objMax = 0;
  let objCount = 0;
  let descEarned = 0;
  let descMax = 0;
  let descCount = 0;

  for (const a of subjectAttempts) {
    const s = computeSeparatedScores(a, pack);
    objEarned += s.objectiveEarned;
    objMax += s.objectiveMax;
    objCount += s.objectiveCount;
    descEarned += s.descriptiveEarned;
    descMax += s.descriptiveMax;
    descCount += s.descriptiveAssessedCount;
  }

  // Flashcards
  const subjFc = flashcards.filter((f) => f.subjectId === pack.subject.id);
  const goodOrEasy = subjFc.filter((f) => f.lastRating === 'good' || f.lastRating === 'easy').length;

  // Recurring weak topics
  const recurringWeakTopics = [...unresolvedByTopic.entries()]
    .map(([topicId, mistakeCount]) => {
      const t = topicById.get(topicId);
      return {
        topicId,
        title: t?.title ?? topicId,
        moduleNumber: t?.moduleNumber ?? 1,
        mistakeCount,
      };
    })
    .sort((a, b) => b.mistakeCount - a.mistakeCount)
    .slice(0, 5);

  // Deterministic recommended next topic
  let recommendedNextTopic: TopicItem | null = null;
  let recommendedReason = 'Start with Module 1 to build foundational concepts.';
  if (recurringWeakTopics.length > 0) {
    const weakest = recurringWeakTopics[0]!;
    recommendedNextTopic = topicById.get(weakest.topicId) ?? null;
    recommendedReason = `${weakest.mistakeCount} unresolved mistake${weakest.mistakeCount > 1 ? 's' : ''} linked to this topic.`;
  } else {
    const unstudiedHigh = allTopics.find(
      (t) => !progress.studiedTopicIds[t.id] && t.priority === 'high'
    );
    const anyUnstudied = allTopics.find((t) => !progress.studiedTopicIds[t.id]);
    recommendedNextTopic = unstudiedHigh ?? anyUnstudied ?? allTopics[0] ?? null;
    recommendedReason = unstudiedHigh
      ? 'Next unstudied high-priority topic on the syllabus.'
      : anyUnstudied
      ? 'Next remaining syllabus topic.'
      : 'All syllabus topics marked studied — run a timed mock exam to verify retention.';
  }

  return {
    subjectId: pack.subject.id,
    subjectCode: pack.subject.code,
    subjectName: pack.subject.name,
    totalTopics: allTopics.length,
    studiedTopics,
    masteredTopics,
    syllabusCoveragePct: allTopics.length > 0 ? Math.round((studiedTopics / allTopics.length) * 100) : 0,
    totalQuestions: pack.questions.length,
    masteredQuestions,
    unresolvedMistakes,
    masteredMistakes,
    completedAttempts: subjectAttempts.length,
    objectiveAccuracyPct: objMax > 0 ? Math.round((objEarned / objMax) * 100) : null,
    objectiveQuestionsGraded: objCount,
    selfAssessedDescriptivePct: descMax > 0 ? Math.round((descEarned / descMax) * 100) : null,
    descriptiveQuestionsAssessed: descCount,
    flashcardsReviewed: subjFc.length,
    flashcardsTotal: pack.flashcards.length,
    flashcardRetentionPct: subjFc.length > 0 ? Math.round((goodOrEasy / subjFc.length) * 100) : null,
    recurringWeakTopics,
    recommendedNextTopic,
    recommendedReason,
  };
}
