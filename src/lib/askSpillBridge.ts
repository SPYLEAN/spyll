/**
 * Lightweight, privacy-safe bridge for ASK -> SPILL handoffs and contextual ASK opening.
 * Only forwards explicit user-approved context (question, subject/module/topic, format, version);
 * never transmits private search history or study answers.
 */
import type { AskAnswerFormat } from './db';
import type { SpillCategory } from '../schema/spill';

export interface SpillPrefillRequest {
  category: SpillCategory;
  message: string;
  subjectId?: string;
  moduleNumber?: number;
  topicId?: string;
  questionId?: string;
  requestedFormat?: AskAnswerFormat;
  contentVersion?: string;
}

export interface AskContextOpenRequest {
  initialQuery?: string;
  subjectId?: string;
  moduleNumber?: number;
  topicId?: string;
  topicTitle?: string;
  questionId?: string;
}

type SpillListener = (req: SpillPrefillRequest) => void;
type AskListener = (req: AskContextOpenRequest) => void;

const spillListeners = new Set<SpillListener>();
const askListeners = new Set<AskListener>();

export function subscribeSpillPrefill(fn: SpillListener): () => void {
  spillListeners.add(fn);
  return () => spillListeners.delete(fn);
}

export function triggerSpillPrefill(req: SpillPrefillRequest): void {
  for (const fn of spillListeners) fn(req);
}

export function subscribeAskDrawer(fn: AskListener): () => void {
  askListeners.add(fn);
  return () => askListeners.delete(fn);
}

export function triggerAskDrawer(req: AskContextOpenRequest): void {
  for (const fn of askListeners) fn(req);
}
