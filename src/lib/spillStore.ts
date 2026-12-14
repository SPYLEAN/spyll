/**
 * SPILL Offline-First Store, Delivery Client, Duplicate-Safe Retry Queue & Context Builder.
 *
 * Honesty contract:
 * - Never displays "Spilled. We're listening." until the backend acknowledges receipt.
 * - When offline or when the remote SPILL backend is unconfigured (HTTP 503/404 in static preview),
 *   saves drafts cleanly in IndexedDB with an explicit undelivered status.
 */
import { openSpyllDb } from './db';
import type { ProductMode } from './db';
import type { SubjectPack } from '../schema/contentPack';
import {
  generateSpillReferenceCode,
  routeSpillCategory,
  validateSpillPayload,
  type QueuedSpillDraft,
  type SpillChangelogEntry,
  type SpillContextSnapshot,
  type SpillRecord,
  type SpillSubmissionPayload,
} from '../schema/spill';

export const APP_VERSION = '1.0.0-dec2026';

export const DEFAULT_CHANGELOG_ENTRIES: SpillChangelogEntry[] = [
  {
    id: 'chg-rm-ia2-errata',
    title: 'Research Methodology IA2 errata warnings embedded',
    summary:
      'Students flagged conflicting class widths and sample counts in the 2026 RM IA2 paper. Six verified source warnings and worked grouping notes are now surfaced directly inside Research Methodology.',
    category: 'incorrect_answer',
    publishedAt: '2026-12-14T14:00:00+05:30',
    relatedCount: 1,
    approved: true,
  },
  {
    id: 'chg-reading-mode-controls',
    title: 'Reading Mode typography & distraction-free controls expanded',
    summary:
      'Students requested calmer long-session revision. Reading Mode now includes warm paper styling, adjustable S–XL serif typography, 1.6×–2.05× line spacing, and a collapsible sidebar.',
    category: 'feature_request',
    publishedAt: '2026-12-14T15:00:00+05:30',
    relatedCount: 1,
    approved: true,
  },
];

async function spillTxAll<T>(store: string): Promise<T[]> {
  const db = await openSpyllDb();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(store, 'readonly');
    const req = tx.objectStore(store).getAll();
    req.onsuccess = () => resolve((req.result as T[]) || []);
    req.onerror = () => reject(req.error ?? new Error(`Failed reading ${store}`));
  });
}

async function spillTxPut<T>(store: string, value: T): Promise<void> {
  const db = await openSpyllDb();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(store, 'readwrite');
    tx.objectStore(store).put(value);
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error ?? new Error(`Failed writing ${store}`));
  });
}

async function spillTxDelete(store: string, key: IDBValidKey): Promise<void> {
  const db = await openSpyllDb();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(store, 'readwrite');
    tx.objectStore(store).delete(key);
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error ?? new Error(`Failed deleting from ${store}`));
  });
}

export function createClientSubmissionId(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID();
  }
  return `spill-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`;
}

export function detectDeviceCategory(): 'mobile' | 'tablet' | 'desktop' {
  if (typeof window === 'undefined') return 'desktop';
  const w = window.innerWidth;
  if (w < 640) return 'mobile';
  if (w < 1024) return 'tablet';
  return 'desktop';
}

/**
 * Builds transparent, non-sensitive context snapshot for the current screen.
 * Never attaches student exam answers, personal notes, or browsing history.
 */
