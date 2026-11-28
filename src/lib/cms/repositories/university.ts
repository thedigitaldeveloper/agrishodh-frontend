import { CmsError, cmsCollection, cmsFetch, cmsFetchOptional, searchTerm, type CmsQuery } from '../client';
import { markCmsFailure } from '../health';
import { collectionTag, entryTag } from '../tags';
import type { Media, Pagination, Seo, StrapiEntry } from '../types';
export { offeringHref, universityHref } from '../paths';

/**
 * University reads.
 *
 * Pages call these; they never build a CMS URL themselves. Query shape lives on
 * the server (see the CMS's src/utils/populate.ts), so what a route asks for is
 * just a slug or a filter.
 */

export interface Taxonomy extends StrapiEntry {
  name: string;
  slug: string;
}

/**
 * An approval as the detail read returns it.
 *
 * Separate from Taxonomy rather than an optional field on it: only the
 * university *detail* preset populates the logo.
 */
export interface ApprovalRef extends Taxonomy {
  logo: Media | null;
}

export interface Highlight {
  id: number;
  /** The home.highlights component names this field "key", not "name". */
  key: string | null;
  value: string | null;
  icon: string | null;
}

/** Fields present on a listing card. */
export interface UniversityCard extends StrapiEntry {
  name: string;
  full_name: string | null;
  short_mark?: string | null;
  official_website?: string | null;
  admissions_url?: string | null;
  short_description?: string | null;
  slug: string;
  city: string | null;
  state: string | null;
  country: string | null;
  establish: string | null;
  established_year?: number | null;
  rating: number | null;
  position: number | null;
  show_apply_button: boolean;
  apply_button_text: string | null;
  view_button_text: string | null;
  image?: Media | null;
  logo: Media | null;
  card_logo?: Media | null;
  fav_icon?: Media | null;
  programs?: Array<{
    documentId?: string;
    name: string;
    slug: string;
    short_name?: string | null;
  }>;
  ownership_type: Taxonomy | null;
  approvals: Taxonomy[];
  affiliations: Taxonomy[];
  rankings: Taxonomy[];
  streams: Taxonomy[];
  tag: Taxonomy | null;
  course_modes?: Taxonomy[];
}

/** One row of the section index — the tabs across a university page. */
export interface ContentSectionRef {
  id: number;
  documentId: string;
  name: string | null;
  slug: string;
  secondary_slug: string | null;
  display_name: string | null;
  heading: string | null;
  position?: number | null;
}

export interface UniversityDetail extends UniversityCard {
  /** Structured agriculture content stored in Strapi JSON. */
  agriculture_content?: unknown;
  editorial_posts?: Array<{ name: string; slug: string; description: string | null; type: 'Articles' | 'Blog' | 'News' | 'Press release' | null; publishedAt: string | null }>;
  /** Narrowed from the card's Taxonomy[]: the detail preset adds the logo. */
  approvals: ApprovalRef[];
  address: string | null;
  established_year?: number | null;
  whatsapp_number?: string | null;
  toll_free_number?: string | null;
  program_fees?: Array<{ id: number; program: Taxonomy | null; fee: number | null; note: string | null }>;
  faculties?: Array<{ id: number; documentId: string; name: string; designation: string | null; qualification: string | null; bio: string | null; photo: Media | null; social_link: string | null }>;
  recruiters?: Array<{ id: number; documentId: string; name: string; logo: Media | null }>;
  pincode: string | null;
  heading: string | null;
  show_similar_universities: boolean;
  image: Media | null;
  banners?: Array<{
    id: number;
    heading: string | null;
    media_type: 'image' | 'video' | 'youtube';
    desktop_image: Media | null;
    mobile_image: Media | null;
  }>;
  brochure: Media | null;
  seo: Seo | null;
  highlights: Highlight[];
  exams: Taxonomy[];
  courses: Taxonomy[];
  course_modes: Taxonomy[];
  course_types: Taxonomy[];
  institute_tiers: Taxonomy[];
  university_contents: ContentSectionRef[];
}

export interface UniversityListParams {
  page?: number;
  pageSize?: number;
  sort?: string | string[];
  /** Slugs of taxonomies to filter by. */
  stream?: string;
  ownership?: string;
  approval?: string;
  state?: string;
  city?: string;
  search?: string;
}

