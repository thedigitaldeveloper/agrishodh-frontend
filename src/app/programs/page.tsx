import type { Metadata } from 'next';
import Link from 'next/link';
import { ArrowRight } from 'lucide-react';

import { ProgramCard } from '@/components/program/program-card';
import { OfferingCard } from '@/components/rs/offering-card';
import { ActiveFilters } from '@/components/ui/active-filters';
import { ButtonLink } from '@/components/ui/button';
import { CardGrid } from '@/components/ui/card-grid';
import { EmptyState } from '@/components/ui/empty-state';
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
import { getProgramBySlug, listPrograms } from '@/lib/cms/repositories/program';
import { listRsOfferings } from '@/lib/cms/repositories/rs-catalogue';
import { listTaxonomy } from '@/lib/cms/repositories/taxonomy';
import { cn } from '@/lib/cn';
import { buildMetadata } from '@/lib/metadata';
import { JsonLdGraph } from '@/lib/seo/json-ld';
import { breadcrumbSchema } from '@/lib/seo/schemas';

const BASE = '/programs';

/** One array for the visible trail and the JSON-LD, so the two cannot drift. */
const CRUMBS = [
  { name: 'Home', path: '/' },
  { name: 'Programs', path: BASE },
];

export const metadata: Metadata = buildMetadata({
  title: 'Programs & Courses — Compare Fees, Duration & Eligibility',
  description:
    'Browse published degree, diploma and certificate programs across India. Compare fees, duration, mode and eligibility side by side.',
  path: BASE,
});

