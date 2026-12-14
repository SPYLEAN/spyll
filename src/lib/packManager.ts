/**
 * Atomic Subject Pack Downloader, Manifest Discovery, Integrity Verification,
 * Update Deferral during Active Exams, and Local Pack Importer.
 */
import {
  migrateSubjectPack,
  sanitizeSubjectPack,
  validateManifest,
  validateSubjectPack,
  type ContentManifest,
  type ManifestSubjectEntry,
  type SubjectPack,
} from '../schema/contentPack';
import {
  deleteInstalledPack,
  getAllAttempts,
  getAllInstalledPacks,
  loadCachedManifest,
  loadProgress,
  saveCachedManifest,
  saveInstalledPack,
  saveProgress,
  type InstalledPackRecord,
} from './db';

export interface DownloadProgressEvent {
  subjectId: string;
  loadedBytes: number;
  totalBytes: number;
  percent: number;
  stage: 'downloading' | 'verifying' | 'committing' | 'complete' | 'error';
  message?: string;
}

const DEFAULT_MANIFEST_URL =
  (typeof import.meta !== 'undefined' &&
    (import.meta as unknown as { env?: Record<string, string> }).env?.VITE_CONTENT_MANIFEST_URL) ||
  '/content/manifest.json';

async function sha256Hex(buffer: ArrayBuffer): Promise<string | null> {
  if (typeof crypto !== 'undefined' && crypto.subtle) {
    try {
      const digest = await crypto.subtle.digest('SHA-256', buffer);
      return Array.from(new Uint8Array(digest))
        .map((b) => b.toString(16).padStart(2, '0'))
        .join('');
    } catch {
      return null;
    }
  }
  return null;
}

export async function fetchAndCacheManifest(
  manifestUrl: string = DEFAULT_MANIFEST_URL
): Promise<{ manifest: ContentManifest; source: 'network' | 'cache' }> {
  try {
    const res = await fetch(manifestUrl, { cache: 'no-cache' });
    if (!res.ok) throw new Error(`Manifest fetch returned HTTP ${res.status}`);
    const data: unknown = await res.json();
    const check = validateManifest(data);
    if (!check.valid) {
      throw new Error(`Invalid content manifest: ${check.errors.join('; ')}`);
    }
    const manifest = data as ContentManifest;
    await saveCachedManifest(manifest);
    return { manifest, source: 'network' };
  } catch (err) {
    const cached = await loadCachedManifest();
    if (cached) {
      return { manifest: cached, source: 'cache' };
    }
    throw err instanceof Error ? err : new Error('Unable to load content manifest.');
  }
}

export async function hasActiveExamForSubject(subjectId: string): Promise<boolean> {
  const attempts = await getAllAttempts();
  return attempts.some((a) => a.subjectId === subjectId && a.phase === 'in_progress');
}

/**
 * Atomically downloads a versioned subject pack:
 * 1. Streams bytes with progress callbacks & AbortSignal support
 * 2. Verifies SHA-256 checksum against manifest (if crypto.subtle is available)
 * 3. Validates schema & sanitizes text before committing to IndexedDB
 * 4. Defers activation if an exam attempt is currently active for that subject
 * On any interruption or validation failure, nothing partial is committed!
 */
export async function downloadSubjectPackAtomic(
  entry: ManifestSubjectEntry,
  onProgress?: (ev: DownloadProgressEvent) => void,
  signal?: AbortSignal
): Promise<{ record: InstalledPackRecord; deferred: boolean }> {
  onProgress?.({
    subjectId: entry.id,
    loadedBytes: 0,
    totalBytes: entry.bytes,
    percent: 0,
    stage: 'downloading',
  });

  const res = await fetch(entry.url, { signal });
  if (!res.ok) {
    throw new Error(`Failed to download ${entry.code} (HTTP ${res.status}).`);
  }

  let rawBuffer: ArrayBuffer;
  const totalBytes = Number(res.headers.get('content-length')) || entry.bytes || 0;

  if (res.body && typeof res.body.getReader === 'function') {
    const reader = res.body.getReader();
    const chunks: Uint8Array[] = [];
    let loaded = 0;
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      if (value) {
        chunks.push(value);
        loaded += value.byteLength;
        onProgress?.({
          subjectId: entry.id,
          loadedBytes: loaded,
          totalBytes: Math.max(totalBytes, loaded),
          percent: totalBytes > 0 ? Math.min(92, Math.round((loaded / totalBytes) * 92)) : 50,
          stage: 'downloading',
        });
      }
    }
    const merged = new Uint8Array(loaded);
    let offset = 0;
    for (const c of chunks) {
      merged.set(c, offset);
      offset += c.byteLength;
    }
    rawBuffer = merged.buffer;
  } else {
    rawBuffer = await res.arrayBuffer();
  }

  onProgress?.({
    subjectId: entry.id,
    loadedBytes: rawBuffer.byteLength,
    totalBytes: rawBuffer.byteLength,
    percent: 95,
    stage: 'verifying',
  });

  if (entry.sha256) {
    const actualSha = await sha256Hex(rawBuffer);
    if (actualSha && actualSha !== entry.sha256) {
      throw new Error(`Integrity check failed for ${entry.code}: SHA-256 mismatch.`);
    }
  }

  let parsed: unknown;
  try {
    const text = new TextDecoder('utf-8').decode(rawBuffer);
    parsed = JSON.parse(text);
  } catch {
    throw new Error(`Corrupted JSON payload for ${entry.code}. Download discarded safely.`);
  }

  const migrated = migrateSubjectPack(parsed);
  const validation = validateSubjectPack(migrated);
  if (!validation.valid) {
    throw new Error(`Pack schema validation failed for ${entry.code}: ${validation.errors[0]}`);
  }

  const sanitized = sanitizeSubjectPack(migrated as SubjectPack);
  const record: InstalledPackRecord = {
    storageKey: `${sanitized.subject.id}@${sanitized.packVersion}`,
    subjectId: sanitized.subject.id,
    packVersion: sanitized.packVersion,
    sha256: entry.sha256 || '',
    bytes: rawBuffer.byteLength,
    installedAt: new Date().toISOString(),
    verified: true,
    pack: sanitized,
  };

  onProgress?.({
    subjectId: entry.id,
    loadedBytes: rawBuffer.byteLength,
    totalBytes: rawBuffer.byteLength,
    percent: 98,
    stage: 'committing',
  });

  await saveInstalledPack(record);

  const progress = await loadProgress();
  const examActive = await hasActiveExamForSubject(sanitized.subject.id);
  const currentActive = progress.activePackVersions[sanitized.subject.id];
  let deferred = false;

  if (examActive && currentActive && currentActive !== sanitized.packVersion) {
    progress.deferredPackUpdates[sanitized.subject.id] = sanitized.packVersion;
    deferred = true;
  } else {
    progress.activePackVersions[sanitized.subject.id] = sanitized.packVersion;
    delete progress.deferredPackUpdates[sanitized.subject.id];
  }
  await saveProgress(progress);

  onProgress?.({
    subjectId: entry.id,
    loadedBytes: rawBuffer.byteLength,
    totalBytes: rawBuffer.byteLength,
    percent: 100,
    stage: 'complete',
    message: deferred
      ? `Downloaded v${sanitized.packVersion} — activation deferred until active exam finishes.`
      : `Verified & ready offline (v${sanitized.packVersion}).`,
  });

  return { record, deferred };
}

