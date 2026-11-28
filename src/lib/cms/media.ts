import { CMS_PUBLIC_URL } from '@/lib/env';
import type { Media } from './types';

/**
 * Media URLs.
 *
 * Strapi returns upload paths relative to its own origin ("/uploads/x.jpg"), so
 * they have to be absolutised against the origin the *browser* can reach — which
 * is not necessarily the one the server fetched data from.
 *
 * These deliberately do not route images through the Next server. The previous
 * build rewrote /uploads/* to the CMS, so every image cost an extra proxy hop
 * and gave up on CDN caching.
 */

export function mediaUrl(url: string | null | undefined): string | null {
  const trimmed = url?.trim();
  if (!trimmed) return null;
  if (trimmed.startsWith('http://') || trimmed.startsWith('https://')) return trimmed;
  if (
    trimmed.startsWith('/images/') ||
    trimmed.startsWith('/icons/') ||
    trimmed.startsWith('/fonts/') ||
    trimmed.startsWith('/branding/')
  ) {
    return trimmed;
  }
  return `${CMS_PUBLIC_URL}${trimmed.startsWith('/') ? trimmed : `/${trimmed}`}`;
}

/** True for vector/icon assets that should bypass Next's raster image optimizer. */
export function isUnoptimizableAsset(src: string | null | undefined): boolean {
  return Boolean(src && /\.(?:svg|ico)(?:[?#]|$)/i.test(src.trim()));
}

export interface ResolvedImage {
  src: string;
  alt: string;
  width: number | undefined;
  height: number | undefined;
}

/** A replacement can keep its upload URL; give the image cache a new key. */
function versionedImageUrl(media: Media, url: string): string | null {
  const src = mediaUrl(url);
  const version = media.updatedAt || media.hash;
  if (!src || !version || src.startsWith('/')) return src;
  try {
    const parsed = new URL(src);
    // Leave external (potentially signed) provider URLs untouched.
    if (parsed.origin !== CMS_PUBLIC_URL || !parsed.pathname.startsWith('/uploads/')) return src;
    parsed.searchParams.set('v', version);
    return parsed.toString();
  } catch {
    return src;
  }
}

/**
 * Turns a Strapi media object into next/image props. Alt text falls back to the
 * caller's label rather than the filename, which is what Strapi puts in
 * `alternativeText` by default and which reads as noise to a screen reader.
 */
export function resolveImage(
  media: Media | null | undefined,
  fallbackAlt = ''
): ResolvedImage | null {
  const src = media?.url ? versionedImageUrl(media, media.url) : null;
  if (!src || !media) return null;

  return {
    src,
    alt: media.alternativeText?.trim() || fallbackAlt,
    width: media.width ?? undefined,
    height: media.height ?? undefined,
  };
}

/**
 * Picks the smallest generated format at or above `minWidth`, falling back to
 * the original. Useful for logos and thumbnails, where shipping the full-size
 * upload is pure waste.
 */
export function resolveThumbnail(
  media: Media | null | undefined,
  minWidth: number,
  fallbackAlt = ''
): ResolvedImage | null {
  if (!media) return null;

  const candidates = Object.values(media.formats ?? {})
    .filter((format): format is NonNullable<typeof format> => Boolean(format))
    .filter((format) => format.width >= minWidth)
    .sort((a, b) => a.width - b.width);

  const chosen = candidates[0];
  if (!chosen) return resolveImage(media, fallbackAlt);

  const src = versionedImageUrl(media, chosen.url);
  if (!src) return null;

  return {
    src,
    alt: media.alternativeText?.trim() || fallbackAlt,
    width: chosen.width,
    height: chosen.height,
  };
}

/**
 * Resolves a single Media or array of Media objects from Strapi CMS into ResolvedImage list.
 */
export function resolveMediaList(
  media: Media | Media[] | null | undefined,
  fallbackAlt = ''
): ResolvedImage[] {
  if (!media) return [];
  const list = Array.isArray(media) ? media : [media];
  return list
    .map((m) => resolveImage(m, fallbackAlt))
    .filter((img): img is ResolvedImage => img !== null);
}