export function buildSpillContextSnapshot(args: {
  pathname: string;
  searchParams: URLSearchParams;
  displayMode: ProductMode;
  activePacks: Record<string, SubjectPack>;
  lastErrorSummary?: string;
}): SpillContextSnapshot {
  const { pathname, searchParams, displayMode, activePacks, lastErrorSummary } = args;
  const ctx: SpillContextSnapshot = {
    appVersion: APP_VERSION,
    currentPath: pathname,
    displayMode,
    deviceCategory: detectDeviceCategory(),
  };

  if (lastErrorSummary) {
    ctx.errorSummary = lastErrorSummary.slice(0, 260);
  }

  // Extract subject/module/topic/question from route or query string
  const subjMatch = pathname.match(/^\/subject\/([^/]+)/);
  const subjectId = subjMatch?.[1] || searchParams.get('subject') || undefined;
  if (subjectId) {
    ctx.subjectId = subjectId;
    const pack = activePacks[subjectId];
    if (pack) {
      ctx.subjectCode = pack.subject.code;
      ctx.contentVersion = pack.packVersion;
      const modMatch = pathname.match(/\/module\/(\d+)/);
      if (modMatch?.[1]) {
        const modNum = Number(modMatch[1]);
        ctx.moduleNumber = modNum;
        const mod = pack.modules.find((m) => m.number === modNum);
        if (mod) ctx.moduleId = mod.id;
      }
      const topicParam = searchParams.get('topic');
      if (topicParam) ctx.topicId = topicParam;
      const qParam = searchParams.get('q');
      if (qParam) ctx.questionId = qParam;
    }
  }

  return ctx;
}

// Drafts & Offline Queue
export async function getQueuedSpills(): Promise<QueuedSpillDraft[]> {
  const rows = await spillTxAll<QueuedSpillDraft>('spillQueue');
  return rows.sort((a, b) => Date.parse(b.savedAt) - Date.parse(a.savedAt));
}

export async function saveQueuedSpill(draft: QueuedSpillDraft): Promise<void> {
  await spillTxPut('spillQueue', draft);
}

export async function deleteQueuedSpill(clientSubmissionId: string): Promise<void> {
  await spillTxDelete('spillQueue', clientSubmissionId);
}

// Delivered Student History (references & tokens for anonymous status checks)
export async function getStudentSpillHistory(): Promise<SpillRecord[]> {
  const rows = await spillTxAll<SpillRecord>('spillHistory');
  return rows.sort((a, b) => Date.parse(b.createdAt) - Date.parse(a.createdAt));
}

export async function saveStudentSpillHistory(rec: SpillRecord): Promise<void> {
  await spillTxPut('spillHistory', rec);
}

// Studio Local Sandbox Inbox (explicitly local-only when Supabase is unconfigured)
export async function getStudioSandboxSpills(): Promise<SpillRecord[]> {
  const rows = await spillTxAll<SpillRecord>('spillStudioInbox');
  return rows.sort((a, b) => Date.parse(b.createdAt) - Date.parse(a.createdAt));
}

export async function saveStudioSandboxSpill(rec: SpillRecord): Promise<void> {
  await spillTxPut('spillStudioInbox', rec);
}

// Community Changelog ("You spilled. We built.")
export async function getSpillChangelog(): Promise<SpillChangelogEntry[]> {
  try {
    const local = await spillTxAll<SpillChangelogEntry>('spillChangelog');
    const byId = new Map<string, SpillChangelogEntry>();
    for (const d of DEFAULT_CHANGELOG_ENTRIES) byId.set(d.id, d);
    for (const l of local) byId.set(l.id, l);
    return [...byId.values()]
      .filter((e) => e.approved)
      .sort((a, b) => Date.parse(b.publishedAt) - Date.parse(a.publishedAt));
  } catch {
    return DEFAULT_CHANGELOG_ENTRIES;
  }
}

export async function saveSpillChangelogEntry(entry: SpillChangelogEntry): Promise<void> {
  await spillTxPut('spillChangelog', entry);
}

export type SpillDeliveryResult =
  | { outcome: 'delivered'; record: SpillRecord }
  | { outcome: 'queued_offline'; draft: QueuedSpillDraft; reason: string }
  | { outcome: 'backend_unavailable'; draft: QueuedSpillDraft; reason: string }
  | { outcome: 'validation_error'; errors: string[] };

/**
 * Attempts real delivery of a SPILL submission to /api/spill/submit.
 * - Duplicate-safe via clientSubmissionId.
 * - Offline -> saves locally to spillQueue and reports clearly that it has NOT been delivered yet.
 * - Unconfigured backend (HTTP 503/404 in static preview) -> preserves draft locally and explicitly
 *   labels remote submission unavailable (NEVER simulates successful delivery!).
 */
