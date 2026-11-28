import type { HtmlSectionBlock } from '@/components/cms/html-section';
import type { BlocksContent } from '../blocks';
import { cmsCollection, cmsFetch, cmsFetchOptional, searchTerm, type CmsQuery } from '../client';
import { collectionTag, entryTag } from '../tags';
import type { Media, Pagination, Seo, StrapiEntry } from '../types';
import type { Taxonomy } from './university';

/**
 * Editorial content lives in one `blog` collection, discriminated by `type`.
 * Agrishodh serves articles, blogs, and news/press releases from Strapi `/blogs`.
 */

export type BlogType = 'Articles' | 'News' | 'Press release' | 'Blog';

/**
 * Maps a URL segment to the CMS enum values it serves.
 */
export const BLOG_SECTIONS = {
  articles: ['Articles'],
  news: ['News', 'Press release'],
  blogs: ['Blog'],
} as const satisfies Record<string, readonly BlogType[]>;

export type BlogSection = keyof typeof BLOG_SECTIONS;

export interface BlogCard extends StrapiEntry {
  name: string;
  slug: string;
  description: string | null;
  type: BlogType | null;
  dateTime: string | null;
  image: Media | null;
  thumbnail: Media | null;
  tags: Taxonomy[];
}

export interface BlogDetail extends BlogCard {
  editorial_content?: unknown;
  body_html?: HtmlSectionBlock | null;
  author_name?: string | null;
  reviewed_at?: string | null;
  universities?: Taxonomy[];
  programs?: Taxonomy[];
  long_description: BlocksContent | null;
  seo: Seo | null;
  download: Media | null;
  courses: Taxonomy[];
  exams: Taxonomy[];
  streams: Taxonomy[];
}

export function postSection(type: BlogType | null): BlogSection {
  return type === 'Articles' ? 'articles' : type === 'Blog' ? 'blogs' : 'news';
}

export const canonicalPostPath = (post: Pick<BlogCard, 'slug' | 'type'>) =>
  `/${postSection(post.type)}/${post.slug}`;

export interface BlogListParams {
  section?: BlogSection;
  page?: number;
  pageSize?: number;
  search?: string;
}

const DEFAULT_PAGE_SIZE = 12;

function buildFilters(params: BlogListParams): CmsQuery['filters'] {
  const filters: Record<string, unknown> = {};

  if (params.section) filters.type = { $in: [...BLOG_SECTIONS[params.section]] };

  const term = searchTerm(params.search);
  if (term) {
    filters.$or = [{ name: { $containsi: term } }, { description: { $containsi: term } }];
  }

  return filters;
}

export async function listBlogs(
  params: BlogListParams = {}
): Promise<{ posts: BlogCard[]; pagination: Pagination }> {
  const term = searchTerm(params.search);
  const page = Math.max(1, params.page ?? 1);
  const pageSize = Math.min(params.pageSize ?? DEFAULT_PAGE_SIZE, 50);

  return cmsFetchOptional(
    async () => {
      const { data, meta } = await cmsCollection<BlogCard>(
        '/blogs',
        {
          filters: buildFilters(params),
          sort: ['dateTime:desc', 'createdAt:desc'],
          pagination: { page, pageSize },
        },
        {
          tags: [collectionTag('blog')],
          revalidate: term ? 0 : undefined,
        }
      );

      const posts = data ?? [];
      return {
        posts,
        pagination: meta?.pagination ?? {
          page,
          pageSize,
          pageCount: 1,
          total: posts.length,
        },
      };
    },
    {
      posts: [],
      pagination: { page, pageSize, pageCount: 1, total: 0 },
    }
  );
}

export async function getBlogBySlug(slug: string): Promise<BlogDetail | null> {
  return cmsFetchOptional(async () => {
    try {
      const json = await cmsFetch<{ data: BlogDetail }>(
        `/blogs/slug/${encodeURIComponent(slug)}`,
        undefined,
        { tags: [collectionTag('blog'), entryTag('blog', slug)] }
      );
      return json.data ?? null;
    } catch (error) {
      if (error instanceof Error && 'status' in error && error.status === 404) {
        return null;
      }
      throw error;
    }
  }, null);
}

export async function getBlogSlugs(section?: BlogSection, limit = 100): Promise<string[]> {
  return cmsFetchOptional(async () => {
    const { data } = await cmsCollection<{ slug: string }>(
      '/blogs',
      {
        fields: ['slug'],
        filters: section ? { type: { $in: [...BLOG_SECTIONS[section]] } } : undefined,
        sort: 'updatedAt:desc',
        pagination: { pageSize: limit },
      },
      { tags: [collectionTag('blog')] }
    );
    return (data ?? []).map((entry) => entry.slug).filter(Boolean);
  }, []);
}

/** Related reading for the foot of a post, excluding the post itself. */
export async function getRelatedPosts(
  post: Pick<BlogDetail, 'slug' | 'type'>,
  limit = 3
): Promise<BlogCard[]> {
  const sectionTypes = BLOG_SECTIONS[postSection(post.type)];
  return cmsFetchOptional(async () => {
    const { data } = await cmsCollection<BlogCard>(
      '/blogs',
      {
        filters: {
          slug: { $ne: post.slug },
          type: { $in: [...sectionTypes] },
        },
        sort: ['dateTime:desc', 'createdAt:desc'],
        pagination: { pageSize: limit },
      },
      { tags: [collectionTag('blog')] }
    );
    return data ?? [];
  }, []);
}
