import Link from 'next/link';
import {
  ArrowRight,
  Building2,
  CheckCircle2,
  Clock,
  Eye,
  HelpCircle,
  MessageSquare,
  Sparkles,
  UserCheck,
} from 'lucide-react';

import { formatDate } from '@/components/exam/exam-card';
import { AnswerForm } from '@/components/qna/question-form';
import { Breadcrumbs } from '@/components/ui/breadcrumbs';
import { ButtonLink } from '@/components/ui/button';
import { EmptyState } from '@/components/ui/empty-state';
import { CHIP, CHIP_LINK } from '@/components/ui/fact-card';
import { cmsNotFound } from '@/lib/cms/health';
import { getQuestionBySlug, getQuestionSlugs, listQuestions } from '@/lib/cms/repositories/qna';
import { listTaxonomy } from '@/lib/cms/repositories/taxonomy';
import { cn } from '@/lib/cn';
import { SITE_NAME } from '@/lib/env';
import { buildMetadata } from '@/lib/metadata';
import { JsonLdGraph } from '@/lib/seo/json-ld';
import { breadcrumbSchema, questionSchema } from '@/lib/seo/schemas';

export async function generateStaticParams() {
  const slugs = await getQuestionSlugs(50);
  return slugs.map((slug) => ({ slug }));
}

export async function generateMetadata({ params }: PageProps<'/qna/[slug]'>) {
  const { slug } = await params;
  const question = await getQuestionBySlug(slug);
  const path = `/qna/${slug}`;
  if (!question) return buildMetadata({ title: 'Question Not Found', path });

  return buildMetadata({
    title: `${question.title} — Education Q&A`,
    description: question.body ?? `Published answers and guidance regarding: ${question.title}`,
    path,
  });
}