export async function submitSpillToBackend(
  rawPayload: SpillSubmissionPayload,
  options?: { isOnline?: boolean; fetchImpl?: typeof fetch }
): Promise<SpillDeliveryResult> {
  const validation = validateSpillPayload(rawPayload);
  if (!validation.valid || !validation.sanitized) {
    return { outcome: 'validation_error', errors: validation.errors };
  }
  const payload = validation.sanitized;

  // Check if this clientSubmissionId was already delivered (prevents duplicate retries!)
  const existingHistory = await getStudentSpillHistory();
  const alreadyDelivered = existingHistory.find(
    (h) => h.clientSubmissionId === payload.clientSubmissionId
  );
  if (alreadyDelivered) {
    await deleteQueuedSpill(payload.clientSubmissionId).catch(() => {});
    return { outcome: 'delivered', record: alreadyDelivered };
  }

  const online = options?.isOnline ?? (typeof navigator !== 'undefined' ? navigator.onLine : true);
  const nowIso = new Date().toISOString();

  if (!online) {
    const draft: QueuedSpillDraft = {
      clientSubmissionId: payload.clientSubmissionId,
      payload,
      savedAt: nowIso,
      deliveryState: 'queued_offline',
      lastError: 'You are offline. Saved locally and queued for delivery when connectivity returns.',
      retryCount: 0,
    };
    await saveQueuedSpill(draft);
    return {
      outcome: 'queued_offline',
      draft,
      reason: 'Saved locally while offline. Not yet delivered to the SPYLL team.',
    };
  }

  const doFetch = options?.fetchImpl ?? fetch;
  try {
    const res = await doFetch('/api/spill/submit', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    });

    if (res.status === 503 || res.status === 404) {
      const errBody = await res.json().catch(() => ({} as { error?: string }));
      const reason =
        errBody.error ||
        'Remote SPILL submission backend is not configured in this environment. Your draft is preserved safely on this device and has not been delivered.';
      const draft: QueuedSpillDraft = {
        clientSubmissionId: payload.clientSubmissionId,
        payload,
        savedAt: nowIso,
        deliveryState: 'backend_unavailable',
        lastError: reason,
        retryCount: 1,
      };
      await saveQueuedSpill(draft);
      return { outcome: 'backend_unavailable', draft, reason };
    }

    if (!res.ok) {
      const errBody = await res.json().catch(() => ({} as { error?: string }));
      const reason = errBody.error || `Delivery failed (HTTP ${res.status}). Your draft is preserved.`;
      const draft: QueuedSpillDraft = {
        clientSubmissionId: payload.clientSubmissionId,
        payload,
        savedAt: nowIso,
        deliveryState: 'failed',
        lastError: reason,
        retryCount: 1,
      };
      await saveQueuedSpill(draft);
      return { outcome: 'queued_offline', draft, reason };
    }

    const data = (await res.json()) as {
      id: string;
      referenceCode: string;
      statusToken?: string;
      status: SpillRecord['status'];
      createdAt: string;
    };
    if (!data.referenceCode) {
      throw new Error('Backend response missing referenceCode.');
    }

    const routing = routeSpillCategory(payload.category);
    const record: SpillRecord = {
      id: data.id || data.referenceCode,
      referenceCode: data.referenceCode,
      clientSubmissionId: payload.clientSubmissionId,
      statusToken: data.statusToken,
      category: payload.category,
      queue: routing.queue,
      ecosystem: routing.ecosystem,
      priority: routing.defaultPriority,
      status: data.status || 'received',
      message: payload.message,
      isAnonymous: payload.isAnonymous,
      contactInfo: payload.contactInfo,
      projectBrief: payload.projectBrief,
      context: payload.context,
      attachments: payload.attachments.map((a) => ({ ...a, dataBase64: undefined })),
      tags: [],
      responses: [],
      internalNotes: [],
      statusHistory: [
        { status: 'received', changedBy: 'system', changedAt: data.createdAt || nowIso },
      ],
      createdAt: data.createdAt || nowIso,
      updatedAt: data.createdAt || nowIso,
      deliveryMode: 'live',
    };

    await saveStudentSpillHistory(record);
    await deleteQueuedSpill(payload.clientSubmissionId).catch(() => {});
    return { outcome: 'delivered', record };
  } catch {
    const reason = 'Network connection lost during delivery. Your draft is safely preserved for retry.';
    const draft: QueuedSpillDraft = {
      clientSubmissionId: payload.clientSubmissionId,
      payload,
      savedAt: nowIso,
      deliveryState: 'queued_offline',
      lastError: reason,
      retryCount: 1,
    };
    await saveQueuedSpill(draft);
    return { outcome: 'queued_offline', draft, reason };
  }
}

