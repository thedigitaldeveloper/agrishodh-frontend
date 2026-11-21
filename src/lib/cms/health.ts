import 'server-only';

import { notFound } from 'next/navigation';
import { cache } from 'react';

/**
 * Per-request record of CMS reads that failed (network error, 5xx, or the
 * short outage breaker in client.ts) rather than answering 404.
 *
 * The repositories deliberately swallow those failures and fall back to local
 * content or null, so a page whose slug has no local fallback then calls
 * notFound(). On an ISR route that 404 is cached like any other render, so a
 * CMS restart could turn real pages into cached 404s until their next
 * revalidation. cmsNotFound() throws instead when the CMS failed during this
 * render: Next keeps serving the last good copy, or a non-cached error.
 */
const requestState = cache(() => ({ failed: 0 }));

export function markCmsFailure() {
  try {
    requestState().failed += 1;
  } catch {
    // Outside a React request scope (route handlers, scripts): nothing to track.
  }
}

function cmsFailedThisRequest(): boolean {
  try {
    return requestState().failed > 0;
  } catch {
    return false;
  }
}

/**
 * notFound(), unless a CMS read failed while rendering this request.
 *
 * During `next build` it always 404s: a prerender that throws fails the whole
 * build, and builds are meant to survive a CMS restart (see
 * getCourseBySlug). A build-time 404 is regenerated on its next revalidation.
 */
export function cmsNotFound(): never {
  if (process.env.NEXT_PHASE !== 'phase-production-build' && cmsFailedThisRequest()) {
    throw new Error('CMS unavailable; refusing to render (and cache) a 404');
  }
  notFound();
}