const DEFAULT_PAGE_SIZE = 24;
const FLAGSHIP_UNIVERSITY_SORT = ['rating:desc', 'position:asc', 'name:asc'];

function resolveUniversitySort(sort?: string | string[]): string | string[] {
  if (!sort) return FLAGSHIP_UNIVERSITY_SORT;
  if (Array.isArray(sort)) return sort.length > 0 ? sort : FLAGSHIP_UNIVERSITY_SORT;

  const trimmed = sort.trim();
  if (!trimmed || trimmed === 'featured' || trimmed === 'rating' || trimmed === 'rating:desc') {
    return FLAGSHIP_UNIVERSITY_SORT;
  }
  if (trimmed === 'name') return 'name:asc';
  if (trimmed === 'position') return 'position:asc';
  return trimmed;
}

export function normalizeStateKey(state: string): string {
  return state
    .trim()
    .toLowerCase()
    .replace(/-/g, ' ')
    .replace(/&/g, ' and ')
    .replace(/\s+/g, ' ');
}

function buildFilters(params: UniversityListParams): CmsQuery['filters'] {
  const filters: Record<string, unknown> = {};
  const andClauses: Record<string, unknown>[] = [];

  if (params.stream) filters.streams = { slug: { $eq: params.stream } };
  if (params.ownership) filters.ownership_type = { slug: { $eq: params.ownership } };
  if (params.approval) filters.approvals = { slug: { $eq: params.approval } };
  if (params.state) {
    const rawState = params.state.trim();
    const baseVariants = rawState.includes('-')
      ? [rawState, rawState.replace(/-/g, ' ')]
      : [rawState];
    const stateVariants = [
      ...new Set(
        baseVariants
          .flatMap((value) => [
            value,
            value.replace(/\band\b/gi, '&'),
            value.replace(/\s*&\s*/g, ' and '),
          ])
          .map((value) => value.replace(/\s+/g, ' ').trim())
          .filter(Boolean)
      ),
    ];
    if (stateVariants.length > 1) {
      andClauses.push({
        $or: stateVariants.map((variant) => ({ state: { $eqi: variant } })),
      });
    } else if (stateVariants.length === 1) {
      filters.state = { $eqi: stateVariants[0] };
    }
  }
  if (params.city) filters.city = { $eqi: params.city };

  const term = searchTerm(params.search);
  if (term) {
    andClauses.push({
      $or: [
        { name: { $containsi: term } },
        { full_name: { $containsi: term } },
        { short_mark: { $containsi: term } },
        { city: { $containsi: term } },
        { state: { $containsi: term } },
      ],
    });
  }

  if (andClauses.length === 1) {
    Object.assign(filters, andClauses[0]);
  } else if (andClauses.length > 1) {
    filters.$and = andClauses;
  }

  return filters;
}

export async function listUniversities(params: UniversityListParams = {}): Promise<{
  universities: UniversityCard[];
  pagination: Pagination;
  error?: boolean;
}> {
  const term = searchTerm(params.search);
  const page = Math.max(1, params.page ?? 1);
  const pageSize = Math.min(params.pageSize ?? DEFAULT_PAGE_SIZE, 100);

  try {
    const { data, meta } = await cmsCollection<UniversityCard>(
      '/universities',
      {
        filters: buildFilters(params),
        sort: resolveUniversitySort(params.sort),
        pagination: {
          page,
          pageSize,
        },
      },
      {
        tags: [collectionTag('university')],
        revalidate: term ? 0 : undefined,
      }
    );

    const universities = data ?? [];
    return {
      universities,
      pagination: meta?.pagination ?? {
        page,
        pageSize,
        pageCount: 1,
        total: universities.length,
      },
    };
  } catch (err) {
    markCmsFailure();
    if (!(err && typeof err === 'object' && 'status' in err && err.status === 503)) {
      console.warn('[cms] listUniversities failed:', (err as Error).message);
    }
    return {
      universities: [],
      pagination: { page, pageSize, pageCount: 1, total: 0 },
      error: true,
    };
  }
}

/**
 * Resolves a university by slug. Uses the CMS's dedicated by-slug route, which
 * applies the detail populate preset — the collection route would return the
 * lighter card shape.
 */
