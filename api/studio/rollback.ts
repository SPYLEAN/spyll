/**
 * Protected Studio Rollback Endpoint (/api/studio/rollback)
 * Switches active manifest pointer back to an existing verified immutable version.
 */
import type { IncomingMessage, ServerResponse } from 'node:http';
import { checkRateLimit, getServerEnv, verifyStudioAdminRequest } from '../_lib/auth';

export default async function handler(req: IncomingMessage, res: ServerResponse) {
  if (req.method !== 'POST') {
    res.writeHead(405, { 'Content-Type': 'application/json' });
    res.end(JSON.stringify({ error: 'Method not allowed' }));
    return;
  }

  const ip = String(req.headers['x-forwarded-for'] || req.socket.remoteAddress || 'unknown');
  if (!checkRateLimit(`rollback:${ip}`).allowed) {
    res.writeHead(429, { 'Content-Type': 'application/json' });
    res.end(JSON.stringify({ error: 'Rate limit exceeded.' }));
    return;
  }

  const auth = await verifyStudioAdminRequest(req.headers.authorization);
  if (!auth.ok) {
    res.writeHead(auth.status, { 'Content-Type': 'application/json' });
    res.end(JSON.stringify({ error: auth.error }));
    return;
  }

  const chunks: Buffer[] = [];
  for await (const c of req) chunks.push(Buffer.isBuffer(c) ? c : Buffer.from(c));
  let body: { subjectId?: string; targetVersion?: string };
  try {
    body = JSON.parse(Buffer.concat(chunks).toString('utf8'));
  } catch {
    res.writeHead(400, { 'Content-Type': 'application/json' });
    res.end(JSON.stringify({ error: 'Invalid JSON body.' }));
    return;
  }

  if (!body.subjectId || !body.targetVersion) {
    res.writeHead(400, { 'Content-Type': 'application/json' });
    res.end(JSON.stringify({ error: 'subjectId and targetVersion are required.' }));
    return;
  }

  const env = getServerEnv();
  const patchRes = await fetch(
    `${env.supabaseUrl}/rest/v1/subjects?id=eq.${encodeURIComponent(body.subjectId)}`,
    {
      method: 'PATCH',
      headers: {
        apikey: env.serviceRoleKey,
        Authorization: `Bearer ${env.serviceRoleKey}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        active_version: body.targetVersion,
        updated_at: new Date().toISOString(),
      }),
    }
  );

  if (!patchRes.ok) {
    res.writeHead(502, { 'Content-Type': 'application/json' });
    res.end(JSON.stringify({ error: 'Failed to update active version during rollback.' }));
    return;
  }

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
      action: 'rollback_pack',
      target_id: `${body.subjectId}@${body.targetVersion}`,
      details: body,
    }),
  });

  res.writeHead(200, { 'Content-Type': 'application/json' });
  res.end(JSON.stringify({ rolledBack: true, subjectId: body.subjectId, activeVersion: body.targetVersion }));
}