export default async function ProgramsPage({
  searchParams,
}: {
  searchParams: Promise<SearchParams>;
}) {
  const params = await searchParams;

  const requestedPage = Number(one(params.page) ?? 1);
  const page = Number.isSafeInteger(requestedPage) && requestedPage > 0 ? requestedPage : 1;
  const stream = one(params.stream);
  const course = one(params.course);
  const program = one(params.program);
  const mode = one(params.mode);
  const level = one(params.level);

  // Under two characters a query matches most of the catalogue, so it counts as
  // no query at all — the line /search and the repositories already draw.
  const typed = one(params.q)?.trim() ?? '';
  const query = typed.length >= 2 ? typed : undefined;

  const isOfferingView = Boolean(program);

  const [offeringResult, programResult, selectedProgram, streams, courses, modes, levels] = await Promise.all([
    isOfferingView
      ? listRsOfferings({ page, stream, course, program, mode, level, search: query, pageSize: 12 })
      : Promise.resolve(null),
    !isOfferingView
      ? listPrograms({ page, stream, course, mode, level, search: query, pageSize: 12 })
      : Promise.resolve(null),
    program ? getProgramBySlug(program) : Promise.resolve(null),
    listTaxonomy('streams', 100),
    listTaxonomy('courses', 100),
    listTaxonomy('course-modes', 100),
    listTaxonomy('levels', 100),
  ]);

  const offerings = offeringResult?.offerings ?? [];
  const programs = programResult?.programs ?? [];
  const pagination = (isOfferingView ? offeringResult?.pagination : programResult?.pagination) ?? {
    page: 1,
    pageSize: 12,
    pageCount: 1,
    total: 0,
  };

  const courseLabel = courses.find((term) => term.slug === course)?.name ?? course;
  const programLabel = program
    ? (selectedProgram?.full_name ||
        selectedProgram?.name ||
        offerings.find((offering) => offering.programSlug === program)?.fullName ||
        offerings.find((offering) => offering.programSlug === program)?.program ||
        program)
    : undefined;
  const paramsWithoutProgram: SearchParams = program ? { ...params, program: undefined } : params;

  const applied = [
    ...(query ? [{ param: 'q', label: 'Search', display: query }] : []),
    ...(program ? [{ param: 'program', label: 'Programme', display: programLabel ?? program }] : []),
    ...(stream
      ? [
          {
            param: 'stream',
            label: 'Stream',
            display: streams.find((term) => term.slug === stream)?.name ?? stream,
          },
        ]
      : []),
    ...(course
      ? [
          {
            param: 'course',
            label: 'Course',
            display: courseLabel ?? course,
          },
        ]
      : []),
    ...(mode
      ? [
          {
            param: 'mode',
            label: 'Mode',
            display: modes.find((term) => term.slug === mode)?.name ?? mode,
          },
        ]
      : []),
    ...(level
      ? [
          {
            param: 'level',
            label: 'Level',
            display: levels.find((term) => term.slug === level)?.name ?? level,
          },
        ]
      : []),
  ];

  const facets = applied.filter((chip) => chip.param !== 'q');

  const hasFilters =
    streams.length > 0 || courses.length > 0 || modes.length > 0 || levels.length > 0;

  const focus =
    facets.length === 1 && facets[0].param !== 'mode' ? ` in ${facets[0].display}` : '';

  const noun: [string, string] = isOfferingView
    ? ['university programme', 'university programmes']
    : ['programme', 'programmes'];

  const description =
    `${pagination.total} ${pagination.total === 1 ? noun[0] : noun[1]}` +
    `${focus}${query ? ` matching “${query}”` : ''}, ` +
    'with fees, duration, study mode and eligibility.';

  const hasItems = isOfferingView ? offerings.length > 0 : programs.length > 0;
  const heroTitle =
    isOfferingView && programLabel
      ? `${programLabel} options`
      : courseLabel
        ? `${courseLabel} programmes`
        : 'Programmes & Courses';

  const heroStats = [
    {
      value: pagination.total,
      label: isOfferingView
        ? pagination.total === 1
          ? 'Campus Option'
          : 'Campus Options'
        : pagination.total === 1
          ? 'Agriculture Programme'
          : 'Agriculture Programmes',
    },
    { value: 'ICAR', label: '& SAU Aligned' },
    ...(levels.length > 0
      ? [
          {
            value: levels.length,
            label: levels.length === 1 ? 'Study Level' : 'Study Levels',
          },
        ]
      : []),
  ];

  return (
    <div className="rs-programme-listing">
      <JsonLdGraph items={[breadcrumbSchema(CRUMBS)]} />

      <InnerDirectoryHero
        headingId="programs-heading"
        crumbs={CRUMBS}
        eyebrow="Academic Catalog"
        title={heroTitle}
        description={description}
        stats={heroStats}
        actions={
          <ButtonLink href="/compare" variant="primary" size="md">
            Compare Campuses
            <ArrowRight className="size-4" aria-hidden="true" />
          </ButtonLink>
        }
      >
        <ListSearch
          basePath={BASE}
          current={params}
          placeholder="Search programs by name"
          label="Search programs"
          className="mt-0"
        />

        {levels.length > 0 ? (
          <div
            className="mt-3.5 flex flex-wrap items-center gap-2 border-t border-[#E6EFEA] pt-3.5"
            role="group"
            aria-label="Filter by study level"
          >
            <span className="mr-1 text-xs font-semibold tracking-wide text-[#4F655E] uppercase">
              Level
            </span>
            <Link
              href={buildListHref(BASE, params, { level: null })}
              aria-current={!level ? 'page' : undefined}
              className={cn(
                'inline-flex min-h-9 items-center rounded-full border px-3.5 py-1.5 text-xs font-semibold transition-colors',
                !level
                  ? 'border-[#124B3B] bg-[#124B3B] text-white'
                  : 'border-[#D6E2DB] bg-[#F6FAF7] text-[#183A31] hover:border-[#124B3B] hover:bg-[#E9F2EC]'
              )}
            >
              All Levels
            </Link>
            {levels.map((term) => {
              const active = level === term.slug;
              return (
                <Link
                  key={term.documentId}
                  href={buildListHref(BASE, params, { level: term.slug })}
                  aria-current={active ? 'page' : undefined}
                  className={cn(
                    'inline-flex min-h-9 items-center rounded-full border px-3.5 py-1.5 text-xs font-semibold transition-colors',
                    active
                      ? 'border-[#124B3B] bg-[#124B3B] text-white'
                      : 'border-[#D6E2DB] bg-white text-[#183A31] hover:border-[#124B3B] hover:bg-[#E9F2EC]'
                  )}
                >
                  {term.name}
                </Link>
              );
            })}
          </div>
        ) : null}
      </InnerDirectoryHero>

      <div className="container-page py-8 lg:py-10">
        <div className={cn('grid grid-cols-1 gap-6 lg:gap-7', hasFilters && 'lg:grid-cols-[16rem_minmax(0,1fr)]')}>
          {hasFilters ? (
            <FilterPanel
              activeCount={facets.length}
              className="rounded-2xl border border-[#D6E2DB] bg-white p-5 lg:p-5"
            >
              <FilterGroup basePath={BASE} title="Level" param="level" active={level} options={levels} current={params} />
              <FilterGroup basePath={BASE} title="Stream" param="stream" active={stream} options={streams} current={paramsWithoutProgram} />
              <FilterGroup basePath={BASE} title="Course" param="course" active={course} options={courses} current={paramsWithoutProgram} />
              <FilterGroup basePath={BASE} title="Mode" param="mode" active={mode} options={modes} current={params} />
            </FilterPanel>
          ) : null}

          <div className="min-w-0">
            <ActiveFilters basePath={BASE} current={params} applied={applied} className="mt-0 mb-5" />

            {hasItems ? (
              isOfferingView ? (
                <CardGrid
                  items={offerings}
                  getKey={(offering) => offering.id}
                  cols="rail"
                  label="University programmes"
                >
                  {(offering) => <OfferingCard offering={offering} />}
                </CardGrid>
              ) : (
                <CardGrid
                  items={programs}
                  getKey={(item) => item.documentId || item.slug}
                  cols="rail"
                  label="Programmes"
                >
                  {(item) => <ProgramCard program={item} />}
                </CardGrid>
              )
            ) : pagination.total > 0 ? (
              <EmptyState
                title="That page is past the end of the results"
                description={`This listing only goes up to page ${pagination.pageCount}.`}
                action={
                  <ButtonLink
                    href={buildListHref(BASE, params, { page: null })}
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
                    : 'Try a shorter query, or a different spelling.'
                }
                action={
                  <ButtonLink
                    href={buildListHref(BASE, params, { q: null })}
                    variant="outline"
                  >
                    Clear the search
                  </ButtonLink>
                }
              />
            ) : applied.length > 0 ? (
              <EmptyState
                title="No programs match these filters"
                description="Removing one of them usually brings results back."
                action={
                  <ButtonLink href={BASE} variant="outline">
                    Clear filters
                  </ButtonLink>
                }
              />
            ) : (
              <EmptyState
                title="No programs published yet"
                description="This section is still being filled in. The universities listing already names what each one offers."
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
      </div>
    </div>
  );
}
