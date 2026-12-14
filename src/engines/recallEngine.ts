/**
 * SPYLL Learning Engine: RECALL (Flashcards & SM-2 Spaced Repetition)
 * Offline-persisted confidence ratings: Again, Hard, Good, Easy.
 */
import type { FlashcardItem, FlashcardKind } from '../schema/contentPack';
import type { FlashcardProgress } from '../lib/db';

export type RecallRating = 'again' | 'hard' | 'good' | 'easy';

export function scheduleFlashcardReview(
  card: FlashcardItem,
  subjectId: string,
  prev: FlashcardProgress | undefined,
  rating: RecallRating,
  now: Date = new Date()
): FlashcardProgress {
  const qualityMap: Record<RecallRating, number> = {
    again: 1,
    hard: 3,
    good: 4,
    easy: 5,
  };
  const q = qualityMap[rating];
  let ef = prev?.easeFactor ?? 2.5;
  let reps = prev?.repetitions ?? 0;
  let intervalDays = prev?.intervalDays ?? 0;
  let lapses = prev?.lapseCount ?? 0;

  if (rating === 'again') {
    reps = 0;
    intervalDays = 0.01; // ~15 minutes re-review in exam crunch
    lapses += 1;
    ef = Math.max(1.3, ef - 0.2);
  } else {
    ef = Math.max(1.3, ef + (0.1 - (5 - q) * (0.08 + (5 - q) * 0.02)));
    if (reps === 0) {
      intervalDays = rating === 'hard' ? 0.25 : rating === 'good' ? 1 : 3;
    } else if (reps === 1) {
      intervalDays = rating === 'hard' ? 1 : rating === 'good' ? 3 : 6;
    } else {
      const mult = rating === 'hard' ? 1.2 : rating === 'easy' ? ef * 1.3 : ef;
      intervalDays = Math.min(60, Math.round(intervalDays * mult * 10) / 10);
    }
    reps += 1;
  }

  const dueAt = new Date(now.getTime() + intervalDays * 86_400_000).toISOString();
  return {
    cardId: card.id,
    subjectId,
    easeFactor: Math.round(ef * 100) / 100,
    intervalDays,
    repetitions: reps,
    dueAt,
    lastReviewedAt: now.toISOString(),
    lastRating: rating,
    totalReviews: (prev?.totalReviews ?? 0) + 1,
    lapseCount: lapses,
  };
}

export function buildRecallQueue(
  cards: FlashcardItem[],
  progressMap: Map<string, FlashcardProgress>,
  filters?: { moduleNumber?: number | 'all'; kind?: FlashcardKind | 'all'; dueOnly?: boolean },
  now: Date = new Date()
): { queue: FlashcardItem[]; dueCount: number; newCount: number; reviewedCount: number } {
  const nowMs = now.getTime();
  const filtered = cards.filter((c) => {
    if (filters?.moduleNumber && filters.moduleNumber !== 'all' && c.moduleNumber !== filters.moduleNumber) {
      return false;
    }
    if (filters?.kind && filters.kind !== 'all' && c.kind !== filters.kind) {
      return false;
    }
    return true;
  });

  const due: FlashcardItem[] = [];
  const unseen: FlashcardItem[] = [];
  const later: FlashcardItem[] = [];

  for (const c of filtered) {
    const p = progressMap.get(c.id);
    if (!p) {
      unseen.push(c);
    } else if (Date.parse(p.dueAt) <= nowMs) {
      due.push(c);
    } else {
      later.push(c);
    }
  }

  due.sort((a, b) => {
    const pa = progressMap.get(a.id);
    const pb = progressMap.get(b.id);
    return Date.parse(pa?.dueAt ?? '') - Date.parse(pb?.dueAt ?? '');
  });

  const queue = filters?.dueOnly ? [...due, ...unseen] : [...due, ...unseen, ...later];
  return {
    queue,
    dueCount: due.length,
    newCount: unseen.length,
    reviewedCount: filtered.length - unseen.length,
  };
}
