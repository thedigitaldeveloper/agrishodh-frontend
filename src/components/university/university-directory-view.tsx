import Link from 'next/link';
import { ArrowRight, Building2, Compass, MapPin, SlidersHorizontal } from 'lucide-react';

import { ActiveFilters } from '@/components/ui/active-filters';
import { ButtonLink } from '@/components/ui/button';
import { CardGrid } from '@/components/ui/card-grid';
import { EmptyState } from '@/components/ui/empty-state';
import { ErrorState } from '@/components/ui/error-state';
import { FilterPanel } from '@/components/ui/filter-panel';
import { InnerDirectoryHero } from '@/components/ui/inner-directory-hero';
import { ListSearch } from '@/components/ui/list-search';
import {
  FilterGroup,
  Pagination,
  buildListHref,
  one,
  type SearchParams,
} from '@/components/ui/pagination';
import { UniversityCard } from '@/components/university/university-card';
import { cn } from '@/lib/cn';
import { listStateDirectoryPages, type StateDirectoryEntry } from '@/lib/cms/repositories/page';
import { listTaxonomy } from '@/lib/cms/repositories/taxonomy';
import {
  listUniversities,
  listUniversityStateStats,
  normalizeStateKey,
} from '@/lib/cms/repositories/university';
import { JsonLdGraph } from '@/lib/seo/json-ld';
import { breadcrumbSchema } from '@/lib/seo/schemas';

const ALLOWED_SORTS = new Set(['featured', 'rating:desc', 'name:asc', 'position:asc']);
const SMALL_WORDS = new Set(['and', 'of', 'the', 'in', 'on']);

function formatStateTitle(entry: StateDirectoryEntry): string {
  const cleaned = entry.title
    ?.replace(/^(?:Private\s+)?agriculture\s+colleges(?:\s+and\s+universities)?\s+in\s+/i, '')
    .trim();
  if (cleaned && !/^(?:Private\s+)?agriculture\s+colleges/i.test(cleaned)) {
    return cleaned;
  }
  return entry.stateSlug
    .split('-')
    .filter(Boolean)
    .map((word, index) => {
      const lower = word.toLowerCase();
      if (index > 0 && SMALL_WORDS.has(lower)) return lower;
      return lower.charAt(0).toUpperCase() + lower.slice(1);
    })
    .join(' ');
}

function titleCaseFromNormalizedKey(key: string): string {
  return key
    .split(' ')
    .filter(Boolean)
    .map((word, index) => {
      if (index > 0 && SMALL_WORDS.has(word)) return word;
      return word.charAt(0).toUpperCase() + word.slice(1);
    })
    .join(' ');
}

export interface UniversityDirectoryViewProps {
  basePath: '/agriculture-colleges' | '/universities';
  title: string;
  description?: string;
  crumbLabel: string;
  searchParams: SearchParams;
}

