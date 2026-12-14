/**
 * Protected Studio Publication Endpoint (/api/studio/publish)
 * 1. Verifies real server-side admin JWT
 * 2. Enforces 5 MB payload limit & rate limit
 * 3. Validates & sanitizes SubjectPack against spyll.pack.v1
 * 4. Uploads immutable versioned JSON to Supabase Storage BEFORE updating manifest.json
 * 5. Records version & audit log in PostgreSQL
 */
import crypto from 'node:crypto';
import type { IncomingMessage, ServerResponse } from 'node:http';
import { sanitizeSubjectPack, validateSubjectPack, type SubjectPack } from '../../src/schema/contentPack.js';
import { checkDurableRateLimit, getServerEnv, verifyStudioAdminRequest } from '../_lib/auth.js';
import { syncPublishedManifest } from '../_lib/manifest.js';

const MAX_PACK_BYTES = 5 * 1024 * 1024;

async function readBodyLimited(req: IncomingMessage): Promise<string> {
  const chunks: Buffer[] = [];
  let total = 0;
  for await (const chunk of req) {
    const buf = Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk);
    total += buf.length;
    if (total > MAX_PACK_BYTES) throw new Error('Payload exceeds 5 MB upload limit.');
    chunks.push(buf);
  }
  return Buffer.concat(chunks).toString('utf8');
}

export default async function handler(req: IncomingMessage, res: ServerResponse) {
  if (req.method !== 'POST') {
    res.writeHead(405, { 'Content-Type': 'application/json' });
    res.end(JSON.stringify({ error: 'Method not allowed' }));
    return;
  }

  const ip = String(req.headers['x-forwarded-for'] || req.socket.remoteAddress || 'unknown');
  const rl = await checkDurableRateLimit(`publish:${ip}`, 20, 60);
  if (!rl.allowed) {
    res.writeHead(429, { 'Content-Type': 'application/json', 'Retry-After': String(rl.retryAfterSec) });
    res.end(JSON.stringify({ error: 'Rate limit exceeded.' }));
    return;
  }

  const auth = await verifyStudioAdminRequest(req.headers.authorization);
  if (!auth.ok) {
    res.writeHead(auth.status, { 'Content-Type': 'application/json' });
    res.end(JSON.stringify({ error: auth.error }));
    return;
  }

  let body: { pack?: unknown; changeNote?: string };
  try {
    const rawText = await readBodyLimited(req);
    body = JSON.parse(rawText);
  } catch (err) {
    res.writeHead(400, { 'Content-Type': 'application/json' });
    res.end(JSON.stringify({ error: err instanceof Error ? err.message : 'Invalid JSON body.' }));
    return;
  }

  const validation = validateSubjectPack(body.pack);
  if (!validation.valid) {
    res.writeHead(422, { 'Content-Type': 'application/json' });
    res.end(JSON.stringify({ error: 'Pack schema validation failed.', details: validation.errors }));
    return;
  }

  const sanitized = sanitizeSubjectPack(body.pack as SubjectPack);
  const packBytes = Buffer.from(JSON.stringify(sanitized), 'utf8');
  const sha256 = crypto.createHash('sha256').update(packBytes).digest('hex');

  const env = getServerEnv();
  const storagePath = `packs/${sanitized.subject.id}/${sanitized.packVersion}/pack.json`;

  // Upload immutable pack object first
  const uploadRes = await fetch(`${env.supabaseUrl}/storage/v1/object/${env.publicBucket}/${storagePath}`, {
    method: 'POST',
    headers: {
      apikey: env.serviceRoleKey,
      Authorization: `Bearer ${env.serviceRoleKey}`,
      'Content-Type': 'application/json',
      'Cache-Control': 'public, max-age=31536000, immutable',
      'x-upsert': 'false',
    },
    body: packBytes,
  });

  if (!uploadRes.ok) {
    const errText = await uploadRes.text();
    res.writeHead(502, { 'Content-Type': 'application/json' });
    res.end(JSON.stringify({ error: `Failed to store immutable version: ${errText}` }));
    return;
  }

  // Record version metadata in PostgreSQL
  await fetch(`${env.supabaseUrl}/rest/v1/subject_pack_versions`, {
    method: 'POST',
    headers: {
      apikey: env.serviceRoleKey,
      Authorization: `Bearer ${env.serviceRoleKey}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      subject_id: sanitized.subject.id,
      pack_version: sanitized.packVersion,
      schema_version: sanitized.schemaVersion,
      status: 'published',
      storage_path: storagePath,
      sha256,
      bytes: packBytes.length,
      change_note: String(body.changeNote || '').slice(0, 300),
      published_by: auth.admin.userId,
    }),
  });

  // Update active version pointer on subjects table
  await fetch(
    `${env.supabaseUrl}/rest/v1/subjects?id=eq.${encodeURIComponent(sanitized.subject.id)}`,
    {
      method: 'PATCH',
      headers: {
        apikey: env.serviceRoleKey,
        Authorization: `Bearer ${env.serviceRoleKey}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        active_version: sanitized.packVersion,
        updated_at: new Date().toISOString(),
      }),
    }
  );

  // Atomically synchronize live manifest.json in Supabase Storage AFTER immutable upload succeeded
  const manifestSync = await syncPublishedManifest(env, {
    subjectId: sanitized.subject.id,
    packVersion: sanitized.packVersion,
    storagePath,
    sha256,
    bytes: packBytes.length,
    subjectMeta: {
      code: sanitized.subject.code,
      shortCode: sanitized.subject.shortCode,
      name: sanitized.subject.name,
      stream: sanitized.subject.stream,
      streamLabel: sanitized.subject.streamLabel,
      examDate: sanitized.subject.examDate,
      examStartIso: sanitized.subject.examStartIso,
      examEndIso: sanitized.subject.examEndIso,
      durationMinutes: sanitized.subject.durationMinutes,
      accentToken: sanitized.subject.accentToken,
      tagline: sanitized.subject.tagline,
      verificationStatus: sanitized.subject.verificationStatus,
      counts: {
        modules: sanitized.modules.length,
        topics: sanitized.modules.reduce((acc, m) => acc + m.topics.length, 0),
        questions: sanitized.questions.length,
        flashcards: sanitized.flashcards.length,
      },
    },
  });

  // Write audit log
  await fetch(`${env.supabaseUrl}/rest/v1/studio_audit_log`, {
    method: 'POST',
    headers: {
      apikey: env.serviceRoleKey,
      Authorization: `Bearer ${env.serviceRoleKey}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      actor_id: auth.admin.userId,
      actor_email: auth.admin.email,
      action: 'publish_pack',
      target_id: `${sanitized.subject.id}@${sanitized.packVersion}`,
      details: { sha256, bytes: packBytes.length, manifestSynced: manifestSync.ok },
    }),
  });

  res.writeHead(200, { 'Content-Type': 'application/json' });
  res.end(
    JSON.stringify({
      published: true,
      subjectId: sanitized.subject.id,
      packVersion: sanitized.packVersion,
      sha256,
      bytes: packBytes.length,
      storagePath,
      manifestSynced: manifestSync.ok,
      manifestUrl: manifestSync.manifestUrl,
    })
  );
}
