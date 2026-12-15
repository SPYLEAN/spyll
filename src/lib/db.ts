/**
 * SPYLL IndexedDB Persistence Engine (spyll-db-v1)
 * Stores downloaded versioned subject packs, student progress, autosaved exam attempts,
 * mistake vault, SM-2 flashcard states, personal notes, Clutch schedules, and Studio drafts.
 * Includes full JSON Backup Export & Validated Import + safe storage error reporting.
 */
import {validStudySpace} from '../engines/studySpaces';
import type { ContentManifest, ElectiveChoice, FlashcardItem, SubjectPack } from '../schema/contentPack';

export type ProductMode = 'light' | 'dark' | 'reading' | 'stress';
export type StudyMode = 'standard' | 'focus' | 'simple' | 'exam_prep';
export type AskAnswerFormat =
  | 'instant'
  | 'short'
  | 'simple'
  | 'detailed'
  | 'exam_ready'
  | 'headers_only'
  | 'step_by_step'
  | 'compare';
export type ReadingFontSize = 'sm' | 'md' | 'lg' | 'xl';
export type ConfidenceLevel = 'low' | 'medium' | 'high';

export interface StudentSettings {
  mode: ProductMode;
  studyMode: StudyMode;
  askPreferredFormat: AskAnswerFormat | null;
  electiveChoice: ElectiveChoice;
  readingFontSize: ReadingFontSize;
  readingLineSpacing: 'normal' | 'relaxed' | 'spacious';
  stressShowTimer: boolean;
  reducedMotion: boolean;
}

export const DEFAULT_SETTINGS: StudentSettings = {
  mode: 'light',
  studyMode: 'standard',
  askPreferredFormat: null,
  electiveChoice: 'elective-bp',
  readingFontSize: 'md',
  readingLineSpacing: 'relaxed',
  stressShowTimer: true,
  reducedMotion: false,
};

export interface InstalledPackRecord {
  storageKey: string; // `${subjectId}@${packVersion}`
  subjectId: string;
  packVersion: string;
  sha256: string;
  bytes: number;
  installedAt: string;
  verified: boolean;
  pack: SubjectPack;
}

export interface ExamAttemptAnswer {
  questionId: string;
  selectedOptionIndex?: number; // objective MCQ
  textAnswer: string; // descriptive / numerical / code / case
  flagged: boolean;
  updatedAt: string;
}

export interface DescriptiveSelfAssessment {
  questionId: string;
  awardedMarks: number;
  maxMarks: number;
  confidence: ConfidenceLevel;
  checkedCriteria: number[];
  assessedAt: string;
}

export interface ObjectiveGradeRecord {
  questionId: string;
  selectedOptionIndex: number | undefined;
  correctOptionIndex: number;
  isCorrect: boolean;
  awardedMarks: number;
  maxMarks: number;
}

export interface ExamAttempt {
  id: string;
  subjectId: string;
  subjectCode: string;
  subjectName: string;
  packVersion: string; // Pinned to preserve exact content version during attempt
  templateId: string;
  title: string;
  officialPattern: boolean;
  seed: number;
  questionIds: string[];
  totalMarks: number;
  timed: boolean;
  durationMinutes: number;
  elapsedSeconds: number;
  startedAt: string;
  updatedAt: string;
  submittedAt?: string;
  phase: 'in_progress' | 'self_assess' | 'completed';
  currentIndex: number;
  answers: Record<string, ExamAttemptAnswer>;
  objectiveGrades: Record<string, ObjectiveGradeRecord>;
  descriptiveAssessments: Record<string, DescriptiveSelfAssessment>;
}

export type MistakeReason = 'wrong' | 'skipped' | 'low_confidence' | 'partial' | 'manual';
export type MistakeStatus = 'unresolved' | 'practicing' | 'mastered';

export interface MistakeRecord {
  id: string; // `${subjectId}::${questionId}`
  subjectId: string;
  moduleId: string;
  topicId: string;
  questionId: string;
  reason: MistakeReason;
  status: MistakeStatus;
  consecutiveConfidentPasses: number; // Requires >= 2 to graduate to mastered
  totalRetries: number;
  lastAttemptId?: string;
  lastSeenAt: string;
  createdAt: string;
  masteredAt?: string;
  recheckAfter?: string; // Mixed retention re-introduction timestamp
  practicedVariantIds: string[];
}