export async function getUniversityBySlug(slug: string): Promise<UniversityDetail | null> {
  try {
    const json = await cmsFetch<{ data: UniversityDetail }>(
      `/universities/slug/${encodeURIComponent(slug)}`,
      undefined,
      { tags: [collectionTag('university'), entryTag('university', slug)] }
    );
    return json.data ?? null;
  } catch (error) {
    const status =
      error instanceof CmsError
        ? error.status
        : error && typeof error === 'object' && 'status' in error
          ? Number((error as { status: unknown }).status)
          : undefined;

    if (status === 404) {
      return null;
    }

    markCmsFailure();
    if (status !== 503) {
      console.warn('[cms] getUniversityBySlug failed:', (error as Error).message);
    }
    throw error;
  }
}

/**
 * Slugs for generateStaticParams. Only the most recently updated are
 * prerendered; the rest are generated on first request and then cached, so a
 * large catalogue does not blow up build time.
 */
export async function getUniversitySlugs(limit = 200): Promise<string[]> {
  return cmsFetchOptional(async () => {
    const { data } = await cmsCollection<{ slug: string }>(
      '/universities',
      {
        fields: ['slug'],
        sort: 'updatedAt:desc',
        pagination: { pageSize: limit },
      },
      { tags: [collectionTag('university')] }
    );
    return data.map((entry) => entry.slug).filter(Boolean).slice(0, limit);
  }, []);
}

/**
 * Related universities for the foot of a detail page.
 *
 * Tries same state, then same stream, then anything else.
 */
export async function getRelatedUniversities(
  university: Pick<UniversityDetail, 'slug' | 'state' | 'streams'>,
  limit = 6
): Promise<UniversityCard[]> {
  const streamSlugs = university.streams.map((stream) => stream.slug).filter(Boolean);

  const attempts: CmsQuery['filters'][] = [
    university.state ? { state: { $eqi: university.state } } : null,
    streamSlugs.length > 0 ? { streams: { slug: { $in: streamSlugs } } } : null,
    {},
  ].filter((filter): filter is NonNullable<typeof filter> => filter !== null);

  return cmsFetchOptional(async () => {
    for (const filter of attempts) {
      const { data } = await cmsCollection<UniversityCard>(
        '/universities',
        {
          filters: { slug: { $ne: university.slug }, ...filter },
          sort: 'position:asc',
          pagination: { pageSize: limit },
        },
        { tags: [collectionTag('university')] }
      );
      if (data.length > 0) return data;
    }
    return [];
  }, []);
}

/**
 * Names and slugs only, for pickers that need the whole catalogue in one
 * <select> rather than a page of cards.
 */
export async function listUniversityOptions(limit = 60): Promise<Taxonomy[]> {
  return cmsFetchOptional(async () => {
    const { data } = await cmsCollection<Taxonomy>(
      '/universities',
      {
        fields: ['name', 'slug'],
        sort: 'name:asc',
        pagination: { pageSize: limit },
      },
      { tags: [collectionTag('university')] }
    );
    return data;
  }, []);
}

/**
 * Lightweight per-state campus counts across all published universities.
 */
export async function listUniversityStateStats(): Promise<{
  total: number;
  countsByState: Record<string, number>;
}> {
  return cmsFetchOptional(
    async () => {
      const first = await cmsCollection<{ state: string | null }>(
        '/universities',
        {
          fields: ['state'],
          pagination: { page: 1, pageSize: 100 },
        },
        { tags: [collectionTag('university')] }
      );
      const rows = [...(first.data ?? [])];
      const pageCount = first.meta?.pagination?.pageCount ?? 1;
      for (let page = 2; page <= pageCount; page += 1) {
        const next = await cmsCollection<{ state: string | null }>(
          '/universities',
          {
            fields: ['state'],
            pagination: { page, pageSize: 100 },
          },
          { tags: [collectionTag('university')] }
        );
        rows.push(...(next.data ?? []));
        if (!next.data?.length) break;
      }

      const countsByState: Record<string, number> = {};
      for (const row of rows) {
        if (!row.state) continue;
        const key = normalizeStateKey(row.state);
        if (key) countsByState[key] = (countsByState[key] ?? 0) + 1;
      }

      return {
        total: first.meta?.pagination?.total ?? rows.length,
        countsByState,
      };
    },
    { total: 0, countsByState: {} }
  );
}
