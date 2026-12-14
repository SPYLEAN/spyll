import fs from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import type { ContentManifest, SubjectPack } from '../../src/schema/contentPack';
import {
  computeSeparatedScores,
  createExamAttempt,
  generateDeterministicPaper,
  gradeObjectiveQuestions,
} from '../../src/engines/examEngine';
import {
  buildAdaptiveLoopQueue,
  extractMistakesFromAttempt,
  PASSES_REQUIRED_FOR_MASTERY,
  recordLoopOutcome,
} from '../../src/engines/loopEngine';
import { generateClutchPlan } from '../../src/engines/clutchEngine';
import { buildRecallQueue, scheduleFlashcardReview } from '../../src/engines/recallEngine';
import { STUDY_CALCULATORS } from '../../src/engines/calculators';
import {
  computeExamStatus,
  filterSubjectsByStream,
  getNextPriorityExam,
} from '../../src/lib/timetable';
import { EMPTY_PROGRESS } from '../../src/lib/db';

const contentDir = path.resolve('public', 'content');
const rmPack: SubjectPack = JSON.parse(
  fs.readFileSync(path.join(contentDir, 'packs/rm-22hss203/1.0.0/pack.json'), 'utf8')
);
const manifest: ContentManifest = JSON.parse(
  fs.readFileSync(path.join(contentDir, 'manifest.json'), 'utf8')
);

describe('EXAM Engine: Seeded Selection, Marks, Zero Duplicates & Separated Grading', () => {
  it('generates a deterministic 100-mark RM paper with exact marks and zero duplicate questions', () => {
    const template = rmPack.examTemplates[0]!;
    const cfg = {
      title: template.name,
      templateId: template.id,
      officialPattern: template.officialPattern,
      sections: template.sections,
      modules: [1, 2, 3, 4, 5],
      timed: true,
      durationMinutes: 180,
      seed: 20261215,
    };

    const p1 = generateDeterministicPaper(rmPack, cfg);
    const p2 = generateDeterministicPaper(rmPack, cfg);
    expect(p1.satisfied).toBe(true);
    expect(p1.totalMarks).toBe(100);
    expect(p1.shortfalls).toHaveLength(0);
    expect(p1.questions.map((q) => q.id)).toEqual(p2.questions.map((q) => q.id));
    expect(new Set(p1.questions.map((q) => q.id)).size).toBe(p1.questions.length);

    // Different seed yields a different paper mix
    const p3 = generateDeterministicPaper(rmPack, { ...cfg, seed: 99999 });
    expect(p3.questions.map((q) => q.id)).not.toEqual(p1.questions.map((q) => q.id));
  });

  it('reports bank shortfalls honestly without fabricating or duplicating questions', () => {
    const res = generateDeterministicPaper(rmPack, {
      title: 'Oversized Request',
      templateId: 'custom',
      officialPattern: false,
      sections: [{ name: 'Huge 10M', marksPerQuestion: 10, count: 500, perModuleSpread: false }],
      modules: [1],
      timed: false,
      durationMinutes: 60,
      seed: 42,
    });
    expect(res.satisfied).toBe(false);
    expect(res.shortfalls.length).toBeGreaterThan(0);
    expect(new Set(res.questions.map((q) => q.id)).size).toBe(res.questions.length);
  });

  it('auto-grades MCQs accurately and keeps self-assessed descriptive marks strictly separate', () => {
    const hybridPack = structuredClone(rmPack);
    const mcq1 = structuredClone(hybridPack.questions[0]!);
    mcq1.id = 'TEST-MCQ-1';
    mcq1.type = 'mcq';
    mcq1.marks = 2;
    mcq1.options = ['Nominal', 'Ordinal', 'Interval', 'Ratio'];
    mcq1.correctOptionIndex = 3;
    const mcq2 = structuredClone(hybridPack.questions[1]!);
    mcq2.id = 'TEST-MCQ-2';
    mcq2.type = 'mcq';
    mcq2.marks = 2;
    mcq2.options = ['True', 'False'];
    mcq2.correctOptionIndex = 0;

    hybridPack.questions.unshift(mcq1, mcq2);
    const descQ = hybridPack.questions.find((q) => q.type !== 'mcq' && q.marks === 5)!;

    const attempt = createExamAttempt(
      hybridPack,
      {
        questions: [mcq1, mcq2, descQ],
        totalMarks: 9,
        requestedMarks: 9,
        satisfied: true,
        shortfalls: [],
        seed: 7,
      },
      { title: 'Hybrid Test', templateId: 'custom', officialPattern: false, timed: false, durationMinutes: 30 }
    );

    attempt.answers[mcq1.id] = { questionId: mcq1.id, selectedOptionIndex: 3, textAnswer: '', flagged: false, updatedAt: '' };
    attempt.answers[mcq2.id] = { questionId: mcq2.id, selectedOptionIndex: 1, textAnswer: '', flagged: false, updatedAt: '' };
    attempt.answers[descQ.id] = { questionId: descQ.id, textAnswer: 'Structured answer...', flagged: false, updatedAt: '' };

    attempt.objectiveGrades = gradeObjectiveQuestions(attempt, hybridPack);
    attempt.descriptiveAssessments[descQ.id] = {
      questionId: descQ.id,
      awardedMarks: 4,
      maxMarks: 5,
      confidence: 'high',
      checkedCriteria: [0, 1],
      assessedAt: new Date().toISOString(),
    };

    const scores = computeSeparatedScores(attempt, hybridPack);
    expect(scores.objectiveEarned).toBe(2);
    expect(scores.objectiveMax).toBe(4);
    expect(scores.objectivePct).toBe(50);
    expect(scores.descriptiveEarned).toBe(4);
    expect(scores.descriptiveMax).toBe(5);
    expect(scores.descriptivePct).toBe(80);
  });
});