export interface FlashcardProgress {
  cardId: string;
  subjectId: string;
  easeFactor: number;
  intervalDays: number;
  repetitions: number;
  dueAt: string;
  lastReviewedAt: string;
  lastRating: 'again' | 'hard' | 'good' | 'easy';
  totalReviews: number;
  lapseCount: number;
}

export interface ClutchTask {
  id: string;
  kind: 'topic' | 'mistake_review' | 'practice_drill' | 'formulas' | 'break' | 'sleep';
  subjectId: string;
  moduleNumber?: number;
  topicId?: string;
  title: string;
  subtitle: string;
  estimatedMinutes: number;
  priority: 'high' | 'medium' | 'low';
  route?: string;
  completed: boolean;
  skipped: boolean;
}

export interface StudyReadingPosition { packVersion:string; anchor:string; offset:number; openSections:string[] }

export interface ClutchPlan {
  studySpace?: { name:string; objective:string; packVersion:string; updatedAt:string; elapsedSeconds:number; activeTaskId?:string; focusMinutes?:number; readingPositions?:Record<string,StudyReadingPosition> };
  id: string;
  subjectId: string;
  moduleNumber?: number;
  budgetMinutes: number;
  createdAt: string;
  honestNotice: string;
  estimatedCoveragePct: number;
  tasks: ClutchTask[];
}

export interface StudentProgressState {
  studiedTopicIds: Record<string, string>; // topicId -> ISO timestamp
  masteredQuestionIds: Record<string, string>;
  bookmarkedQuestionIds: Record<string, string>;
  bookmarkedTopicIds: Record<string, string>;
  topicNotes: Record<string, string>;
  activePackVersions: Record<string, string>; // subjectId -> active packVersion
  deferredPackUpdates: Record<string, string>; // subjectId -> staged packVersion waiting for exam completion
  customFlashcards?: Record<string, FlashcardItem[]>; // subjectId -> user-created flashcards from ASK
  bookmarkedAskIds?: Record<string, string>; // ask item id -> saved timestamp
}

export const EMPTY_PROGRESS: StudentProgressState = {
  studiedTopicIds: {},
  masteredQuestionIds: {},
  bookmarkedQuestionIds: {},
  bookmarkedTopicIds: {},
  topicNotes: {},
  activePackVersions: {},
  deferredPackUpdates: {},
  customFlashcards: {},
  bookmarkedAskIds: {},
};

export interface StudioVersionRecord {
  id: string;
  subjectId: string;
  packVersion: string;
  publishedAt: string;
  authorEmail: string;
  changeNote: string;
  status: 'draft' | 'published' | 'rolled_back';
  pack: SubjectPack;
}

export interface SpyllBackupPayload {
  schemaVersion: 'spyll.backup.v1';
  exportedAt: string;
  settings: StudentSettings;
  progress: StudentProgressState;
  attempts: ExamAttempt[];
  mistakes: MistakeRecord[];
  flashcards: FlashcardProgress[];
  clutchPlans: ClutchPlan[];
}

const DB_NAME = 'spyll-academic-os';
const DB_VERSION = 2;

const STORES = {
  packs: 'packs',
  meta: 'meta',
  attempts: 'attempts',
  mistakes: 'mistakes',
  flashcards: 'flashcards',
  clutchPlans: 'clutchPlans',
  studioVersions: 'studioVersions',
  spillQueue: 'spillQueue',
  spillHistory: 'spillHistory',
  spillStudioInbox: 'spillStudioInbox',
  spillChangelog: 'spillChangelog',
} as const;

let dbPromise: Promise<IDBDatabase> | null = null;

export function resetDbConnectionForTests(): void {
  dbPromise = null;
}

