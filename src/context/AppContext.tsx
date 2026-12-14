/**
 * Central reactive state provider for SPYLL.
 * Persists every change immediately to IndexedDB; never resets exam attempts or progress
 * when switching between Light, Dark, Reading, and Stress modes.
 */
import React, { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import type { ContentManifest, ElectiveChoice, FlashcardItem, SubjectPack } from '../schema/contentPack';
import {
  clearAllStudentData,
  DEFAULT_SETTINGS,
  EMPTY_PROGRESS,
  exportLocalBackup,
  getAllAttempts,
  getAllClutchPlans,
  getAllFlashcardProgress,
  getAllInstalledPacks,
  getAllMistakes,
  importLocalBackup,
  loadProgress,
  loadSettings,
  saveAttempt,
  saveClutchPlan,
  saveFlashcardProgress,
  saveMistake,
  saveProgress,
  saveSettings,
  type ClutchPlan,
  type ExamAttempt,
  type FlashcardProgress,
  type InstalledPackRecord,
  type MistakeRecord,
  type ProductMode,
  type SpyllBackupPayload,
  type StudentProgressState,
  type StudentSettings,
} from '../lib/db';
import {
  applyDeferredPackUpdate,
  downloadSubjectPackAtomic,
  fetchAndCacheManifest,
  importLocalSubjectPack,
  removeSubjectFromOfflineStorage,
  type DownloadProgressEvent,
} from '../lib/packManager';
import { getNextPriorityExam } from '../lib/timetable';

interface AppContextValue {
  ready: boolean;
  isOnline: boolean;
  storageError: string | null;
  manifest: ContentManifest | null;
  manifestSource: 'network' | 'cache' | null;
  installedRecords: InstalledPackRecord[];
  activePacks: Record<string, SubjectPack>; // subjectId -> active SubjectPack
  downloads: Record<string, DownloadProgressEvent>;
  settings: StudentSettings;
  progress: StudentProgressState;
  attempts: ExamAttempt[];
  mistakes: MistakeRecord[];
  flashcardProgress: Map<string, FlashcardProgress>;
  clutchPlans: ClutchPlan[];
  searchOpen: boolean;
  setSearchOpen: (open: boolean) => void;
  searchInitialQuery: string;
  openSearchWithQuery: (q: string) => void;

  // Actions
  setMode: (mode: ProductMode) => void;
  updateSettings: (patch: Partial<StudentSettings>) => void;
  setElectiveChoice: (choice: ElectiveChoice) => void;
  refreshManifest: () => Promise<void>;
  downloadSubject: (subjectId: string) => Promise<SubjectPack | null>;
  cancelDownload: (subjectId: string) => void;
  removeSubject: (subjectId: string) => Promise<void>;
  importPackJson: (raw: unknown) => Promise<InstalledPackRecord>;
  ensurePackLoaded: (subjectId: string) => Promise<SubjectPack | null>;
  getPackByVersion: (subjectId: string, version: string) => SubjectPack | null;

  // Progress & Engines
  toggleTopicStudied: (topicId: string) => void;
  toggleTopicBookmark: (topicId: string) => void;
  toggleQuestionBookmark: (questionId: string) => void;
  toggleQuestionMastered: (questionId: string) => void;
  toggleAskBookmark: (askEntryId: string) => void;
  addCustomFlashcard: (subjectId: string, card: FlashcardItem) => void;
  saveTopicNote: (topicId: string, note: string) => void;
  upsertAttempt: (attempt: ExamAttempt) => Promise<void>;
  upsertMistakes: (records: MistakeRecord[]) => Promise<void>;
  upsertFlashcardProgress: (rec: FlashcardProgress) => Promise<void>;
  upsertClutchPlan: (plan: ClutchPlan) => Promise<void>;
  exportBackup: () => Promise<SpyllBackupPayload>;
  importBackup: (raw: unknown, mode: 'replace' | 'merge') => Promise<void>;
  resetProgress: (keepPacks: boolean) => Promise<void>;
}

const AppContext = createContext<AppContextValue | null>(null);

function applyDocumentTheme(settings: StudentSettings) {
  if (typeof document === 'undefined') return;
  const root = document.documentElement;
  root.setAttribute('data-mode', settings.mode);
  root.setAttribute('data-reading-size', settings.readingFontSize);
  root.setAttribute('data-reading-spacing', settings.readingLineSpacing);
  root.setAttribute('data-reduced-motion', String(settings.reducedMotion));
  const themeMeta = document.querySelector('meta[name="theme-color"]');
  if (themeMeta) {
    const colorMap: Record<ProductMode, string> = {
      light: '#1460FF',
      dark: '#0B0F2A',
      reading: '#FAF5EA',
      stress: '#9E1F6B',
    };
    themeMeta.setAttribute('content', colorMap[settings.mode]);
  }
}

export function AppProvider({ children }: { children: React.ReactNode }) {
  const [ready, setReady] = useState(false);
  const [isOnline, setIsOnline] = useState(() => (typeof navigator !== 'undefined' ? navigator.onLine : true));
  const [storageError, setStorageError] = useState<string | null>(null);
  const [manifest, setManifest] = useState<ContentManifest | null>(null);
  const [manifestSource, setManifestSource] = useState<'network' | 'cache' | null>(null);
  const [installedRecords, setInstalledRecords] = useState<InstalledPackRecord[]>([]);
  const [downloads, setDownloads] = useState<Record<string, DownloadProgressEvent>>({});
  const [settings, setSettings] = useState<StudentSettings>(DEFAULT_SETTINGS);
  const [progress, setProgress] = useState<StudentProgressState>(EMPTY_PROGRESS);
  const [attempts, setAttempts] = useState<ExamAttempt[]>([]);
  const [mistakes, setMistakes] = useState<MistakeRecord[]>([]);
  const [flashcardList, setFlashcardList] = useState<FlashcardProgress[]>([]);
  const [clutchPlans, setClutchPlans] = useState<ClutchPlan[]>([]);
  const [searchOpen, setSearchOpen] = useState(false);
  const [searchInitialQuery, setSearchInitialQuery] = useState('');

  const abortControllers = useRef<Record<string, AbortController>>({});

  useEffect(() => {
    const onOnline = () => setIsOnline(true);
    const onOffline = () => setIsOnline(false);
    window.addEventListener('online', onOnline);
    window.addEventListener('offline', onOffline);
    return () => {
      window.removeEventListener('online', onOnline);
      window.removeEventListener('offline', onOffline);
    };
  }, []);

  // Global Cmd/Ctrl+K search shortcut
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setSearchOpen((prev) => !prev);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  const hydrateFromDb = useCallback(async () => {
    try {
      const [s, p, recs, atts, mks, fcs, plans] = await Promise.all([
        loadSettings(),
        loadProgress(),
        getAllInstalledPacks(),
        getAllAttempts(),
        getAllMistakes(),
        getAllFlashcardProgress(),
        getAllClutchPlans(),
      ]);
      setSettings(s);
      applyDocumentTheme(s);
      setProgress(p);
      setInstalledRecords(recs);
      setAttempts(atts);
      setMistakes(mks);
      setFlashcardList(fcs);
      setClutchPlans(plans);
      setStorageError(null);
      return { s, p, recs };
    } catch (err) {
      setStorageError(
        err instanceof Error
          ? err.message
          : 'Local storage unavailable. Progress may not persist after reload.'
      );
      return null;
    }
  }, []);

  useEffect(() => {
    let active = true;
    (async () => {
      const dbState = await hydrateFromDb();
      let loadedManifest: ContentManifest | null = null;
      try {
        const res = await fetchAndCacheManifest();
        if (!active) return;
        loadedManifest = res.manifest;
        setManifest(res.manifest);
        setManifestSource(res.source);
      } catch {
        // Offline with no cached manifest yet
      }
      if (!active) return;
      setReady(true);

      // Automatically pre-install the immediate priority exam (Research Methodology) if online and not yet downloaded
      if (loadedManifest && dbState) {
        const nextExam = getNextPriorityExam(loadedManifest.subjects, dbState.s.electiveChoice);
        const targetId = nextExam?.id ?? loadedManifest.subjects[0]?.id;
        if (targetId && !dbState.recs.some((r) => r.subjectId === targetId) && navigator.onLine) {
          const entry = loadedManifest.subjects.find((x) => x.id === targetId);
          if (entry) {
            try {
              await downloadSubjectPackAtomic(entry, (ev) => {
                if (active) setDownloads((prev) => ({ ...prev, [entry.id]: ev }));
              });
              if (active) await hydrateFromDb();
            } catch {
              // Silent background pre-fetch failure; user can retry in Offline Downloads
            }
          }
        }
      }
    })();
    return () => {
      active = false;
    };
  }, [hydrateFromDb]);

  const activePacks = useMemo(() => {
    const map: Record<string, SubjectPack> = {};
    for (const rec of installedRecords) {
      const activeVer = progress.activePackVersions[rec.subjectId];
      if (!activeVer || rec.packVersion === activeVer) {
        map[rec.subjectId] = rec.pack;
      }
    }
    // Fallback if activePackVersions points to a missing version
    for (const rec of installedRecords) {
      if (!map[rec.subjectId]) map[rec.subjectId] = rec.pack;
    }
    return map;
  }, [installedRecords, progress.activePackVersions]);

  const flashcardProgress = useMemo(() => {
    return new Map(flashcardList.map((f) => [f.cardId, f]));
  }, [flashcardList]);

  const updateSettings = useCallback((patch: Partial<StudentSettings>) => {
    setSettings((prev) => {
      const next = { ...prev, ...patch };
      applyDocumentTheme(next);
      saveSettings(next).catch((err) =>
        setStorageError(err instanceof Error ? err.message : 'Failed to save settings.')
      );
      return next;
    });
  }, []);

  const setMode = useCallback((mode: ProductMode) => updateSettings({ mode }), [updateSettings]);
  const setElectiveChoice = useCallback(
    (electiveChoice: ElectiveChoice) => updateSettings({ electiveChoice }),
    [updateSettings]
  );

  const refreshManifest = useCallback(async () => {
    const res = await fetchAndCacheManifest();
    setManifest(res.manifest);
    setManifestSource(res.source);
  }, []);

  const downloadSubject = useCallback(
    async (subjectId: string): Promise<SubjectPack | null> => {
      let currentManifest = manifest;
      if (!currentManifest) {
        try {
          const res = await fetchAndCacheManifest();
          currentManifest = res.manifest;
          setManifest(res.manifest);
          setManifestSource(res.source);
        } catch {
          throw new Error('Cannot reach content manifest while offline.');
        }
      }
      const entry = currentManifest.subjects.find((s) => s.id === subjectId);
      if (!entry) throw new Error(`Subject ${subjectId} not found in manifest.`);

      abortControllers.current[subjectId]?.abort();
      const ctrl = new AbortController();
      abortControllers.current[subjectId] = ctrl;

      try {
        const { record } = await downloadSubjectPackAtomic(
          entry,
          (ev) => setDownloads((prev) => ({ ...prev, [subjectId]: ev })),
          ctrl.signal
        );
        await hydrateFromDb();
        return record.pack;
      } catch (err) {
        const msg =
          err instanceof DOMException && err.name === 'AbortError'
            ? 'Download cancelled safely — no partial data saved.'
            : err instanceof Error
            ? err.message
            : 'Download interrupted.';
        setDownloads((prev) => ({
          ...prev,
          [subjectId]: {
            subjectId,
            loadedBytes: 0,
            totalBytes: entry.bytes,
            percent: 0,
            stage: 'error',
            message: msg,
          },
        }));
        throw err;
      } finally {
        delete abortControllers.current[subjectId];
      }
    },
    [manifest, hydrateFromDb]
  );

  const cancelDownload = useCallback((subjectId: string) => {
    abortControllers.current[subjectId]?.abort();
  }, []);

  const removeSubject = useCallback(
    async (subjectId: string) => {
      await removeSubjectFromOfflineStorage(subjectId);
      await hydrateFromDb();
    },
    [hydrateFromDb]
  );

  const importPackJson = useCallback(
    async (raw: unknown): Promise<InstalledPackRecord> => {
      const rec = await importLocalSubjectPack(raw);
      await hydrateFromDb();
      return rec;
    },
    [hydrateFromDb]
  );

  const ensurePackLoaded = useCallback(
    async (subjectId: string): Promise<SubjectPack | null> => {
      if (activePacks[subjectId]) return activePacks[subjectId]!;
      return downloadSubject(subjectId);
    },
    [activePacks, downloadSubject]
  );

  const getPackByVersion = useCallback(
    (subjectId: string, version: string): SubjectPack | null => {
      const exact = installedRecords.find(
        (r) => r.subjectId === subjectId && r.packVersion === version
      );
      if (exact) return exact.pack;
      return activePacks[subjectId] ?? null;
    },
    [installedRecords, activePacks]
  );

  const mutateProgress = useCallback((updater: (prev: StudentProgressState) => StudentProgressState) => {
    setProgress((prev) => {
      const next = updater(prev);
      saveProgress(next).catch((err) =>
        setStorageError(err instanceof Error ? err.message : 'Failed to save progress.')
      );
      return next;
    });
  }, []);

  const toggleTopicStudied = useCallback(
    (topicId: string) =>
      mutateProgress((prev) => {
        const next = { ...prev.studiedTopicIds };
        if (next[topicId]) delete next[topicId];
        else next[topicId] = new Date().toISOString();
        return { ...prev, studiedTopicIds: next };
      }),
    [mutateProgress]
  );

  const toggleTopicBookmark = useCallback(
    (topicId: string) =>
      mutateProgress((prev) => {
        const next = { ...prev.bookmarkedTopicIds };
        if (next[topicId]) delete next[topicId];
        else next[topicId] = new Date().toISOString();
        return { ...prev, bookmarkedTopicIds: next };
      }),
    [mutateProgress]
  );

  const toggleQuestionBookmark = useCallback(
    (questionId: string) =>
      mutateProgress((prev) => {
        const next = { ...prev.bookmarkedQuestionIds };
        if (next[questionId]) delete next[questionId];
        else next[questionId] = new Date().toISOString();
        return { ...prev, bookmarkedQuestionIds: next };
      }),
    [mutateProgress]
  );

  const toggleQuestionMastered = useCallback(
    (questionId: string) =>
      mutateProgress((prev) => {
        const next = { ...prev.masteredQuestionIds };
        if (next[questionId]) delete next[questionId];
        else next[questionId] = new Date().toISOString();
        return { ...prev, masteredQuestionIds: next };
      }),
    [mutateProgress]
  );

  const toggleAskBookmark = useCallback(
    (askEntryId: string) =>
      mutateProgress((prev) => {
        const next = { ...(prev.bookmarkedAskIds ?? {}) };
        if (next[askEntryId]) delete next[askEntryId];
        else next[askEntryId] = new Date().toISOString();
        return { ...prev, bookmarkedAskIds: next };
      }),
    [mutateProgress]
  );

  const addCustomFlashcard = useCallback(
    (subjectId: string, card: FlashcardItem) =>
      mutateProgress((prev) => {
        const existing = prev.customFlashcards?.[subjectId] ?? [];
        if (existing.some((c) => c.id === card.id || c.front === card.front)) return prev;
        return {
          ...prev,
          customFlashcards: {
            ...(prev.customFlashcards ?? {}),
            [subjectId]: [card, ...existing],
          },
        };
      }),
    [mutateProgress]
  );

  const saveTopicNote = useCallback(
    (topicId: string, note: string) =>
      mutateProgress((prev) => {
        const next = { ...prev.topicNotes };
        if (!note.trim()) delete next[topicId];
        else next[topicId] = note;
        return { ...prev, topicNotes: next };
      }),
    [mutateProgress]
  );

  const upsertAttempt = useCallback(async (attempt: ExamAttempt) => {
    await saveAttempt(attempt);
    setAttempts((prev) => {
      const rest = prev.filter((a) => a.id !== attempt.id);
      return [attempt, ...rest].sort((a, b) => Date.parse(b.updatedAt) - Date.parse(a.updatedAt));
    });
    if (attempt.phase !== 'in_progress') {
      const applied = await applyDeferredPackUpdate(attempt.subjectId);
      if (applied) await hydrateFromDb();
    }
  }, [hydrateFromDb]);

  const upsertMistakes = useCallback(async (records: MistakeRecord[]) => {
    for (const rec of records) {
      await saveMistake(rec);
    }
    setMistakes((prev) => {
      const map = new Map(prev.map((m) => [m.id, m]));
      for (const rec of records) map.set(rec.id, rec);
      return [...map.values()];
    });
  }, []);

  const upsertFlashcardProgress = useCallback(async (rec: FlashcardProgress) => {
    await saveFlashcardProgress(rec);
    setFlashcardList((prev) => {
      const rest = prev.filter((f) => f.cardId !== rec.cardId);
      return [...rest, rec];
    });
  }, []);

  const upsertClutchPlan = useCallback(async (plan: ClutchPlan) => {
    await saveClutchPlan(plan);
    setClutchPlans((prev) => {
      const rest = prev.filter((p) => p.id !== plan.id);
      return [plan, ...rest];
    });
  }, []);

  const exportBackup = useCallback(() => exportLocalBackup(), []);

  const importBackup = useCallback(
    async (raw: unknown, mode: 'replace' | 'merge') => {
      await importLocalBackup(raw, mode);
      await hydrateFromDb();
    },
    [hydrateFromDb]
  );

  const resetProgress = useCallback(
    async (keepPacks: boolean) => {
      await clearAllStudentData(keepPacks);
      await hydrateFromDb();
    },
    [hydrateFromDb]
  );

  const openSearchWithQuery = useCallback((q: string) => {
    setSearchInitialQuery(q);
    setSearchOpen(true);
  }, []);

  const value: AppContextValue = {
    ready,
    isOnline,
    storageError,
    manifest,
    manifestSource,
    installedRecords,
    activePacks,
    downloads,
    settings,
    progress,
    attempts,
    mistakes,
    flashcardProgress,
    clutchPlans,
    searchOpen,
    setSearchOpen,
    searchInitialQuery,
    openSearchWithQuery,
    setMode,
    updateSettings,
    setElectiveChoice,
    refreshManifest,
    downloadSubject,
    cancelDownload,
    removeSubject,
    importPackJson,
    ensurePackLoaded,
    getPackByVersion,
    toggleTopicStudied,
    toggleTopicBookmark,
    toggleQuestionBookmark,
    toggleQuestionMastered,
    toggleAskBookmark,
    addCustomFlashcard,
    saveTopicNote,
    upsertAttempt,
    upsertMistakes,
    upsertFlashcardProgress,
    upsertClutchPlan,
    exportBackup,
    importBackup,
    resetProgress,
  };

  return <AppContext.Provider value={value}>{children}</AppContext.Provider>;
}

export function useApp(): AppContextValue {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error('useApp must be used inside AppProvider');
  return ctx;
}
