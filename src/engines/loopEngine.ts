/**
 * SPYLL Learning Engine: LOOP (Adaptive Mistake-Revision Engine)
 * - Captures wrong, skipped, partial (<60%), and low-confidence exam responses
 * - Links every mistake to its underlying topic explanation
 * - Prefers alternate unseen questions on the same weak topic when available
 * - Requires >= 2 consecutive confident passes before graduating to Mastered
 * - Reintroduces previously mastered topics in mixed retention checks
 * - Reports honestly when bank alternatives for a concept are exhausted (no endless loops)
 */
import type { QuestionItem, SubjectPack } from '../schema/contentPack';
import type {
  ConfidenceLevel,
  ExamAttempt,
  MistakeReason,
  MistakeRecord,
} from '../lib/db';

export const PASSES_REQUIRED_FOR_MASTERY = 2;
const RETENTION_RECHECK_HOURS = 12;

export function makeMistakeId(subjectId: string, questionId: string): string {
  return `${subjectId}::${questionId}`;
}

export function extractMistakesFromAttempt(
  attempt: ExamAttempt,
  pack: SubjectPack,
  existingMistakes: MistakeRecord[]
): MistakeRecord[] {
  const byQ = new Map(pack.questions.map((q) => [q.id, q]));
  const existingMap = new Map(existingMistakes.map((m) => [m.id, m]));
  const now = new Date().toISOString();
  const updated: MistakeRecord[] = [];

  for (const qId of attempt.questionIds) {
    const q = byQ.get(qId);
    if (!q) continue;
    const ans = attempt.answers[qId];
    let reason: MistakeReason | null = null;

    if (q.type === 'mcq') {
      const g = attempt.objectiveGrades[qId];
      if (ans?.selectedOptionIndex === undefined) {
        reason = 'skipped';
      } else if (g && !g.isCorrect) {
        reason = 'wrong';
      }
    } else {
      const text = ans?.textAnswer?.trim() ?? '';
      const self = attempt.descriptiveAssessments[qId];
      if (!text && (!self || self.awardedMarks === 0)) {
        reason = 'skipped';
      } else if (self) {
        const ratio = self.maxMarks > 0 ? self.awardedMarks / self.maxMarks : 0;
        if (ratio < 0.4) reason = 'wrong';
        else if (ratio < 0.65) reason = 'partial';
        else if (self.confidence === 'low') reason = 'low_confidence';
      }
    }

    if (!reason) continue;

    const id = makeMistakeId(pack.subject.id, q.id);
    const prev = existingMap.get(id);
    const record: MistakeRecord = {
      id,
      subjectId: pack.subject.id,
      moduleId: q.moduleId,
      topicId: q.topicId,
      questionId: q.id,
      reason,
      status: 'unresolved',
      consecutiveConfidentPasses: 0,
      totalRetries: prev ? prev.totalRetries : 0,
      lastAttemptId: attempt.id,
      lastSeenAt: now,
      createdAt: prev?.createdAt ?? now,
      practicedVariantIds: prev?.practicedVariantIds ?? [],
    };
    updated.push(record);
  }

  return updated;
}

export interface LoopCandidateItem {
  mistake: MistakeRecord;
  question: QuestionItem;
  isAlternateVariant: boolean;
  isRetentionRecheck: boolean;
  alternatesRemaining: number;
}

export interface LoopQueueResult {
  items: LoopCandidateItem[];
  exhaustedNotice: string | null;
  unresolvedCount: number;
  retentionDueCount: number;
}

/**
 * Builds a targeted revision loop from unresolved mistakes + due mastered retention rechecks.
 * Prefers alternate questions covering the same weak topic when available.
 */