export function openSpyllDb(): Promise<IDBDatabase> {
  if (dbPromise) return dbPromise;
  dbPromise = new Promise((resolve, reject) => {
    if (typeof indexedDB === 'undefined') {
      reject(new Error('IndexedDB is not available in this browser environment.'));
      return;
    }
    const req = indexedDB.open(DB_NAME, DB_VERSION);
    req.onupgradeneeded = () => {
      const db = req.result;
      if (!db.objectStoreNames.contains(STORES.packs)) {
        const s = db.createObjectStore(STORES.packs, { keyPath: 'storageKey' });
        s.createIndex('by_subject', 'subjectId', { unique: false });
      }
      if (!db.objectStoreNames.contains(STORES.meta)) {
        db.createObjectStore(STORES.meta, { keyPath: 'key' });
      }
      if (!db.objectStoreNames.contains(STORES.attempts)) {
        const s = db.createObjectStore(STORES.attempts, { keyPath: 'id' });
        s.createIndex('by_subject', 'subjectId', { unique: false });
      }
      if (!db.objectStoreNames.contains(STORES.mistakes)) {
        const s = db.createObjectStore(STORES.mistakes, { keyPath: 'id' });
        s.createIndex('by_subject', 'subjectId', { unique: false });
      }
      if (!db.objectStoreNames.contains(STORES.flashcards)) {
        const s = db.createObjectStore(STORES.flashcards, { keyPath: 'cardId' });
        s.createIndex('by_subject', 'subjectId', { unique: false });
      }
      if (!db.objectStoreNames.contains(STORES.clutchPlans)) {
        db.createObjectStore(STORES.clutchPlans, { keyPath: 'id' });
      }
      if (!db.objectStoreNames.contains(STORES.studioVersions)) {
        db.createObjectStore(STORES.studioVersions, { keyPath: 'id' });
      }
      if (!db.objectStoreNames.contains(STORES.spillQueue)) {
        db.createObjectStore(STORES.spillQueue, { keyPath: 'clientSubmissionId' });
      }
      if (!db.objectStoreNames.contains(STORES.spillHistory)) {
        db.createObjectStore(STORES.spillHistory, { keyPath: 'referenceCode' });
      }
      if (!db.objectStoreNames.contains(STORES.spillStudioInbox)) {
        db.createObjectStore(STORES.spillStudioInbox, { keyPath: 'id' });
      }
      if (!db.objectStoreNames.contains(STORES.spillChangelog)) {
        db.createObjectStore(STORES.spillChangelog, { keyPath: 'id' });
      }
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => {
      dbPromise = null;
      reject(req.error ?? new Error('Failed to open IndexedDB storage.'));
    };
  });
  return dbPromise;
}

async function txGet<T>(storeName: string, key: IDBValidKey): Promise<T | undefined> {
  const db = await openSpyllDb();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(storeName, 'readonly');
    const req = tx.objectStore(storeName).get(key);
    req.onsuccess = () => resolve(req.result as T | undefined);
    req.onerror = () => reject(req.error ?? new Error(`IndexedDB read error (${storeName})`));
  });
}

async function txGetAll<T>(storeName: string): Promise<T[]> {
  const db = await openSpyllDb();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(storeName, 'readonly');
    const req = tx.objectStore(storeName).getAll();
    req.onsuccess = () => resolve((req.result as T[]) || []);
    req.onerror = () => reject(req.error ?? new Error(`IndexedDB getAll error (${storeName})`));
  });
}

async function txPut<T>(storeName: string, value: T): Promise<void> {
  const db = await openSpyllDb();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(storeName, 'readwrite');
    tx.objectStore(storeName).put(value);
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error ?? new Error(`IndexedDB write error (${storeName})`));
    tx.onabort = () => reject(tx.error ?? new Error(`Storage quota exceeded or write aborted (${storeName})`));
  });
}

async function txDelete(storeName: string, key: IDBValidKey): Promise<void> {
  const db = await openSpyllDb();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(storeName, 'readwrite');
    tx.objectStore(storeName).delete(key);
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error ?? new Error(`IndexedDB delete error (${storeName})`));
  });
}

async function txClear(storeName: string): Promise<void> {
  const db = await openSpyllDb();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(storeName, 'readwrite');
    tx.objectStore(storeName).clear();
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error ?? new Error(`IndexedDB clear error (${storeName})`));
  });
}

// Meta helpers
export async function getMeta<T>(key: string): Promise<T | undefined> {
  const row = await txGet<{ key: string; value: T }>(STORES.meta, key);
  return row?.value;
}

export async function setMeta<T>(key: string, value: T): Promise<void> {
  await txPut(STORES.meta, { key, value });
}

