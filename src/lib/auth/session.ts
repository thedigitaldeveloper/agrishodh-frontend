import 'server-only';

import { cookies } from 'next/headers';

import { CMS_INTERNAL_URL } from '@/lib/env';
import {
  AUTH_TIMEOUT_MS,
  REFRESH_COOKIE,
  SESSION_COOKIE,
  authCookieOptions,
  requestTokenRefresh,
  safeJson,
} from './tokens';

/**
 * Session handling.
 *
 * The Strapi JWT and refresh token live in httpOnly cookies, never in
 * localStorage: a token readable from JavaScript is a token any XSS on the
 * page can exfiltrate. Every authenticated read happens on the server.
 */

export interface SessionUser {
  id: number;
  documentId: string;
  username: string;
  email: string;
  confirmed: boolean;
  blocked: boolean;
}

export async function setSession(jwt: string, refreshToken?: string | null): Promise<void> {
  const store = await cookies();
  const options = authCookieOptions();
  store.set(SESSION_COOKIE, jwt, options);
  if (refreshToken) {
    store.set(REFRESH_COOKIE, refreshToken, options);
  } else if (refreshToken === null) {
    store.delete(REFRESH_COOKIE);
  }
}

export async function clearSession(): Promise<void> {
  const store = await cookies();
  store.delete(SESSION_COOKIE);
  store.delete(REFRESH_COOKIE);
}

export async function getToken(): Promise<string | null> {
  const store = await cookies();
  return store.get(SESSION_COOKIE)?.value ?? null;
}

export async function getRefreshToken(): Promise<string | null> {
  const store = await cookies();
  return store.get(REFRESH_COOKIE)?.value ?? null;
}

async function tryPersistSession(jwt: string, refreshToken: string | null): Promise<void> {
  try {
    await setSession(jwt, refreshToken);
  } catch {
    // Server Components cannot mutate cookies; proxy.ts refreshes proactively on page loads.
  }
}

async function tryClearSession(): Promise<void> {
  try {
    await clearSession();
  } catch {
    // Ignore when called from a Server Component render.
  }
}

async function refreshSession(): Promise<string | null> {
  const refreshToken = await getRefreshToken();
  if (!refreshToken) return null;

  const outcome = await requestTokenRefresh(refreshToken);
  if (outcome.ok) {
    await tryPersistSession(outcome.jwt, outcome.refreshToken);
    return outcome.jwt;
  }

  if (outcome.invalid) {
    await tryClearSession();
  }
  return null;
}

async function fetchMe(token: string): Promise<Response> {
  return fetch(`${CMS_INTERNAL_URL}/api/users/me`, {
    headers: { Authorization: `Bearer ${token}` },
    cache: 'no-store',
    signal: AbortSignal.timeout(AUTH_TIMEOUT_MS),
  });
}

/**
 * The signed-in user, or null.
 *
 * Always verified against the CMS rather than decoded from the token: a user
 * who has been blocked or deleted since signing in must stop being a user
 * immediately, and a JWT keeps asserting otherwise until it expires.
 */
export async function getCurrentUser(): Promise<SessionUser | null> {
  const token = await getToken();
  const refreshToken = await getRefreshToken();
  if (!token && !refreshToken) return null;

  try {
    let response: Response | null = token ? await fetchMe(token) : null;

    if ((!response || response.status === 401) && refreshToken) {
      const refreshedJwt = await refreshSession();
      if (!refreshedJwt) return null;
      response = await fetchMe(refreshedJwt);
    }

    if (!response || !response.ok) return null;

    const user = await safeJson<SessionUser>(response);
    if (!user || user.blocked) return null;
    return user;
  } catch {
    return null;
  }
}

/** Fetches from the CMS as the signed-in user, rotating an expired JWT if needed. */
export async function cmsFetchAsUser<T>(
  path: string,
  init: RequestInit = {}
): Promise<{ ok: boolean; status: number; data: T | null }> {
  let token = await getToken();
  const refreshToken = await getRefreshToken();

  if (!token && refreshToken) {
    token = await refreshSession();
  }
  if (!token) return { ok: false, status: 401, data: null };

  const performFetch = (accessToken: string) =>
    fetch(`${CMS_INTERNAL_URL}/api${path}`, {
      ...init,
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${accessToken}`,
        ...init.headers,
      },
      // Per-user data must never enter a shared cache.
      cache: 'no-store',
      signal: init.signal ?? AbortSignal.timeout(AUTH_TIMEOUT_MS),
    });

  try {
    let response = await performFetch(token);

    if (response.status === 401 && refreshToken) {
      const refreshedJwt = await refreshSession();
      if (refreshedJwt) {
        response = await performFetch(refreshedJwt);
      }
    }

    const data = await safeJson<T>(response);
    return { ok: response.ok, status: response.status, data };
  } catch {
    return { ok: false, status: 502, data: null };
  }
}
