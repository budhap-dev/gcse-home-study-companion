/**
 * GET /api/health → { ok, version, checks: { supabase } }, each "ok" | "degraded" | "fail".
 *
 * Read by App Control Tower (budhap-dev/AppControlTower) every few minutes. It answers only
 * whether Supabase works, never why not. If HEALTH_TOKEN is set, callers must send it as the
 * x-health-token header. Family sign-in goes through Supabase Auth, so this covers it too.
 *
 * Lives in apps/web because the Vercel project's root directory is apps/web: Vercel only
 * deploys functions from <root>/api, and it reads apps/web/vercel.json, not the one at the repo root.
 */
const SLOW_MS = 3000;
const TIMEOUT_MS = 6000;

async function timed(check) {
  const started = Date.now();
  let timer;
  try {
    await Promise.race([check(), new Promise((_, reject) => { timer = setTimeout(() => reject(new Error('timeout')), TIMEOUT_MS); })]);
    return Date.now() - started > SLOW_MS ? 'degraded' : 'ok';
  } catch {
    return 'fail';
  } finally {
    clearTimeout(timer);
  }
}

/**
 * Auth answers its health route, and a query reaches the database. The query asks for no rows (limit=0) but runs in
 * Postgres, which is what keeps a free Supabase project from pausing after a week without activity: the REST root and
 * the auth health route are answered without touching the database. Postgres answering "permission denied" (42501)
 * proves it is up just as well, so the public key needs no read access to the table.
 */
async function supabase(url, key) {
  const headers = { apikey: key };
  const [auth, db] = await Promise.all([
    fetch(`${url}/auth/v1/health`, { headers }),
    fetch(`${url}/rest/v1/allowed_emails?select=*&limit=0`, { headers }),
  ]);
  // Postgres replies with rows (2xx) or an error carrying a Postgres code; a gateway error (bad key, paused project) has none.
  const body = (await db.json().catch(() => null));
  if (!auth.ok || db.status >= 500 || !(db.ok || typeof body?.code === 'string')) throw new Error('supabase');
}

export async function GET(request) {
  const headers = { 'cache-control': 'no-store' };
  const expected = process.env.HEALTH_TOKEN;
  if (expected && request.headers.get('x-health-token') !== expected) return Response.json({ ok: false }, { status: 401, headers });

  // The same variables the web app is built with (they are available to functions too).
  const url = (process.env.VITE_SUPABASE_URL || '').trim().replace(/\/$/, '');
  const key = (process.env.VITE_SUPABASE_ANON_KEY || '').trim();
  const checks = { supabase: url && key ? await timed(() => supabase(url, key)) : 'fail' };

  return Response.json(
    { ok: Object.values(checks).every((v) => v !== 'fail'), version: process.env.VERCEL_GIT_COMMIT_SHA?.slice(0, 7) ?? null, checks },
    { headers },
  );
}
