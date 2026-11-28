import path from 'node:path';

import type { NextConfig } from 'next';

import { LISTING_PATHS, LISTING_QUERY_KEYS } from './src/lib/static-listings';

const rawSiteUrl = process.env.NEXT_PUBLIC_SITE_URL?.trim();
const rawCmsUrl = process.env.NEXT_PUBLIC_CMS_URL?.trim();
if (process.env.NODE_ENV === 'production') {
  if (!rawSiteUrl) {
    throw new Error('NEXT_PUBLIC_SITE_URL must be set and non-blank in production.');
  }
  if (!rawCmsUrl) {
    throw new Error('NEXT_PUBLIC_CMS_URL must be set and non-blank in production.');
  }
}

const siteUrl = rawSiteUrl || 'http://localhost:3003';
const cmsUrl = rawCmsUrl || 'http://localhost:1340';
const siteOrigin = new URL(siteUrl);
const cmsOrigin = new URL(cmsUrl);
const cmsHostOrigin = cmsOrigin.origin;
const isLoopbackCms = cmsOrigin.hostname === 'localhost' || cmsOrigin.hostname === '127.0.0.1';
const isHttpEnv = isLoopbackCms || siteOrigin.protocol === 'http:' || cmsOrigin.protocol === 'http:';
const loopbackPort = cmsOrigin.port || '1340';
// Strapi media URLs may be stored with either localhost or 127.0.0.1; allow
// both in development so existing CMS uploads resolve regardless of which host
// was used when the file was uploaded.
const loopbackOrigins = isLoopbackCms
  ? `http://localhost:${loopbackPort} http://127.0.0.1:${loopbackPort}`
  : '';

/**
 * Content-Security-Policy.
 *
 * Next's App Router still emits small inline bootstrap scripts and style tags
 * unless a per-request nonce middleware is wired up (which defeats static
 * rendering), so `script-src` and `style-src` carry `'unsafe-inline'`. Every
 * other directive is locked to `self` plus the CMS origin that serves uploads.
 */
const contentSecurityPolicy = [
  "default-src 'self'",
  "base-uri 'self'",
  "form-action 'self'",
  "frame-ancestors 'none'",
  "object-src 'none'",
  process.env.NODE_ENV === 'production'
    ? "script-src 'self' 'unsafe-inline'"
    : "script-src 'self' 'unsafe-inline' 'unsafe-eval'",
  "style-src 'self' 'unsafe-inline'",
  [
    "img-src 'self' data: blob:",
    cmsHostOrigin,
    loopbackOrigins,
    'https:',
    isHttpEnv ? 'http:' : '',
  ]
    .filter(Boolean)
    .join(' '),
  "font-src 'self' data:",
  `connect-src 'self' ${cmsHostOrigin} ${loopbackOrigins}`,
  `media-src 'self' ${cmsHostOrigin} ${loopbackOrigins}`,
  'frame-src https://www.youtube-nocookie.com https://www.youtube.com',
  // Do not force HTTPS subresources when the configured site or CMS is HTTP;
  // otherwise Chrome upgrades http://... to https:// and fails with ERR_SSL_PROTOCOL_ERROR.
  isHttpEnv ? '' : 'upgrade-insecure-requests',
].filter(Boolean).join('; ');

const securityHeaders = [
  { key: 'Content-Security-Policy', value: contentSecurityPolicy },
  ...(isHttpEnv
    ? []
    : [{ key: 'Strict-Transport-Security', value: 'max-age=63072000; includeSubDomains; preload' }]),
  { key: 'X-Content-Type-Options', value: 'nosniff' },
  { key: 'X-Frame-Options', value: 'DENY' },
  { key: 'Referrer-Policy', value: 'strict-origin-when-cross-origin' },
  {
    key: 'Permissions-Policy',
    value: 'camera=(), microphone=(), geolocation=()',
  },
];

