import { NextResponse, type NextRequest } from 'next/server';

import { CLOUDFLARE_ONLY, isAllowedOrigin } from '@/lib/cloudflare';

/**
 * Cheap checks only; the proxy runs on every request.
 *
 * 1. With CLOUDFLARE_ONLY=true, refuses requests that reached nginx from
 *    anywhere but a Cloudflare edge, so the CDN and its cache cannot be
 *    bypassed by calling the server's IP directly. See lib/cloudflare.ts.
 *
 * 2. Answers vulnerability-scanner probes (/wp-login.php, /.env, /.git/config,
 *    /phpmyadmin ...) with a bare 404 before the root /[slug] catch-all turns
 *    each one into CMS lookups and a full not-found render.
 *
 * 3. Redirects signed-out visitors away from the dashboard. This is a
 *    convenience check only — it looks for the presence of the session cookie,
 *    not its validity. Verifying the token against the CMS here would add a
 *    round trip to each request. The real check happens in the pages, which
 *    call getCurrentUser() and are the only place data is actually read.
 */
const SESSION_COOKIE = 'agrishodh_session';

/**
 * Paths no page on this site can have: server-side script extensions, dot
 * files other than /.well-known, archives and backups, and the admin paths
 * scanners try on every host. Nothing in public/ matches; check before adding
 * a downloadable file with one of these extensions.
 */
const BOT_PROBE =
  /(\.(php\d?|aspx?|jsp|cgi|env|ini|sql|bak|old|swp|zip|tar|gz|rar|7z|log|ya?ml|config)$)|(^\/(wp-|wordpress|xmlrpc|cgi-bin|phpmyadmin|pma|admin\.|vendor\/|\.(?!well-known)))/i;

export function proxy(request: NextRequest) {
  if (CLOUDFLARE_ONLY && !isAllowedOrigin(request.headers.get('x-real-ip'))) {
    return new NextResponse('Forbidden', { status: 403, headers: { 'Cache-Control': 'no-store' } });
  }

  const { pathname, search } = request.nextUrl;

  if (BOT_PROBE.test(pathname)) {
    return new NextResponse(null, { status: 404, headers: { 'Cache-Control': 'public, max-age=3600' } });
  }

  const isDashboard = pathname === '/dashboard' || pathname.startsWith('/dashboard/');
  if (isDashboard && !request.cookies.has(SESSION_COOKIE)) {
    const login = new URL('/login', request.url);
    // Carries the intended destination so sign-in returns the user to it.
    login.searchParams.set('next', `${pathname}${search}`);
    return NextResponse.redirect(login);
  }

  return NextResponse.next();
}

// Skips hashed build assets and plain static files (cheap to serve, no CMS
// call). /_next/image has no extension, so the CPU-heavy image optimiser
// stays behind the Cloudflare guard.
export const config = {
  matcher: ['/((?!_next/static|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|webp|gif|ico|woff2?|css|js|map)$).*)'],
};
