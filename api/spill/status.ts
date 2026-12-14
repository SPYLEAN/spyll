/**
 * Anonymous SPILL Status Lookup Endpoint (/api/spill/status)
 * Allows students to check their submission status & human replies by reference code
 * without an account, exposing ONLY non-sensitive public fields.
 */
import crypto from 'node:crypto';
import type { IncomingMessage, ServerResponse } from 'node:http';
import { checkDurableRateLimit, getServerEnv } from '../_lib/auth.js';

export default async function handler(req: IncomingMessage, res: ServerResponse) {
  if (req.method !== 'GET') {
    res.writeHead(405, { 'Content-Type': 'application/json' });
    res.end(JSON.stringify({ error: 'Method not allowed' }));
    return;
  }

  const ip = String(req.headers['x-forwarded-for'] || req.socket.remoteAddress || 'unknown');
  const rl = await checkDurableRateLimit(`spill-status:${ip}`, 30, 60);
  if (!rl.allowed) {
    res.writeHead(429, { 'Content-Type': 'application/json', 'Retry-After': String(rl.retryAfterSec) });
    res.end(JSON.stringify({ error: 'Rate limit exceeded.' }));
    return;
  }

  const env = getServerEnv();
  if (!env.supabaseUrl || !env.serviceRoleKey) {
    res.writeHead(503, { 'Content-Type': 'application/json' });
    res.end(JSON.stringify({ error: 'Remote SPILL status service is not configured.' }));
    return;
  }

  const url = new URL(req.url || '/', 'http://localhost');
  const ref = (url.searchParams.get('ref') || '').trim().toUpperCase();
  const token = (url.searchParams.get('token') || '').trim();

  if (!/^SPL-\d{4}-[A-Z0-9]{6}$/.test(ref)) {
    res.writeHead(400, { 'Content-Type': 'application/json' });
    res.end(JSON.stringify({ error: 'Invalid reference code format.' }));
    return;
  }

  const rowRes = await fetch(
    `${env.supabaseUrl}/rest/v1/spill_submissions?reference_code=eq.${encodeURIComponent(ref)}&select=id,reference_code,category,status,status_token_hash,created_at,updated_at`,
    {
      headers: {
        apikey: env.serviceRoleKey,
        Authorization: `Bearer ${env.serviceRoleKey}`,
      },
    }
  );
  if (!rowRes.ok) {
    res.writeHead(502, { 'Content-Type': 'application/json' });
    res.end(JSON.stringify({ error: 'Unable to look up status right now.' }));
    return;
  }

  const rows = (await rowRes.json()) as Array<{
    id: string;
    reference_code: string;
    category: string;
    status: string;
    status_token_hash: string;
    created_at: string;
    updated_at: string;
  }>;
  const sub = rows[0];
  if (!sub) {
    res.writeHead(404, { 'Content-Type': 'application/json' });
    res.end(JSON.stringify({ error: 'Submission reference not found.' }));
    return;
  }

  // Only include detailed responses when valid secret token matches (or if token omitted, status summary only)
  let responses: Array<{ id: string; authorLabel: string; body: string; createdAt: string }> = [];
  const tokenMatches =
    Boolean(token) &&
    crypto.createHash('sha256').update(token).digest('hex') === sub.status_token_hash;

  if (tokenMatches) {
    const respRes = await fetch(
      `${env.supabaseUrl}/rest/v1/spill_responses?submission_id=eq.${encodeURIComponent(sub.id)}&select=id,author_label,body,created_at&order=created_at.asc`,
      {
        headers: {
          apikey: env.serviceRoleKey,
          Authorization: `Bearer ${env.serviceRoleKey}`,
        },
      }
    );
    if (respRes.ok) {
      const rRows = (await respRes.json()) as Array<{
        id: string;
        author_label: string;
        body: string;
        created_at: string;
      }>;
      responses = rRows.map((r) => ({
        id: r.id,
        authorLabel: r.author_label,
        body: r.body,
        createdAt: r.created_at,
      }));
    }
  }

  res.writeHead(200, { 'Content-Type': 'application/json' });
  res.end(
    JSON.stringify({
      referenceCode: sub.reference_code,
      category: sub.category,
      status: sub.status,
      createdAt: sub.created_at,
      updatedAt: sub.updated_at,
      responses,
    })
  );
}