export function buildAdaptiveLoopQueue(
  pack: SubjectPack,
  allMistakes: MistakeRecord[],
  options?: { maxItems?: number; includeRetention?: boolean; now?: Date }
): LoopQueueResult {
  const maxItems = options?.maxItems ?? 10;
  const includeRetention = options?.includeRetention ?? true;
  const nowMs = (options?.now ?? new Date()).getTime();
  const byQ = new Map(pack.questions.map((q) => [q.id, q]));

  const subjectMistakes = allMistakes.filter((m) => m.subjectId === pack.subject.id);
  const unresolved = subjectMistakes
    .filter((m) => m.status !== 'mastered')
    .sort((a, b) => a.consecutiveConfidentPasses - b.consecutiveConfidentPasses || Date.parse(a.lastSeenAt) - Date.parse(b.lastSeenAt));

  const retentionDue = includeRetention
    ? subjectMistakes.filter(
        (m) => m.status === 'mastered' && m.recheckAfter && Date.parse(m.recheckAfter) <= nowMs
      )
    : [];

  const pickedQuestionIds = new Set<string>();
  const items: LoopCandidateItem[] = [];
  let exhaustedTopics = 0;

  for (const m of unresolved) {
    if (items.length >= maxItems) break;
    const practicedSet = new Set(m.practicedVariantIds);
    // Find alternate questions on the SAME weak topic not yet practiced for this mistake
    const topicAlternates = pack.questions.filter(
      (q) =>
        q.topicId === m.topicId &&
        q.id !== m.questionId &&
        !practicedSet.has(q.id) &&
        !pickedQuestionIds.has(q.id)
    );

    // If this mistake already has >= 1 retry and an alternate exists, prefer the alternate to verify transfer!
    let chosen: QuestionItem | undefined;
    let isAlternateVariant = false;
    if (m.totalRetries > 0 && topicAlternates.length > 0) {
      chosen = topicAlternates[0];
      isAlternateVariant = true;
    } else {
      const original = byQ.get(m.questionId);
      if (original && !pickedQuestionIds.has(original.id)) {
        chosen = original;
      } else if (topicAlternates.length > 0) {
        chosen = topicAlternates[0];
        isAlternateVariant = true;
      }
    }

    if (!chosen) continue;
    pickedQuestionIds.add(chosen.id);
    const alternatesRemaining = Math.max(0, topicAlternates.length - (isAlternateVariant ? 1 : 0));
    if (m.totalRetries > 0 && alternatesRemaining === 0 && !isAlternateVariant) {
      exhaustedTopics++;
    }

    items.push({
      mistake: m,
      question: chosen,
      isAlternateVariant,
      isRetentionRecheck: false,
      alternatesRemaining,
    });
  }

  // Mix in due retention rechecks
  for (const rm of retentionDue) {
    if (items.length >= maxItems) break;
    const topicAlternates = pack.questions.filter(
      (q) => q.topicId === rm.topicId && q.id !== rm.questionId && !pickedQuestionIds.has(q.id)
    );
    const chosen = topicAlternates[0] ?? byQ.get(rm.questionId);
    if (!chosen || pickedQuestionIds.has(chosen.id)) continue;
    pickedQuestionIds.add(chosen.id);
    items.push({
      mistake: rm,
      question: chosen,
      isAlternateVariant: chosen.id !== rm.questionId,
      isRetentionRecheck: true,
      alternatesRemaining: Math.max(0, topicAlternates.length - 1),
    });
  }

  const exhaustedNotice =
    exhaustedTopics > 0
      ? `${exhaustedTopics} weak concept${exhaustedTopics > 1 ? 's have' : ' has'} no remaining unseen alternate questions in this subject pack — you are reviewing original items to solidify recall.`
      : null;

  return {
    items,
    exhaustedNotice,
    unresolvedCount: unresolved.length,
    retentionDueCount: retentionDue.length,
  };
}

/**
 * Updates a mistake record after a loop review attempt.
 * Never marks mastered on a single pass — requires PASSES_REQUIRED_FOR_MASTERY (2)
 * consecutive confident passes!
 */
export function recordLoopOutcome(
  mistake: MistakeRecord,
  outcome: {
    passed: boolean;
    confidence: ConfidenceLevel;
    practicedQuestionId: string;
    now?: Date;
  }
): MistakeRecord {
  const nowDate = outcome.now ?? new Date();
  const nowIso = nowDate.toISOString();
  const variants = mistake.practicedVariantIds.includes(outcome.practicedQuestionId)
    ? mistake.practicedVariantIds
    : [...mistake.practicedVariantIds, outcome.practicedQuestionId];

  const isConfidentPass = outcome.passed && outcome.confidence !== 'low';
  if (!isConfidentPass) {
    return {
      ...mistake,
      status: 'unresolved',
      consecutiveConfidentPasses: 0,
      totalRetries: mistake.totalRetries + 1,
      lastSeenAt: nowIso,
      practicedVariantIds: variants,
      masteredAt: undefined,
      recheckAfter: undefined,
    };
  }

  const nextPasses = mistake.consecutiveConfidentPasses + 1;
  if (nextPasses >= PASSES_REQUIRED_FOR_MASTERY) {
    const recheckDate = new Date(nowDate.getTime() + RETENTION_RECHECK_HOURS * 3_600_000).toISOString();
    return {
      ...mistake,
      status: 'mastered',
      consecutiveConfidentPasses: nextPasses,
      totalRetries: mistake.totalRetries + 1,
      lastSeenAt: nowIso,
      masteredAt: nowIso,
      recheckAfter: recheckDate,
      practicedVariantIds: variants,
    };
  }

  return {
    ...mistake,
    status: 'practicing',
    consecutiveConfidentPasses: nextPasses,
    totalRetries: mistake.totalRetries + 1,
    lastSeenAt: nowIso,
    practicedVariantIds: variants,
  };
}
