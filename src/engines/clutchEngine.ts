/**
 * SPYLL Learning Engine: CLUTCH (Deterministic Last-Minute Preparation Planner)
 * Supports 15m, 30m, 1h, 2h, 3h, 6h, 1 day (1440m), and custom budgets.
 * Prioritizes unresolved mistakes, prerequisites, high-priority topics, and realistic breaks.
 * Never promises full syllabus mastery inside an unrealistic time budget.
 */
import type { SubjectPack, TopicItem } from '../schema/contentPack';
import type { ClutchPlan, ClutchTask, MistakeRecord, StudentProgressState } from '../lib/db';

export const CLUTCH_PRESETS = [
  { label: '15 min', minutes: 15, subtitle: 'Rapid header triage' },
  { label: '30 min', minutes: 30, subtitle: 'Core concepts + 2M recall' },
  { label: '1 hour', minutes: 60, subtitle: 'High-yield survival path' },
  { label: '2 hours', minutes: 120, subtitle: 'Priority modules + drill' },
  { label: '3 hours', minutes: 180, subtitle: 'Deep coverage + mock' },
  { label: '6 hours', minutes: 360, subtitle: 'Full sweep with breaks' },
  { label: '1 day', minutes: 1440, subtitle: 'Full comeback w/ sleep' },
] as const;