const nextConfig: NextConfig = {
  poweredByHeader: false,

  /**
   * Next's default cache writes every ISR page into .next/server/app with no
   * size limit, so crawler traffic across thousands of slugs and tabs fills the
   * disk. runtime-cache.cjs keeps a bounded LRU in .next/cache/runtime-bounded
   * instead (NEXT_RUNTIME_CACHE_MB, default 3072). Build-time pages are still
   * read from .next/server/app as seeds. The in-memory copy is off so the
   * budget is the only cache there is.
   */
  cacheHandler: path.join(process.cwd(), 'runtime-cache.cjs'),
  cacheMaxMemorySize: 0,

  /**
   * Version-skew protection. With a deployment id, a client navigation that
   * reaches a newer build reloads the page instead of failing. Set
   * DEPLOYMENT_VERSION per release (e.g. the commit sha); unset keeps Next's
   * default. Server action ids stay valid across builds only when
   * NEXT_SERVER_ACTIONS_ENCRYPTION_KEY is fixed in the server's env (see
   * .env.example) — otherwise forms on a page cached from the previous build
   * fail with "Failed to find Server Action" after every deploy.
   */
  deploymentId: process.env.DEPLOYMENT_VERSION || undefined,

  /**
   * An unfiltered listing (`/universities` with none of the listing's query
   * params) is served from its prerendered copy at /static-listing/[name].
   * The listing routes read searchParams and so render on every request; this
   * keeps the plain listing page — what nearly every visitor and crawler lands
   * on — as static HTML. Any filter, search, sort or page param goes to the
   * real route untouched.
   *
   * `beforeFiles` because /universities is itself a route: a default rewrite
   * runs only after the filesystem has failed to match. A config rewrite rather
   * than one in src/proxy.ts because a proxy rewrite needs an absolute URL, and
   * behind nginx that URL's origin never matches the one Next resolves
   * internally, so it is proxied as an external request.
   */
  async rewrites() {
    const missing = LISTING_QUERY_KEYS.map((key) => ({ type: 'query' as const, key }));
    return {
      beforeFiles: LISTING_PATHS.map((name) => ({
        source: `/${name}`,
        destination: `/static-listing/${name}`,
        missing,
      })),
      afterFiles: [],
      fallback: [],
    };
  },
  images: {
    dangerouslyAllowSVG: true,
    contentDispositionType: 'attachment',
    contentSecurityPolicy: "default-src 'self'; script-src 'none'; sandbox;",
    localPatterns: [
      {
        pathname: '/**',
        search: '',
      },
    ],
    // Local Strapi resolves to 127.0.0.1, which Next's image optimizer blocks
    // by default to prevent SSRF. Only relax this when the configured CMS is
    // actually on loopback — production builds against a public host keep the
    // protection on.
    dangerouslyAllowLocalIP: isLoopbackCms,
    remotePatterns: [
      {
        protocol: cmsOrigin.protocol.replace(':', '') as 'http' | 'https',
        hostname: cmsOrigin.hostname,
        port: cmsOrigin.port,
        pathname: '/uploads/**',
      },
      {
        protocol: cmsOrigin.protocol.replace(':', '') as 'http' | 'https',
        hostname: cmsOrigin.hostname,
        port: cmsOrigin.port,
        pathname: '/images/**',
      },
      {
        protocol: 'https',
        hostname: 'i.ytimg.com',
        pathname: '/vi/**',
      },
      ...(isLoopbackCms
        ? [
            {
              protocol: 'http' as const,
              hostname: cmsOrigin.hostname === 'localhost' ? '127.0.0.1' : 'localhost',
              port: loopbackPort,
              pathname: '/uploads/**',
            },
            {
              protocol: 'http' as const,
              hostname: cmsOrigin.hostname === 'localhost' ? '127.0.0.1' : 'localhost',
              port: loopbackPort,
              pathname: '/images/**',
            },
          ]
        : []),
    ],
  },
  async headers() {
    return [
      {
        source: '/:path*',
        headers: securityHeaders,
      },
    ];
  },
};

export default nextConfig;
