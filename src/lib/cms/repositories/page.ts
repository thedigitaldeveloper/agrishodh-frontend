import type { HtmlSectionBlock } from '@/components/cms/html-section';
import type { BlocksContent } from '../blocks';
import { cmsCollection, cmsFetch, cmsFetchOptional, cmsFirst, cmsSingle } from '../client';
import { GLOBAL_TAG, collectionTag, entryTag } from '../tags';
import type { DynamicZoneComponent, Media, Seo, StrapiEntry } from '../types';

/**
 * Standalone content pages and editorial single types, served from Strapi.
 *
 * Two collection types back non-catalogue pages: `legal` (privacy, terms,
 * disclaimer, editorial policy) and `master` (state directories and standalone
 * marketing/editorial pages).
 */

export interface LegalPage extends StrapiEntry {
  name: string;
  slug: string;
  description: BlocksContent | null;
  effective_date?: string | null;
  body_html?: HtmlSectionBlock | null;
  seo: Seo | null;
}

export interface MasterPage extends StrapiEntry {
  name: string;
  slug: string;
  description: string | null;
  long_description: BlocksContent | null;
  image: Media | null;
  editorial_content?: unknown;
  seo: Seo | null;
}

export type StandalonePage =
  | ({ kind: 'legal' } & LegalPage)
  | ({ kind: 'master' } & MasterPage);

export async function getStandalonePage(slug: string): Promise<StandalonePage | null> {
  return cmsFetchOptional(async () => {
    try {
      const json = await cmsFetch<{ data: LegalPage }>(
        `/legals/slug/${encodeURIComponent(slug)}`,
        undefined,
        { tags: [collectionTag('legal'), entryTag('legal', slug)] }
      );
      if (json.data) return { kind: 'legal' as const, ...json.data };
    } catch (error) {
      if (!(error instanceof Error && 'status' in error && error.status === 404)) {
        throw error;
      }
    }

    const legal = await cmsFirst<LegalPage>(
      '/legals',
      { filters: { slug: { $eqi: slug } } },
      { tags: [collectionTag('legal'), entryTag('legal', slug)] }
    );
    if (legal) return { kind: 'legal' as const, ...legal };

    const master = await cmsFirst<MasterPage>(
      '/masters',
      {
        filters: { slug: { $eqi: slug } },
        populate: { seo: { populate: '*' }, image: true },
      },
      { tags: [collectionTag('master'), entryTag('master', slug)] }
    );
    if (master) return { kind: 'master' as const, ...master };

    return null;
  }, null);
}

const DEDICATED_STATIC_SLUGS = new Set(['about-us', 'contact-us', 'editorial-policy']);

export async function getStandaloneSlugs(): Promise<string[]> {
  return cmsFetchOptional(async () => {
    const [legals, masters] = await Promise.all([
      cmsCollection<{ slug: string }>(
        '/legals',
        { fields: ['slug'], pagination: { pageSize: 100 } },
        { tags: [collectionTag('legal')] }
      ),
      cmsCollection<{ slug: string }>(
        '/masters',
        { fields: ['slug'], pagination: { pageSize: 100 } },
        { tags: [collectionTag('master')] }
      ),
    ]);

    const legalSlugs = (legals.data ?? [])
      .map((entry) => entry.slug)
      .filter((slug) => Boolean(slug) && !DEDICATED_STATIC_SLUGS.has(slug));
    const masterSlugs = (masters.data ?? [])
      .map((entry) => entry.slug)
      .filter(
        (slug) =>
          Boolean(slug) &&
          !slug.startsWith('agriculture-colleges-') &&
          !DEDICATED_STATIC_SLUGS.has(slug)
      );

    return [...new Set([...legalSlugs, ...masterSlugs])];
  }, []);
}

export interface LegalEntry {
  name: string;
  slug: string;
  updatedAt: string;
}

export async function getLegalEntries(): Promise<LegalEntry[]> {
  return cmsFetchOptional(async () => {
    const { data } = await cmsCollection<LegalEntry>(
      '/legals',
      { fields: ['name', 'slug', 'updatedAt'], sort: 'name:asc', pagination: { pageSize: 100 } },
      { tags: [collectionTag('legal')] }
    );
    return (data ?? []).filter((entry) => Boolean(entry.slug));
  }, []);
}

export interface StateDirectoryEntry {
  name: string;
  slug: string;
  stateSlug: string;
  title: string;
  path: string;
  updatedAt: string;
}

export async function listStateDirectoryPages(): Promise<StateDirectoryEntry[]> {
  return cmsFetchOptional(async () => {
    const { data } = await cmsCollection<{ name: string; slug: string; updatedAt: string }>(
      '/masters',
      {
        filters: { slug: { $startsWith: 'agriculture-colleges-' } },
        fields: ['name', 'slug', 'updatedAt'],
        sort: 'name:asc',
        pagination: { pageSize: 100 },
      },
      { tags: [collectionTag('master')] }
    );

    return (data ?? [])
      .filter((entry) => Boolean(entry.slug))
      .map((entry) => {
        const stateSlug = entry.slug.replace(/^agriculture-colleges-/, '');
        const cleanTitle = entry.name
          ?.replace(/^(?:Private )?agriculture colleges and universities in /i, '')
          .trim();
        return {
          name: entry.name,
          slug: entry.slug,
          stateSlug,
          title: cleanTitle || stateSlug.replace(/-/g, ' '),
          path: `/agriculture-colleges/${stateSlug}`,
          updatedAt: entry.updatedAt,
        };
      });
  }, []);
}

export async function getStateDirectoryPage(stateSlug: string): Promise<MasterPage | null> {
  const normalized = stateSlug.replace(/^agriculture-colleges-/, '');
  const masterSlug = `agriculture-colleges-${normalized}`;
  return cmsFetchOptional(
    () =>
      cmsFirst<MasterPage>(
        '/masters',
        {
          filters: { slug: { $eqi: masterSlug } },
          populate: { seo: { populate: '*' }, image: true },
        },
        { tags: [collectionTag('master'), entryTag('master', masterSlug)] }
      ),
    null
  );
}

// --- single types ----------------------------------------------------------

export interface AboutPageContent {
  eyebrow?: string;
  heading?: string;
  intro?: string;
  metrics?: Array<{ value: string; label: string; detail?: string }>;
  cta?: { heading?: string; description?: string };
}

export interface ContactPageContent {
  eyebrow?: string;
  heading?: string;
  description?: string;
  email?: string;
  phone?: string;
  address?: string;
  hours?: string;
}

export interface SingleTypePage<TPageContent = Record<string, unknown>> {
  name: string | null;
  seo: Seo | null;
  content: DynamicZoneComponent[];
  page_content?: TPageContent | null;
}

export type AboutPage = SingleTypePage<AboutPageContent>;
export type ContactPage = SingleTypePage<ContactPageContent>;

export async function getAboutPage(): Promise<AboutPage | null> {
  return cmsFetchOptional(
    () =>
      cmsSingle<AboutPage>('/about-us', undefined, {
        tags: [collectionTag('about-us'), GLOBAL_TAG],
      }),
    null
  );
}

export async function getContactPage(): Promise<ContactPage | null> {
  return cmsFetchOptional(
    () =>
      cmsSingle<ContactPage>('/contact-us', undefined, {
        tags: [collectionTag('contact-us'), GLOBAL_TAG],
      }),
    null
  );
}
