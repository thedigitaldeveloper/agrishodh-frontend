import { NextResponse, type NextRequest } from 'next/server';

import {
  REFRESH_COOKIE,
  SESSION_COOKIE,
  authCookieOptions,
  isJwtExpiringSoon,
  requestTokenRefresh,
} from '@/lib/auth/tokens';
import { CLOUDFLARE_ONLY, isAllowedOrigin } from '@/lib/cloudflare';

/**
 * Cheap checks + proactive refresh-token rotation; runs before routes render.
 *
 * 1. With CLOUDFLARE_ONLY=true, refuses requests that reached nginx from
 *    anywhere but a Cloudflare edge, so the CDN and its cache cannot be
 *    bypassed by calling the server's IP directly. See lib/cloudflare.ts.
 *
 * 2. Answers vulnerability-scanner probes (/wp-login.php, /.env, /.git/config,
 *    /phpmyadmin ...) with a bare 404 before the root /[slug] catch-all turns
 *    each one into CMS lookups and a full not-found render.
 *
 * 3. Rejects direct external hits to /static-listing/* by redirecting back to
 *    the public listing path (beforeFiles rewrites run after proxy.ts).
 *
 * 4. Redirects signed-out visitors away from the dashboard, passes the current
 *    path+search in `x-agrishodh-next`, and proactively rotates expiring access
 *    tokens when `agrishodh_refresh` is present so Server Components receive a
 *    fresh token and response cookies stay updated.
 */

const BOT_PROBE =
  /(\.(php\d?|aspx?|jsp|cgi|env|ini|sql|bak|old|swp|zip|tar|gz|rar|7z|log|ya?ml|config)$)|(^\/(wp-|wordpress|xmlrpc|cgi-bin|phpmyadmin|pma|admin\.|vendor\/|\.(?!well-known)))/i;

function loginRedirect(request: NextRequest, pathname: string, search: string): NextResponse {
  const login = new URL('/login', request.url);
  // Carries the intended destination so sign-in returns the user to it.
  login.searchParams.set('next', `${pathname}${search}`);
  return NextResponse.redirect(login);
}

export async function proxy(request: NextRequest) {
  if (CLOUDFLARE_ONLY && !isAllowedOrigin(request.headers.get('x-real-ip'))) {
    return new NextResponse('Forbidden', { status: 403, headers: { 'Cache-Control': 'no-store' } });
  }

  const { pathname, search } = request.nextUrl;

  if (BOT_PROBE.test(pathname)) {
    return new NextResponse(null, { status: 404, headers: { 'Cache-Control': 'public, max-age=3600' } });
  }

  if (pathname === '/static-listing' || pathname.startsWith('/static-listing/')) {
    const target = pathname.slice('/static-listing'.length) || '/';
    return NextResponse.redirect(new URL(`${target}${search}`, request.url));
  }

  const isDashboard = pathname === '/dashboard' || pathname.startsWith('/dashboard/');
  const sessionToken = request.cookies.get(SESSION_COOKIE)?.value;
  const refreshToken = request.cookies.get(REFRESH_COOKIE)?.value;

  if (isDashboard && !sessionToken && !refreshToken) {
    return loginRedirect(request, pathname, search);
  }

  const requestHeaders = new Headers(request.headers);
  if (isDashboard) {
    requestHeaders.set('x-agrishodh-next', `${pathname}${search}`);
  }

  if (refreshToken && (!sessionToken || isJwtExpiringSoon(sessionToken))) {
    const outcome = await requestTokenRefresh(refreshToken);

    if (outcome.ok) {
      request.cookies.set(SESSION_COOKIE, outcome.jwt);
      if (outcome.refreshToken) {
        request.cookies.set(REFRESH_COOKIE, outcome.refreshToken);
      }
      requestHeaders.set('cookie', request.cookies.toString());

      const response = NextResponse.next({ request: { headers: requestHeaders } });
      const options = authCookieOptions();
      response.cookies.set(SESSION_COOKIE, outcome.jwt, options);
      if (outcome.refreshToken) {
        response.cookies.set(REFRESH_COOKIE, outcome.refreshToken, options);
      }
      return response;
    }

    if (outcome.invalid) {
      request.cookies.delete(SESSION_COOKIE);
      request.cookies.delete(REFRESH_COOKIE);
      const updatedCookies = request.cookies.toString();
      if (updatedCookies) {
        requestHeaders.set('cookie', updatedCookies);
      } else {
        requestHeaders.delete('cookie');
      }

      const response = isDashboard
        ? loginRedirect(request, pathname, search)
        : NextResponse.next({ request: { headers: requestHeaders } });
      response.cookies.delete(SESSION_COOKIE);
      response.cookies.delete(REFRESH_COOKIE);
      return response;
    }
  }

  return NextResponse.next({ request: { headers: requestHeaders } });
}

// Skips hashed build assets and plain static files (cheap to serve, no CMS
// call). /_next/image has no extension, so the CPU-heavy image optimiser
// stays behind the Cloudflare guard.
export const config = {
  matcher: ['/((?!_next/static|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|webp|gif|ico|woff2?|css|js|map)$).*)'],
};