/**
 * Applies any staged deferred pack update once an exam attempt concludes.
 */
export async function applyDeferredPackUpdate(subjectId: string): Promise<string | null> {
  const progress = await loadProgress();
  const staged = progress.deferredPackUpdates[subjectId];
  if (!staged) return null;
  const activeExam = await hasActiveExamForSubject(subjectId);
  if (activeExam) return null;
  progress.activePackVersions[subjectId] = staged;
  delete progress.deferredPackUpdates[subjectId];
  await saveProgress(progress);
  return staged;
}

/**
 * Imports a validated local JSON subject pack file directly into IndexedDB
 * without requiring a frontend redeployment.
 */
export async function importLocalSubjectPack(rawJson: unknown): Promise<InstalledPackRecord> {
  const migrated = migrateSubjectPack(rawJson);
  const validation = validateSubjectPack(migrated);
  if (!validation.valid) {
    throw new Error(`Invalid subject pack: ${validation.errors.join(' ')}`);
  }
  const sanitized = sanitizeSubjectPack(migrated as SubjectPack);
  const encoded = new TextEncoder().encode(JSON.stringify(sanitized));
  const sha = (await sha256Hex(encoded.buffer)) ?? '';
  const record: InstalledPackRecord = {
    storageKey: `${sanitized.subject.id}@${sanitized.packVersion}`,
    subjectId: sanitized.subject.id,
    packVersion: sanitized.packVersion,
    sha256: sha,
    bytes: encoded.byteLength,
    installedAt: new Date().toISOString(),
    verified: true,
    pack: sanitized,
  };
  await saveInstalledPack(record);
  const progress = await loadProgress();
  const activeExam = await hasActiveExamForSubject(sanitized.subject.id);
  if (activeExam && progress.activePackVersions[sanitized.subject.id]) {
    progress.deferredPackUpdates[sanitized.subject.id] = sanitized.packVersion;
  } else {
    progress.activePackVersions[sanitized.subject.id] = sanitized.packVersion;
  }
  await saveProgress(progress);
  return record;
}

export async function removeSubjectFromOfflineStorage(subjectId: string): Promise<void> {
  const activeExam = await hasActiveExamForSubject(subjectId);
  if (activeExam) {
    throw new Error('Cannot remove a subject while an examination attempt is in progress.');
  }
  const all = await getAllInstalledPacks();
  for (const rec of all) {
    if (rec.subjectId === subjectId) {
      await deleteInstalledPack(rec.storageKey);
    }
  }
  const progress = await loadProgress();
  delete progress.activePackVersions[subjectId];
  delete progress.deferredPackUpdates[subjectId];
  await saveProgress(progress);
}

// Online ASK reads published packs without changing a student's offline installs or progress.
// Reject corrupted, mismatched or unverifiable content before retrieval.
export async function fetchPublishedAskPack(entry: ManifestSubjectEntry, signal?: AbortSignal): Promise<SubjectPack> {
  const res = await fetch(entry.url,{signal,cache:'no-cache'});
  if(!res.ok) throw new Error('Published pack unavailable: '+entry.code);
  const bytes=await res.arrayBuffer();
  const digest=await sha256Hex(bytes);
  if(!digest||!entry.sha256||digest!==entry.sha256) throw new Error('Published pack integrity check failed: '+entry.code);
  const raw:unknown=JSON.parse(new TextDecoder('utf-8').decode(bytes));
  const migrated=migrateSubjectPack(raw);
  const check=validateSubjectPack(migrated);
  if(!check.valid) throw new Error('Published pack schema invalid: '+entry.code);
  const pack=sanitizeSubjectPack(migrated as SubjectPack);
  if(pack.subject.id!==entry.id||pack.packVersion!==entry.packVersion) throw new Error('Published pack identity mismatch: '+entry.code);
  return pack;
}
