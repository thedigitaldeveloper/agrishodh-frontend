import type { Metadata } from 'next';
import Link from 'next/link';

import { ExamCard } from '@/components/exam/exam-card';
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
import { listExams } from '@/lib/cms/repositories/exam';
import { listTaxonomy } from '@/lib/cms/repositories/taxonomy';
import { cn } from '@/lib/cn';
import { buildMetadata } from '@/lib/metadata';
import { JsonLdGraph } from '@/lib/seo/json-ld';
import { breadcrumbSchema } from '@/lib/seo/schemas';

const BASE = '/exams';

/** One array for the visible trail and the JSON-LD, so the two cannot drift. */
const CRUMBS = [
  { name: 'Home', path: '/' },
  { name: 'Exams', path: BASE },
];

const MODE_OPTIONS: Array<{ label: string; value: 'Online' | 'Offline' | null }> = [
  { label: 'All Modes', value: null },
  { label: 'Online', value: 'Online' },
  { label: 'Offline', value: 'Offline' },
];

export async function generateMetadata({
  searchParams,
}: {
  searchParams: Promise<SearchParams>;
}): Promise<Metadata> {
  const params = await searchParams;
  return buildMetadata({
    title: 'Entrance Exams — Dates, Eligibility & Application',
    description:
      'Track entrance exam dates, eligibility, registration fees and application windows for India’s major agriculture and university entrance tests.',
    path: BASE,
    noindex: Boolean(one(params.q)?.trim()),
  });
}