/**
 * Checks anonymous status for a submitted reference code + secret token.
 */
export async function lookupSpillStatus(
  referenceCode: string,
  statusToken?: string,
  fetchImpl: typeof fetch = fetch
): Promise<
  | { ok: true; record: Pick<SpillRecord, 'referenceCode' | 'category' | 'status' | 'createdAt' | 'updatedAt' | 'responses'> }
  | { ok: false; error: string }
> {
  const cleanRef = referenceCode.trim().toUpperCase();
  if (!/^SPL-\d{4}-[A-Z0-9]{6}$/.test(cleanRef)) {
    return { ok: false, error: 'Reference code format should look like SPL-2026-XXXXXX.' };
  }

  try {
    const url = `/api/spill/status?ref=${encodeURIComponent(cleanRef)}${
      statusToken ? `&token=${encodeURIComponent(statusToken)}` : ''
    }`;
    const res = await fetchImpl(url);
    if (res.ok) {
      const data = (await res.json()) as Pick<
        SpillRecord,
        'referenceCode' | 'category' | 'status' | 'createdAt' | 'updatedAt' | 'responses'
      >;
      return { ok: true, record: data };
    }
    if (res.status === 404) {
      // Check local device history / local sandbox if backend is unconfigured
      const localHistory = await getStudentSpillHistory();
      const foundLocal = localHistory.find((r) => r.referenceCode === cleanRef);
      if (foundLocal) return { ok: true, record: foundLocal };
      return { ok: false, error: 'Submission reference not found.' };
    }
    const body = await res.json().catch(() => ({} as { error?: string }));
    return { ok: false, error: body.error || `Status check unavailable (HTTP ${res.status}).` };
  } catch {
    const localHistory = await getStudentSpillHistory();
    const foundLocal = localHistory.find((r) => r.referenceCode === cleanRef);
    if (foundLocal) return { ok: true, record: foundLocal };
    return { ok: false, error: 'Offline — showing status requires connectivity unless saved on this device.' };
  }
}

/**
 * Helper exclusively for Studio Local Sandbox testing (explicitly tagged deliveryMode: 'local_sandbox').
 */
export async function createLocalSandboxSpill(
  payload: SpillSubmissionPayload
): Promise<SpillRecord> {
  const check = validateSpillPayload(payload);
  if (!check.valid || !check.sanitized) {
    throw new Error(check.errors.join(' '));
  }
  const clean = check.sanitized;
  const routing = routeSpillCategory(clean.category);
  const now = new Date().toISOString();
  const ref = generateSpillReferenceCode();
  const rec: SpillRecord = {
    id: `sbx-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`,
    referenceCode: ref,
    clientSubmissionId: clean.clientSubmissionId,
    category: clean.category,
    queue: routing.queue,
    ecosystem: routing.ecosystem,
    priority: routing.defaultPriority,
    status: 'received',
    message: clean.message,
    isAnonymous: clean.isAnonymous,
    contactInfo: clean.contactInfo,
    projectBrief: clean.projectBrief,
    context: clean.context,
    attachments: clean.attachments,
    tags: ['local-sandbox'],
    responses: [],
    internalNotes: [],
    statusHistory: [{ status: 'received', changedBy: 'local-sandbox', changedAt: now }],
    createdAt: now,
    updatedAt: now,
    deliveryMode: 'local_sandbox',
  };
  await saveStudioSandboxSpill(rec);
  return rec;
}
