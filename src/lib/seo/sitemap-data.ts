import 'server-only';

import { SITE_URL } from '@/lib/env';
import { cmsCollection, cmsFetchOptional } from '@/lib/cms/client';
import { toCleanSectionSuffix } from '@/lib/cms/paths';
import { listStateDirectoryPages } from '@/lib/cms/repositories/page';
import { listAllPrograms } from '@/lib/cms/repositories/program';
import {
  getBlogEntries,
  getContentSectionEntries,
  getExamEntries,
  getLegalEntries,
  getMasterEntries,
  getProgramEntries,
  getQuestionEntries,
  getScholarshipEntries,
  getUniversityEntries,
  type SitemapEntry,
} from '@/lib/cms/repositories/sitemap';
import { collectionTag, type Model } from '@/lib/cms/tags';
import type { SitemapSegment } from './sitemap-segments';
import type { SitemapUrl } from './sitemap-xml';

/**
 * Builds the URL list for one sitemap segment, 100% from Strapi.
 */

const abs = (path: string) => `${SITE_URL}${path}`;
const PAGE_SIZE = 100;
const DEDUPED_STATIC_PAGE_SLUGS = new Set(['editorial-policy', 'about-us', 'contact-us']);

async function fetchAllSlugEntries(path: string, model: Model): Promise<SitemapEntry[]> {
  return cmsFetchOptional(async () => {
    const entries: SitemapEntry[] = [];

    for (let page = 1; ; page += 1) {
      const { data, meta } = await cmsCollection<SitemapEntry>(
        path,
        {
          fields: ['slug', 'updatedAt'],
          sort: 'updatedAt:desc',
          pagination: { page, pageSize: PAGE_SIZE },
        },
        { tags: [collectionTag(model)] }
      );

      entries.push(...(data ?? []).filter((entry) => Boolean(entry.slug)));

      if (page >= (meta?.pagination?.pageCount ?? 1) || !data?.length) break;
      if (page > 100) break;
    }

    return entries;
  }, []);
}

function entryUrls(
  entries: SitemapEntry[],
  prefix: string,
  priority: number,
  changeFrequency: SitemapUrl['changeFrequency']
): SitemapUrl[] {
  return entries
    .filter((entry) => !entry.noindex)
    .map((entry) => ({
      loc: abs(`${prefix}/${entry.slug}`),
      lastModified: entry.updatedAt,
      changeFrequency,
      priority,
    }));
}

async function sectionUrls(
  owner: 'university' | 'program' | 'examination' | 'scheme',
  prefix: string
): Promise<SitemapUrl[]> {
  const sections = await getContentSectionEntries(owner);
  return sections
    .map((section) => {
      const cleanSlug =
        owner === 'program'
          ? toCleanSectionSuffix(section.sectionSlug)
          : section.sectionSlug.trim().toLowerCase();
      return { section, cleanSlug };
    })
    .filter(({ cleanSlug }) => Boolean(cleanSlug) && cleanSlug !== 'overview')
    .map(({ section, cleanSlug }) => ({
      loc:
        owner === 'program'
          ? abs(`/${section.ownerSlug}-${cleanSlug}`)
          : abs(`${prefix}/${section.ownerSlug}/${section.sectionSlug}`),
      lastModified: section.updatedAt,
      changeFrequency: 'monthly' as const,
      priority: 0.5,
    }));
}

const STATIC_ROUTES: SitemapUrl[] = [
  { loc: abs('/'), changeFrequency: 'daily', priority: 1 },
  { loc: abs('/agriculture-colleges'), changeFrequency: 'weekly', priority: 0.9 },
  { loc: abs('/universities'), changeFrequency: 'daily', priority: 0.9 },
  { loc: abs('/programs'), changeFrequency: 'daily', priority: 0.9 },
  { loc: abs('/exams'), changeFrequency: 'daily', priority: 0.8 },
  { loc: abs('/scholarships'), changeFrequency: 'weekly', priority: 0.8 },
  { loc: abs('/qna'), changeFrequency: 'daily', priority: 0.7 },
  { loc: abs('/mentors'), changeFrequency: 'monthly', priority: 0.6 },
  { loc: abs('/articles'), changeFrequency: 'daily', priority: 0.7 },
  { loc: abs('/news'), changeFrequency: 'daily', priority: 0.7 },
  { loc: abs('/blogs'), changeFrequency: 'weekly', priority: 0.6 },
  { loc: abs('/common-application-form'), changeFrequency: 'monthly', priority: 0.8 },
  { loc: abs('/about-us'), changeFrequency: 'yearly', priority: 0.5 },
  { loc: abs('/contact-us'), changeFrequency: 'yearly', priority: 0.5 },
  { loc: abs('/editorial-policy'), changeFrequency: 'yearly', priority: 0.5 },
];

