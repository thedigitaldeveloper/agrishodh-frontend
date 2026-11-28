import type { Metadata } from 'next';
import Link from 'next/link';

import { ScholarshipCard } from '@/components/scholarship/scholarship-card';
import { ActiveFilters } from '@/components/ui/active-filters';
import { ButtonLink } from '@/components/ui/button';
import { CardGrid } from '@/components/ui/card-grid';
import { EmptyState } from '@/components/ui/empty-state';
import { InnerDirectoryHero } from '@/components/ui/inner-directory-hero';
import { ListSearch } from '@/components/ui/list-search';
import {
  Pagination,
  buildListHref,
  one,
  type SearchParams,
} from '@/components/ui/pagination';
import { listScholarships } from '@/lib/cms/repositories/scholarship';
import { cn } from '@/lib/cn';
import { buildMetadata } from '@/lib/metadata';
import { JsonLdGraph } from '@/lib/seo/json-ld';
import { breadcrumbSchema } from '@/lib/seo/schemas';

const BASE = '/scholarships';
const PAGE_SIZE = 12;

/** One array for the visible trail and the JSON-LD, so the two cannot drift. */
const CRUMBS = [
  { name: 'Home', path: '/' },
  { name: 'Scholarships', path: BASE },
];

export async function generateMetadata({
  searchParams,
}: {
  searchParams: Promise<SearchParams>;
}): Promise<Metadata> {
  const params = await searchParams;
  return buildMetadata({
    title: 'Scholarships & Fellowships in India — Eligibility & Benefits',
    description:
      'Browse ICAR, central and state government scholarships and fellowships for agriculture students. Check benefits, eligibility and application steps.',
    path: BASE,
    noindex: Boolean(one(params.q)?.trim()),
  });
}