export async function UniversityDirectoryView({
  basePath,
  title,
  description: defaultDescription,
  crumbLabel,
  searchParams,
}: UniversityDirectoryViewProps) {
  const requestedPage = Number(one(searchParams.page) ?? 1);
  const page = Number.isSafeInteger(requestedPage) && requestedPage > 0 ? requestedPage : 1;

  const stream = one(searchParams.stream);
  const ownership = one(searchParams.ownership);
  const approval = one(searchParams.approval);
  const rawState = one(searchParams.state)?.trim();
  const state = rawState || undefined;
  const requestedSort = one(searchParams.sort);
  const sort =
    requestedSort && ALLOWED_SORTS.has(requestedSort) ? requestedSort : 'featured';

  const typed = one(searchParams.q)?.trim() ?? '';
  const query = typed.length >= 2 ? typed : undefined;

  const [
    { universities, pagination, error: cmsError },
    stateStats,
    stateGuidesRaw,
    streams,
    ownershipTypes,
    approvals,
  ] = await Promise.all([
    listUniversities({
      page,
      stream,
      ownership,
      approval,
      state,
      sort,
      search: query,
      pageSize: 12,
    }),
    listUniversityStateStats(),
    listStateDirectoryPages(),
    listTaxonomy('streams', 20),
    listTaxonomy('ownership-types', 10),
    listTaxonomy('approvals', 12),
  ]);

  const stateCards = stateGuidesRaw.map((entry) => {
    const label = formatStateTitle(entry);
    const key = normalizeStateKey(label);
    const slugKey = normalizeStateKey(entry.stateSlug);
    const count = stateStats.countsByState[key] ?? stateStats.countsByState[slugKey] ?? 0;
    return {
      ...entry,
      label,
      key,
      count,
    };
  });

  // Build deduplicated State filter options from state guides + any states in university catalogue
  const stateOptionMap = new Map<string, { documentId: string; name: string; slug: string }>();
  for (const card of stateCards) {
    if (!stateOptionMap.has(card.key)) {
      stateOptionMap.set(card.key, {
        documentId: `state-${card.stateSlug}`,
        name: card.label,
        slug: card.label,
      });
    }
  }
  for (const key of Object.keys(stateStats.countsByState)) {
    if (!stateOptionMap.has(key)) {
      const label = titleCaseFromNormalizedKey(key);
      stateOptionMap.set(key, {
        documentId: `state-${key.replace(/\s+/g, '-')}`,
        name: label,
        slug: label,
      });
    }
  }
  const stateOptions = [...stateOptionMap.values()].sort((a, b) => a.name.localeCompare(b.name));
  const activeStateKey = state ? normalizeStateKey(state) : undefined;
  const activeStateOption = activeStateKey
    ? stateOptions.find((option) => normalizeStateKey(option.slug) === activeStateKey)
    : undefined;

  const applied = [
    ...(query ? [{ param: 'q', label: 'Search', display: query }] : []),
    ...(state
      ? [
          {
            param: 'state',
            label: 'State',
            display: activeStateOption?.name ?? titleCaseFromNormalizedKey(normalizeStateKey(state)),
          },
        ]
      : []),
    ...(stream
      ? [
          {
            param: 'stream',
            label: 'Stream',
            display: streams.find((term) => term.slug === stream)?.name ?? stream,
          },
        ]
      : []),
    ...(ownership
      ? [
          {
            param: 'ownership',
            label: 'Ownership',
            display: ownershipTypes.find((term) => term.slug === ownership)?.name ?? ownership,
          },
        ]
      : []),
    ...(approval
      ? [
          {
            param: 'approval',
            label: 'Approval',
            display: approvals.find((term) => term.slug === approval)?.name ?? approval,
          },
        ]
      : []),
  ];

  const facets = applied.filter((chip) => chip.param !== 'q');
  const hasFilters =
    stateOptions.length > 0 ||
    streams.length > 0 ||
    ownershipTypes.length > 0 ||
    approvals.length > 0;

  const totalCampuses = stateStats.total > 0 ? stateStats.total : pagination.total;
  const isNameSort = sort === 'name:asc';

  const quickApprovalPills = ['icar', 'ugc', 'naac']
    .map((key) =>
      approvals.find(
        (term) =>
          term.slug.toLowerCase() === key ||
          term.slug.toLowerCase().includes(key) ||
          term.name.toLowerCase().includes(key)
      )
    )
    .filter((term, idx, arr): term is NonNullable<typeof term> =>
      Boolean(term) && arr.findIndex((item) => item?.slug === term?.slug) === idx
    );

  const heroDescription = cmsError
    ? 'The campus directory is temporarily unavailable. Please try again in a moment.'
    : applied.length > 0
      ? `Showing ${pagination.total} verified ${pagination.total === 1 ? 'campus' : 'campuses'}${
          query ? ` matching “${query}”` : ''
        } across approved agriculture programmes, fees and admission pathways.`
      : defaultDescription ||
        'Explore ICAR-aligned State Agricultural Universities, central institutes and private agriculture campuses across India.';

  const crumbs = [
    { name: 'Home', path: '/' },
    { name: crumbLabel, path: basePath },
  ];

  return (
    <div className="bg-[#f7faf8] pb-14">
      <JsonLdGraph items={[breadcrumbSchema(crumbs)]} />

      <InnerDirectoryHero
        title={title}
        description={heroDescription}
        eyebrow="Campus Directory"
        crumbs={crumbs}
        headingId="university-directory-heading"
        stats={
          cmsError
            ? undefined
            : [
                { value: totalCampuses, label: 'Verified Campuses' },
                ...(stateCards.length > 0
                  ? [{ value: stateCards.length, label: 'State Guides' }]
                  : []),
                { value: 'ICAR & SAU', label: 'Aligned' },
              ]
        }
        actions={
          <ButtonLink href="/compare" variant="primary" size="md">
            Compare Universities
            <ArrowRight className="size-4" aria-hidden="true" />
          </ButtonLink>
        }
      >
        <div className="space-y-4">
          <ListSearch
            basePath={basePath}
            current={searchParams}
            placeholder="Search by university, college, city or state..."
            label="Search agriculture universities and colleges"
            className="mt-0"
          />

          <div className="flex flex-col gap-3 border-t border-[#e9f2ec] pt-3.5 sm:flex-row sm:items-center sm:justify-between">
            {quickApprovalPills.length > 0 ? (
              <div className="flex flex-wrap items-center gap-1.5" aria-label="Filter by approval">
                <span className="mr-1 inline-flex items-center gap-1 text-xs font-bold tracking-wide text-[#4f655e] uppercase">
                  <SlidersHorizontal className="size-3.5 text-[#124b3b]" aria-hidden="true" />
                  Approvals:
                </span>
                <Link
                  href={buildListHref(basePath, searchParams, { approval: null })}
                  aria-current={!approval ? 'page' : undefined}
                  className={cn(
                    'inline-flex min-h-8 items-center rounded-full border px-3 py-1 text-xs font-semibold transition-colors',
                    !approval
                      ? 'border-[#124b3b] bg-[#124b3b] text-white'
                      : 'border-[#d6e2db] bg-[#f7faf8] text-[#183a31] hover:border-[#124b3b] hover:bg-[#e9f2ec]'
                  )}
                >
                  All
                </Link>
                {quickApprovalPills.map((term) => {
                  const isActive = approval === term.slug;
                  return (
                    <Link
                      key={term.documentId}
                      href={buildListHref(basePath, searchParams, {
                        approval: isActive ? null : term.slug,
                      })}
                      aria-current={isActive ? 'page' : undefined}
                      className={cn(
                        'inline-flex min-h-8 items-center rounded-full border px-3 py-1 text-xs font-semibold transition-colors',
                        isActive
                          ? 'border-[#124b3b] bg-[#124b3b] text-white'
                          : 'border-[#d6e2db] bg-white text-[#183a31] hover:border-[#124b3b] hover:bg-[#e9f2ec]'
                      )}
                    >
                      {term.name}
                    </Link>
                  );
                })}
              </div>
            ) : (
              <div />
            )}

            <div className="flex flex-wrap items-center gap-1.5" aria-label="Sort universities">
              <span className="mr-1 text-xs font-bold tracking-wide text-[#4f655e] uppercase">
                Sort:
              </span>
              <Link
                href={buildListHref(basePath, searchParams, { sort: null })}
                aria-current={!isNameSort ? 'page' : undefined}
                className={cn(
                  'inline-flex min-h-8 items-center rounded-lg border px-3 py-1 text-xs font-semibold transition-colors',
                  !isNameSort
                    ? 'border-[#124b3b] bg-[#e9f2ec] text-[#124b3b]'
                    : 'border-[#d6e2db] bg-white text-[#4f655e] hover:border-[#124b3b] hover:text-[#183a31]'
                )}
              >
                Featured / Top Rated
              </Link>
              <Link
                href={buildListHref(basePath, searchParams, { sort: 'name:asc' })}
                aria-current={isNameSort ? 'page' : undefined}
                className={cn(
                  'inline-flex min-h-8 items-center rounded-lg border px-3 py-1 text-xs font-semibold transition-colors',
                  isNameSort
                    ? 'border-[#124b3b] bg-[#e9f2ec] text-[#124b3b]'
                    : 'border-[#d6e2db] bg-white text-[#4f655e] hover:border-[#124b3b] hover:text-[#183a31]'
                )}
              >
                Name A–Z
              </Link>
            </div>
          </div>

          <ActiveFilters basePath={basePath} current={searchParams} applied={applied} className="mt-0" />
        </div>
      </InnerDirectoryHero>

      <div className="container-page mt-7 space-y-8">
        {stateCards.length > 0 && (
          <section aria-labelledby="browse-by-state-heading" className="min-w-0">
            <div className="mb-3.5 flex flex-wrap items-end justify-between gap-2">
              <div>
                <p className="text-[11px] font-bold tracking-[0.14em] text-[#124b3b] uppercase">
                  State Guides &amp; Filters
                </p>
                <h2
                  id="browse-by-state-heading"
                  className="mt-0.5 font-sans text-lg font-bold text-[#183a31] sm:text-xl"
                >
                  Browse by State
                </h2>
              </div>
              {state ? (
                <Link
                  href={buildListHref(basePath, searchParams, { state: null })}
                  className="inline-flex items-center gap-1 rounded-full border border-[#d6e2db] bg-white px-3 py-1 text-xs font-semibold text-[#124b3b] hover:border-[#124b3b] hover:bg-[#e9f2ec]"
                >
                  Show all states
                </Link>
              ) : null}
            </div>

            <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6">
              {stateCards.map((card) => {
                const isSelected = activeStateKey === card.key;
                const filterHref = buildListHref(basePath, searchParams, {
                  state: isSelected ? null : card.label,
                });

                return (
                  <div
                    key={card.slug}
                    className={cn(
                      'flex flex-col justify-between rounded-xl border bg-white p-3 transition-all',
                      isSelected
                        ? 'border-[#124b3b] bg-[#e9f2ec] ring-1 ring-[#124b3b]'
                        : 'border-[#d6e2db] hover:border-[#124b3b] hover:shadow-xs'
                    )}
                  >
                    <Link
                      href={filterHref}
                      aria-pressed={isSelected}
                      className="group block min-w-0 focus-visible:outline-2 focus-visible:outline-[#124b3b]"
                    >
                      <div className="flex items-start justify-between gap-2">
                        <span className="inline-flex size-7 shrink-0 items-center justify-center rounded-lg bg-[#e9f2ec] text-[#124b3b]">
                          <MapPin className="size-3.5" aria-hidden="true" />
                        </span>
                        <span className="rounded-full bg-[#dce9bb] px-2 py-0.5 text-[11px] font-bold text-[#0e3c2f] tabular-nums">
                          {card.count > 0 ? `${card.count}` : 'Guide'}
                        </span>
                      </div>
                      <p className="mt-2 truncate text-sm font-bold text-[#183a31] group-hover:text-[#124b3b]">
                        {card.label}
                      </p>
                      <p className="text-[11px] font-medium text-[#4f655e]">
                        {card.count > 0
                          ? `${card.count} ${card.count === 1 ? 'campus' : 'campuses'}`
                          : 'State directory'}
                      </p>
                    </Link>

                    <div className="mt-2.5 border-t border-[#e9f2ec] pt-2">
                      <Link
                        href={card.path}
                        className="inline-flex w-full items-center justify-between text-[11px] font-bold text-[#124b3b] hover:text-[#0e3c2f]"
                      >
                        <span>State guide</span>
                        <ArrowRight className="size-3" aria-hidden="true" />
                      </Link>
                    </div>
                  </div>
                );
              })}
            </div>
          </section>
        )}

        <div
          className={cn(
            'grid grid-cols-1 gap-6 lg:gap-8',
            hasFilters && 'lg:grid-cols-[16rem_minmax(0,1fr)]'
          )}
        >
          {hasFilters ? (
            <FilterPanel activeCount={facets.length} label="Filter campuses">
              <div className="space-y-6 rounded-2xl border border-[#d6e2db] bg-white p-4 shadow-2xs">
                <FilterGroup
                  basePath={basePath}
                  title="Ownership"
                  param="ownership"
                  active={ownership}
                  options={ownershipTypes}
                  current={searchParams}
                />
                <FilterGroup
                  basePath={basePath}
                  title="Approvals"
                  param="approval"
                  active={approval}
                  options={approvals}
                  current={searchParams}
                />
                <FilterGroup
                  basePath={basePath}
                  title="Stream"
                  param="stream"
                  active={stream}
                  options={streams}
                  current={searchParams}
                />
                <FilterGroup
                  basePath={basePath}
                  title="State"
                  param="state"
                  active={activeStateOption?.slug}
                  options={stateOptions}
                  current={searchParams}
                />
              </div>
            </FilterPanel>
          ) : null}

          <div className="min-w-0">
            <div className="mb-4 flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[#d6e2db] bg-white px-4 py-3">
              <p className="flex items-center gap-2 text-sm font-semibold text-[#183a31]">
                <Building2 className="size-4 text-[#124b3b]" aria-hidden="true" />
                <span>
                  {cmsError
                    ? 'Directory status'
                    : `Showing ${universities.length} of ${pagination.total} ${
                        pagination.total === 1 ? 'campus' : 'campuses'
                      }`}
                </span>
              </p>
              <Link
                href="/programs"
                className="inline-flex items-center gap-1.5 text-xs font-bold text-[#124b3b] hover:text-[#0e3c2f]"
              >
                <Compass className="size-3.5" aria-hidden="true" />
                <span>Browse by programme</span>
              </Link>
            </div>

            {cmsError ? (
              <ErrorState
                headingLevel={2}
                title="Unable to load campuses"
                description="The campus directory could not be loaded right now. Please try again shortly."
              />
            ) : universities.length > 0 ? (
              <CardGrid
                items={universities}
                getKey={(university) => university.documentId}
                cols="rail"
                label="Agriculture universities and colleges"
              >
                {(university) => <UniversityCard university={university} />}
              </CardGrid>
            ) : pagination.total > 0 ? (
              <EmptyState
                title="That page is past the end of the results"
                description={`This listing only goes up to page ${pagination.pageCount}.`}
                action={
                  <ButtonLink
                    href={buildListHref(basePath, searchParams, { page: null })}
                    variant="outline"
                  >
                    Back to the first page
                  </ButtonLink>
                }
              />
            ) : query ? (
              <EmptyState
                title={`Nothing matches “${query}”`}
                description={
                  facets.length > 0
                    ? 'Try a different spelling, or clear the search to see the filtered listing again.'
                    : 'Try a shorter query, or a different university or state name.'
                }
                action={
                  <ButtonLink
                    href={buildListHref(basePath, searchParams, { q: null })}
                    variant="outline"
                  >
                    Clear search
                  </ButtonLink>
                }
              />
            ) : applied.length > 0 ? (
              <EmptyState
                title="No campuses match these filters"
                description="Removing one of the active filters usually brings results back."
                action={
                  <ButtonLink href={basePath} variant="outline">
                    Clear all filters
                  </ButtonLink>
                }
              />
            ) : (
              <EmptyState
                title="No universities published yet"
                description="This section is still being filled in. Explore published agriculture programmes while the directory updates."
                secondaryAction={
                  <ButtonLink href="/programs" variant="outline">
                    Browse programmes
                  </ButtonLink>
                }
              />
            )}

            {!cmsError && (
              <Pagination
                basePath={basePath}
                page={pagination.page}
                pageCount={pagination.pageCount}
                current={searchParams}
              />
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
