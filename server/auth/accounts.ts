import { Hono, type Context } from 'hono';
import { getCookie, setCookie, deleteCookie } from 'hono/cookie';
import { randomBytes } from 'node:crypto';

export const ACCOUNTS_ORIGIN = 'https://accounts.openrockets.com';
const PRESS_ORIGIN = 'https://press.openrockets.com';
const SESSION = '__Host-orp_accounts';
const statePattern = /^[a-f0-9]{48}$/;
const options = { path: '/', secure: true, httpOnly: true, sameSite: 'Lax' as const };
export type AccountsIdentity = { id: string; name: string; email: string; avatarUrl?: string; dateOfBirth?: string };
export type IdentityResult = { identity: AccountsIdentity; error?: never } | { identity?: never; error: 'invalid' | 'unavailable' };

export function safeReturn(value: unknown): string {
  if (typeof value !== 'string' || value.length > 2000 || !value.startsWith('/') || value.startsWith('//') || /[\\\x00-\x1f\x7f]/.test(value)) return '/';
  try {
    const url = new URL(value, PRESS_ORIGIN);
    if (url.origin !== PRESS_ORIGIN || /^\/(?:api|login|register)(?:\/|$)/i.test(url.pathname)) return '/';
    for (const key of ['token','access_token','state','code','password','otp']) url.searchParams.delete(key);
    return url.pathname + url.search + url.hash;
  } catch { return '/'; }
}

export function normalizeIdentity(value: unknown): AccountsIdentity | null {
  if (!value || typeof value !== 'object') return null;
  const data = value as Record<string, unknown>;
  const profile = (data.profile && typeof data.profile === 'object' ? data.profile : {}) as Record<string, unknown>;
  const id = String(data.id ?? '');
  if (!/^\d+$/.test(id) || data.status !== 'active' || !data.email_verified_at ||
      (profile.parental_consent_required && profile.parental_consent_status !== 'granted') ||
      typeof data.name !== 'string' || !data.name.trim() || typeof data.email !== 'string' || !data.email.trim()) return null;
  let avatarUrl: string | undefined;
  if (typeof profile.avatar_url === 'string' && profile.avatar_url) {
    try {
      const url = new URL(profile.avatar_url, ACCOUNTS_ORIGIN);
      const prefix = '/storage/avatars/' + id + '/';
      if (url.protocol === 'https:' && ['accounts.openrockets.com','myaccount.openrockets.com'].includes(url.hostname) &&
          !url.username && !url.password && !url.port && !url.search && !url.hash &&
          url.pathname.startsWith(prefix) && /^[A-Za-z0-9_.-]+$/.test(url.pathname.slice(prefix.length))) {
        avatarUrl = ACCOUNTS_ORIGIN + url.pathname;
      }
    } catch { /* missing photo */ }
  }
  return { id, name: data.name.trim().slice(0,255), email: data.email.trim().slice(0,255), avatarUrl,
    dateOfBirth: typeof profile.date_of_birth === 'string' ? profile.date_of_birth : undefined };
}

export async function verifyAccounts(token: string, requestFetch: typeof fetch = fetch): Promise<IdentityResult> {
  if (!token || token.length > 4096 || /\s/.test(token)) return { error: 'invalid' };
  try {
    const response = await requestFetch(ACCOUNTS_ORIGIN + '/api/auth/me', {
      headers: { Authorization: 'Bearer ' + token, Accept: 'application/json' },
      redirect: 'error', signal: AbortSignal.timeout(10000),
    });
    if (!response.headers.get('content-type')?.includes('application/json')) return { error: 'unavailable' };
    if (response.status === 401 || response.status === 403) return { error: 'invalid' };
    if (!response.ok) return { error: 'unavailable' };
    const identity = normalizeIdentity(await response.json());
    return identity ? { identity } : { error: 'invalid' };
  } catch { return { error: 'unavailable' }; }
}

export function getAccountsToken(c: Context): string | undefined {
  const bearer = c.req.header('Authorization');
  if (bearer?.startsWith('Bearer ')) return bearer.slice(7);
  // Cookie-authenticated mutations are accepted only from the Press origin.
  if (!['GET','HEAD','OPTIONS'].includes(c.req.method) && c.req.header('Origin') !== PRESS_ORIGIN) return undefined;
  return getCookie(c, SESSION);
}

export function createAuthRouter(provision: (identity: AccountsIdentity) => Promise<unknown>, verify = verifyAccounts) {
  const router = new Hono();
  router.use('*', async (c, next) => {
    c.header('Cache-Control','private, no-store');
    c.header('Referrer-Policy','no-referrer');
    await next();
  });
  router.get('/start', c => {
    const destination = safeReturn(c.req.query('returnTo'));
    const state = randomBytes(24).toString('hex');
    setCookie(c, '__Host-orp_sso_' + state, destination, { ...options, maxAge: 3600 });
    const callback = new URL('/api/auth/sso-callback', PRESS_ORIGIN);
    callback.searchParams.set('state', state);
    callback.searchParams.set('returnTo', destination);
    const login = new URL(c.req.query('mode') === 'register' ? '/register' : '/login', ACCOUNTS_ORIGIN);
    login.searchParams.set('redirect_uri',callback.href);
    login.searchParams.set('app','OpenRockets Press');
    return c.redirect(login.href,303);
  });
  router.get('/sso-callback', async c => {
    const state = c.req.query('state') ?? '';
    const destination = safeReturn(c.req.query('returnTo'));
    const key = statePattern.test(state) ? '__Host-orp_sso_' + state : null;
    const stored = key ? getCookie(c,key) : undefined;
    if (key) deleteCookie(c,key,options);
    const failed = (reason: string) => {
      c.header('X-OpenRockets-Auth-Error',reason);
      return c.redirect('/?auth_error=1',303);
    };
    if (!key || !stored || stored !== destination) return failed('state_mismatch');
    const token = c.req.query('token') ?? '';
    const result = await verify(token);
    if (!result.identity) return failed(result.error);
    try { await provision(result.identity); }
    catch { return failed('press_profile_unavailable'); }
    setCookie(c, SESSION, token, { ...options, maxAge: 8 * 3600 });
    return c.redirect(destination,303);
  });
  router.post('/logout', c => {
    if (c.req.header('Origin') !== PRESS_ORIGIN) return c.json({ok:false},403);
    deleteCookie(c,SESSION,options);
    return c.json({ok:true});
  });
  return router;
}