export default async function ScholarshipsPage({
  searchParams,
}: {
  searchParams: Promise<SearchParams>;
}) {
  const params = await searchParams;
  const page = Math.max(1, Number(one(params.page) ?? 1) || 1);
  const stateParam = one(params.state)?.trim() || undefined;
  const scopeParam = one(params.scope)?.trim() || undefined;

  // Under two characters a query matches most of the catalogue, so it counts as
  // no query at all — the threshold /search set and the repository repeats.
  const typed = one(params.q)?.trim() ?? '';
  const query = typed.length >= 2 ? typed : undefined;

  const isNationalScope = scopeParam === 'all-india';

  const [pagedResult, catalogSnapshot] = await Promise.all([
    listScholarships({
      page,
      state: isNationalScope ? undefined : stateParam,
      search: query,
      pageSize: PAGE_SIZE,
    }),
    listScholarships({ pageSize: 100 }),
  ]);

  const allSchemes = catalogSnapshot.scholarships;
  const totalSchemes = catalogSnapshot.pagination.total || allSchemes.length;

  // Build scope/state options from published schemes.
  const distinctStates = [
    ...new Set(
      allSchemes
        .map((s) => s.state?.trim())
        .filter((s): s is string => Boolean(s))
    ),
  ].sort((a, b) => a.localeCompare(b));

  const literalAllIndia = distinctStates.find((s) => /^all india$/i.test(s));
  const hasNullAllIndia = allSchemes.some((s) => !s.state?.trim());
  const stateOptions = distinctStates.filter((s) => !/^all india$/i.test(s));

  const allIndiaCount = allSchemes.filter(
    (s) => !s.state?.trim() || /^all india$/i.test(s.state.trim())
  ).length;

  // When CMS stores null for national schemes and user selects scope=all-india,
  // filter the snapshot cleanly so All India always returns the matching schemes.
  let scholarships = pagedResult.scholarships;
  let pagination = pagedResult.pagination;

  if (isNationalScope) {
    const needle = query?.toLowerCase();
    const filteredNational = allSchemes.filter((item) => {
      const matchesScope = !item.state?.trim() || /^all india$/i.test(item.state.trim());
      if (!matchesScope) return false;
      if (!needle) return true;
      return (
        item.name.toLowerCase().includes(needle) ||
        (item.full_name?.toLowerCase().includes(needle) ?? false) ||
        (item.provider?.toLowerCase().includes(needle) ?? false)
      );
    });
    const total = filteredNational.length;
    const pageCount = Math.max(1, Math.ceil(total / PAGE_SIZE));
    const offset = (page - 1) * PAGE_SIZE;
    scholarships = filteredNational.slice(offset, offset + PAGE_SIZE);
    pagination = { page, pageSize: PAGE_SIZE, pageCount, total };
  }

  const activeScopeLabel = isNationalScope ? 'All India' : stateParam;

  const applied = [
    ...(query ? [{ param: 'q', label: 'Search', display: query }] : []),
    ...(isNationalScope
      ? [{ param: 'scope', label: 'Scope', display: 'All India' }]
      : stateParam
        ? [{ param: 'state', label: 'Scope', display: stateParam }]
        : []),
  ];

  const focus = `${query ? ` matching “${query}”` : ''}${activeScopeLabel ? ` (${activeScopeLabel})` : ''}`;

  const description =
    `${pagination.total} ${pagination.total === 1 ? 'scholarship' : 'scholarships'}${focus} ` +
    'with fellowship amounts, provider details, eligibility and application portals.';

  const stats = [
    { label: totalSchemes === 1 ? 'Published Scheme' : 'Published Schemes', value: totalSchemes },
    ...(allIndiaCount > 0 ? [{ label: 'All India Schemes', value: allIndiaCount }] : []),
    ...(stateOptions.length > 0 ? [{ label: 'State Schemes', value: stateOptions.length }] : []),
  ];

  return (
    <div className="min-h-screen bg-[#f6faf7] pb-16">
      <JsonLdGraph items={[breadcrumbSchema(CRUMBS)]} />

      <InnerDirectoryHero
        eyebrow="Scholarships & Fellowships"
        title="Scholarships & Fellowships"
        description={description}
        crumbs={CRUMBS}
        headingId="scholarships-heading"
        stats={stats}
        actions={
          <>
            <ButtonLink href="/exams" variant="outline" size="sm">
              Entrance Exams
            </ButtonLink>
            <ButtonLink href="/universities" variant="accent" size="sm">
              Explore Universities
            </ButtonLink>
          </>
        }
      >
        <div className="space-y-4">
          <ListSearch
            basePath={BASE}
            current={params}
            label="Search scholarships"
            placeholder="Search scholarships by scheme name or provider (e.g. ICAR, NTS, Post-Matric)…"
            className="mt-0"
          />

          <div
            className="scrollbar-none flex flex-wrap items-center gap-1.5 border-t border-[#D6E2DB] pt-3.5"
            role="group"
            aria-label="Filter by geographic scope or state"
          >
            <span className="mr-1 shrink-0 text-[11px] font-bold uppercase tracking-wider text-[#4F655E]">
              Scope / State:
            </span>

            <Link
              href={buildListHref(BASE, params, { state: null, scope: null, page: null })}
              aria-current={!stateParam && !isNationalScope ? 'true' : undefined}
              className={cn(
                'inline-flex min-h-9 shrink-0 items-center rounded-full px-3.5 py-1 text-xs font-semibold transition-colors',
                !stateParam && !isNationalScope
                  ? 'bg-[#124B3B] text-white shadow-2xs'
                  : 'border border-[#D6E2DB] bg-white text-[#183A31] hover:bg-[#E9F2EC]'
              )}
            >
              All Schemes
            </Link>

            {literalAllIndia || hasNullAllIndia ? (
              <Link
                href={
                  literalAllIndia
                    ? buildListHref(BASE, params, { state: literalAllIndia, scope: null, page: null })
                    : buildListHref(BASE, params, { scope: 'all-india', state: null, page: null })
                }
                aria-current={
                  isNationalScope || (literalAllIndia && stateParam?.toLowerCase() === 'all india')
                    ? 'true'
                    : undefined
                }
                className={cn(
                  'inline-flex min-h-9 shrink-0 items-center rounded-full px-3.5 py-1 text-xs font-semibold transition-colors',
                  isNationalScope || (literalAllIndia && stateParam?.toLowerCase() === 'all india')
                    ? 'bg-[#124B3B] text-white shadow-2xs'
                    : 'border border-[#D6E2DB] bg-[#E9F2EC] text-[#183A31] hover:bg-[#DCE9BB]'
                )}
              >
                All India
              </Link>
            ) : null}

            {stateOptions.map((st) => {
              const isActive = !isNationalScope && stateParam?.toLowerCase() === st.toLowerCase();
              return (
                <Link
                  key={st}
                  href={buildListHref(BASE, params, { state: st, scope: null, page: null })}
                  aria-current={isActive ? 'true' : undefined}
                  className={cn(
                    'inline-flex min-h-9 shrink-0 items-center rounded-full px-3.5 py-1 text-xs font-semibold transition-colors',
                    isActive
                      ? 'bg-[#124B3B] text-white shadow-2xs'
                      : 'border border-[#D6E2DB] bg-white text-[#183A31] hover:bg-[#E9F2EC]'
                  )}
                >
                  {st}
                </Link>
              );
            })}
          </div>

          <ActiveFilters basePath={BASE} current={params} applied={applied} className="mt-1" />
        </div>
      </InnerDirectoryHero>

      <div className="container-page pt-8 sm:pt-10">
        {typed.length === 1 ? (
          <p role="status" className="mb-6 text-sm text-[#4F655E]">
            Type at least two characters to search.
          </p>
        ) : null}

        {scholarships.length > 0 ? (
          <CardGrid
            items={scholarships}
            getKey={(scholarship) => scholarship.documentId}
            cols="wide"
            label="Scholarships"
          >
            {(scholarship) => <ScholarshipCard scholarship={scholarship} />}
          </CardGrid>
        ) : pagination.total > 0 ? (
          <EmptyState
            title="That page is past the end of the results"
            description={`This listing only goes up to page ${pagination.pageCount}.`}
            action={
              <ButtonLink href={buildListHref(BASE, params, { page: null })} variant="outline">
                Back to the first page
              </ButtonLink>
            }
          />
        ) : query ? (
          <EmptyState
            title={`Nothing matches “${query}”`}
            description="Try a shorter term, or search by provider — schemes are often listed under their formal government title."
            action={
              <ButtonLink href={buildListHref(BASE, params, { q: null })} variant="outline">
                Clear the search
              </ButtonLink>
            }
          />
        ) : activeScopeLabel ? (
          <EmptyState
            title="No scholarships match these filters"
            description={`Nothing is listed specifically for ${activeScopeLabel} right now. All India schemes are open across states.`}
            action={
              <ButtonLink href={BASE} variant="outline">
                Clear filters
              </ButtonLink>
            }
          />
        ) : (
          <EmptyState
            title="No scholarships have been published yet"
            description="This section is still being filled in. University pages list the funding each one offers."
            secondaryAction={
              <ButtonLink href="/universities" variant="outline">
                Browse universities
              </ButtonLink>
            }
          />
        )}

        <Pagination basePath={BASE} page={pagination.page} pageCount={pagination.pageCount} current={params} />
      </div>
    </div>
  );
}
