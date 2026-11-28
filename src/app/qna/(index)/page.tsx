import type { Metadata } from 'next';
import Link from 'next/link';
import { ArrowRight, CheckCircle2, Eye, MessageSquare, UserCheck } from 'lucide-react';

import { formatDate } from '@/components/exam/exam-card';
import { AskQuestionForm } from '@/components/qna/question-form';
import { ActiveFilters } from '@/components/ui/active-filters';
import { ButtonLink } from '@/components/ui/button';
import { EmptyState } from '@/components/ui/empty-state';
import { InnerDirectoryHero } from '@/components/ui/inner-directory-hero';
import { ListSearch } from '@/components/ui/list-search';
import {
  Pagination,
  buildListHref,
  one,
  type SearchParams,
} from '@/components/ui/pagination';
import { listQuestions } from '@/lib/cms/repositories/qna';
import { listTaxonomy } from '@/lib/cms/repositories/taxonomy';
import { cn } from '@/lib/cn';
import { SITE_NAME } from '@/lib/env';
import { buildMetadata } from '@/lib/metadata';
import { JsonLdGraph } from '@/lib/seo/json-ld';
import { breadcrumbSchema } from '@/lib/seo/schemas';

const BASE = '/qna';

const CRUMBS = [
  { name: 'Home', path: '/' },
  { name: 'Q&A Forum', path: BASE },
];

export const metadata: Metadata = buildMetadata({
  title: 'Education Q&A — Programmes, Universities & Admissions',
  description: `Explore published questions and answers about agricultural programmes, universities, entrance exams, fees and admissions. Share a question with the ${SITE_NAME} community.`,
  path: BASE,
});

