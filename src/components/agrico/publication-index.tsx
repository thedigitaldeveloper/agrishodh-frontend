import Link from 'next/link';
import { PublicationCards, type PublicationCard } from './publication-body';
import { ButtonLink } from '@/components/ui/button';
import { EmptyState } from '@/components/ui/empty-state';
import { ErrorState } from '@/components/ui/error-state';
import { Pagination, buildListHref, one, type SearchParams } from '@/components/ui/pagination';
import { cmsCollection, searchTerm } from '@/lib/cms/client';
import { markCmsFailure } from '@/lib/cms/health';
import { mediaUrl } from '@/lib/cms/media';
import {
  BLOG_SECTIONS,
  canonicalPostPath,
  type BlogCard,
  type BlogSection,
} from '@/lib/cms/repositories/blog';
import { listStateDirectoryPages } from '@/lib/cms/repositories/page';
import { listUniversities } from '@/lib/cms/repositories/university';
import { collectionTag } from '@/lib/cms/tags';
import type { Pagination as PaginationMeta } from '@/lib/cms/types';
import { SITE_NAME } from '@/lib/env';
import './detail.css';
import './publication.css';

const PAGE_SIZE = 24;

export async function AgricoPublicationIndex({
  kind,
  searchParams,
}: {
  kind: BlogSection | 'universities';
  searchParams: SearchParams;
}) {
  const typed = (one(searchParams.q) || '').trim();
  const query = typed.length >= 2 ? typed : undefined;
  const requestedPage = Number(one(searchParams.page) ?? 1);
  const page = Number.isSafeInteger(requestedPage) && requestedPage > 0 ? requestedPage : 1;
  const base = kind === 'universities' ? '/agriculture-colleges' : '/' + kind;

  const titles = {
    articles: 'Agriculture guides, with the details that matter.',
    blogs: 'Make your next study decision with confidence.',
    news: 'Agriculture admission news & official updates.',
    universities: 'Find your agriculture college or university.',
  };
  const descriptions = {
    articles:
      'Understand eligibility, ICAR accreditation, fee categories, practical learning and the different admission routes.',
    blogs: 'Practical checklists for comparing campuses, reading fee letters and planning applications.',
    news: 'Dated, sourced updates. Historical notices are identified by their event dates; confirm the current position with the official authority.',
    universities:
      'Explore researched agriculture university and college profiles across India. Compare the exact programme, campus, approvals and fees.',
  };

  let cards: PublicationCard[] = [];
  let stateLinks: Array<{ slug: string; title: string; path: string }> = [];
  let pagination: PaginationMeta = { page, pageSize: PAGE_SIZE, pageCount: 1, total: 0 };
  let cmsError = false;

  if (kind === 'universities') {
    const [uniResult, states] = await Promise.all([
      listUniversities({
        page,
        pageSize: PAGE_SIZE,
        ...(query ? { search: query } : {}),
      }),
      listStateDirectoryPages(),
    ]);
    cmsError = Boolean(uniResult.error);
    pagination = uniResult.pagination;
    cards = uniResult.universities.map((u) => {
      const logoSrc = mediaUrl((u.card_logo || u.logo)?.url);
      return {
        id: u.id,
        slug: u.slug,
        name: u.name,
        href: '/university/' + u.slug,
        description: [u.city, u.state].filter(Boolean).join(', '),
        media: logoSrc ? [{ role: 'card_logo', src: logoSrc, alt: u.name }] : undefined,
      };
    });
    stateLinks = states.map((entry) => ({
      slug: entry.stateSlug,
      title: entry.title,
      path: entry.path,
    }));
  } else {
    const term = searchTerm(query);
    try {
      const filters: Record<string, unknown> = {
        type: { $in: [...BLOG_SECTIONS[kind]] },
      };
      if (term) {
        filters.$or = [{ name: { $containsi: term } }, { description: { $containsi: term } }];
      }
      const { data, meta } = await cmsCollection<BlogCard>(
        '/blogs',
        {
          filters,
          sort: ['dateTime:desc', 'createdAt:desc'],
          pagination: { page, pageSize: PAGE_SIZE },
        },
        {
          tags: [collectionTag('blog')],
          revalidate: term ? 0 : undefined,
        }
      );
      const posts = data ?? [];
      pagination = meta?.pagination ?? {
        page,
        pageSize: PAGE_SIZE,
        pageCount: 1,
        total: posts.length,
      };
      const seen = new Set<string>();
      for (const post of posts) {
        const path = canonicalPostPath(post);
        if (!seen.has(path)) {
          cards.push({
            id: post.id,
            slug: post.slug,
            title: post.name,
            path,
            description: post.description || '',
            kind: post.type || kind,
          });
          seen.add(path);
        }
      }
    } catch (error) {
      markCmsFailure();
      cmsError = true;
      if (!(error && typeof error === 'object' && 'status' in error && error.status === 503)) {
        console.warn('[cms] publication index read failed:', (error as Error).message);
      }
    }
  }

  return (
    <div className="ag-detail">
      <div className="ag-container ag-publication-index min-w-0">
        <div className="ag-publication-index-intro">
          <p className="ag-eyebrow">{SITE_NAME} · Agriculture education</p>
          <h1>{titles[kind]}</h1>
          <p>{descriptions[kind]}</p>
        </div>
        <nav className="ag-publication-categories" aria-label={`Explore ${SITE_NAME} content`}>
          {[
            ['universities', 'Institutions'],
            ['articles', 'Guides'],
            ['blogs', 'Student planning'],
            ['news', 'News'],
          ].map(([path, label]) => (
            <Link
              key={path}
              href={path === 'universities' ? '/agriculture-colleges' : '/' + path}
              aria-current={path === kind ? 'page' : undefined}
            >
              {label}
            </Link>
          ))}
        </nav>
        {kind === 'universities' && stateLinks.length > 0 && (
          <div className="ag-publication-state-links">
            {stateLinks.map((state) => (
              <Link key={state.path} href={state.path}>
                {state.title}
              </Link>
            ))}
          </div>
        )}
        <form action={base} className="ag-publication-filter">
          <label htmlFor="publication-search" className="sr-only">
            Search {kind}
          </label>
          <input
            id="publication-search"
            name="q"
            type="search"
            placeholder={'Search ' + kind}
            defaultValue={typed}
          />
          <button type="submit">Search</button>
          {typed && <Link href={base}>Clear search</Link>}
        </form>

        {cmsError ? (
          <ErrorState
            headingLevel={2}
            title="Unable to load listings right now"
            description="Our content service is temporarily unavailable. Please try again in a moment."
          />
        ) : (
          <>
            <p>
              {pagination.total} {kind === 'universities' ? 'institutions' : 'results'}
            </p>
            {cards.length > 0 ? (
              <PublicationCards cards={cards} />
            ) : pagination.total > 0 ? (
              <EmptyState
                title="That page is past the end of the results"
                description={`This listing only goes up to page ${pagination.pageCount}.`}
                action={
                  <ButtonLink href={buildListHref(base, searchParams, { page: null })} variant="outline">
                    Back to page 1
                  </ButtonLink>
                }
              />
            ) : query ? (
              <EmptyState
                title={`No matching results for “${query}”`}
                description="Try another programme, place or topic."
                action={
                  <ButtonLink href={base} variant="outline">
                    Clear search
                  </ButtonLink>
                }
              />
            ) : (
              <EmptyState
                title={`No ${kind === 'universities' ? 'institutions' : kind} published yet`}
                description="Check back soon as we add verified profiles and guides."
              />
            )}
            <Pagination
              basePath={base}
              page={pagination.page}
              pageCount={pagination.pageCount}
              current={searchParams}
            />
          </>
        )}
      </div>
    </div>
  );
}
