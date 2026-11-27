import Link from 'next/link';
import { PublicationCards, type PublicationCard } from './publication-body';
import { cmsCollection, cmsFetchOptional } from '@/lib/cms/client';
import { mediaUrl } from '@/lib/cms/media';
import { canonicalPostPath, listBlogs, type BlogSection } from '@/lib/cms/repositories/blog';
import { listUniversities } from '@/lib/cms/repositories/university';
import { collectionTag } from '@/lib/cms/tags';
import { one, type SearchParams } from '@/components/ui/pagination';
import { SITE_NAME } from '@/lib/env';

async function listStateDirectoryLinks(): Promise<Array<{ slug: string; title: string; path: string }>> {
  const entries = await cmsFetchOptional(async () => {
    const { data } = await cmsCollection<{ name: string; slug: string }>(
      '/masters',
      {
        filters: { slug: { $startsWith: 'agriculture-colleges-' } },
        fields: ['name', 'slug'],
        sort: 'name:asc',
        pagination: { pageSize: 50 },
      },
      { tags: [collectionTag('master')] }
    );
    return data;
  }, []);

  return entries.map((entry) => {
    const stateSlug = entry.slug.replace(/^agriculture-colleges-/, '');
    const title = entry.name
      .replace(/^(?:Private )?agriculture colleges and universities in /i, '')
      .trim();
    return {
      slug: stateSlug,
      title: title || stateSlug.replace(/-/g, ' '),
      path: `/agriculture-colleges/${stateSlug}`,
    };
  });
}

async function listAllDirectoryUniversities(search?: string): Promise<PublicationCard[]> {
  const cards: PublicationCard[] = [];
  let page = 1;
  while (page <= 5) {
    const result = await cmsFetchOptional(
      () =>
        listUniversities({
          page,
          pageSize: 100,
          ...(search ? { search } : {}),
        }),
      null
    );
    if (!result || !result.universities.length) break;
    for (const u of result.universities) {
      const logoSrc = mediaUrl((u.card_logo || u.logo)?.url);
      cards.push({
        name: u.name,
        href: '/university/' + u.slug,
        description: [u.city, u.state].filter(Boolean).join(', '),
        media: logoSrc ? [{ role: 'card_logo', src: logoSrc, alt: u.name }] : undefined,
      });
    }
    if (page >= (result.pagination?.pageCount ?? 1)) break;
    page++;
  }
  return cards;
}

export async function AgricoPublicationIndex({
  kind,
  searchParams,
}: {
  kind: BlogSection | 'universities';
  searchParams: SearchParams;
}) {
  const query = (one(searchParams.q) || '').trim();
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

  if (kind === 'universities') {
    const [uniCards, states] = await Promise.all([
      listAllDirectoryUniversities(query || undefined),
      listStateDirectoryLinks(),
    ]);
    cards = uniCards;
    stateLinks = states;
  } else {
    const result = await cmsFetchOptional(
      () => listBlogs({ section: kind, pageSize: 50, ...(query ? { search: query } : {}) }),
      null
    );
    const seen = new Set<string>();
    for (const post of result?.posts || []) {
      const path = canonicalPostPath(post);
      if (!seen.has(path)) {
        cards.push({
          title: post.name,
          path,
          description: post.description || '',
          kind: post.type || kind,
        });
        seen.add(path);
      }
    }
  }

  const matching = query
    ? cards.filter((card) =>
        [card.name, card.title, card.description]
          .join(' ')
          .toLowerCase()
          .includes(query.toLowerCase())
      )
    : cards;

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
            defaultValue={query}
          />
          <button type="submit">Search</button>
          {query && <Link href={base}>Clear search</Link>}
        </form>
        <p>
          {matching.length} {kind === 'universities' ? 'institutions' : 'results'}
        </p>
        {matching.length ? (
          <PublicationCards cards={matching} />
        ) : (
          <p>No matching content. Try another programme, place or topic.</p>
        )}
      </div>
    </div>
  );
}
