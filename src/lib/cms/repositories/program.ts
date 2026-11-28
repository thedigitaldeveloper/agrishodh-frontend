import type { ProgrammeContent } from '@/lib/agrico/programme-content';
import { cmsCollection, cmsFetch, cmsFetchOptional, searchTerm, type CmsQuery } from '../client';
import { collectionTag, entryTag } from '../tags';
import type { Media, Pagination, Seo, StrapiEntry } from '../types';
import { listContentSectionRefs } from './content';
import type { ContentSectionRef, Highlight, Taxonomy, UniversityCard } from './university';

/**
 * A course, with the one relation it carries.
 *
 * Undergraduate/postgraduate is recorded once on the course rather than on
 * every program under it, so a program's level is read through here. The CMS's
 * card preset populates it; nothing else nests inside a lookup.
 */
export interface CourseRef extends Taxonomy {
  level: Taxonomy | null;
  icon?: Media | null;
}

/**
 * One line of a fee breakdown — "Tuition, ₹1,80,000"; "Exam fee, ₹5,000".
 *
 * A component row, so it carries `id` and no documentId.
 */
export interface FeeLine {
  id: number;
  amount: number | null;
  note: string | null;
  fee_type: Taxonomy | null;
}

/** Display adapter for University.program_fees rows joined to a program. */
export interface ProgramOffering extends StrapiEntry {
  fee: number | null;
  note?: string | null;
  /** A waiver the university already applies, subtracted from `fee`. */
  subsidy_amount: number | null;
  position: number | null;
  university: UniversityCard | null;
  fee_lines: FeeLine[];
}

export interface ProgramTopicItem {
  title: string;
  description: string;
  art?: number;
}

export interface ProgramCard extends StrapiEntry {
  universities?: Array<Pick<UniversityCard, 'name' | 'slug' | 'documentId'> & Partial<Pick<UniversityCard, 'logo' | 'card_logo' | 'short_mark'>>>;
  name: string;
  full_name: string | null;
  short_name?: string | null;
  nav_name?: string | null;
  slug: string;
  duration: number | null;
  duration_text?: string | null;
  fee: number | null;
  average_package: string | null;
  rating: number | null;
  position: number | null;
  course_code: string | null;
  show_apply_button: boolean;
  apply_button_text: string | null;
  view_button_text: string | null;
  focus?: string | null;
  subjects_summary?: string | null;
  practical_training?: string | null;
  career_outcomes?: string | null;
  official_source_url?: string | null;
  regulator?: string | null;
  topics?: ProgramTopicItem[] | null;
  programme_content?: ProgrammeContent | null;
  short_description?: import('../blocks').BlocksContent | null;
  highlights?: Highlight[];
  exams?: Taxonomy[];
  program_icon: Media | null;
  thumbnail?: Media | null;
  hero_image?: Media | null;
  course: CourseRef | null;
  stream: Taxonomy | null;
  course_mode: Taxonomy | null;
  course_type: Taxonomy | null;
  duration_type: Taxonomy | null;
  tag: Taxonomy | null;
}

export interface ProgramDetail extends ProgramCard {
  brochure: Media | null;
  syllabus?: Media | null;
  short_description?: import('../blocks').BlocksContent | null;
  seo: Seo | null;
  highlights: Highlight[];
  eligibilities: Taxonomy[];
  exams: Taxonomy[];
  universities: Array<UniversityCard & Pick<import('./university').UniversityDetail, 'program_fees'>>;
  program_offerings: ProgramOffering[];
  university_contents: ContentSectionRef[];
}

export interface ProgramListParams {
  page?: number;
  pageSize?: number;
  sort?: string;
  stream?: string;
  course?: string;
  mode?: string;
  type?: string;
  /** Undergraduate/postgraduate, matched through the program's course. */
  level?: string;
  /** Slug of a university that offers the program. */
  university?: string;
  search?: string;
  /** Inclusive annual-fee bounds, in rupees. */
  feeMin?: number;
  feeMax?: number;
}

const DEFAULT_PAGE_SIZE = 24;

function buildFilters(params: ProgramListParams): CmsQuery['filters'] {
  const filters: Record<string, unknown> = {};

  if (params.stream) filters.stream = { slug: { $eq: params.stream } };
  if (params.course) filters.course = { slug: { $eq: params.course } };
  if (params.mode) filters.course_mode = { slug: { $eq: params.mode } };
  if (params.type) filters.course_type = { slug: { $eq: params.type } };
  if (params.university) filters.universities = { slug: { $eq: params.university } };
  if (params.level) {
    filters.course = { ...(filters.course as object), level: { slug: { $eq: params.level } } };
  }

  const term = searchTerm(params.search);
  if (term) {
    filters.$or = [
      { name: { $containsi: term } },
      { full_name: { $containsi: term } },
      { short_name: { $containsi: term } },
      { course_code: { $containsi: term } },
      { course: { name: { $containsi: term } } },
    ];
  }

  if (params.feeMin !== undefined || params.feeMax !== undefined) {
    filters.fee = {
      ...(params.feeMin !== undefined ? { $gte: params.feeMin } : {}),
      ...(params.feeMax !== undefined ? { $lte: params.feeMax } : {}),
    };
  }

  return filters;
}