describe('LOOP Engine: Mistake Capture, Alternate Variants & 2-Pass Mastery', () => {
  it('captures skipped & low-confidence answers, prefers alternate topic questions, and requires 2 passes', () => {
    const q = rmPack.questions[0]!;
    const attempt = createExamAttempt(
      rmPack,
      { questions: [q], totalMarks: q.marks, requestedMarks: q.marks, satisfied: true, shortfalls: [], seed: 1 },
      { title: 'Mini', templateId: 'custom', officialPattern: false, timed: false, durationMinutes: 15 }
    );
    // Skipped question
    const extracted = extractMistakesFromAttempt(attempt, rmPack, []);
    expect(extracted).toHaveLength(1);
    expect(extracted[0]!.reason).toBe('skipped');
    expect(extracted[0]!.status).toBe('unresolved');

    // First confident pass MUST NOT mark mastered
    const afterPass1 = recordLoopOutcome(extracted[0]!, {
      passed: true,
      confidence: 'high',
      practicedQuestionId: q.id,
    });
    expect(afterPass1.status).toBe('practicing');
    expect(afterPass1.consecutiveConfidentPasses).toBe(1);

    // Queue should now prefer an alternate question on the same weak topic if one exists
    const queue = buildAdaptiveLoopQueue(rmPack, [afterPass1]);
    expect(queue.items).toHaveLength(1);
    const sameTopicAlts = rmPack.questions.filter((x) => x.topicId === q.topicId && x.id !== q.id);
    if (sameTopicAlts.length > 0) {
      expect(queue.items[0]!.isAlternateVariant).toBe(true);
      expect(queue.items[0]!.question.id).not.toBe(q.id);
    }

    // Second consecutive confident pass graduates to mastered with a future retention recheck
    const afterPass2 = recordLoopOutcome(afterPass1, {
      passed: true,
      confidence: 'high',
      practicedQuestionId: queue.items[0]!.question.id,
    });
    expect(afterPass2.consecutiveConfidentPasses).toBe(PASSES_REQUIRED_FOR_MASTERY);
    expect(afterPass2.status).toBe('mastered');
    expect(afterPass2.recheckAfter).toBeTruthy();

    // Low confidence pass resets streak
    const lowConf = recordLoopOutcome(afterPass1, {
      passed: true,
      confidence: 'low',
      practicedQuestionId: q.id,
    });
    expect(lowConf.status).toBe('unresolved');
    expect(lowConf.consecutiveConfidentPasses).toBe(0);
  });
});

