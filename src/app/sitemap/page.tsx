import Link from 'next/link';
import type { Metadata } from 'next';
import { Globe, GraduationCap, Building2, ShieldCheck, MapPin, FileText, Award } from 'lucide-react';

import { EmptyState } from '@/components/ui/empty-state';
import { listExams, type ExamCard } from '@/lib/cms/repositories/exam';
import { listStateDirectoryPages } from '@/lib/cms/repositories/page';
import { listAllPrograms } from '@/lib/cms/repositories/program';
import { listScholarships, type ScholarshipCard } from '@/lib/cms/repositories/scholarship';
import { getLegalEntries } from '@/lib/cms/repositories/sitemap';
import { listUniversities, type UniversityCard } from '@/lib/cms/repositories/university';
import { SITE_NAME } from '@/lib/env';
import { buildMetadata } from '@/lib/metadata';

export const metadata: Metadata = buildMetadata({
  title: 'Sitemap — Universities, Programmes & Resources',
  description: `Find university profiles, programmes, admission guidance, news and blogs on ${SITE_NAME}.`,
  path: '/sitemap',
});

const CORE_ROUTES = [
  { href: '/', label: 'Home' },
  { href: '/agriculture-colleges', label: 'Agriculture Colleges Directory' },
  { href: '/programs', label: 'Programmes Directory' },
  { href: '/exams', label: 'Entrance Exams' },
  { href: '/scholarships', label: 'Scholarships' },
  { href: '/articles', label: 'Agriculture Study Guides' },
  { href: '/blogs', label: 'Blogs & Guidance' },
  { href: '/news', label: 'Education News' },
  { href: '/mentors', label: 'Book Mentor Session' },
  { href: '/qna', label: 'Questions & Answers' },
  { href: '/common-application-form', label: 'Common Application Form' },
  { href: '/about-us', label: `About ${SITE_NAME}` },
  { href: '/contact-us', label: 'Contact Support' },
  { href: '/editorial-policy', label: 'Editorial Policy & Sources' },
];

const DEDUPED_CORE_SLUGS = new Set(['editorial-policy', 'about-us', 'contact-us']);

async function listAllUniversities(): Promise<UniversityCard[]> {
  const all: UniversityCard[] = [];
  for (let page = 1; ; page += 1) {
    const { universities, pagination } = await listUniversities({ page, pageSize: 100 });
    if (!universities.length) break;
    all.push(...universities);
    if (page >= (pagination?.pageCount ?? 1) || page >= 20) break;
  }
  return all;
}

async function listAllExams(): Promise<ExamCard[]> {
  const all: ExamCard[] = [];
  for (let page = 1; ; page += 1) {
    const { exams, pagination } = await listExams({ page, pageSize: 100 });
    if (!exams.length) break;
    all.push(...exams);
    if (page >= (pagination?.pageCount ?? 1) || page >= 20) break;
  }
  return all;
}

async function listAllScholarships(): Promise<ScholarshipCard[]> {
  const all: ScholarshipCard[] = [];
  for (let page = 1; ; page += 1) {
    const { scholarships, pagination } = await listScholarships({ page, pageSize: 100 });
    if (!scholarships.length) break;
    all.push(...scholarships);
    if (page >= (pagination?.pageCount ?? 1) || page >= 20) break;
  }
  return all;
}

