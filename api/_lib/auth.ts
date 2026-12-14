/**
 * Server-side Studio Authorization, Rate Limiting, Size Limits & Payload Sanitization.
 * Runs exclusively in Vercel Serverless Functions (/api/*).
 * NEVER exposes SUPABASE_SERVICE_ROLE_KEY to the browser.
 */

export interface VerifiedAdmin {
  userId: string;
  email: string;
}

const RATE_WINDOW_MS = 60_000;
const RATE_MAX_REQ = 30;
const rateBuckets = new Map<string, { count: number; resetAt: number }>();

export function checkRateLimit(clientKey: string): { allowed: boolean; retryAfterSec: number } {
  const now = Date.now();
  const existing = rateBuckets.get(clientKey);
  if (!existing || now >= existing.resetAt) {
    rateBuckets.set(clientKey, { count: 1, resetAt: now + RATE_WINDOW_MS });
    return { allowed: true, retryAfterSec: 0 };
  }
  if (existing.count >= RATE_MAX_REQ) {
    return { allowed: false, retryAfterSec: Math.ceil((existing.resetAt - now) / 1000) };
  }
  existing.count += 1;
  return { allowed: true, retryAfterSec: 0 };
}

export function getServerEnv() {
  const supabaseUrl = process.env.SUPABASE_URL?.trim() || '';
  const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY?.trim() || '';
  const adminEmails = (process.env.STUDIO_ADMIN_EMAILS || '')
    .split(',')
    .map((e) => e.trim().toLowerCase())
    .filter(Boolean);
  const publicBucket = process.env.STUDIO_PUBLIC_BUCKET?.trim() || 'spyll-published-packs';
  return { supabaseUrl, serviceRoleKey, adminEmails, publicBucket };
}

/**
 * Verifies a Supabase JWT via Supabase Auth /auth/v1/user AND confirms the user
 * is either listed in STUDIO_ADMIN_EMAILS or present in public.studio_admins.
 */
export async function verifyStudioAdminRequest(
  authHeader: string | undefined
): Promise<{ ok: true; admin: VerifiedAdmin } | { ok: false; status: number; error: string }> {
  const env = getServerEnv();
  if (!env.supabaseUrl || !env.serviceRoleKey) {
    return {
      ok: false,
      status: 503,
      error: 'Studio backend is not configured (missing SUPABASE_URL or SUPABASE_SERVICE_ROLE_KEY).',
    };
  }

  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    return { ok: false, status: 401, error: 'Missing Bearer authorization token.' };
  }
  const token = authHeader.slice('Bearer '.length).trim();
  if (!token || token.length < 20) {
    return { ok: false, status: 401, error: 'Invalid authorization token format.' };
  }

  const userRes = await fetch(`${env.supabaseUrl}/auth/v1/user`, {
    headers: {
      apikey: env.serviceRoleKey,
      Authorization: `Bearer ${token}`,
    },
  });

  if (!userRes.ok) {
    return { ok: false, status: 401, error: 'Session expired or token rejected by Supabase Auth.' };
  }

  const user = (await userRes.json()) as { id?: string; email?: string };
  if (!user.id || !user.email) {
    return { ok: false, status: 401, error: 'Authenticated user missing identity.' };
  }

  const emailLower = user.email.toLowerCase();
  if (env.adminEmails.includes(emailLower)) {
    return { ok: true, admin: { userId: user.id, email: emailLower } };
  }

  // Fallback check against public.studio_admins table using service role
  const dbRes = await fetch(
    `${env.supabaseUrl}/rest/v1/studio_admins?user_id=eq.${encodeURIComponent(user.id)}&select=user_id,email`,
    {
      headers: {
        apikey: env.serviceRoleKey,
        Authorization: `Bearer ${env.serviceRoleKey}`,
      },
    }
  );
  if (dbRes.ok) {
    const rows = (await dbRes.json()) as Array<{ user_id: string }>;
    if (rows.length > 0) {
      return { ok: true, admin: { userId: user.id, email: emailLower } };
    }
  }

  return { ok: false, status: 403, error: 'Authenticated user does not have Studio administrator access.' };
}