// Settings & Progress
export async function loadSettings(): Promise<StudentSettings> {
  const saved = await getMeta<Partial<StudentSettings>>('settings');
  return { ...DEFAULT_SETTINGS, ...saved };
}

export async function saveSettings(settings: StudentSettings): Promise<void> {
  await setMeta('settings', settings);
  try {
    localStorage.setItem('spyll.mode', settings.mode);
    localStorage.setItem('spyll.readingFontSize', settings.readingFontSize);
    localStorage.setItem('spyll.reducedMotion', String(settings.reducedMotion));
  } catch {
    // Ignore localStorage restrictions; IndexedDB remains authoritative
  }
}

export async function loadProgress(): Promise<StudentProgressState> {
  const saved = await getMeta<Partial<StudentProgressState>>('progress');
  return {
    studiedTopicIds: saved?.studiedTopicIds ?? {},
    masteredQuestionIds: saved?.masteredQuestionIds ?? {},
    bookmarkedQuestionIds: saved?.bookmarkedQuestionIds ?? {},
    bookmarkedTopicIds: saved?.bookmarkedTopicIds ?? {},
    topicNotes: saved?.topicNotes ?? {},
    activePackVersions: saved?.activePackVersions ?? {},
    deferredPackUpdates: saved?.deferredPackUpdates ?? {},
    customFlashcards: saved?.customFlashcards ?? {},
    bookmarkedAskIds: saved?.bookmarkedAskIds ?? {},
  };
}

export async function saveProgress(progress: StudentProgressState): Promise<void> {
  await setMeta('progress', progress);
}

// Manifest & Packs
export async function loadCachedManifest(): Promise<ContentManifest | undefined> {
  return getMeta<ContentManifest>('manifest');
}

export async function saveCachedManifest(manifest: ContentManifest): Promise<void> {
  await setMeta('manifest', manifest);
}

export async function saveInstalledPack(record: InstalledPackRecord): Promise<void> {
  await txPut(STORES.packs, record);
}

export async function getInstalledPack(subjectId: string, packVersion: string): Promise<InstalledPackRecord | undefined> {
  return txGet<InstalledPackRecord>(STORES.packs, `${subjectId}@${packVersion}`);
}

export async function getAllInstalledPacks(): Promise<InstalledPackRecord[]> {
  return txGetAll<InstalledPackRecord>(STORES.packs);
}

export async function deleteInstalledPack(storageKey: string): Promise<void> {
  await txDelete(STORES.packs, storageKey);
}

// Exam Attempts
export async function saveAttempt(attempt: ExamAttempt): Promise<void> {
  await txPut(STORES.attempts, attempt);
}

export async function getAttempt(id: string): Promise<ExamAttempt | undefined> {
  return txGet<ExamAttempt>(STORES.attempts, id);
}

export async function getAllAttempts(): Promise<ExamAttempt[]> {
  const all = await txGetAll<ExamAttempt>(STORES.attempts);
  return all.sort((a, b) => Date.parse(b.updatedAt) - Date.parse(a.updatedAt));
}

export async function deleteAttempt(id: string): Promise<void> {
  await txDelete(STORES.attempts, id);
}

// Mistakes
export async function saveMistake(mistake: MistakeRecord): Promise<void> {
  await txPut(STORES.mistakes, mistake);
}

export async function getAllMistakes(): Promise<MistakeRecord[]> {
  return txGetAll<MistakeRecord>(STORES.mistakes);
}

export async function deleteMistake(id: string): Promise<void> {
  await txDelete(STORES.mistakes, id);
}

// Flashcards
export async function saveFlashcardProgress(fc: FlashcardProgress): Promise<void> {
  await txPut(STORES.flashcards, fc);
}

export async function getAllFlashcardProgress(): Promise<FlashcardProgress[]> {
  return txGetAll<FlashcardProgress>(STORES.flashcards);
}

// Clutch Plans
export async function saveClutchPlan(plan: ClutchPlan): Promise<void> {
  await txPut(STORES.clutchPlans, plan);
}