export async function listPrograms(params: ProgramListParams = {}): Promise<{
  programs: ProgramCard[];
  pagination: Pagination;
}> {
  const term = searchTerm(params.search);
  const pageSize = Math.min(params.pageSize ?? DEFAULT_PAGE_SIZE, 100);
  const page = Math.max(1, params.page ?? 1);

  try {
    const { data, meta } = await cmsCollection<ProgramCard>(
      '/programs',
      {
        filters: buildFilters(params),
        sort: params.sort ?? 'position:asc',
        populate: {
          program_icon: true,
          thumbnail: true,
          course: {
            populate: {
              icon: true,
              level: true,
            },
          },
          stream: true,
          course_mode: true,
          course_type: true,
          duration_type: true,
          tag: true,
          universities: true,
          highlights: { populate: '*' },
          exams: true,
        },
        pagination: {
          page,
          pageSize,
        },
      },
      {
        tags: [collectionTag('program')],
        revalidate: term ? 0 : undefined,
      }
    );

    const list = data ?? [];
    return {
      programs: list,
      pagination: meta?.pagination ?? { page, pageSize, pageCount: 1, total: list.length },
    };
  } catch (err) {
    if (!(err && typeof err === 'object' && 'status' in err && err.status === 503)) {
      console.warn('[cms] listPrograms failed:', (err as Error).message);
    }
    return {
      programs: [],
      pagination: { page, pageSize, pageCount: 1, total: 0 },
    };
  }
}

export async function listAllPrograms(params: ProgramListParams = {}): Promise<ProgramCard[]> {
  const all: ProgramCard[] = [];
  let page = 1;

  while (true) {
    const { programs, pagination } = await listPrograms({ ...params, page, pageSize: 100 });
    if (!programs || programs.length === 0) break;
    all.push(...programs);
    if (page >= (pagination?.pageCount ?? 1)) break;
    page++;
  }

  return all;
}

export async function getProgramBySlug(slug: string): Promise<ProgramDetail | null> {
  try {
    const json = await cmsFetch<{ data: ProgramDetail }>(
      `/programs/slug/${encodeURIComponent(slug)}`,
      undefined,
      { tags: [collectionTag('program'), entryTag('program', slug)] }
    );
    const prog = json.data ?? null;
    if (!prog) return null;

    // Fee rows are edited on the university; join the actual component rows by program slug.
    prog.program_offerings = (prog.universities || []).flatMap((university) =>
      (university.program_fees ?? [])
        .filter((row) => row.program?.slug === prog.slug)
        .map((row) => ({
          id: row.id,
          documentId: `${university.documentId}:${row.id}`,
          createdAt: university.createdAt,
          updatedAt: university.updatedAt,
          publishedAt: university.publishedAt,
          fee: row.fee,
          note: row.note ?? null,
          subsidy_amount: null,
          position: null,
          university,
          fee_lines: [],
        }))
    );

    if (!prog.university_contents || prog.university_contents.length === 0) {
      prog.university_contents = (await listContentSectionRefs('program', slug)) as unknown as ContentSectionRef[];
    }

    return prog;
  } catch (error) {
    if (!(error instanceof Error && 'status' in error && (error.status === 404 || error.status === 503))) {
      console.warn('[cms] getProgramBySlug failed:', (error as Error).message);
    }
    return null;
  }
}

export async function getProgramSlugs(limit = 200): Promise<string[]> {
  return cmsFetchOptional(async () => {
    const { data } = await cmsCollection<{ slug: string }>(
      '/programs',
      { fields: ['slug'], sort: 'updatedAt:desc', pagination: { pageSize: limit } },
      { tags: [collectionTag('program')] }
    );
    return data.map((entry) => entry.slug).filter(Boolean).slice(0, limit);
  }, []);
}

export async function listRelatedPrograms(
  program: Pick<ProgramDetail, 'slug' | 'stream'>,
  limit = 6
): Promise<ProgramCard[]> {
  const stream = program.stream?.slug;
  if (stream) {
    const { programs } = await listPrograms({ stream, pageSize: limit + 1 });
    const filtered = programs.filter((entry) => entry.slug !== program.slug).slice(0, limit);
    if (filtered.length > 0) return filtered;
  }
  const { programs } = await listPrograms({ pageSize: limit + 1 });
  return programs.filter((entry) => entry.slug !== program.slug).slice(0, limit);
}

export async function listUniversityPrograms(
  slug: string,
  limit = 100
): Promise<ProgramCard[]> {
  return cmsFetchOptional(async () => {
    const programs: ProgramCard[] = [];
    let page = 1;
    while (true) {
      const { data, meta } = await cmsCollection<ProgramCard>(
        '/programs',
        {
          filters: buildFilters({ university: slug }),
          sort: ['position:asc', 'name:asc'],
          pagination: { page, pageSize: Math.min(limit, 100) },
        },
        { tags: [collectionTag('program'), entryTag('university', slug)] }
      );
      programs.push(...data);
      if (!data.length || page >= (meta?.pagination?.pageCount ?? 1)) break;
      page++;
    }
    return programs.slice(0, limit);
  }, []);
}