export default async function QuestionPage({ params }: PageProps<'/qna/[slug]'>) {
  const { slug } = await params;

  const [question, streams] = await Promise.all([
    getQuestionBySlug(slug),
    listTaxonomy('streams', 20),
  ]);

  if (!question) cmsNotFound();

  const { questions: rawRelated } = await listQuestions({
    pageSize: 5,
    stream: question.streams[0]?.slug,
  });
  const relatedQuestions = rawRelated.filter((q) => q.slug !== question.slug).slice(0, 4);

  // The accepted answer leads; the rest follow in the order they were written.
  const answers = [...question.answers].sort((a, b) => {
    if (a.is_accepted !== b.is_accepted) return a.is_accepted ? -1 : 1;
    return a.createdAt.localeCompare(b.createdAt);
  });

  const acceptedAnswer = answers.find((a) => a.is_accepted) ?? null;
  const otherAnswers = answers.filter((a) => a.documentId !== acceptedAnswer?.documentId);

  const trail = [
    { name: 'Home', path: '/' },
    { name: 'Q&A Forum', path: '/qna' },
    { name: question.title, path: `/qna/${question.slug}` },
  ];

  return (
    <div className="bg-ink-50/50 pt-6 pb-20">
      <JsonLdGraph items={[questionSchema(question), breadcrumbSchema(trail)]} />

      <div className="container-page">
        <Breadcrumbs items={trail} tone="page" className="mb-6" />

        <div className="grid gap-8 lg:grid-cols-12">
          {/* Main Question & Answer Content (8 Columns) */}
          <div className="space-y-6 lg:col-span-8">
            {/* 1. QUESTION ARTICLE CARD */}
            <article className="rounded-3xl border border-ink-200 bg-white p-6 shadow-card sm:p-8">
              {/* Category & Status Bar */}
              <div className="flex flex-wrap items-center justify-between gap-3 border-b border-ink-100 pb-4">
                <div className="flex flex-wrap items-center gap-2">
                  {question.streams.length > 0 ? (
                    question.streams.map((stream) => (
                      <Link
                        key={stream.documentId}
                        href={`/qna?stream=${stream.slug}`}
                        className="inline-flex items-center rounded-md border border-brand-200 bg-brand-50 px-2.5 py-1 text-2xs font-bold text-brand-800 transition-colors hover:bg-brand-100"
                      >
                        {stream.name}
                      </Link>
                    ))
                  ) : (
                    <span className="inline-flex items-center rounded-md bg-ink-100 px-2.5 py-1 text-2xs font-bold text-ink-700">
                      Agriculture &amp; Allied Admissions
                    </span>
                  )}

                  {acceptedAnswer ? (
                    <span className="inline-flex items-center gap-1 rounded-md border border-brand-200 bg-brand-50 px-2.5 py-1 text-2xs font-bold text-brand-800">
                      <CheckCircle2 className="size-3.5 text-brand-700" />
                      Advisor Verified
                    </span>
                  ) : null}
                </div>

                <div className="flex items-center gap-3 text-xs text-ink-500">
                  <span className="flex items-center gap-1">
                    <Eye className="size-3.5" />
                    {question.views} views
                  </span>
                  <span>·</span>
                  <span className="flex items-center gap-1">
                    <Clock className="size-3.5" />
                    {formatDate(question.createdAt)}
                  </span>
                </div>
              </div>

              {/* Title */}
              <h1 className="mt-5 font-display text-2xl leading-snug font-extrabold text-ink-950 sm:text-3xl">
                {question.title}
              </h1>

              {/* Author Strip */}
              <div className="mt-4 flex items-center gap-3">
                <div className="flex size-8 items-center justify-center rounded-full bg-brand-700 text-xs font-bold text-white shadow-inner">
                  {(question.author_name || 'S')[0].toUpperCase()}
                </div>
                <div>
                  <p className="text-xs font-bold text-ink-900">
                    Asked by {question.author_name || 'Anonymous Student'}
                  </p>
                  <p className="text-2xs text-ink-500">Community Question</p>
                </div>
              </div>

              {/* Question Body */}
              {question.body ? (
                <div className="mt-6 rounded-2xl border border-ink-200/70 bg-ink-50/80 p-4 text-sm leading-relaxed whitespace-pre-line text-ink-800 sm:p-5 sm:text-base">
                  {question.body}
                </div>
              ) : null}
            </article>

            {/* 2. VERIFIED ADVISOR ANSWER */}
            {acceptedAnswer ? (
              <section
                id={`answer-${acceptedAnswer.documentId}`}
                className="relative overflow-hidden rounded-3xl border-2 border-brand-600/80 bg-white p-6 shadow-lg sm:p-8"
              >
                <div className="absolute top-0 right-0 flex items-center gap-1.5 rounded-bl-2xl bg-brand-800 px-4 py-1.5 text-2xs font-extrabold uppercase tracking-wider text-white shadow-sm">
                  <Sparkles className="size-3 text-brand-200" />
                  <span>Accepted Expert Guidance</span>
                </div>

                {/* Advisor Header */}
                <div className="mb-6 flex items-start gap-3.5 pt-4 sm:pt-2">
                  <div className="flex size-11 shrink-0 items-center justify-center rounded-2xl bg-brand-100 text-brand-800 shadow-inner">
                    <UserCheck className="size-6" />
                  </div>
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <h3 className="font-display text-base font-bold text-ink-950">
                        {acceptedAnswer.author_name || `${SITE_NAME} Academic Advisory Panel`}
                      </h3>
                      {acceptedAnswer.is_expert ? (
                        <span className="rounded border border-brand-300 bg-brand-100 px-1.5 py-0.5 text-2xs font-bold text-brand-800">
                          Senior Counsellor
                        </span>
                      ) : null}
                    </div>
                    <p className="mt-0.5 text-2xs text-ink-500">
                      Reviewed against published institutional &amp; statutory notices · {formatDate(acceptedAnswer.createdAt)}
                    </p>
                  </div>
                </div>

                {/* Answer Content */}
                <div className="prose prose-sm max-w-none space-y-4 text-sm leading-relaxed whitespace-pre-line text-ink-800 sm:text-base">
                  {acceptedAnswer.body}
                </div>
              </section>
            ) : null}

            {answers.length === 0 ? (
              <EmptyState
                title="No answers published yet"
                description="Be the first to share a helpful response below."
              />
            ) : null}

            {/* 3. ADDITIONAL COMMUNITY ANSWERS (IF ANY) */}
            {otherAnswers.length > 0 ? (
              <section className="space-y-4">
                <h3 className="font-display text-base font-bold text-ink-900">
                  {acceptedAnswer
                    ? `Other Community Responses (${otherAnswers.length})`
                    : `Community Responses (${otherAnswers.length})`}
                </h3>

                {otherAnswers.map((ans) => (
                  <article
                    key={ans.documentId}
                    id={`answer-${ans.documentId}`}
                    className="rounded-2xl border border-ink-200 bg-white p-5 shadow-card sm:p-6"
                  >
                    <div className="mb-3 flex items-center justify-between gap-2 border-b border-ink-100 pb-3 text-xs">
                      <div className="flex items-center gap-2">
                        <span className="font-bold text-ink-900">
                          {ans.author_name || 'Community Contributor'}
                        </span>
                        {ans.is_expert ? (
                          <span className="rounded border border-brand-200 bg-brand-50 px-1.5 py-0.5 text-2xs font-bold text-brand-800">
                            Advisor
                          </span>
                        ) : null}
                      </div>
                      <span className="text-2xs text-ink-500">{formatDate(ans.createdAt)}</span>
                    </div>
                    <p className="text-xs leading-relaxed whitespace-pre-line text-ink-700 sm:text-sm">
                      {ans.body}
                    </p>
                  </article>
                ))}
              </section>
            ) : null}

            {/* 4. SUBMIT YOUR ANSWER */}
            <section className="rounded-3xl border border-ink-200 bg-white p-6 shadow-card sm:p-8">
              <div className="mb-2 flex items-center gap-2.5">
                <div className="flex size-9 items-center justify-center rounded-xl bg-brand-100 text-brand-800">
                  <MessageSquare className="size-5" />
                </div>
                <div>
                  <h3 className="font-display text-base font-bold text-ink-900">
                    Contribute an Answer or Student Experience
                  </h3>
                  <p className="text-2xs text-ink-500">
                    Help fellow students make informed higher education decisions
                  </p>
                </div>
              </div>

              <div className="mt-5">
                <AnswerForm questionSlug={question.slug} />
              </div>
            </section>
          </div>

          {/* Sidebar (4 Columns) */}
          <div className="space-y-6 lg:col-span-4">
            {/* 1-on-1 Guidance Box */}
            <div className="surface-inverse rounded-3xl border border-brand-200 bg-gradient-to-br from-brand-900 to-brand-950 p-6 text-white shadow-xl">
              <div className="mb-3 inline-flex items-center gap-1.5 rounded-full bg-white/10 px-3 py-1 text-2xs font-bold text-brand-100 backdrop-blur-md">
                <Sparkles className="size-3 text-brand-300" />
                <span>Free Academic Support</span>
              </div>

              <h3 className="font-display text-lg font-bold">
                Still have questions about this degree?
              </h3>
              <p className="mt-2 text-xs leading-relaxed text-white/80">
                Connect with our senior admission counsellors for personalized guidance on university selection, fees, and career paths.
              </p>

              <div className="mt-5 space-y-2.5">
                <ButtonLink
                  href="/common-application-form"
                  variant="accent"
                  size="md"
                  className="w-full justify-center rounded-xl font-bold shadow-md"
                >
                  <span>Request Free Counselling Call</span>
                  <ArrowRight className="size-3.5" />
                </ButtonLink>

                <ButtonLink
                  href="/compare"
                  variant="inverse"
                  size="md"
                  className="w-full justify-center rounded-xl border border-white/20 bg-white/10 text-xs hover:bg-white/20"
                >
                  <span>Compare Agriculture Universities</span>
                </ButtonLink>
              </div>
            </div>

            {question.universities && question.universities.length > 0 ? (
              <div className="rounded-3xl border border-ink-200 bg-white p-5 shadow-card sm:p-6">
                <h4 className="mb-3 flex items-center gap-2 font-display text-xs font-extrabold uppercase tracking-wider text-ink-900">
                  <Building2 className="size-4 text-brand-700" />
                  Institutions Discussed
                </h4>
                <ul className="divide-y divide-ink-100">
                  {question.universities.map((uni) => (
                    <li key={uni.documentId} className="py-2.5 first:pt-0 last:pb-0">
                      <Link
                        href={`/university/${uni.slug}`}
                        className="group flex items-center justify-between gap-2 text-xs font-semibold text-ink-800 transition-colors hover:text-brand-800"
                      >
                        <span>{uni.name}</span>
                        <ArrowRight className="size-3.5 shrink-0 text-brand-700 transition-transform group-hover:translate-x-0.5" />
                      </Link>
                    </li>
                  ))}
                </ul>
              </div>
            ) : null}

            {/* Related Questions Strip */}
            {relatedQuestions.length > 0 ? (
              <div className="rounded-3xl border border-ink-200 bg-white p-5 shadow-card sm:p-6">
                <h4 className="mb-3 flex items-center gap-2 font-display text-xs font-extrabold uppercase tracking-wider text-ink-900">
                  <HelpCircle className="size-4 text-brand-700" />
                  Related Agriculture Q&amp;A
                </h4>

                <ul className="divide-y divide-ink-100">
                  {relatedQuestions.map((item) => (
                    <li key={item.documentId} className="py-3 first:pt-0 last:pb-0">
                      <Link
                        href={`/qna/${item.slug}`}
                        className="group block text-xs leading-snug font-semibold text-ink-800 transition-colors hover:text-brand-800"
                      >
                        <span className="line-clamp-2">{item.title}</span>
                        <span className="mt-1 flex items-center gap-2 text-2xs font-normal text-ink-500">
                          <span>{item.views} views</span>
                          <span>·</span>
                          <span className="font-bold text-brand-700 group-hover:underline">
                            Read Answer →
                          </span>
                        </span>
                      </Link>
                    </li>
                  ))}
                </ul>
              </div>
            ) : null}

            {/* Quick Explore Streams */}
            {streams.length > 0 ? (
              <div className="rounded-3xl border border-ink-200 bg-white p-5 shadow-card sm:p-6">
                <h4 className="mb-3 font-display text-xs font-extrabold uppercase tracking-wider text-ink-900">
                  Browse by Discipline
                </h4>
                <div className="flex flex-wrap gap-1.5">
                  {streams.map((stream) => (
                    <Link key={stream.documentId} href={`/qna?stream=${stream.slug}`} className={cn(CHIP, CHIP_LINK)}>
                      {stream.name}
                    </Link>
                  ))}
                  <Link href="/qna" className={cn(CHIP, CHIP_LINK)}>
                    All Q&amp;A Discussions
                  </Link>
                </div>
              </div>
            ) : null}
          </div>
        </div>
      </div>
    </div>
  );
}