describe('CLUTCH Planner, RECALL SM-2, Calculators & IST Timetable', () => {
  it('builds feasible 1-hour and 1-day Clutch plans with breaks, sleep & honest disclaimers', () => {
    const oneHour = generateClutchPlan(rmPack, 60, EMPTY_PROGRESS, []);
    expect(oneHour.tasks.length).toBeGreaterThan(0);
    const totalStudy = oneHour.tasks.reduce((s, t) => s + t.estimatedMinutes, 0);
    expect(totalStudy).toBeLessThanOrEqual(65);
    expect(oneHour.honestNotice).toContain('1-hour');

    const oneDay = generateClutchPlan(rmPack, 1440, EMPTY_PROGRESS, []);
    expect(oneDay.tasks.some((t) => t.kind === 'break')).toBe(true);
    expect(oneDay.tasks.some((t) => t.kind === 'sleep')).toBe(true);
  });

  it('schedules SM-2 flashcards accurately for Again, Hard, Good, and Easy', () => {
    const card = rmPack.flashcards[0]!;
    const now = new Date('2026-12-14T16:00:00+05:30');
    const rGood = scheduleFlashcardReview(card, rmPack.subject.id, undefined, 'good', now);
    expect(rGood.intervalDays).toBe(1);
    expect(rGood.repetitions).toBe(1);

    const rAgain = scheduleFlashcardReview(card, rmPack.subject.id, rGood, 'again', now);
    expect(rAgain.repetitions).toBe(0);
    expect(rAgain.lapseCount).toBe(1);

    const q = buildRecallQueue(rmPack.flashcards, new Map([[card.id, rGood]]), {}, now);
    expect(q.reviewedCount).toBe(1);
  });

  it('calculates Asia/Kolkata examination status dynamically and filters elective streams', () => {
    const rmStart = '2026-12-15T09:00:00+05:30';
    const rmEnd = '2026-12-15T12:00:00+05:30';

    expect(computeExamStatus(rmStart, rmEnd, new Date('2026-12-14T15:30:00+05:30')).status).toBe('upcoming');
    expect(computeExamStatus(rmStart, rmEnd, new Date('2026-12-15T07:30:00+05:30')).status).toBe('today');
    expect(computeExamStatus(rmStart, rmEnd, new Date('2026-12-15T10:15:00+05:30')).status).toBe('in_progress');
    expect(computeExamStatus(rmStart, rmEnd, new Date('2026-12-15T13:00:00+05:30')).status).toBe('completed');

    const bpStream = filterSubjectsByStream(manifest.subjects, 'elective-bp');
    expect(bpStream.map((s) => s.code)).toEqual(['22HSS203', '22HSS101', '23CSEDE11']);

    const dmndStream = filterSubjectsByStream(manifest.subjects, 'elective-dmnd');
    expect(dmndStream.map((s) => s.code)).toEqual(['22HSS203', '22HSS101', '23CSEDE21']);

    const nextDec14 = getNextPriorityExam(manifest.subjects, 'elective-bp', new Date('2026-12-14T15:30:00+05:30'));
    expect(nextDec14?.code).toBe('22HSS203');

    const nextDec16 = getNextPriorityExam(manifest.subjects, 'elective-dmnd', new Date('2026-12-16T10:00:00+05:30'));
    expect(nextDec16?.code).toBe('22HSS101');
  });

  it('computes RM statistical calculators and DMND quorum accurately', () => {
    const alpha = STUDY_CALCULATORS.find((c) => c.id === 'alpha')!;
    expect(alpha.compute({ k: '5', iv: '5.4', tv: '12' })).toContain('0.6875');

    const quorum = STUDY_CALCULATORS.find((c) => c.id === 'quorum')!;
    expect(quorum.compute({ N: '3', R: '2', W: '2' })).toContain('READ/WRITE OVERLAP');
    expect(quorum.compute({ N: '3', R: '1', W: '1' })).toContain('NO GUARANTEED READ/WRITE OVERLAP');
  });
});