export function generateClutchPlan(
  pack: SubjectPack,
  budgetMinutes: number,
  progress: StudentProgressState,
  mistakes: MistakeRecord[],
  skippedTaskIds: Set<string> = new Set(),
  moduleNumber?: number
): ClutchPlan {
  const safeBudget = Math.max(1, Math.min(2880, Math.round(budgetMinutes)));
  const tasks: ClutchTask[] = [];
  let usedMinutes = 0;
  let continuousStudyMinutes = 0;

  // For >= 12 hours (e.g., 1 day), reserve realistic sleep & rest blocks
  const isFullDay = safeBudget >= 720;
  const usableStudyBudget = isFullDay ? Math.min(Math.round(safeBudget * 0.58), safeBudget - 450) : safeBudget;

  const scopedModules = pack.modules.filter(m => !moduleNumber || m.number === moduleNumber);
  const scopedTopicIds = new Set(scopedModules.flatMap(m => m.topics.map(t=>t.id)));
  const subjectMistakes = mistakes.filter(
    (m) => m.subjectId === pack.subject.id && m.status !== 'mastered' && scopedTopicIds.has(m.topicId)
  );
  const mistakeTopicIds = new Set(subjectMistakes.map((m) => m.topicId));

  // Flatten all topics and score by urgency: unresolved mistake > unstudied high priority > unstudied medium > revision
  const allTopics: TopicItem[] = scopedModules.flatMap((m) => m.topics);
  const studiedSet = new Set(Object.keys(progress.studiedTopicIds).filter(id=>scopedTopicIds.has(id)));
  const topicMap = new Map(allTopics.map((t) => [t.id, t]));

  const scoreTopic = (t: TopicItem): number => {
    let score = 0;
    if (mistakeTopicIds.has(t.id)) score += 60;
    if (!studiedSet.has(t.id)) score += 35;
    if (t.priority === 'high') score += 30;
    else if (t.priority === 'medium') score += 15;
    // Past paper / IA question density boost
    const linkedHigh = pack.questions.filter(
      (q) => q.topicId === t.id && (q.origin === 'past_paper' || q.origin === 'ia_paper')
    ).length;
    score += Math.min(25, linkedHigh * 5);
    return score;
  };

  // Topological order respecting prerequisites where practical
  const rankedTopics = [...allTopics].sort((a, b) => {
    const diff = scoreTopic(b) - scoreTopic(a);
    if (diff !== 0) return diff;
    return a.moduleNumber - b.moduleNumber || a.order - b.order;
  });

  const orderedTopics: TopicItem[] = [];
  const addedTopicIds = new Set<string>();
  const addWithPrereq = (t: TopicItem) => {
    if (addedTopicIds.has(t.id)) return;
    for (const preId of t.prerequisites) {
      const pre = topicMap.get(preId);
      if (pre && !studiedSet.has(pre.id) && !addedTopicIds.has(pre.id)) {
        addedTopicIds.add(pre.id);
        orderedTopics.push(pre);
      }
    }
    addedTopicIds.add(t.id);
    orderedTopics.push(t);
  };
  for (const t of rankedTopics) addWithPrereq(t);

  const maybeInsertBreak = (nextTaskMins: number) => {
    if (safeBudget < 90) return;
    if (continuousStudyMinutes >= 50 && usedMinutes + 10 + nextTaskMins <= usableStudyBudget) {
      tasks.push({
        id: `break-${tasks.length + 1}`,
        kind: 'break',
        subjectId: pack.subject.id,
        title: 'Short reset break (water, stretch, eyes off screen)',
        subtitle: 'Keeps recall sharp and prevents fatigue.',
        estimatedMinutes: 10,
        priority: 'medium',
        completed: false,
        skipped: false,
      });
      usedMinutes += 10;
      continuousStudyMinutes = 0;
    }
  };

  // 1. If unresolved mistakes exist and budget allows, schedule a focused Mistake Loop first
  if (!moduleNumber && subjectMistakes.length > 0 && !skippedTaskIds.has('clutch-mistakes')) {
    const mins = Math.min(safeBudget <= 30 ? 8 : 15, Math.max(8, subjectMistakes.length * 4));
    if (usedMinutes + mins <= usableStudyBudget) {
      tasks.push({
        id: 'clutch-mistakes',
        kind: 'mistake_review',
        subjectId: pack.subject.id,
        title: `Clear ${subjectMistakes.length} unresolved mistake${subjectMistakes.length > 1 ? 's' : ''} in Loop`,
        subtitle: 'Fix known weak spots before adding new material.',
        estimatedMinutes: mins,
        priority: 'high',
        route: `/loop?subject=${encodeURIComponent(pack.subject.id)}`,
        completed: false,
        skipped: false,
      });
      usedMinutes += mins;
      continuousStudyMinutes += mins;
    }
  }

  // 2. If subject has formulas/frameworks (e.g. RM), include a compact formula/header pass
  if (!moduleNumber && safeBudget >= 15 && pack.formulas.length > 0 && !skippedTaskIds.has('clutch-formulas')) {
    const fMins = safeBudget <= 30 ? 5 : 10;
    if (usedMinutes + fMins <= usableStudyBudget) {
      tasks.push({
        id: 'clutch-formulas',
        kind: 'formulas',
        subjectId: pack.subject.id,
        title: `Review ${pack.formulas.length} core formulas & answer frameworks`,
        subtitle: 'High-leverage points for numericals and 10-mark structure.',
        estimatedMinutes: fMins,
        priority: 'high',
        route: `/subject/${pack.subject.id}/module/5?tab=formulas`,
        completed: false,
        skipped: false,
      });
      usedMinutes += fMins;
      continuousStudyMinutes += fMins;
    }
  }

  // Reserve space for a closing practice drill if budget >= 45 min
  const reserveDrillMins =
    safeBudget >= 180 ? 35 : safeBudget >= 90 ? 20 : safeBudget >= 45 ? 12 : safeBudget >= 15 ? 5 : 0;
  const topicBudgetCap = Math.max(0, usableStudyBudget - reserveDrillMins);

  // 3. Fill with highest-value topics
  let topicsIncluded = 0;
  for (const t of orderedTopics) {
    const taskId = `clutch-topic-${t.id}`;
    if (skippedTaskIds.has(taskId)) continue;
    const est = safeBudget <= 60 ? Math.min(safeBudget <= 10 ? 3 : 8, Math.max(1,t.estimatedMinutes), topicBudgetCap) : t.estimatedMinutes;
    if (usedMinutes + est > topicBudgetCap) continue;

    maybeInsertBreak(est);
    if (usedMinutes + est > topicBudgetCap) break;

    const isWeak = mistakeTopicIds.has(t.id);
    tasks.push({
      id: taskId,
      kind: 'topic',
      subjectId: pack.subject.id,
      moduleNumber: t.moduleNumber,
      topicId: t.id,
      title: `M${t.moduleNumber}: ${t.title}`,
      subtitle: isWeak
        ? 'Linked to unresolved mistakes — review explanation & headers.'
        : safeBudget <= 60
        ? 'Quick Revision depth: focus on definition, headers & 1 example.'
        : `Module ${t.moduleNumber} · ${t.questionIds.length} linked exam questions.`,
      estimatedMinutes: est,
      priority: isWeak || t.priority === 'high' ? 'high' : 'medium',
      route: `/subject/${pack.subject.id}/module/${t.moduleNumber}?topic=${encodeURIComponent(t.id)}&depth=${safeBudget <= 60 ? 'quick' : 'full'}`,
      completed: false,
      skipped: false,
    });
    usedMinutes += est;
    continuousStudyMinutes += est;
    topicsIncluded++;
  }

  // 4. Add closing timed practice check
  if (reserveDrillMins > 0 && !skippedTaskIds.has('clutch-drill')) {
    maybeInsertBreak(reserveDrillMins);
    if (usedMinutes + reserveDrillMins <= usableStudyBudget) tasks.push({
      id: 'clutch-drill',
      kind: 'practice_drill',
      subjectId: pack.subject.id,
      title:
        reserveDrillMins >= 30
          ? 'Attempt a 50-Mark Practice Mock without notes'
          : safeBudget <= 60 ? 'Quick MCQ recall check' : 'Quick 2-Mark & 5-Mark active recall drill',
      subtitle: safeBudget <= 60 ? 'Use a short practice set; stop when your allotted time ends and review the misses.' : 'Self-assess honestly against model answers; send misses to Loop.',
      estimatedMinutes: reserveDrillMins,
      priority: 'high',
      route: safeBudget <= 60 ? `/subject/${pack.subject.id}/quiz${moduleNumber ? '?mod='+moduleNumber : ''}` : `/subject/${pack.subject.id}/exam/new${moduleNumber ? '?mod='+moduleNumber : ''}`,
      completed: false,
      skipped: false,
    });
    if (usedMinutes + reserveDrillMins <= usableStudyBudget) usedMinutes += reserveDrillMins;
  }

  // 5. Add realistic sleep block for 1-day plans
  if (isFullDay) {
    tasks.push({
      id: 'clutch-sleep',
      kind: 'sleep',
      subjectId: pack.subject.id,
      title: 'Protected sleep & pre-exam meal (7–8 hours)',
      subtitle: 'Memory consolidation happens during sleep — never skip rest before a 9:00 AM exam.',
      estimatedMinutes: 450,
      priority: 'high',
      completed: false,
      skipped: false,
    });
  }

  const totalTopics = Math.max(1, allTopics.length);
  const estimatedCoveragePct = Math.min(
    100,
    Math.round(new Set([...studiedSet,...tasks.filter(t=>t.kind==='topic').map(t=>t.topicId)]).size / totalTopics * 100)
  );

  let honestNotice: string;
  if (safeBudget <= 30) {
    honestNotice = `In ${safeBudget} minutes you cannot master all ${allTopics.length} topics — this triage targets the ${topicsIncluded} highest-yield concepts and key headers only.`;
  } else if (safeBudget <= 60) {
    honestNotice = `A ${safeBudget===60?'1-hour':safeBudget+'-minute'} Clutch plan schedules ${topicsIncluded} prioritized concepts. Estimated syllabus footprint, including previously studied topics: ${estimatedCoveragePct}%. Focus on structured headings and definitions rather than cramming everything.`;
  } else if (isFullDay) {
    honestNotice = `Full-day comeback schedule includes rest breaks and protected sleep so you arrive steady for the 9:00 AM exam. Complete, skip, or recalculate anytime.`;
  } else {
    honestNotice = `Realistic ${safeBudget}-minute plan scheduling ${topicsIncluded} high-priority topics with built-in breaks and a self-check drill.`;
  }

  return {
    id: `clutch-${pack.subject.id}-${safeBudget}${moduleNumber ? '-m'+moduleNumber : ''}`,
    moduleNumber,
    subjectId: pack.subject.id,
    budgetMinutes: safeBudget,
    createdAt: new Date().toISOString(),
    honestNotice,
    estimatedCoveragePct,
    tasks,
  };
}