export default async function QnaPage({
  searchParams,
}: {
  searchParams: Promise<SearchParams>;
}) {
  const params = await searchParams;
  const page = Math.max(1, Number(one(params.page) ?? 1) || 1);
  const stream = one(params.stream);

  const typed = one(params.q)?.trim() ?? '';
  const query = typed.length >= 2 ? typed : undefined;

  const [{ questions, pagination }, totalSnapshot, streams] = await Promise.all([
    listQuestions({ page, stream, search: query, pageSize: 12 }),
    listQuestions({ pageSize: 1 }),
    listTaxonomy('streams', 20),
  ]);

  const activeStream = stream
    ? (streams.find((item) => item.slug === stream)?.name ?? stream)
    : null;

  const totalLiveQuestions = totalSnapshot.pagination.total || pagination.total;

  const applied = [
    ...(query ? [{ param: 'q', label: 'Search', display: query }] : []),
    ...(activeStream ? [{ param: 'stream', label: 'Stream', display: activeStream }] : []),
  ];

  const stats = [
    { label: totalLiveQuestions === 1 ? 'Published Question' : 'Published Questions', value: totalLiveQuestions },
    ...(streams.length > 0 ? [{ label: 'Subject Streams', value: streams.length }] : []),
  ];

  return (
    <div className="min-h-screen bg-[#f6faf7] pb-20">
      <JsonLdGraph items={[breadcrumbSchema(CRUMBS)]} />

      <InnerDirectoryHero
        eyebrow="Peer & Advisor Q&A"
        title="Questions & Answers"
        description="Explore peer and advisor answers on agricultural programmes, ICAR accreditation, entrance exams, fees and university admissions."
        crumbs={CRUMBS}
        headingId="qna-heading"
        stats={stats}
        actions={
          <ButtonLink href="#ask-advisor" variant="accent" size="md">
            <MessageSquare className="size-4" aria-hidden="true" />
            <span>Ask an Advisor</span>
          </ButtonLink>
        }
      >
        <div className="space-y-4">
          <ListSearch
            basePath={BASE}
            current={params}
            label="Search Community Q&A"
            placeholder="Search queries by keywords (e.g. 'ICAR', 'B.Sc Agriculture', 'CUET', 'RAWE', 'IBPS AFO')…"
            className="mt-0"
          />

          {streams.length > 0 ? (
            <div
              className="scrollbar-none flex items-center gap-1.5 overflow-x-auto border-t border-[#D6E2DB] pt-3.5 pb-0.5"
              role="group"
              aria-label="Filter questions by stream"
            >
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
                    : 'border border-[#D6E2DB] bg-[#E9F2EC] text-[#183A31] hover:bg-[#DCE9BB]'
                )}
              >
                All Subjects
              </Link>
              {streams.map((s) => {
                const isActive = stream === s.slug;
                return (
                  <Link
                    key={s.slug}
                    href={buildListHref(BASE, params, { stream: s.slug, page: null })}
                    aria-current={isActive ? 'true' : undefined}
                    className={cn(
                      'inline-flex min-h-9 shrink-0 items-center rounded-full px-3.5 py-1 text-xs font-semibold transition-colors',
                      isActive
                        ? 'bg-[#124B3B] text-white shadow-2xs'
                        : 'border border-[#D6E2DB] bg-white text-[#183A31] hover:bg-[#E9F2EC]'
                    )}
                  >
                    {s.name}
                  </Link>
                );
              })}
            </div>
          ) : null}

          <ActiveFilters basePath={BASE} current={params} applied={applied} className="mt-1" />
        </div>
      </InnerDirectoryHero>

      <div className="container-page pt-8 sm:pt-10">
        {typed.length === 1 ? (
          <p role="status" className="mb-6 text-sm text-[#4F655E]">
            Type at least two characters to search.
          </p>
        ) : null}

        <div className="grid gap-8 lg:grid-cols-12">
          {/* Main Feed (8 Columns) */}
          <div className="space-y-4 lg:col-span-8">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="font-sans text-lg font-bold text-[#183A31]">
                {query
                  ? `Search results for “${query}”`
                  : activeStream
                    ? `${activeStream} Discussions`
                    : 'Latest Questions'}
              </h2>
              <span className="text-xs font-semibold text-[#4F655E]">
                Showing {questions.length} of {pagination.total}{' '}
                {pagination.total === 1 ? 'question' : 'questions'}
              </span>
            </div>

            {questions.length === 0 ? (
              <div className="rounded-2xl border border-[#D6E2DB] bg-white p-8 text-center shadow-xs">
                <EmptyState
                  title={query ? `No discussions found for “${query}”` : 'No questions in this stream yet'}
                  description="Try a different search or submit your question using the sidebar form."
                  action={
                    <ButtonLink href={buildListHref(BASE, params, { q: null, stream: null })} variant="outline">
                      Reset Filters
                    </ButtonLink>
                  }
                  secondaryAction={<ButtonLink href="#ask-advisor">Ask This Question</ButtonLink>}
                />
              </div>
            ) : (
              <div className="space-y-3.5">
                {questions.map((question) => {
                  const acceptedAns = question.answers?.find((a) => a.is_accepted);
                  const topAns = acceptedAns || question.answers?.[0];
                  const answersCount = question.answers?.length ?? 0;
                  const isExpertAnswered = Boolean(
                    question.answers?.some((a) => a.is_expert)
                  );
                  const previewText = topAns?.body?.trim() || question.body?.trim() || null;

                  return (
                    <article
                      key={question.documentId}
                      className="group relative rounded-2xl border border-[#D6E2DB] bg-white p-4 sm:p-5 shadow-2xs transition-all duration-200 hover:border-[#124B3B] hover:shadow-card-hover"
                    >
                      {/* Top Row: Compact Stream/Course Tags + Answer Count / Expert Badge */}
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div className="flex flex-wrap items-center gap-1.5">
                          {question.streams.length > 0 ? (
                            <span className="inline-flex items-center rounded-md border border-[#D6E2DB] bg-[#E9F2EC] px-2.5 py-0.5 text-[11px] font-bold text-[#124B3B]">
                              {question.streams[0].name}
                            </span>
                          ) : (
                            <span className="inline-flex items-center rounded-md border border-[#D6E2DB] bg-[#f6faf7] px-2.5 py-0.5 text-[11px] font-semibold text-[#4F655E]">
                              General Admissions
                            </span>
                          )}

                          {question.courses.slice(0, 2).map((course) => (
                            <span
                              key={course.documentId}
                              className="inline-flex items-center rounded-md border border-[#D6E2DB]/80 bg-[#f6faf7] px-2 py-0.5 text-[11px] font-medium text-[#4F655E]"
                            >
                              {course.name}
                            </span>
                          ))}
                        </div>

                        <div className="flex flex-wrap items-center gap-1.5">
                          {isExpertAnswered ? (
                            <span className="inline-flex items-center gap-1 rounded-full bg-[#DCE9BB] px-2.5 py-0.5 text-[11px] font-bold text-[#183A31]">
                              <UserCheck className="size-3 text-[#124B3B]" aria-hidden="true" />
                              <span>Expert Answered</span>
                            </span>
                          ) : acceptedAns ? (
                            <span className="inline-flex items-center gap-1 rounded-full bg-[#DCE9BB] px-2.5 py-0.5 text-[11px] font-bold text-[#183A31]">
                              <CheckCircle2 className="size-3 text-[#124B3B]" aria-hidden="true" />
                              <span>Accepted</span>
                            </span>
                          ) : null}

                          <span className="inline-flex items-center rounded-full border border-[#D6E2DB] bg-[#E9F2EC] px-2.5 py-0.5 text-[11px] font-bold text-[#124B3B] tabular-nums">
                            {answersCount} {answersCount === 1 ? 'Answer' : 'Answers'}
                          </span>
                        </div>
                      </div>

                      {/* Question Title */}
                      <h3 className="mt-2.5 line-clamp-2 font-sans text-base font-bold leading-snug text-[#183A31] transition-colors group-hover:text-[#124B3B]">
                        <Link href={`/qna/${question.slug}`} className="before:absolute before:inset-0">
                          {question.title}
                        </Link>
                      </h3>

                      {/* Slim Left-Bordered Preview of Accepted / Top Answer (or Brief Question Context) */}
                      {topAns ? (
                        <div className="mt-2.5 rounded-r-lg border-l-2 border-[#124B3B] bg-[#E9F2EC]/55 py-2 pr-3 pl-3">
                          <p className="line-clamp-2 text-xs leading-relaxed text-[#183A31]">
                            <span className="mr-1.5 font-bold text-[#124B3B]">
                              {topAns.is_expert ? 'Advisor:' : topAns.is_accepted ? 'Accepted:' : 'Top Answer:'}
                            </span>
                            {topAns.body}
                          </p>
                        </div>
                      ) : previewText ? (
                        <p className="mt-2 line-clamp-2 text-xs leading-relaxed text-[#4F655E]">
                          {previewText}
                        </p>
                      ) : null}

                      {/* Clean Metadata Footer */}
                      <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-[#D6E2DB]/70 pt-2.5 text-xs">
                        <div className="flex flex-wrap items-center gap-2 text-[#4F655E]">
                          <span className="inline-flex items-center gap-1.5 font-semibold text-[#183A31]">
                            <span className="flex size-5 items-center justify-center rounded-full bg-[#E9F2EC] text-[10px] font-bold text-[#124B3B]">
                              {(question.author_name || 'S')[0].toUpperCase()}
                            </span>
                            <span>{question.author_name || 'Student'}</span>
                          </span>
                          <span aria-hidden="true">·</span>
                          <span className="inline-flex items-center gap-1 text-[11px]">
                            <Eye className="size-3 text-[#4F655E]" aria-hidden="true" />
                            <span>{question.views}</span>
                          </span>
                          {formatDate(question.createdAt) ? (
                            <>
                              <span aria-hidden="true">·</span>
                              <span className="text-[11px]">{formatDate(question.createdAt)}</span>
                            </>
                          ) : null}
                        </div>

                        <span className="inline-flex items-center gap-1 font-bold text-[#124B3B] transition-colors group-hover:text-[#0E3C2F]">
                          <span>{answersCount > 0 ? 'Read Thread' : 'Answer'}</span>
                          <ArrowRight className="size-3.5 transition-transform duration-150 group-hover:translate-x-0.5" aria-hidden="true" />
                        </span>
                      </div>
                    </article>
                  );
                })}
              </div>
            )}

            <Pagination
              basePath={BASE}
              page={pagination.page}
              pageCount={pagination.pageCount}
              current={params}
            />
          </div>

          {/* Sticky Sidebar (4 Columns) */}
          <aside className="space-y-5 lg:col-span-4 lg:sticky lg:top-24 lg:self-start">
            <div
              id="ask-advisor"
              className="scroll-mt-24 rounded-2xl border border-[#D6E2DB] bg-white p-5 shadow-sm"
            >
              <div className="mb-3 flex items-center gap-2.5 border-b border-[#D6E2DB]/80 pb-3">
                <div className="flex size-9 shrink-0 items-center justify-center rounded-xl bg-[#E9F2EC] text-[#124B3B]">
                  <MessageSquare className="size-4.5" aria-hidden="true" />
                </div>
                <div className="min-w-0">
                  <h2 className="font-sans text-base font-bold text-[#183A31]">
                    Ask an Advisor
                  </h2>
                  <p className="text-xs text-[#4F655E]">Share your programme or admission question</p>
                </div>
              </div>

              <AskQuestionForm streams={streams} />
            </div>

            <div className="rounded-2xl border border-[#D6E2DB] bg-white p-5 shadow-xs">
              <h3 className="font-sans text-base font-bold text-[#183A31]">Need Admission Guidance?</h3>
              <p className="mt-1.5 text-xs leading-relaxed text-[#4F655E]">
                Compare agriculture universities side by side or request personalised counselling for your next step.
              </p>
              <div className="mt-4 flex flex-wrap gap-2.5">
                <ButtonLink href="/compare" variant="outline" size="sm">
                  Compare Universities
                </ButtonLink>
                <ButtonLink href="/common-application-form" variant="accent" size="sm">
                  Request Counselling
                </ButtonLink>
              </div>
            </div>
          </aside>
        </div>
      </div>
    </div>
  );
}
