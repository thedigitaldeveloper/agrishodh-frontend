import { CMS_INTERNAL_URL, SITE_URL } from '@/lib/env';

export const SESSION_COOKIE = 'agrishodh_session';
export const REFRESH_COOKIE = 'agrishodh_refresh';
export const MAX_AGE_SECONDS = 30 * 24 * 60 * 60;
export const AUTH_TIMEOUT_MS = 12_000;

export function authCookieOptions() {
  return {
    httpOnly: true,
    // Lax rather than Strict so a link from an email still arrives signed in;
    // server actions are separately protected by Next's Origin check.
    sameSite: 'lax' as const,
    secure: SITE_URL.startsWith('https://'),
    path: '/',
    maxAge: MAX_AGE_SECONDS,
  };
}

/** Extracts Strapi's rotated/issued refresh token from Set-Cookie or JSON body. */
export function extractRefreshToken(
  response: Response,
  json?: { refreshToken?: unknown } | null
): string | null {
  const setCookies =
    typeof response.headers.getSetCookie === 'function'
      ? response.headers.getSetCookie()
      : [response.headers.get('set-cookie') ?? ''].filter(Boolean);

  for (const header of setCookies) {
    for (const segment of header.split(/,(?=[^;]+=)/)) {
      const match = /(?:^|\s)strapi_up_refresh=([^;]+)/.exec(segment.trim());
      if (match?.[1]) {
        try {
          return decodeURIComponent(match[1]);
        } catch {
          return match[1];
        }
      }
    }
  }

  return typeof json?.refreshToken === 'string' && json.refreshToken ? json.refreshToken : null;
}

/**
 * Peeks at a JWT's `exp` claim to decide whether to refresh proactively.
 * Signature verification still happens on Strapi for every read.
 */
export function isJwtExpiringSoon(token: string | undefined, skewSeconds = 60): boolean {
  if (!token) return true;
  const parts = token.split('.');
  if (parts.length !== 3 || !parts[1]) return true;

  try {
    const base64 = parts[1].replace(/-/g, '+').replace(/_/g, '/');
    const padded = base64.padEnd(base64.length + ((4 - (base64.length % 4)) % 4), '=');
    const decoded =
      typeof Buffer !== 'undefined'
        ? Buffer.from(padded, 'base64').toString('utf8')
        : atob(padded);
    const payload = JSON.parse(decoded) as { exp?: unknown };
    if (typeof payload.exp !== 'number') return false;
    return payload.exp * 1000 <= Date.now() + skewSeconds * 1000;
  } catch {
    return true;
  }
}

export async function safeJson<T>(response: Response): Promise<T | null> {
  if (response.status === 204) return null;
  try {
    return (await response.json()) as T;
  } catch {
    return null;
  }
}

export type RefreshOutcome =
  | { ok: true; jwt: string; refreshToken: string | null }
  | { ok: false; invalid: boolean; status: number };

const inflightRefreshes = new Map<string, Promise<RefreshOutcome>>();

/**
 * Rotates a refresh token against Strapi, deduplicating concurrent calls for
 * the same token so parallel reads do not race on single-use rotation.
 */
export function requestTokenRefresh(refreshToken: string): Promise<RefreshOutcome> {
  const existing = inflightRefreshes.get(refreshToken);
  if (existing) return existing;

  const task = (async (): Promise<RefreshOutcome> => {
    try {
      const response = await fetch(`${CMS_INTERNAL_URL}/api/auth/refresh`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Cookie: `strapi_up_refresh=${refreshToken}`,
        },
        body: JSON.stringify({ refreshToken }),
        cache: 'no-store',
        signal: AbortSignal.timeout(AUTH_TIMEOUT_MS),
      });

      if (response.status === 400 || response.status === 401) {
        return { ok: false, invalid: true, status: response.status };
      }
      if (!response.ok) {
        return { ok: false, invalid: false, status: response.status };
      }

      const json = await safeJson<{ jwt?: string; refreshToken?: unknown }>(response);
      if (!json?.jwt) {
        return { ok: false, invalid: true, status: 401 };
      }

      const nextRefresh = extractRefreshToken(response, json) ?? refreshToken;
      return { ok: true, jwt: json.jwt, refreshToken: nextRefresh };
    } catch {
      return { ok: false, invalid: false, status: 502 };
    } finally {
      inflightRefreshes.delete(refreshToken);
    }
  })();

  inflightRefreshes.set(refreshToken, task);
  return task;
}