export async function buildSegment(segment: SitemapSegment): Promise<SitemapUrl[]> {
  switch (segment) {
    case 'static':
      return STATIC_ROUTES;

    case 'universities': {
      const [entries, sections, statePages, programs, masters] = await Promise.all([
        getUniversityEntries(),
        sectionUrls('university', '/university'),
        listStateDirectoryPages(),
        listAllPrograms(),
        getMasterEntries(),
      ]);

      const indexedUniversitySlugs = new Set(
        entries.filter((entry) => !entry.noindex).map((entry) => entry.slug)
      );
      const noindexMasterSlugs = new Set(
        masters.filter((entry) => entry.noindex).map((entry) => entry.slug)
      );

      const indexedSections = sections.filter((row) => {
        const slug = row.loc.slice(abs('/university/').length).split('/')[0];
        return indexedUniversitySlugs.has(slug);
      });

      const offeringUrls: SitemapUrl[] = [];
      for (const program of programs) {
        if (!program.slug) continue;
        for (const university of program.universities ?? []) {
          if (!university.slug || !indexedUniversitySlugs.has(university.slug)) continue;
          offeringUrls.push({
            loc: abs(`/university/${university.slug}/${program.slug}`),
            lastModified: program.updatedAt,
            changeFrequency: 'weekly',
            priority: 0.75,
          });
        }
      }

      const stateUrls: SitemapUrl[] = statePages
        .filter((state) => !noindexMasterSlugs.has(state.slug))
        .map((state) => ({
          loc: abs(state.path),
          lastModified: state.updatedAt,
          changeFrequency: 'monthly',
          priority: 0.8,
        }));

      return [
        ...new Map(
          [
            ...entryUrls(entries, '/university', 0.8, 'weekly'),
            ...offeringUrls,
            ...indexedSections,
            ...stateUrls,
          ].map((row) => [row.loc, row])
        ).values(),
      ];
    }

    case 'programs': {
      const [programEntries, courseEntries, sections] = await Promise.all([
        getProgramEntries(),
        fetchAllSlugEntries('/courses', 'course'),
        sectionUrls('program', ''),
      ]);

      const noindexProgramSlugs = new Set(
        programEntries.filter((entry) => entry.noindex).map((entry) => entry.slug)
      );
      const indexedSections = sections.filter((row) => {
        const slugPart = row.loc.slice(abs('/').length);
        return ![...noindexProgramSlugs].some((pSlug) => slugPart.startsWith(`${pSlug}-`));
      });

      return [
        ...new Map(
          [
            ...entryUrls(programEntries, '', 0.85, 'weekly'),
            ...entryUrls(courseEntries, '', 0.75, 'weekly'),
            ...indexedSections,
          ].map((row) => [row.loc, row])
        ).values(),
      ];
    }

    case 'exams': {
      const [entries, sections] = await Promise.all([
        getExamEntries(),
        sectionUrls('examination', '/exams'),
      ]);
      const indexedSlugs = new Set(entries.filter((e) => !e.noindex).map((e) => e.slug));
      const indexedSections = sections.filter((row) =>
        indexedSlugs.has(row.loc.slice(abs('/exams/').length).split('/')[0])
      );
      return [...entryUrls(entries, '/exams', 0.8, 'daily'), ...indexedSections];
    }

    case 'scholarships': {
      const [entries, sections] = await Promise.all([
        getScholarshipEntries(),
        sectionUrls('scheme', '/scholarship'),
      ]);
      const indexedSlugs = new Set(entries.filter((e) => !e.noindex).map((e) => e.slug));
      const indexedSections = sections.filter((row) =>
        indexedSlugs.has(row.loc.slice(abs('/scholarship/').length).split('/')[0])
      );
      return [...entryUrls(entries, '/scholarship', 0.7, 'weekly'), ...indexedSections];
    }

    case 'posts': {
      const groups = await getBlogEntries();
      const urls = groups.flatMap((group) =>
        entryUrls(
          group.entries,
          `/${group.section}`,
          group.section === 'news' ? 0.6 : 0.7,
          group.section === 'news' ? 'daily' : 'monthly'
        )
      );
      return [...new Map(urls.map((row) => [row.loc, row])).values()];
    }

    case 'qna': {
      const entries = await getQuestionEntries();
      return entryUrls(entries, '/qna', 0.65, 'weekly');
    }

    case 'mentors': {
      const entries = await fetchAllSlugEntries('/mentor-profiles', 'mentor-profile');
      return entryUrls(entries, '/mentors', 0.6, 'monthly');
    }

    case 'pages': {
      const [legal, master] = await Promise.all([getLegalEntries(), getMasterEntries()]);
      const filteredLegal = (legal as SitemapEntry[]).filter(
        (entry) => !entry.noindex && !DEDUPED_STATIC_PAGE_SLUGS.has(entry.slug.toLowerCase())
      );
      const standaloneMasters = master.filter(
        (entry) =>
          !entry.noindex &&
          !entry.slug.startsWith('agriculture-colleges-') &&
          !DEDUPED_STATIC_PAGE_SLUGS.has(entry.slug.toLowerCase())
      );
      return [
        ...entryUrls(filteredLegal, '', 0.3, 'yearly'),
        ...entryUrls(standaloneMasters, '', 0.5, 'monthly'),
      ];
    }

    default:
      return [];
  }
}