export async function saveStudySpacesAtomically(plans:ClutchPlan[]):Promise<void>{
 if(!plans.length||!plans.every(validStudySpace))throw Error('Invalid study space backup');
 const db=await openSpyllDb();
 await new Promise<void>((resolve,reject)=>{const tx=db.transaction(STORES.clutchPlans,'readwrite');tx.oncomplete=()=>resolve();tx.onerror=()=>reject(tx.error??Error('Study space import failed'));tx.onabort=()=>reject(tx.error??Error('Study space import aborted'));for(const plan of plans)tx.objectStore(STORES.clutchPlans).add(plan);});
}

export async function getAllClutchPlans(): Promise<ClutchPlan[]> {
  const all = await txGetAll<ClutchPlan>(STORES.clutchPlans);
  return all.sort((a, b) => Date.parse(b.createdAt) - Date.parse(a.createdAt));
}

export async function deleteClutchPlan(id: string): Promise<void> {
  await txDelete(STORES.clutchPlans, id);
}

// Studio Sandbox Versions
export async function saveStudioVersion(rec: StudioVersionRecord): Promise<void> {
  await txPut(STORES.studioVersions, rec);
}

export async function getAllStudioVersions(): Promise<StudioVersionRecord[]> {
  const all = await txGetAll<StudioVersionRecord>(STORES.studioVersions);
  return all.sort((a, b) => Date.parse(b.publishedAt) - Date.parse(a.publishedAt));
}

// Full Backup Export & Validated Import
export async function exportLocalBackup(): Promise<SpyllBackupPayload> {
  const [settings, progress, attempts, mistakes, flashcards, clutchPlans] = await Promise.all([
    loadSettings(),
    loadProgress(),
    getAllAttempts(),
    getAllMistakes(),
    getAllFlashcardProgress(),
    getAllClutchPlans(),
  ]);
  return {
    schemaVersion: 'spyll.backup.v1',
    exportedAt: new Date().toISOString(),
    settings,
    progress,
    attempts,
    mistakes,
    flashcards,
    clutchPlans,
  };
}

export function validateBackupPayload(raw: unknown): { valid: boolean; error?: string; data?: SpyllBackupPayload } {
  if (!raw || typeof raw !== 'object') {
    return { valid: false, error: 'Backup file must be a JSON object.' };
  }
  const obj = raw as Partial<SpyllBackupPayload>;
  if (obj.schemaVersion !== 'spyll.backup.v1') {
    return { valid: false, error: `Unsupported backup schemaVersion: ${String(obj.schemaVersion)}` };
  }
  const record=(v:unknown):v is Record<string,unknown>=>!!v&&typeof v==='object'&&!Array.isArray(v);
  const keyed=(v:unknown,key:string)=>Array.isArray(v)&&v.every(row=>record(row)&&typeof row[key]==='string'&&String(row[key]).trim().length>0);
  if (!record(obj.settings)||!record(obj.progress)||!keyed(obj.attempts,'id')||!keyed(obj.mistakes,'id')) {
    return { valid:false,error:'Backup is missing valid settings, progress, attempts or mistakes.' };
  }
  for(const key of Object.keys(EMPTY_PROGRESS)){
    const value=(obj.progress as Record<string,unknown>)[key];
    if(value!==undefined&&(!record(value)||Object.keys(value).some(k=>['__proto__','constructor','prototype'].includes(k))))return {valid:false,error:'Invalid backup progress map: '+key};
    if(value!==undefined&&key!=='customFlashcards'&&Object.values(value as Record<string,unknown>).some(v=>typeof v!=='string'))return {valid:false,error:'Invalid backup progress values: '+key};
    if(value!==undefined&&key==='customFlashcards'&&Object.values(value as Record<string,unknown>).some(v=>!Array.isArray(v)))return {valid:false,error:'Invalid custom flashcards.'};
  }
  if(obj.flashcards!==undefined&&!keyed(obj.flashcards,'cardId'))return {valid:false,error:'Invalid flashcard progress.'};
  if(obj.clutchPlans!==undefined&&(!keyed(obj.clutchPlans,'id')||obj.clutchPlans.some(p=>!Array.isArray(p.tasks)||(p.studySpace&&!validStudySpace(p)))))return {valid:false,error:'Backup contains an invalid study plan.'};
  return { valid: true, data: obj as SpyllBackupPayload };
}

