/**
 * Public Student SPILL Submission Endpoint (/api/spill/submit)
 * - Rate-limited per IP
 * - Honeypot spam check & strict input/attachment validation + HTML/script sanitization
 * - Idempotent duplicate prevention via clientSubmissionId
 * - Deterministic category -> queue routing (zero AI)
 * - Private object storage for attachments (never exposes private storage URLs)
 * - Generates unique SPL-YYYY-XXXXXX reference + cryptographic statusToken (only SHA-256 hash stored)
 * - Returns HTTP 503 honestly when Supabase is not configured (never simulates delivery)
 */
import crypto from 'node:crypto';
import type { IncomingMessage, ServerResponse } from 'node:http';
import {
  generateSpillReferenceCode,
  routeSpillCategory,
  validateSpillPayload,
} from '../../src/schema/spill.js';
import { checkDurableRateLimit, getServerEnv } from '../_lib/auth.js';

const MAX_REQUEST_BYTES = 6 * 1024 * 1024; // Covers up to 2 × 2 MB base64 attachments + JSON

async function readLimited(req: IncomingMessage): Promise<string> {
  const chunks: Buffer[] = [];
  let total = 0;
  for await (const c of req) {
    const buf = Buffer.isBuffer(c) ? c : Buffer.from(c);
    total += buf.length;
    if (total > MAX_REQUEST_BYTES) {
      throw new Error('Submission exceeds maximum request size (6 MB).');
    }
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
  const rl = await checkDurableRateLimit(`spill-submit:${ip}`, 15, 60);
  if (!rl.allowed) {
    res.writeHead(429, { 'Content-Type': 'application/json', 'Retry-After': String(rl.retryAfterSec) });
    res.end(JSON.stringify({ error: 'Too many submissions in a short window. Please retry shortly.' }));
    return;
  }

  const env = getServerEnv();
  if (!env.supabaseUrl || !env.serviceRoleKey) {
    res.writeHead(503, { 'Content-Type': 'application/json' });
    res.end(
      JSON.stringify({
        error:
          'SPILL backend storage is not configured in this environment. Your draft has been preserved locally and has not been delivered.',
      })
    );
    return;
  }

  let parsedBody: unknown;
  try {
    parsedBody = JSON.parse(await readLimited(req));
  } catch (err) {
    res.writeHead(400, { 'Content-Type': 'application/json' });
    res.end(JSON.stringify({ error: err instanceof Error ? err.message : 'Invalid JSON payload.' }));
    return;
  }

  const validation = validateSpillPayload(parsedBody);
  if (!validation.valid || !validation.sanitized) {
    res.writeHead(422, { 'Content-Type': 'application/json' });
    res.end(JSON.stringify({ error: validation.errors.join(' '), details: validation.errors }));
    return;
  }
  const clean = validation.sanitized;

  // Idempotent duplicate check on client_submission_id
  const dupRes = await fetch(
    `${env.supabaseUrl}/rest/v1/spill_submissions?client_submission_id=eq.${encodeURIComponent(clean.clientSubmissionId)}&select=id,reference_code,status,created_at`,
    {
      headers: {
        apikey: env.serviceRoleKey,
        Authorization: `Bearer ${env.serviceRoleKey}`,
      },
    }
  );
  if (dupRes.ok) {
    const existing = (await dupRes.json()) as Array<{
      id: string;
      reference_code: string;
      status: string;
      created_at: string;
    }>;
    if (existing[0]) {
      res.writeHead(200, { 'Content-Type': 'application/json' });
      res.end(
        JSON.stringify({
          id: existing[0].id,
          referenceCode: existing[0].reference_code,
          status: existing[0].status,
          createdAt: existing[0].created_at,
          deduplicated: true,
        })
      );
      return;
    }
  }

  const routing = routeSpillCategory(clean.category);
  const referenceCode = generateSpillReferenceCode();
  const statusToken = crypto.randomBytes(16).toString('hex');
  const statusTokenHash = crypto.createHash('sha256').update(statusToken).digest('hex');

  const insertRes = await fetch(`${env.supabaseUrl}/rest/v1/spill_submissions`, {
    method: 'POST',
    headers: {
      apikey: env.serviceRoleKey,
      Authorization: `Bearer ${env.serviceRoleKey}`,
      'Content-Type': 'application/json',
      Prefer: 'return=representation',
    },
    body: JSON.stringify({
      reference_code: referenceCode,
      client_submission_id: clean.clientSubmissionId,
      status_token_hash: statusTokenHash,
      category: clean.category,
      queue: routing.queue,
      ecosystem_pillar: routing.ecosystem,
      priority: routing.defaultPriority,
      status: 'received',
      message: clean.message,
      is_anonymous: clean.isAnonymous,
      contact_info: clean.contactInfo ?? null,
      project_brief: clean.projectBrief ?? null,
      context_json: clean.context ?? null,
    }),
  });

  if (!insertRes.ok) {
    res.writeHead(502, { 'Content-Type': 'application/json' });
    res.end(JSON.stringify({ error: 'Unable to store SPILL submission right now. Draft preserved locally.' }));
    return;
  }

  const insertedRows = (await insertRes.json()) as Array<{ id: string; created_at: string }>;
  const submissionId = insertedRows[0]?.id;
  const createdAt = insertedRows[0]?.created_at || new Date().toISOString();

  // Upload optional attachments into private bucket (never public)
  const privateBucket = process.env.STUDIO_PRIVATE_BUCKET?.trim() || 'spyll-private-sources';
  if (submissionId && clean.attachments.length > 0) {
    for (const att of clean.attachments) {
      if (!att.dataBase64) continue;
      const safeName = att.name.replace(/[^a-zA-Z0-9._-]/g, '_').slice(0, 80);
      const storagePath = `spill-attachments/${submissionId}/${att.id}-${safeName}`;
      const bin = Buffer.from(att.dataBase64, 'base64');
      if (bin.length > 2 * 1024 * 1024) continue;

      const upRes = await fetch(`${env.supabaseUrl}/storage/v1/object/${privateBucket}/${storagePath}`, {
        method: 'POST',
        headers: {
          apikey: env.serviceRoleKey,
          Authorization: `Bearer ${env.serviceRoleKey}`,
          'Content-Type': att.mimeType,
        },
        body: bin,
      });

      if (upRes.ok) {
        await fetch(`${env.supabaseUrl}/rest/v1/spill_attachments`, {
          method: 'POST',
          headers: {
            apikey: env.serviceRoleKey,
            Authorization: `Bearer ${env.serviceRoleKey}`,
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({
            submission_id: submissionId,
            filename: safeName,
            mime_type: att.mimeType,
            bytes: bin.length,
            storage_path: storagePath,
          }),
        });
      }
    }
  }

  // Record initial status history entry
  if (submissionId) {
    await fetch(`${env.supabaseUrl}/rest/v1/spill_status_history`, {
      method: 'POST',
      headers: {
        apikey: env.serviceRoleKey,
        Authorization: `Bearer ${env.serviceRoleKey}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        submission_id: submissionId,
        status: 'received',
        changed_by: 'system',
        note: `Routed to ${routing.queue}`,
      }),
    });
  }

  res.writeHead(201, { 'Content-Type': 'application/json' });
  res.end(
    JSON.stringify({
      id: submissionId || referenceCode,
      referenceCode,
      statusToken,
      status: 'received',
      createdAt,
    })
  );
}
