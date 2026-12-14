/**
 * Atomic Manifest Synchronization Helper for Supabase Storage.
 * Reads the live manifest.json from the public packs bucket, updates ONLY the
 * verified subject's active pointer, and writes back with short revalidation cache.
 */
import type { ContentManifest, ManifestSubjectEntry } from '../../src/schema/contentPack.js';

export interface ManifestUpdatePayload {
  subjectId: string;
  packVersion: string;
  storagePath: string;
  sha256: string;
  bytes: number;
  subjectMeta?: Partial<ManifestSubjectEntry>;
}

export async function syncPublishedManifest(
  env: { supabaseUrl: string; serviceRoleKey: string; publicBucket: string },
  update: ManifestUpdatePayload
): Promise<{ ok: boolean; manifestUrl: string; error?: string }> {
  const manifestPath = 'manifest.json';
  const publicBase = `${env.supabaseUrl}/storage/v1/object/public/${env.publicBucket}`;
  const manifestUrl = `${publicBase}/${manifestPath}`;
  const packPublicUrl = `${publicBase}/${update.storagePath}`;
  const nowIso = new Date().toISOString();

  let manifest: ContentManifest = {
    schemaVersion: 'spyll.manifest.v1',
    manifestVersion: '1.0.0',
    updatedAt: nowIso,
    cohort: {
      university: 'JAIN (Deemed-to-be University), Bengaluru',
      programme: 'B.Tech Computer Science and Engineering',
      admissionBatch: '2024',
      academicYear: 'Third Year',
      semester: 'Fifth Semester',
      cohort: 'CSE / CSETWO',
      campaign: 'December 2026 Regular Examinations',
      timezone: 'Asia/Kolkata',
    },
    announcements: [],
    subjects: [],
    completedArchive: [],
  };

  try {
    const existingRes = await fetch(manifestUrl, { cache: 'no-store' });
    if (existingRes.ok) {
      const parsed = (await existingRes.json()) as ContentManifest;
      if (parsed && Array.isArray(parsed.subjects)) {
        manifest = parsed;
      }
    }
  } catch {
    // Initialize fresh manifest if none exists yet in Storage
  }

  const idx = manifest.subjects.findIndex((s) => s.id === update.subjectId);
  if (idx >= 0) {
    const existing = manifest.subjects[idx]!;
    manifest.subjects[idx] = {
      ...existing,
      ...update.subjectMeta,
      id: update.subjectId,
      packVersion: update.packVersion,
      url: packPublicUrl,
      sha256: update.sha256,
      bytes: update.bytes,
      publishedAt: nowIso,
    };
  } else if (update.subjectMeta) {
    manifest.subjects.push({
      id: update.subjectId,
      code: update.subjectMeta.code ?? update.subjectId,
      shortCode: update.subjectMeta.shortCode ?? update.subjectId.toUpperCase(),
      name: update.subjectMeta.name ?? update.subjectId,
      stream: update.subjectMeta.stream ?? 'core',
      streamLabel: update.subjectMeta.streamLabel ?? 'Core Subject',
      examDate: update.subjectMeta.examDate ?? nowIso.slice(0, 10),
      examStartIso: update.subjectMeta.examStartIso ?? nowIso,
      examEndIso: update.subjectMeta.examEndIso ?? nowIso,
      durationMinutes: update.subjectMeta.durationMinutes ?? 180,
      accentToken: update.subjectMeta.accentToken ?? 'cobalt',
      tagline: update.subjectMeta.tagline ?? '',
      verificationStatus: update.subjectMeta.verificationStatus ?? 'verified',
      packVersion: update.packVersion,
      publishedAt: nowIso,
      url: packPublicUrl,
      sha256: update.sha256,
      bytes: update.bytes,
      counts: update.subjectMeta.counts ?? { modules: 0, topics: 0, questions: 0, flashcards: 0 },
    });
  }

  manifest.updatedAt = nowIso;

  const uploadRes = await fetch(`${env.supabaseUrl}/storage/v1/object/${env.publicBucket}/${manifestPath}`, {
    method: 'POST',
    headers: {
      apikey: env.serviceRoleKey,
      Authorization: `Bearer ${env.serviceRoleKey}`,
      'Content-Type': 'application/json',
      'Cache-Control': 'public, max-age=60, must-revalidate',
      'x-upsert': 'true',
    },
    body: Buffer.from(JSON.stringify(manifest, null, 2), 'utf8'),
  });

  if (!uploadRes.ok) {
    return { ok: false, manifestUrl, error: await uploadRes.text() };
  }
  return { ok: true, manifestUrl };
}
