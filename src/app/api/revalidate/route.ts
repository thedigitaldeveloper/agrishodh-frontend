import { createHash, timingSafeEqual } from 'node:crypto';
import { revalidateTag } from 'next/cache';
import { NextResponse, type NextRequest } from 'next/server';

import { REVALIDATE_SECRET } from '@/lib/env';
import {
  MEDIA_TAG,
  isModel,
  isUncachedModel,
  revalidationPlan,
} from '@/lib/cms/tags';

/**
 * Strapi webhook target.
 *
 * The old site relied on time-based ISR: an editor's change took up to five
 * minutes to appear, and each expiry re-ran the full query whether or not
 * anything had changed. Here the CMS says exactly what changed and only the
 * matching tags are dropped, so publishes are visible immediately and untouched
 * pages keep serving from cache.
 *
 * Configure in Strapi: Settings -> Webhooks -> new webhook pointing at
 * {SITE_URL}/api/revalidate with header `x-revalidate-secret`, subscribed to
 * all entry events and media create/update/delete events.
 */

interface StrapiWebhookPayload {
  event?: string;
  model?: string;
  entry?: { slug?: string; documentId?: string };
}

/** Compares two secrets without leaking length or position through timing. */
function secretsMatch(provided: string, expected: string): boolean {
  const providedDigest = createHash('sha256').update(provided).digest();
  const expectedDigest = createHash('sha256').update(expected).digest();
  return timingSafeEqual(providedDigest, expectedDigest);
}

export async function POST(request: NextRequest) {
  if (!REVALIDATE_SECRET) {
    // Failing closed: without a configured secret this endpoint would let
    // anyone flush the cache at will.
    return NextResponse.json({ error: 'Revalidation is not configured' }, { status: 503 });
  }

  const provided = request.headers.get('x-revalidate-secret') ?? '';
  if (!secretsMatch(provided, REVALIDATE_SECRET)) {
    return NextResponse.json({ error: 'Invalid secret' }, { status: 401 });
  }

  let payload: StrapiWebhookPayload;
  try {
    payload = await request.json();
  } catch {
    return NextResponse.json({ error: 'Body must be JSON' }, { status: 400 });
  }

  if (!payload || typeof payload !== 'object' || Array.isArray(payload)) {
    return NextResponse.json({ error: 'Body must be an object' }, { status: 400 });
  }

  // Strapi upload events have { event, media }, with no model or entry.
  //
  // MEDIA_TAG is on every cached CMS read, so expiring it outright emptied the
  // whole cache and sent each page's next visitor to the CMS at once — ten
  // uploads, ten stampedes. A new upload is referenced by nothing yet (linking
  // it to an entry fires that entry's own webhook), so it invalidates nothing.
  // A replaced or deleted file does change URLs already in cached responses,
  // so those refresh stale-while-revalidate rather than all at once.
  if (payload.event === 'media.create') {
    return NextResponse.json({ ignored: 'media.create', reason: 'not referenced yet' });
  }
  if (payload.event === 'media.update' || payload.event === 'media.delete') {
    revalidateTag(MEDIA_TAG, 'max');
    return NextResponse.json({ revalidated: [MEDIA_TAG], at: Date.now() });
  }

  const { model, entry } = payload;
  if (!model || typeof model !== 'string') {
    return NextResponse.json({ error: 'Payload has no model' }, { status: 400 });
  }

  if (entry !== undefined && (entry === null || typeof entry !== 'object' || Array.isArray(entry))) {
    return NextResponse.json({ error: 'Invalid entry' }, { status: 400 });
  }
  if (entry?.slug !== undefined && (typeof entry.slug !== 'string' || entry.slug.length > 200)) {
    return NextResponse.json({ error: 'Invalid entry slug' }, { status: 400 });
  }

  // Acknowledged, not rejected: these fire webhooks but have nothing cached.
  // A 400 here would mark every incoming lead as a failed delivery in Strapi's
  // webhook log, burying any genuine failure in the noise.
  if (isUncachedModel(model)) {
    return NextResponse.json({ ignored: model, reason: 'not cached' });
  }

  if (!isModel(model)) {
    return NextResponse.json({ error: `Unknown model "${model}"` }, { status: 400 });
  }

  const { direct, related } = revalidationPlan(model, entry?.slug);
  const tags = [...direct, ...related];

  // The edited model's own pages expire immediately, including the parent
  // response containing the tab list. Everything that merely embeds it
  // refreshes stale-while-revalidate, so one edit does not empty the cache.
  for (const tag of direct) revalidateTag(tag, { expire: 0 });
  for (const tag of related) revalidateTag(tag, 'max');

  // Logged because a webhook that silently drops the wrong tags looks exactly
  // like one that works — the page just stays stale.
  console.info(`[revalidate] ${payload.event ?? 'event'} ${model} -> ${tags.join(', ')}`);

  return NextResponse.json({ revalidated: tags, at: Date.now() });
}
