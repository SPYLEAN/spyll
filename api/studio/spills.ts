/**
 * Protected Studio SPILL Management Endpoint (/api/studio/spills)
 * Requires verified server-side admin JWT. Supports listing inbox, updating status/priority/category/tags/duplicates,
 * adding internal notes, posting responses, converting submissions, and publishing anonymized changelog updates.
 */
import type { IncomingMessage, ServerResponse } from 'node:http';
import { sanitizeAcademicText } from '../../src/schema/contentPack.js';
import { checkDurableRateLimit, getServerEnv, verifyStudioAdminRequest } from '../_lib/auth.js';

async function readJson(req: IncomingMessage): Promise<Record<string, unknown>> {
  const chunks: Buffer[] = [];
  for await (const c of req) chunks.push(Buffer.isBuffer(c) ? c : Buffer.from(c));
  return JSON.parse(Buffer.concat(chunks).toString('utf8') || '{}');
}

export default async function handler(req: IncomingMessage, res: ServerResponse) {
  const ip = String(req.headers['x-forwarded-for'] || req.socket.remoteAddress || 'unknown');
  const rl = await checkDurableRateLimit(`studio-spills:${ip}`, 40, 60);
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

  const env = getServerEnv();
  const headers = {
    apikey: env.serviceRoleKey,
    Authorization: `Bearer ${env.serviceRoleKey}`,
    'Content-Type': 'application/json',
  };

  if (req.method === 'GET') {
    const listRes = await fetch(
      `${env.supabaseUrl}/rest/v1/spill_submissions?select=*,spill_attachments(id,filename,mime_type,bytes,created_at),spill_admin_notes(id,author_email,body,created_at),spill_responses(id,author_label,body,created_at),spill_status_history(id,status,changed_by,note,changed_at)&order=created_at.desc&limit=200`,
      { headers }
    );
    if (!listRes.ok) {
      res.writeHead(502, { 'Content-Type': 'application/json' });
      res.end(JSON.stringify({ error: 'Failed loading SPILL submissions.' }));
      return;
    }
    const rows = await listRes.json();
    res.writeHead(200, { 'Content-Type': 'application/json' });
    res.end(JSON.stringify({ records: rows }));
    return;
  }

  if (req.method === 'PATCH') {
    const body = await readJson(req);
    const rec = body.record as Record<string, unknown> | undefined;
    if (!rec?.id) {
      res.writeHead(400, { 'Content-Type': 'application/json' });
      res.end(JSON.stringify({ error: 'Missing record.id' }));
      return;
    }

    const patchRes = await fetch(
      `${env.supabaseUrl}/rest/v1/spill_submissions?id=eq.${encodeURIComponent(String(rec.id))}`,
      {
        method: 'PATCH',
        headers,
        body: JSON.stringify({
          category: rec.category,
          queue: rec.queue,
          ecosystem_pillar: rec.ecosystem,
          priority: rec.priority,
          status: rec.status,
          tags: Array.isArray(rec.tags) ? rec.tags : [],
          duplicate_of: rec.duplicateOf ?? null,
          conversion_type: rec.conversionType ?? null,
          conversion_note: rec.conversionNote ? sanitizeAcademicText(rec.conversionNote) : null,
          updated_at: new Date().toISOString(),
        }),
      }
    );

    if (!patchRes.ok) {
      res.writeHead(502, { 'Content-Type': 'application/json' });
      res.end(JSON.stringify({ error: 'Failed updating SPILL record.' }));
      return;
    }

    // Persist optional newly added internal admin note
    if (typeof body.newAdminNote === 'string' && body.newAdminNote.trim()) {
      await fetch(`${env.supabaseUrl}/rest/v1/spill_admin_notes`, {
        method: 'POST',
        headers,
        body: JSON.stringify({
          submission_id: String(rec.id),
          author_id: auth.admin.userId,
          author_email: auth.admin.email,
          body: sanitizeAcademicText(body.newAdminNote).slice(0, 2000),
        }),
      });
    }

    // Persist optional newly posted human team response (visible via reference+token lookup)
    if (typeof body.newResponse === 'string' && body.newResponse.trim()) {
      await fetch(`${env.supabaseUrl}/rest/v1/spill_responses`, {
        method: 'POST',
        headers,
        body: JSON.stringify({
          submission_id: String(rec.id),
          author_id: auth.admin.userId,
          author_label: sanitizeAcademicText(body.responseAuthorLabel || 'SPYLL Team').slice(0, 60),
          body: sanitizeAcademicText(body.newResponse).slice(0, 3000),
        }),
      });
    }

    // Record status history entry whenever status or actionLabel changes
    if (rec.status) {
      await fetch(`${env.supabaseUrl}/rest/v1/spill_status_history`, {
        method: 'POST',
        headers,
        body: JSON.stringify({
          submission_id: String(rec.id),
          status: String(rec.status),
          changed_by: auth.admin.email,
          note: sanitizeAcademicText(body.actionLabel || 'Updated in Studio').slice(0, 300),
        }),
      });
    }

    await fetch(`${env.supabaseUrl}/rest/v1/studio_audit_log`, {
      method: 'POST',
      headers,
      body: JSON.stringify({
        actor_id: auth.admin.userId,
        actor_email: auth.admin.email,
        action: 'update_spill',
        target_id: String(rec.referenceCode || rec.id),
        details: { actionLabel: sanitizeAcademicText(body.actionLabel || 'Updated SPILL'), status: rec.status },
      }),
    });

    res.writeHead(200, { 'Content-Type': 'application/json' });
    res.end(JSON.stringify({ updated: true }));
    return;
  }

  if (req.method === 'POST') {
    const body = await readJson(req);
    if (body.action === 'publish_changelog' && body.entry && typeof body.entry === 'object') {
      const entry = body.entry as Record<string, unknown>;
      await fetch(`${env.supabaseUrl}/rest/v1/spill_changelog`, {
        method: 'POST',
        headers,
        body: JSON.stringify({
          id: String(entry.id || `chg-${Date.now()}`),
          title: sanitizeAcademicText(entry.title),
          summary: sanitizeAcademicText(entry.summary),
          category: String(entry.category || 'feature_request'),
          approved: true,
          published_by: auth.admin.userId,
        }),
      });
      res.writeHead(201, { 'Content-Type': 'application/json' });
      res.end(JSON.stringify({ published: true }));
      return;
    }
  }

  res.writeHead(405, { 'Content-Type': 'application/json' });
  res.end(JSON.stringify({ error: 'Unsupported method or action.' }));
}
