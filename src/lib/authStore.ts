import type { AccountStatus, ConsentTier, Role } from "@shared/types";

export interface SessionUser {
  userId: string;
  displayName: string;
  email: string;
  role: Role;
  accountStatus: AccountStatus;
  consentTier: ConsentTier;
  avatarUrl?: string;
  dateOfBirth?: string;
}

let cachedSession: SessionUser | null = null;
let sessionPromise: Promise<SessionUser | null> | null = null;
let checkedAt = 0;
let generation = 0;
const listeners = new Set<() => void>();
export const fallbackAvatar = '/brand/account-avatar.svg';
export function subscribeSession(listener: () => void) {
  listeners.add(listener);
  return () => { listeners.delete(listener); };
}
function publish(user: SessionUser | null) {
  cachedSession = user;
  checkedAt = Date.now();
  listeners.forEach(listener => listener());
}
export function getSessionUser(): SessionUser | null { return cachedSession; }
export async function fetchSessionUser(forceRefresh = false): Promise<SessionUser | null> {
  if (typeof window === 'undefined') return null;
  if (sessionPromise) return sessionPromise;
  if (!forceRefresh && checkedAt && Date.now() - checkedAt < 30_000) return cachedSession;
  const current = generation;
  // Do not restore unverified legacy JWT data or store new credentials in JS.
  try {
    localStorage.removeItem('orp.session.token');
    localStorage.removeItem('orp.session.v1');
  } catch { /* private browsing */ }
  sessionPromise = (async () => {
    try {
      const response = await fetch('/api/users/me', {credentials:'same-origin',cache:'no-store',headers:{Accept:'application/json'}});
      if (!response.ok) {
        if (current === generation) publish(null);
        return null;
      }
      const user = await response.json();
      const verified = user.loggedIn === true && typeof user.userId === 'string' && user.userId ? user as SessionUser : null;
      if (current === generation) publish(verified);
      return current === generation ? verified : null;
    } catch { if (current === generation) publish(null); return null; }
    finally { if (current === generation) sessionPromise = null; }
  })();
  return sessionPromise;
}
export function setSessionUser(user: SessionUser): void { publish(user); }
export function updateSessionStatus(status: AccountStatus): void {
  if (cachedSession) publish({...cachedSession,accountStatus:status});
}
export function updateSessionRole(role: Role): void {
  if (cachedSession) publish({...cachedSession,role});
}
export function clearSessionUser(): void { generation++; sessionPromise=null; publish(null); }
export async function signOut(): Promise<void> {
  const response = await fetch('/api/auth/logout',{method:'POST',credentials:'same-origin',headers:{'Content-Type':'application/json'},body:'{}'});
  if (!response.ok) throw new Error('Sign-out could not be completed.');
  clearSessionUser();
  try { localStorage.removeItem('orp.session.token'); localStorage.removeItem('orp.session.v1'); } catch { /* unavailable */ }
}
export function signInHref(returnTo = window.location.pathname + window.location.search + window.location.hash, mode = 'login') {
  return '/api/auth/start?' + new URLSearchParams({returnTo,mode});
}
