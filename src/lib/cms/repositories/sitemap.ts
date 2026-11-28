import { cmsCollection, cmsFetch, cmsFetchOptional } from '../client';
import { collectionTag, type Model } from '../tags';
import { postSection, type BlogSection, type BlogType } from './blog';
export { getLegalEntries } from './page';

/**
 * Sitemap source data.
 *
 * Separate from the page repositories because a sitemap needs only two fields
 * across thousands of rows — pulling full card payloads to build one would be
 * enormously wasteful.
 */

export interface SitemapEntry {
  slug: string;
  updatedAt: string;
  noindex?: boolean;
}

type RawSitemapEntry = SitemapEntry & {
  seo?: { metaRobots?: string | null } | null;
  agriculture_content?: { indexing?: { index?: boolean } | null } | null;
  editorial_content?: { indexing?: { index?: boolean } | null } | null;
};

function isNoindexEntry(entry: RawSitemapEntry): boolean {
  if (entry.seo?.metaRobots?.toLowerCase().includes('noindex')) return true;
  if (entry.agriculture_content?.indexing?.index === false) return true;
  if (entry.editorial_content?.indexing?.index === false) return true;
  return false;
}

/** Strapi's REST maximum; config/api.ts caps `maxLimit` at 240. */
const PAGE_SIZE = 200;

/**
 * Pages through a collection until it is exhausted. A sitemap has to be
 * complete — silently truncating at the first page would drop most of a large
 * catalogue from the index.
 */
async function allEntries(
  path: string,
  model: Model,
  extraFields: string[] = [],
  populate?: unknown
): Promise<SitemapEntry[]> {
  return cmsFetchOptional(async () => {
    const entries: SitemapEntry[] = [];

    for (let page = 1; ; page += 1) {
      const { data, meta } = await cmsCollection<RawSitemapEntry>(
        path,
        {
          fields: ['slug', 'updatedAt', ...extraFields],
          ...(populate ? { populate } : {}),
          sort: 'updatedAt:desc',
          pagination: { page, pageSize: PAGE_SIZE },
        },
        { tags: [collectionTag(model)] }
      );

      for (const entry of data ?? []) {
        if (!entry.slug) continue;
        entries.push({
          slug: entry.slug,
          updatedAt: entry.updatedAt,
          noindex: isNoindexEntry(entry),
        });
      }

      if (page >= (meta?.pagination?.pageCount ?? 1) || !data?.length) break;
      // A guard against a pageCount that never terminates.
      if (page > 100) break;
    }

    return entries;
  }, []);
}

export const getUniversityEntries = () =>
  allEntries('/universities', 'university', ['agriculture_content']);
export const getProgramEntries = () => allEntries('/programs', 'program');
export const getExamEntries = () => allEntries('/examinations', 'examination');
export const getScholarshipEntries = () => allEntries('/schemes', 'scheme');
export const getQuestionEntries = () => allEntries('/questions', 'question');
export const getMasterEntries = () =>
  allEntries('/masters', 'master', ['editorial_content'], { seo: { fields: ['metaRobots'] } });

/** Blog posts, split by `postSection(entry.type)` so untyped blogs aren't dropped. */
export async function getBlogEntries(): Promise<
  { section: BlogSection; entries: SitemapEntry[] }[]
> {
  return cmsFetchOptional(async () => {
    const bySection: Record<BlogSection, SitemapEntry[]> = {
      articles: [],
      news: [],
      blogs: [],
    };

    for (let page = 1; ; page += 1) {
      const { data, meta } = await cmsCollection<RawSitemapEntry & { type: BlogType | null }>(
        '/blogs',
        {
          fields: ['slug', 'updatedAt', 'type', 'editorial_content'],
          sort: 'updatedAt:desc',
          pagination: { page, pageSize: PAGE_SIZE },
        },
        { tags: [collectionTag('blog')] }
      );

      for (const entry of data ?? []) {
        if (!entry.slug) continue;
        const noindex = isNoindexEntry(entry);
        const section = postSection(entry.type);
        bySection[section].push({ slug: entry.slug, updatedAt: entry.updatedAt, noindex });
      }

      if (page >= (meta?.pagination?.pageCount ?? 1) || !data?.length) break;
      if (page > 100) break;
    }

    return [
      { section: 'articles' as const, entries: bySection.articles },
      { section: 'news' as const, entries: bySection.news },
      { section: 'blogs' as const, entries: bySection.blogs },
    ];
  }, []);
}

export interface SectionEntry {
  ownerSlug: string;
  sectionSlug: string;
  updatedAt: string;
}

/**
 * Section slugs for one entity's tab pages. These are real, indexable URLs, so
 * leaving them out would hide most of the site's content from search engines.
 *
 * Uses the CMS's dedicated index route: the ordinary find route carries the
 * detail populate preset, which would drag every section's dynamic zone across
 * the wire just to build a list of paths.
 */
export async function getContentSectionEntries(
  owner: 'university' | 'program' | 'examination' | 'scheme'
): Promise<SectionEntry[]> {
  return cmsFetchOptional(async () => {
    const json = await cmsFetch<{ data: SectionEntry[] }>(
      '/university-contents/index',
      { owner },
      { tags: [collectionTag('university-content')] }
    );
    return json.data ?? [];
  }, []);
}