export default async function ExamsPage({
  searchParams,
}: {
  searchParams: Promise<SearchParams>;
}) {
  const params = await searchParams;
  const page = Math.max(1, Number(one(params.page) ?? 1) || 1);
  const stream = one(params.stream);
  const rawMode = one(params.mode)?.trim().toLowerCase();
  const mode: 'Online' | 'Offline' | undefined =
    rawMode === 'online' ? 'Online' : rawMode === 'offline' ? 'Offline' : undefined;

  // Under two characters a query matches most of the catalogue, so it counts as
  // no query at all — the threshold /search set and the repository repeats.
  const typed = one(params.q)?.trim() ?? '';
  const query = typed.length >= 2 ? typed : undefined;

  const [{ exams, pagination }, catalogSnapshot, streams] = await Promise.all([
    listExams({ page, stream, mode, search: query, pageSize: 12 }),
    listExams({ pageSize: 100 }),
    listTaxonomy('streams', 20),
  ]);

  const allExams = catalogSnapshot.exams;
  const totalPublished = catalogSnapshot.pagination.total || allExams.length;
  const nationalCount = allExams.filter((item) => /\bnational\b/i.test(item.exam_level ?? '')).length;
  const stateCount = allExams.filter((item) => /\bstate\b/i.test(item.exam_level ?? '')).length;

  const streamLabel = stream
    ? (streams.find((term) => term.slug === stream)?.name ?? stream)
    : undefined;

  const applied = [
    ...(query ? [{ param: 'q', label: 'Search', display: query }] : []),
    ...(mode ? [{ param: 'mode', label: 'Mode', display: mode }] : []),
    ...(streamLabel ? [{ param: 'stream', label: 'Stream', display: streamLabel }] : []),
  ];

  const focus = `${query ? ` matching “${query}”` : ''}${mode ? ` (${mode})` : ''}${streamLabel ? ` in ${streamLabel}` : ''}`;

  const description =
    `${pagination.total} ${pagination.total === 1 ? 'exam' : 'exams'}${focus} with ` +
    'key application dates, conducting bodies, eligibility and registration fees in one place.';

  const stats = [
    { label: totalPublished === 1 ? 'Entrance Exam' : 'Entrance Exams', value: totalPublished },
    ...(nationalCount > 0 || stateCount > 0
      ? [
          ...(nationalCount > 0 ? [{ label: 'National Level', value: nationalCount }] : []),
          ...(stateCount > 0 ? [{ label: 'State Level', value: stateCount }] : []),
        ]
      : [{ label: 'Coverage', value: 'National & State' }]),
    ...(streams.length > 0 ? [{ label: 'Streams', value: streams.length }] : []),
  ];

  return (
    <div className="min-h-screen bg-[#f6faf7] pb-16">
      <JsonLdGraph items={[breadcrumbSchema(CRUMBS)]} />

      <InnerDirectoryHero
        eyebrow="Entrance Exams Directory"
        title="Entrance Exams"
        description={description}
        crumbs={CRUMBS}
        headingId="exams-heading"
        stats={stats}
        actions={
          <>
            <ButtonLink href="/programs" variant="outline" size="sm">
              Browse Programmes
            </ButtonLink>
            <ButtonLink href="/compare" variant="accent" size="sm">
              Compare Universities
            </ButtonLink>
          </>
        }
      >
        <div className="space-y-4">
          <ListSearch
            basePath={BASE}
            current={params}
            label="Search exams"
            placeholder="Search exams by acronym, name or conducting body (e.g. CUET, ICAR, UPCATET)…"
            className="mt-0"
          />

          <div className="flex flex-col gap-3 border-t border-[#D6E2DB] pt-3.5 sm:flex-row sm:flex-wrap sm:items-center sm:justify-between">
            {/* Mode filter pills */}
            <div className="flex flex-wrap items-center gap-1.5" role="group" aria-label="Filter by exam mode">
              <span className="mr-1 text-[11px] font-bold uppercase tracking-wider text-[#4F655E]">
                Mode:
              </span>
              {MODE_OPTIONS.map((option) => {
                const isActive = (option.value ?? undefined) === mode;
                return (
                  <Link
                    key={option.label}
                    href={buildListHref(BASE, params, { mode: option.value, page: null })}
                    aria-current={isActive ? 'true' : undefined}
                    className={cn(
                      'inline-flex min-h-9 items-center rounded-full px-3.5 py-1 text-xs font-semibold transition-colors',
                      isActive
                        ? 'bg-[#124B3B] text-white shadow-2xs'
                        : 'border border-[#D6E2DB] bg-[#E9F2EC] text-[#183A31] hover:bg-[#DCE9BB]'
                    )}
                  >
                    {option.label}
                  </Link>
                );
              })}
            </div>

            {/* Stream filter pills */}
            {streams.length > 0 ? (
              <div className="scrollbar-none flex items-center gap-1.5 overflow-x-auto pb-0.5" role="group" aria-label="Filter by stream">
                <span className="mr-1 shrink-0 text-[11px] font-bold uppercase tracking-wider text-[#4F655E]">
                  Stream:
                </span>
                <Link
                  href={buildListHref(BASE, params, { stream: null, page: null })}
                  aria-current={!stream ? 'true' : undefined}
                  className={cn(
                    'inline-flex min-h-9 shrink-0 items-center rounded-full px-3.5 py-1 text-xs font-semibold transition-colors',
                    !stream
                      ? 'bg-[#124B3B] text-white shadow-2xs'
                      : 'border border-[#D6E2DB] bg-white text-[#183A31] hover:bg-[#E9F2EC]'
                  )}
                >
                  All Streams
                </Link>
                {streams.map((item) => {
                  const isActive = stream === item.slug;
                  return (
                    <Link
                      key={item.slug}
                      href={buildListHref(BASE, params, { stream: item.slug, page: null })}
                      aria-current={isActive ? 'true' : undefined}
                      className={cn(
                        'inline-flex min-h-9 shrink-0 items-center rounded-full px-3.5 py-1 text-xs font-semibold transition-colors',
                        isActive
                          ? 'bg-[#124B3B] text-white shadow-2xs'
                          : 'border border-[#D6E2DB] bg-white text-[#183A31] hover:bg-[#E9F2EC]'
                      )}
                    >
                      {item.name}
                    </Link>
                  );
                })}
              </div>
            ) : null}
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

        {exams.length > 0 ? (
          <CardGrid items={exams} getKey={(exam) => exam.documentId} cols="wide" label="Exams">
            {(exam) => <ExamCard exam={exam} />}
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
            description="Try a shorter term, or the exam’s short acronym — most tests are listed by their acronym."
            action={
              <ButtonLink href={buildListHref(BASE, params, { q: null })} variant="outline">
                Clear the search
              </ButtonLink>
            }
          />
        ) : applied.length > 0 ? (
          <EmptyState
            title="No exams match these filters"
            description="Removing the mode or stream filter usually brings results back."
            action={
              <ButtonLink href={BASE} variant="outline">
                Clear filters
              </ButtonLink>
            }
          />
        ) : (
          <EmptyState
            title="No exams published yet"
            description="This section is still being filled in. Programme pages list the entrance tests each one accepts."
            secondaryAction={
              <ButtonLink href="/programs" variant="outline">
                Browse programmes
              </ButtonLink>
            }
          />
        )}

        <Pagination basePath={BASE} page={pagination.page} pageCount={pagination.pageCount} current={params} />
      </div>
    </div>
  );
}
