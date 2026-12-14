import type { IncomingMessage, ServerResponse } from 'node:http';
import { checkDurableRateLimit, verifyStudioAdminRequest } from '../_lib/auth.js';

export default async function handler(req: IncomingMessage, res: ServerResponse) {
  const ip = String(req.headers['x-forwarded-for'] || req.socket.remoteAddress || 'unknown');
  const rl = await checkDurableRateLimit(`session:${ip}`, 30, 60);
  if (!rl.allowed) {
    res.writeHead(429, { 'Content-Type': 'application/json', 'Retry-After': String(rl.retryAfterSec) });
    res.end(JSON.stringify({ error: 'Too many requests. Try again shortly.' }));
    return;
  }

  const auth = await verifyStudioAdminRequest(req.headers.authorization);
  if (!auth.ok) {
    res.writeHead(auth.status, { 'Content-Type': 'application/json' });
    res.end(JSON.stringify({ error: auth.error }));
    return;
  }

  res.writeHead(200, { 'Content-Type': 'application/json' });
  res.end(JSON.stringify({ authorized: true, admin: auth.admin }));
}