export default async function SitemapPage() {
  const [universities, programs, legalEntries, stateDirectories, exams, scholarships] =
    await Promise.all([
      listAllUniversities(),
      listAllPrograms(),
      getLegalEntries(),
      listStateDirectoryPages(),
      listAllExams(),
      listAllScholarships(),
    ]);

  const filteredLegalEntries = legalEntries.filter(
    (entry) => !DEDUPED_CORE_SLUGS.has(entry.slug.toLowerCase())
  );

  return (
    <div className="bg-ink-50/50 py-12 lg:py-16">
      <div className="container-page">
        <div className="mx-auto mb-10 max-w-2xl text-center">
          <div className="mb-3 inline-flex items-center gap-1.5 rounded-full bg-brand-50 px-3 py-1 text-2xs font-extrabold text-brand-800 ring-1 ring-brand-200/60">
            <Globe className="size-3.5" />
            <span>Site Directory</span>
          </div>
          <h1 className="font-display text-2xl font-bold tracking-tight text-ink-900 sm:text-3xl">
            Find your way around {SITE_NAME}
          </h1>
          <p className="mt-2 text-sm text-ink-600">
            Explore university profiles, programmes, entrance exams, scholarships, and admission guidance.
          </p>
        </div>

        <div className="grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
          <div className="min-w-0 rounded-2xl border border-ink-200 bg-white p-6 shadow-2xs">
            <div className="flex items-center gap-2.5 border-b border-ink-150 pb-4">
              <ShieldCheck className="size-5 shrink-0 text-brand-700" />
              <h2 className="font-display text-base font-bold text-ink-900">General &amp; Admissions</h2>
            </div>
            <ul className="mt-4 space-y-1 text-sm">
              {CORE_ROUTES.map((route) => (
                <li key={route.href}>
                  <Link
                    href={route.href}
                    className="inline-flex min-h-11 items-center text-ink-700 transition-colors hover:text-brand-800"
                  >
                    {route.label}
                  </Link>
                </li>
              ))}
              {filteredLegalEntries.map((entry) => (
                <li key={entry.slug}>
                  <Link
                    href={`/${entry.slug}`}
                    className="inline-flex min-h-11 items-center capitalize text-ink-700 transition-colors hover:text-brand-800"
                  >
                    {entry.slug.replace(/-/g, ' ')}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          <div className="min-w-0 rounded-2xl border border-ink-200 bg-white p-6 shadow-2xs">
            <div className="flex items-center gap-2.5 border-b border-ink-150 pb-4">
              <GraduationCap className="size-5 shrink-0 text-brand-700" />
              <h2 className="font-display text-base font-bold text-ink-900">Programmes</h2>
            </div>
            {programs.length > 0 ? (
              <ul className="mt-4 space-y-1 text-sm">
                <li>
                  <Link href="/programs" className="inline-flex min-h-11 items-center font-semibold text-brand-800 hover:underline">
                    Explore all programmes &rarr;
                  </Link>
                </li>
                {programs.map((prog) => (
                  <li key={prog.slug}>
                    <Link
                      href={`/${prog.slug}`}
                      className="inline-flex min-h-11 items-center break-words text-ink-700 transition-colors hover:text-brand-800"
                    >
                      {prog.full_name || prog.name}
                      {prog.course?.level?.name ? ` (${prog.course.level.name})` : ''}
                    </Link>
                  </li>
                ))}
              </ul>
            ) : (
              <div className="mt-4">
                <EmptyState title="No programmes listed yet" description="Programmes published in the CMS will appear here." />
              </div>
            )}
          </div>

          <div className="min-w-0 rounded-2xl border border-ink-200 bg-white p-6 shadow-2xs">
            <div className="flex items-center gap-2.5 border-b border-ink-150 pb-4">
              <Building2 className="size-5 shrink-0 text-brand-700" />
              <h2 className="font-display text-base font-bold text-ink-900">Universities</h2>
            </div>
            {universities.length > 0 ? (
              <ul className="mt-4 space-y-1 text-sm">
                <li>
                  <Link href="/agriculture-colleges" className="inline-flex min-h-11 items-center font-semibold text-brand-800 hover:underline">
                    Browse All Agriculture Colleges &rarr;
                  </Link>
                </li>
                {universities.map((u) => (
                  <li key={u.slug}>
                    <Link
                      href={`/university/${u.slug}`}
                      className="inline-flex min-h-11 items-center break-words text-ink-700 transition-colors hover:text-brand-800"
                    >
                      {u.name}
                    </Link>
                  </li>
                ))}
              </ul>
            ) : (
              <div className="mt-4">
                <EmptyState title="No universities listed yet" description="Universities published in the CMS will appear here." />
              </div>
            )}
          </div>

          <div className="min-w-0 rounded-2xl border border-ink-200 bg-white p-6 shadow-2xs">
            <div className="flex items-center gap-2.5 border-b border-ink-150 pb-4">
              <MapPin className="size-5 shrink-0 text-brand-700" />
              <h2 className="font-display text-base font-bold text-ink-900">State Directories</h2>
            </div>
            {stateDirectories.length > 0 ? (
              <ul className="mt-4 space-y-1 text-sm">
                <li>
                  <Link href="/agriculture-colleges" className="inline-flex min-h-11 items-center font-semibold text-brand-800 hover:underline">
                    All State Agriculture Directories &rarr;
                  </Link>
                </li>
                {stateDirectories.map((state) => (
                  <li key={state.slug}>
                    <Link
                      href={state.path}
                      className="inline-flex min-h-11 items-center break-words capitalize text-ink-700 transition-colors hover:text-brand-800"
                    >
                      {state.title}
                    </Link>
                  </li>
                ))}
              </ul>
            ) : (
              <div className="mt-4">
                <EmptyState title="No state directories listed yet" description="State directories published in the CMS will appear here." />
              </div>
            )}
          </div>

          <div className="min-w-0 rounded-2xl border border-ink-200 bg-white p-6 shadow-2xs">
            <div className="flex items-center gap-2.5 border-b border-ink-150 pb-4">
              <FileText className="size-5 shrink-0 text-brand-700" />
              <h2 className="font-display text-base font-bold text-ink-900">Entrance Exams</h2>
            </div>
            {exams.length > 0 ? (
              <ul className="mt-4 space-y-1 text-sm">
                <li>
                  <Link href="/exams" className="inline-flex min-h-11 items-center font-semibold text-brand-800 hover:underline">
                    Browse all entrance exams &rarr;
                  </Link>
                </li>
                {exams.map((exam) => (
                  <li key={exam.slug}>
                    <Link
                      href={`/exams/${exam.slug}`}
                      className="inline-flex min-h-11 items-center break-words text-ink-700 transition-colors hover:text-brand-800"
                    >
                      {exam.name}
                    </Link>
                  </li>
                ))}
              </ul>
            ) : (
              <div className="mt-4">
                <EmptyState title="No exams listed yet" description="Entrance exams published in the CMS will appear here." />
              </div>
            )}
          </div>

          <div className="min-w-0 rounded-2xl border border-ink-200 bg-white p-6 shadow-2xs">
            <div className="flex items-center gap-2.5 border-b border-ink-150 pb-4">
              <Award className="size-5 shrink-0 text-brand-700" />
              <h2 className="font-display text-base font-bold text-ink-900">Scholarships</h2>
            </div>
            {scholarships.length > 0 ? (
              <ul className="mt-4 space-y-1 text-sm">
                <li>
                  <Link href="/scholarships" className="inline-flex min-h-11 items-center font-semibold text-brand-800 hover:underline">
                    Browse all scholarships &rarr;
                  </Link>
                </li>
                {scholarships.map((scholarship) => (
                  <li key={scholarship.slug}>
                    <Link
                      href={`/scholarship/${scholarship.slug}`}
                      className="inline-flex min-h-11 items-center break-words text-ink-700 transition-colors hover:text-brand-800"
                    >
                      {scholarship.name}
                    </Link>
                  </li>
                ))}
              </ul>
            ) : (
              <div className="mt-4">
                <EmptyState title="No scholarships listed yet" description="Scholarships published in the CMS will appear here." />
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
