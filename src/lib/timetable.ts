/**
 * Dynamic Asia/Kolkata examination timetable engine.
 * Calculates examination status, relative timing, and countdowns dynamically
 * from ISO dates — never hardcodes phrases like "tomorrow".
 */
import type { ElectiveChoice, ManifestSubjectEntry, SubjectStream } from '../schema/contentPack';

export type ExamTimingStatus = 'upcoming' | 'today' | 'in_progress' | 'completed';

export interface ExamScheduleStatus {
  status: ExamTimingStatus;
  msUntilStart: number;
  msUntilEnd: number;
  daysDifference: number;
  relativeLabel: string;
  countdownLabel: string;
  formattedDate: string;
  formattedWindow: string;
}

const IST_TIMEZONE = 'Asia/Kolkata';
// Intl formatter construction is expensive on low-end phones. Reuse instances across renders.
let dateKeyFormatter:Intl.DateTimeFormat|undefined;
const getDateKeyFormatter=()=>(dateKeyFormatter??=new Intl.DateTimeFormat('en-CA',{timeZone:IST_TIMEZONE,year:'numeric',month:'2-digit',day:'2-digit'}));
let dateFormatter:Intl.DateTimeFormat|undefined;
const getDateFormatter=()=>(dateFormatter??=new Intl.DateTimeFormat('en-IN',{timeZone:IST_TIMEZONE,weekday:'short',day:'numeric',month:'short',year:'numeric'}));
let timeFormatter:Intl.DateTimeFormat|undefined;
const getTimeFormatter=()=>(timeFormatter??=new Intl.DateTimeFormat('en-IN',{timeZone:IST_TIMEZONE,hour:'numeric',minute:'2-digit',hour12:true}));
let hourFormatter:Intl.DateTimeFormat|undefined;
const getHourFormatter=()=>(hourFormatter??=new Intl.DateTimeFormat('en-GB',{timeZone:IST_TIMEZONE,hour:'2-digit',hour12:false}));

function istDateKey(date: Date): string {
  const parts = getDateKeyFormatter().formatToParts(date);
  const y = parts.find((p) => p.type === 'year')?.value ?? '2026';
  const m = parts.find((p) => p.type === 'month')?.value ?? '12';
  const d = parts.find((p) => p.type === 'day')?.value ?? '14';
  return `${y}-${m}-${d}`;
}

function daysBetweenKeys(fromKey: string, toKey: string): number {
  const a = Date.parse(`${fromKey}T00:00:00Z`);
  const b = Date.parse(`${toKey}T00:00:00Z`);
  return Math.round((b - a) / 86_400_000);
}

export function formatExamDateIst(iso: string): string {
  const d = new Date(iso);
  return getDateFormatter().format(d);
}

export function formatExamTimeIst(iso: string): string {
  const d = new Date(iso);
  return getTimeFormatter().format(d)
    .toUpperCase();
}

export function computeExamStatus(
  examStartIso: string,
  examEndIso: string,
  now: Date = new Date()
): ExamScheduleStatus {
  const startMs = Date.parse(examStartIso);
  const endMs = Date.parse(examEndIso);
  const nowMs = now.getTime();
  const msUntilStart = startMs - nowMs;
  const msUntilEnd = endMs - nowMs;

  const todayKey = istDateKey(now);
  const examKey = istDateKey(new Date(startMs));
  const daysDifference = daysBetweenKeys(todayKey, examKey);

  let status: ExamTimingStatus;
  if (nowMs >= endMs) {
    status = 'completed';
  } else if (nowMs >= startMs && nowMs < endMs) {
    status = 'in_progress';
  } else if (daysDifference === 0) {
    status = 'today';
  } else {
    status = 'upcoming';
  }

  let relativeLabel: string;
  if (status === 'in_progress') {
    relativeLabel = 'In progress now';
  } else if (status === 'completed') {
    const daysAgo = Math.abs(daysDifference);
    relativeLabel =
      daysAgo === 0 ? 'Completed today' : daysAgo === 1 ? 'Completed 1 day ago' : `Completed ${daysAgo} days ago`;
  } else if (daysDifference === 0) {
    relativeLabel = 'Today';
  } else if (daysDifference === 1) {
    relativeLabel = 'Next day (1 day left)';
  } else {
    relativeLabel = `In ${daysDifference} days`;
  }

  let countdownLabel: string;
  if (status === 'completed') {
    countdownLabel = 'Finished';
  } else if (status === 'in_progress') {
    const minsLeft = Math.max(1, Math.ceil(msUntilEnd / 60_000));
    countdownLabel = `${minsLeft}m left in paper`;
  } else {
    const totalMinutes = Math.max(0, Math.floor(msUntilStart / 60_000));
    const days = Math.floor(totalMinutes / 1440);
    const hours = Math.floor((totalMinutes % 1440) / 60);
    const mins = totalMinutes % 60;
    if (days > 0) {
      countdownLabel = `${days}d ${hours}h ${mins}m`;
    } else if (hours > 0) {
      countdownLabel = `${hours}h ${mins}m`;
    } else {
      countdownLabel = `${mins}m`;
    }
  }

  return {
    status,
    msUntilStart,
    msUntilEnd,
    daysDifference,
    relativeLabel,
    countdownLabel,
    formattedDate: formatExamDateIst(examStartIso),
    formattedWindow: `${formatExamTimeIst(examStartIso)} – ${formatExamTimeIst(examEndIso)} IST`,
  };
}

export function matchesElectiveStream(subjectStream: SubjectStream, choice: ElectiveChoice): boolean {
  if (subjectStream === 'core') return true;
  if (choice === 'both') return true;
  return subjectStream === choice;
}

export function filterSubjectsByStream<T extends { stream: SubjectStream }>(
  subjects: T[],
  choice: ElectiveChoice
): T[] {
  return subjects.filter((s) => matchesElectiveStream(s.stream, choice));
}

export function getNextPriorityExam(
  subjects: ManifestSubjectEntry[],
  choice: ElectiveChoice,
  now: Date = new Date()
): (ManifestSubjectEntry & { schedule: ExamScheduleStatus }) | null {
  const relevant = filterSubjectsByStream(subjects, choice)
    .map((s) => ({ ...s, schedule: computeExamStatus(s.examStartIso, s.examEndIso, now) }))
    .sort((a, b) => Date.parse(a.examStartIso) - Date.parse(b.examStartIso));

  const activeOrUpcoming = relevant.find((s) => s.schedule.status !== 'completed');
  return activeOrUpcoming ?? relevant[0] ?? null;
}

export function getDynamicGreeting(now: Date = new Date()): string {
  const hourStr = getHourFormatter().format(now);
  const h = Number(hourStr);
  if (h < 12) return 'Good morning';
  if (h < 17) return 'Good afternoon';
  return 'Good evening';
}