export async function importLocalBackup(raw: unknown, mode: 'replace' | 'merge' = 'replace'): Promise<void> {
  const check = validateBackupPayload(raw);
  if (!check.valid || !check.data) throw new Error(check.error ?? 'Invalid backup payload.');
  const data = check.data;
  const settings={...DEFAULT_SETTINGS,...data.settings};
  const db=await openSpyllDb();
  const names=[STORES.meta,STORES.attempts,STORES.mistakes,STORES.flashcards,STORES.clutchPlans];
  // A single transaction ensures a failed write cannot destroy existing progress.
  await new Promise<void>((resolve,reject)=>{
    const tx=db.transaction(names,'readwrite');
    tx.oncomplete=()=>resolve();
    tx.onerror=()=>reject(tx.error??Error('Backup restoration failed.'));
    tx.onabort=()=>reject(tx.error??Error('Backup restoration aborted; existing progress preserved.'));
    const abort=(error:unknown)=>{try{tx.abort()}catch{/* already aborted */}reject(error)};
    const write=(progress:StudentProgressState)=>{
      try{
        if(mode==='replace'){
          for(const name of names.slice(1))tx.objectStore(name).clear();
          tx.objectStore(STORES.meta).put({key:'settings',value:settings});
        }
        tx.objectStore(STORES.meta).put({key:'progress',value:progress});
        for(const a of data.attempts)tx.objectStore(STORES.attempts).put(a);
        for(const m of data.mistakes)tx.objectStore(STORES.mistakes).put(m);
        for(const fc of data.flashcards??[])tx.objectStore(STORES.flashcards).put(fc);
        for(const cp of data.clutchPlans??[])tx.objectStore(STORES.clutchPlans).put(cp);
      }catch(error){abort(error)}
    };
    if(mode==='replace')write({...EMPTY_PROGRESS,...data.progress});
    else{
      const request=tx.objectStore(STORES.meta).get('progress');
      request.onsuccess=()=>{
        try{
          const old={...EMPTY_PROGRESS,...request.result?.value} as StudentProgressState;
          const p=data.progress;
          write({
            studiedTopicIds:{...old.studiedTopicIds,...p.studiedTopicIds},
            masteredQuestionIds:{...old.masteredQuestionIds,...p.masteredQuestionIds},
            bookmarkedQuestionIds:{...old.bookmarkedQuestionIds,...p.bookmarkedQuestionIds},
            bookmarkedTopicIds:{...old.bookmarkedTopicIds,...p.bookmarkedTopicIds},
            topicNotes:{...old.topicNotes,...p.topicNotes},
            activePackVersions:{...old.activePackVersions,...p.activePackVersions},
            deferredPackUpdates:{...old.deferredPackUpdates,...p.deferredPackUpdates},
            customFlashcards:{...old.customFlashcards,...p.customFlashcards},
            bookmarkedAskIds:{...old.bookmarkedAskIds,...p.bookmarkedAskIds},
          });
        }catch(error){abort(error)}
      };
    }
  });
  if(mode==='replace')try{
    localStorage.setItem('spyll.mode',settings.mode);
    localStorage.setItem('spyll.readingFontSize',settings.readingFontSize);
    localStorage.setItem('spyll.reducedMotion',String(settings.reducedMotion));
  }catch{/* IndexedDB remains authoritative */}
}

export async function clearAllStudentData(keepPacks = true): Promise<void> {
  await Promise.all([
    txClear(STORES.attempts),
    txClear(STORES.mistakes),
    txClear(STORES.flashcards),
    txClear(STORES.clutchPlans),
  ]);
  const existing = await loadProgress();
  await saveProgress({
    ...EMPTY_PROGRESS,
    activePackVersions: keepPacks ? existing.activePackVersions : {},
  });
  if (!keepPacks) {
    await txClear(STORES.packs);
  }
}

export async function estimateStorageUsage(): Promise<{ usageBytes: number; quotaBytes: number } | null> {
  if (typeof navigator !== 'undefined' && navigator.storage?.estimate) {
    try {
      const est = await navigator.storage.estimate();
      return { usageBytes: est.usage ?? 0, quotaBytes: est.quota ?? 0 };
    } catch {
      return null;
    }
  }
  return null;
}
