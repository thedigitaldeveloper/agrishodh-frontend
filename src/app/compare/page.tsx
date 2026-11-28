import type { Metadata } from 'next';
import Image from 'next/image';
import Link from 'next/link';
import { Fragment, Suspense, type ReactNode } from 'react';
import {
  ArrowRightLeft,
  Sparkles,
  ShieldCheck,
  Award,
  Building2,
  MapPin,
  Star,
  BookOpen,
  GraduationCap,
  Calendar,
  Trophy,
  ArrowRight,
  CheckCircle2,
  MessageCircle,
} from 'lucide-react';

import { ComparePicker, RemoveButton } from '@/components/compare/compare-picker';
import { MAX_COMPARE } from '@/components/compare/limits';
import { Badge } from '@/components/ui/badge';
import { ButtonLink } from '@/components/ui/button';
import { cmsFetchOptional } from '@/lib/cms/client';
import { resolveThumbnail } from '@/lib/cms/media';
import { getSiteSettings } from '@/lib/cms/repositories/settings';
import {
  getUniversityBySlug,
  listUniversities,
  type Taxonomy,
  type UniversityDetail,
} from '@/lib/cms/repositories/university';
import { cn } from '@/lib/cn';
import { SITE_NAME } from '@/lib/env';
import { formatFee } from '@/lib/format';
import { buildMetadata } from '@/lib/metadata';

interface AgricultureContentMeta {
  summary?: string;
  description?: string;
  identity?: {
    established?: number | string | null;
    ownership?: string | null;
    city?: string | null;
    state?: string | null;
  } | null;
}

function getAgriContent(raw: unknown): AgricultureContentMeta | null {
  return raw && typeof raw === 'object' && !Array.isArray(raw) ? (raw as AgricultureContentMeta) : null;
}

function universityEstablishedYear(u: UniversityDetail): string | null {
  if (u.established_year) return String(u.established_year);
  if (u.establish) return u.establish.slice(0, 4);
  const est = getAgriContent(u.agriculture_content)?.identity?.established;
  return est ? String(est).slice(0, 4) : null;
}

const CRUMBS = [
  { name: 'Home', path: '/' },
  { name: 'Compare Universities', path: '/compare' },
];

export const metadata: Metadata = buildMetadata({
  title: 'Compare Universities — Programmes, Fees & Study Modes',
  description:
    'Compare published university information, programme fees, study modes, approvals and rankings side by side.',
  path: '/compare',
  noindex: true,
});

async function comparisonOptions() {
  const first = await listUniversities({ pageSize: 100 });
  const universities = [...first.universities];
  for (let page = 2; page <= first.pagination.pageCount; page += 1) {
    const next = await listUniversities({ page, pageSize: 100 });
    universities.push(...next.universities);
    if (!next.universities.length) break;
  }
  return universities.filter((university, index) =>
    university.slug && universities.findIndex((entry) => entry.slug === university.slug) === index
  );
}

type SearchParams = Record<string, string | string[] | undefined>;

/**
 * Reads the repeated `?u=` parameter into a de-duplicated list.
 */
async function resolveCompareUniversity(slug: string): Promise<UniversityDetail | null> {
  return cmsFetchOptional(() => getUniversityBySlug(slug), null);
}

function requestedSlugs(params: SearchParams): string[] {
  const raw = params.u;
  const values = Array.isArray(raw) ? raw : raw ? [raw] : [];
  return [...new Set(values.filter(Boolean))];
}

export default async function ComparePage({
  searchParams,
}: {
  searchParams: Promise<SearchParams>;
}) {
  const params = await searchParams;
  const requested = requestedSlugs(params);
  const slugs = requested.slice(0, MAX_COMPARE);

  const [options, selected, siteSettings] = await Promise.all([
    cmsFetchOptional(comparisonOptions, []),
    Promise.all(slugs.map((slug) => resolveCompareUniversity(slug))),
    getSiteSettings(),
  ]);

  const chosen = selected.filter((entry): entry is UniversityDetail => entry !== null);
  const dropped = requested.length - chosen.length;

  return (
    <div className="min-h-screen bg-[#f6faf7] pb-10">
      {/* Immersive Modern Hero Header */}
      <section className="relative overflow-hidden border-b border-[#d4e2d9] bg-gradient-to-b from-white via-[#e9f2ec]/50 to-[#f6faf7] py-5 lg:py-7">
        <span
          aria-hidden="true"
          className="pointer-events-none absolute -top-24 right-1/4 size-96 rounded-full bg-[#dce9bb]/30 blur-3xl"
        />
        <span
          aria-hidden="true"
          className="pointer-events-none absolute -bottom-24 left-10 size-80 rounded-full bg-[#e9f2ec]/60 blur-3xl"
        />

        <div className="container-page relative">
          {/* Breadcrumbs */}
          <nav aria-label="Breadcrumb" className="mb-4">
            <ol className="flex flex-wrap items-center gap-1.5 text-xs text-[#435c53]">
              {CRUMBS.map((crumb, idx) => (
                <li key={crumb.path} className="flex items-center gap-1.5">
                  {idx > 0 && <span>/</span>}
                  {idx === CRUMBS.length - 1 ? (
                    <span className="font-semibold text-[#183a31]">{crumb.name}</span>
                  ) : (
                    <Link href={crumb.path} className="hover:text-[#124b3b] transition-colors">
                      {crumb.name}
                    </Link>
                  )}
                </li>
              ))}
            </ol>
          </nav>

          <div className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
            <div className="max-w-2xl">
              <div className="mb-2 inline-flex items-center gap-1.5 rounded-full bg-[#e9f2ec] px-3 py-1 text-2xs font-extrabold tracking-wider text-[#124b3b] uppercase ring-1 ring-[#cfe2d5] ring-inset shadow-2xs">
                <ArrowRightLeft className="size-3 text-[#124b3b]" />
                Side-by-Side Comparison Tool
              </div>

              <h1 className="font-display text-2xl font-bold tracking-tight text-[#124b3b] sm:text-4xl lg:text-5xl">
                Compare universities
              </h1>
              <p className="mt-2 text-xs leading-relaxed text-[#435c53] sm:text-sm">
                See published approvals, study modes, programme fees and university details
                across up to {MAX_COMPARE} institutions, side by side.
              </p>
            </div>

            {/* Micro Feature Trust Badges */}
            <div className="flex flex-wrap items-center gap-2 text-2xs font-semibold text-[#183a31]">
              <span className="inline-flex items-center gap-1.5 rounded-full border border-[#d4e2d9] bg-white px-3 py-1 shadow-2xs">
                <ShieldCheck className="size-3.5 text-[#124b3b]" />
                Published university details
              </span>
              <span className="inline-flex items-center gap-1.5 rounded-full border border-[#d4e2d9] bg-white px-3 py-1 shadow-2xs">
                <CheckCircle2 className="size-3.5 text-[#124b3b]" />
                Compare your options
              </span>
            </div>
          </div>
        </div>
      </section>

      {/* Main Workspace Layout: Sticky Sidebar + Main Table Area */}
      <div className="container-page mt-5 sm:mt-6">
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-[18.5rem_minmax(0,1fr)] lg:gap-8">
          {/* Left Sticky Selector Rail */}
          <aside aria-label="Comparison picker" className="min-w-0 lg:sticky lg:top-24 lg:self-start">
            <Suspense fallback={<PickerSkeleton />}>
              <ComparePicker
                options={options.map((university) => ({
                  slug: university.slug,
                  name: university.name,
                  location: [university.city, university.state].filter(Boolean).join(', '),
                }))}
                selected={chosen.map((university) => university.slug)}
                chosen={chosen.map((university) => ({
                  slug: university.slug,
                  name: university.name,
                }))}
                max={MAX_COMPARE}
              />
            </Suspense>

            {/* Quick Counsellor Helpline Card */}
            <div className="mt-4 rounded-2xl border border-[#d4e2d9] bg-gradient-to-br from-[#e9f2ec]/80 to-white p-4 shadow-xs">
              <div className="flex items-center gap-2 text-xs font-bold text-[#183a31]">
                <Sparkles className="size-4 text-[#124b3b] shrink-0" />
                <span>Need Expert Guidance?</span>
              </div>
              <p className="mt-1 text-2xs leading-relaxed text-[#435c53]">
                Ask an advisor about current programme fees, study modes and admission eligibility.
              </p>
              <div className="mt-3 flex gap-2">
                <ButtonLink
                  href="/common-application-form"
                  size="sm"
                  className="min-h-11 flex-1 text-2xs py-2 font-bold"
                >
                  Request guidance
                </ButtonLink>
                {siteSettings.whatsappNumber ? (
                  <a
                    href={`https://wa.me/${siteSettings.whatsappNumber}?text=${encodeURIComponent(`Hi ${SITE_NAME}, I am comparing universities and would like admission guidance.`)}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex min-h-11 min-w-11 items-center justify-center rounded-lg border border-[#d4e2d9] bg-[#e9f2ec] px-3 py-2 text-[#124b3b] transition-colors hover:bg-[#dce9bb]"
                    aria-label="WhatsApp enquiry"
                  >
                    <MessageCircle className="size-4" />
                  </a>
                ) : null}
              </div>
            </div>
          </aside>

          {/* Right Main Comparison Content */}
          <div className="min-w-0">
            {dropped > 0 ? (
              <div className="mb-4 rounded-xl border border-warning-500/30 bg-warning-50 px-4 py-3 text-xs font-medium text-warning-700">
                {chosen.length === 0
                  ? `None of the ${requested.length} universities from the link are currently listed.`
                  : `Showing ${chosen.length} of the ${requested.length} universities requested (Max ${MAX_COMPARE} simultaneously).`}
              </div>
            ) : null}

            {chosen.length === 0 ? (
              <CompareEmptyState options={options} />
            ) : (
              <Suspense fallback={null}>
                <CompareTable universities={chosen} />
              </Suspense>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

function PickerSkeleton() {
  return <div className="h-64 animate-pulse rounded-2xl border border-[#d4e2d9] bg-white" />;
}

/** Quick starts use current catalogue entries, never assumed university slugs. */
function CompareEmptyState({
  options,
}: {
  options: { slug: string; name: string; documentId: string }[];
}) {
  const starters = options.slice(0, 3);
  const pairs = starters.flatMap((university, index) =>
    starters.slice(index + 1).map((other) => [university, other])
  );
  return (
    <div className="rounded-2xl border border-[#d4e2d9] bg-white p-5 shadow-xs sm:p-8 lg:p-10">
      <div className="mx-auto max-w-xl text-center">
        <div className="mx-auto flex size-14 items-center justify-center rounded-2xl bg-[#e9f2ec] text-[#124b3b] ring-1 ring-[#cfe2d5] shadow-2xs">
          <ArrowRightLeft className="size-7" />
        </div>

        <h2 className="mt-4 font-display text-lg font-bold text-[#183a31] sm:text-xl">
          Select Universities to Begin Comparison
        </h2>
        <p className="mt-2 text-xs leading-relaxed text-[#435c53] sm:text-sm">
          {options.length
            ? `Choose up to ${MAX_COMPARE} universities using the picker, or start with an option below.`
            : 'University information is being updated. Explore programmes or request guidance while the catalogue is refreshed.'}
        </p>
      </div>

      {/* Current catalogue pairs */}
      <div className="mt-6 grid gap-3.5 sm:grid-cols-2 xl:grid-cols-3">
        {pairs.map(([first, second]) => {
          const query = new URLSearchParams();
          query.append('u', first.slug);
          query.append('u', second.slug);
          const href = `/compare?${query.toString()}`;
          return (
            <Link
              key={`${first.slug}:${second.slug}`}
              href={href}
              className="group relative flex flex-col justify-between rounded-2xl border border-[#d4e2d9] bg-[#f6faf7] p-4 transition-all duration-200 hover:-translate-y-0.5 hover:border-[#124b3b] hover:bg-white hover:shadow-card-hover"
            >
              <div>
                <span className="inline-flex items-center gap-1 rounded-full bg-[#e9f2ec] px-2.5 py-0.5 text-2xs font-extrabold text-[#124b3b] ring-1 ring-[#cfe2d5]">
                  <Sparkles className="size-2.5 text-[#124b3b]" />
                  Compare universities
                </span>
                <h3 className="mt-2.5 font-display text-sm font-bold text-[#183a31] transition-colors group-hover:text-[#124b3b]">
                  {first.name} <span className="font-sans text-xs font-normal text-[#435c53]">and</span> {second.name}
                </h3>
              </div>

              <div className="mt-4 flex items-center justify-between border-t border-[#e4eee7] pt-2.5 text-2xs font-bold text-[#124b3b]">
                <span>Compare Now</span>
                <ArrowRight className="size-3.5 transition-transform duration-200 group-hover:translate-x-1" />
              </div>
            </Link>
          );
        })}
      </div>

      {/* Quick Catalog Chips */}
      <div className="mt-8 border-t border-[#e4eee7] pt-6">
        <h3 className="text-center text-xs font-bold text-[#435c53] uppercase tracking-wider">
          {options.length ? 'Start with a university' : 'Continue exploring'}
        </h3>
        <ul className="mt-3.5 flex flex-wrap justify-center gap-2">
          {options.slice(0, 8).map((university) => (
            <li key={university.documentId}>
              <Link
                href={`/compare?u=${encodeURIComponent(university.slug)}`}
                className="inline-flex min-h-10 items-center gap-1.5 rounded-full border border-[#d4e2d9] bg-white px-3.5 py-1.5 text-xs font-semibold text-[#183a31] shadow-2xs transition-all hover:border-[#124b3b] hover:bg-[#e9f2ec] hover:text-[#124b3b]"
              >
                <span>{university.name}</span>
                <span className="text-2xs font-extrabold text-[#124b3b]">+</span>
              </Link>
            </li>
          ))}
          {!options.length ? (
            <li>
              <ButtonLink href="/programs">Explore programmes</ButtonLink>
            </li>
          ) : null}
        </ul>
      </div>
    </div>
  );
}

interface CompareRow {
  label: string;
  icon?: ReactNode;
  category?: string;
  render: (university: UniversityDetail) => ReactNode;
}

const CHIP_LIMIT = 5;

const isCoreApproval = (name: string) => /\b(?:ICAR|UGC|AICTE|DEB)\b/i.test(name);
const isNaacApproval = (name: string) => /\bNAAC\b/i.test(name);
const isRankingTag = (name: string) => /\b(?:NIRF|QS)\b/i.test(name);
const isOtherStatutoryApproval = (name: string) =>
  !isCoreApproval(name) && !isNaacApproval(name) && !isRankingTag(name);

function numericRating(rating: number | string | null | undefined): number | null {
  if (rating === null || rating === undefined || rating === '') return null;
  const num = Number(rating);
  return Number.isFinite(num) && num > 0 ? num : null;
}

const ROWS: CompareRow[] = [
  // 1. Accreditations & Approvals
  {
    category: 'Accreditation & Approvals',
    label: 'ICAR & UGC Status',
    icon: <ShieldCheck className="size-4 text-[#124b3b]" />,
    render: (u) => (
      <TermChips
        items={u.approvals.filter((approval) => isCoreApproval(approval.name))}
        tone="brand"
      />
    ),
  },
  {
    category: 'Accreditation & Approvals',
    label: 'NAAC Accreditation',
    icon: <Award className="size-4 text-[#124b3b]" />,
    render: (u) => {
      const naac = u.approvals.find((a) => isNaacApproval(a.name));
      return naac ? (
        <Badge tone="brand" className="font-extrabold">
          {naac.name}
        </Badge>
      ) : (
        <span className="text-[#435c53]">Not published</span>
      );
    },
  },
  {
    category: 'Accreditation & Approvals',
    label: 'Statutory Approvals',
    icon: <Award className="size-4 text-[#124b3b]" />,
    render: (u) => {
      const statutory = u.approvals.filter((a) => isOtherStatutoryApproval(a.name));
      return <TermChips items={statutory} tone="neutral" />;
    },
  },
  {
    category: 'Accreditation & Approvals',
    label: 'Rankings & Recognition',
    icon: <Trophy className="size-4 text-[#124b3b]" />,
    render: (u) => <TermChips items={u.rankings} tone="brand" />,
  },
  {
    category: 'Accreditation & Approvals',
    label: 'Affiliations',
    icon: <Award className="size-4 text-[#435c53]" />,
    render: (u) => <TermChips items={u.affiliations} tone="neutral" />,
  },
  {
    category: 'Accreditation & Approvals',
    label: 'Institute Tier',
    icon: <Building2 className="size-4 text-[#435c53]" />,
    render: (u) => <TermChips items={u.institute_tiers} tone="brand" />,
  },

  // 2. Institutional Profile
  {
    category: 'Institutional Profile',
    label: 'Ownership Type',
    icon: <Building2 className="size-4 text-[#124b3b]" />,
    render: (u) =>
      u.ownership_type ? (
        <Badge tone="brand">{u.ownership_type.name}</Badge>
      ) : (
        <span className="text-[#435c53]">—</span>
      ),
  },
  {
    category: 'Institutional Profile',
    label: 'Year Established',
    icon: <Calendar className="size-4 text-[#435c53]" />,
    render: (u) => (
      <span className="font-semibold text-[#183a31]">{universityEstablishedYear(u) ?? '—'}</span>
    ),
  },
  {
    category: 'Institutional Profile',
    label: 'Location / State',
    icon: <MapPin className="size-4 text-[#435c53]" />,
    render: (u) => {
      const loc = [u.city, u.state].filter(Boolean).join(', ');
      return loc ? (
        <span className="inline-flex items-center gap-1 text-[#183a31] font-medium">
          <MapPin className="size-3 text-[#124b3b] shrink-0" />
          <span>{loc}</span>
        </span>
      ) : (
        <span className="text-[#435c53]">—</span>
      );
    },
  },
  {
    category: 'Institutional Profile',
    label: 'Student Rating',
    icon: <Star className="size-4 text-[#124b3b]" />,
    render: (u) => {
      const rating = numericRating(u.rating);
      return rating !== null ? (
        <span className="inline-flex items-center gap-1 font-bold text-[#183a31]">
          <Star className="size-3.5 fill-[#124b3b] text-[#124b3b]" />
          {rating.toFixed(1)}
          <span className="text-2xs font-normal text-[#435c53]">/ 5.0</span>
        </span>
      ) : (
        <span className="text-[#435c53]">—</span>
      );
    },
  },

  // 3. Academics & Modes
  {
    category: 'Academics & Offerings',
    label: 'Study Modes',
    icon: <GraduationCap className="size-4 text-[#124b3b]" />,
    render: (u) => <TermChips items={u.course_modes} tone="brand" />,
  },
  {
    category: 'Academics & Offerings',
    label: 'Programme Fees',
    icon: <BookOpen className="size-4 text-[#124b3b]" />,
    render: (u) => {
      const fees = (u.program_fees ?? []).filter((entry) => entry.program?.slug);
      if (!fees.length) return <span className="text-[#435c53]">Request current programme fees</span>;
      return (
        <ul className="space-y-3">
          {fees.map((entry) => {
            const fee = entry.fee === null || entry.fee === undefined ? null : Number(entry.fee);
            const published = fee !== null && Number.isFinite(fee) && fee >= 0;
            return (
              <li key={entry.id}>
                <Link
                  href={`/university/${u.slug}/${entry.program!.slug}`}
                  className="font-semibold text-[#124b3b] underline-offset-4 hover:underline"
                >
                  {entry.program!.name}
                </Link>
                <p className="mt-1 font-semibold text-[#183a31]">
                  {published ? formatFee(fee) : 'On request'}
                </p>
                {entry.note ? (
                  <p className="mt-1 text-xs leading-relaxed text-[#435c53]">{entry.note}</p>
                ) : null}
              </li>
            );
          })}
        </ul>
      );
    },
  },
  {
    category: 'Academics & Offerings',
    label: 'Streams Offered',
    icon: <BookOpen className="size-4 text-[#435c53]" />,
    render: (u) => <TermChips items={u.streams} tone="neutral" />,
  },
  {
    category: 'Academics & Offerings',
    label: 'Key Programs',
    icon: <GraduationCap className="size-4 text-[#435c53]" />,
    render: (u) => <TermChips items={u.courses} tone="neutral" />,
  },
  {
    category: 'Academics & Offerings',
    label: 'Exams Accepted',
    icon: <Award className="size-4 text-[#435c53]" />,
    render: (u) => <TermChips items={u.exams} tone="neutral" />,
  },
];

const FIXED_LABELS = new Set(ROWS.map((row) => row.label.toLowerCase()));

function highlightRows(universities: UniversityDetail[]): CompareRow[] {
  const keys: string[] = [];

  for (const university of universities) {
    for (const highlight of university.highlights) {
      const key = highlight.key?.trim();
      if (!key || !highlight.value) continue;
      if (FIXED_LABELS.has(key.toLowerCase())) continue;
      if (!keys.includes(key)) keys.push(key);
    }
  }

  return keys.map((key) => ({
    category: 'Key Highlights & Metrics',
    label: key,
    icon: <Sparkles className="size-4 text-[#124b3b]" />,
    render: (university: UniversityDetail) => {
      const val = university.highlights.find((h) => h.key?.trim() === key)?.value;
      return val ? (
        <span className="font-semibold text-[#183a31]">{val}</span>
      ) : (
        <span className="text-[#435c53]">—</span>
      );
    },
  }));
}

function rowHasData(row: CompareRow, universities: UniversityDetail[]): boolean {
  if (['ICAR & UGC Status', 'Study Modes', 'Programme Fees', 'NAAC Accreditation'].includes(row.label)) {
    return true;
  }
  return universities.some((u) => {
    if (row.label === 'Ownership Type') return Boolean(u.ownership_type);
    if (row.label === 'Year Established') return Boolean(universityEstablishedYear(u));
    if (row.label === 'Location / State') return Boolean(u.city || u.state);
    if (row.label === 'Student Rating') return numericRating(u.rating) !== null;
    if (row.label === 'Statutory Approvals') {
      return u.approvals.some((a) => isOtherStatutoryApproval(a.name));
    }
    if (row.label === 'Rankings & Recognition') return u.rankings && u.rankings.length > 0;
    if (row.label === 'Affiliations') return u.affiliations && u.affiliations.length > 0;
    if (row.label === 'Institute Tier') return u.institute_tiers && u.institute_tiers.length > 0;
    if (row.label === 'Streams Offered') return u.streams && u.streams.length > 0;
    if (row.label === 'Key Programs') return u.courses && u.courses.length > 0;
    if (row.label === 'Exams Accepted') return u.exams && u.exams.length > 0;
    if (row.category === 'Key Highlights & Metrics') {
      return u.highlights.some((h) => h.key?.trim() === row.label && Boolean(h.value));
    }
    return true;
  });
}

function TermChips({
  items,
  tone = 'neutral',
}: {
  items: Taxonomy[];
  tone?: 'neutral' | 'brand' | 'gold';
}) {
  if (!items || items.length === 0) return <span className="text-[#435c53]">Not published</span>;

  const unique: Taxonomy[] = [];
  const seenNames = new Set<string>();
  for (const item of items) {
    const key = item.name.trim().toLowerCase();
    if (!key || seenNames.has(key)) continue;
    seenNames.add(key);
    unique.push(item);
  }

  const shown = unique.slice(0, CHIP_LIMIT);
  const rest = unique.length - shown.length;

  return (
    <ul className="flex flex-wrap gap-1.5">
      {shown.map((item) => (
        <li key={item.documentId}>
          <Badge tone={tone}>{item.name}</Badge>
        </li>
      ))}
      {rest > 0 ? (
        <li>
          <span className="text-2xs font-bold text-[#435c53]">+{rest} more</span>
        </li>
      ) : null}
    </ul>
  );
}

const STICKY_LABEL = 'sticky left-0 z-20 bg-white shadow-[1px_0_0_0_#d4e2d9]';

function CompareTable({
  universities,
}: {
  universities: UniversityDetail[];
}) {
  const selectedSlugs = universities.map((university) => university.slug);
  const allRows = [...ROWS, ...highlightRows(universities)].filter((row) =>
    rowHasData(row, universities)
  );
  const single = universities.length === 1;

  // Group rows by category
  const categories = (() => {
    const map = new Map<string, CompareRow[]>();
    for (const row of allRows) {
      const cat = row.category || 'General';
      if (!map.has(cat)) map.set(cat, []);
      map.get(cat)!.push(row);
    }
    return [...map.entries()];
  })();

  return (
    <div>
      {!single ? (
        <p className="mb-2 flex items-center gap-1.5 text-xs font-medium text-[#435c53] sm:hidden">
          Swipe horizontally to compare universities <ArrowRight className="size-3.5" aria-hidden="true" />
        </p>
      ) : null}
      <div className="w-full max-w-full overflow-x-auto rounded-2xl border border-[#d4e2d9] bg-white shadow-sm">
        <table className={cn('w-full border-collapse text-xs sm:text-sm', !single && 'min-w-[38rem] sm:min-w-[48rem]')}>
          <caption className="sr-only">University Comparison Table</caption>
          <thead>
            <tr className="border-b border-[#d4e2d9] bg-[#f6faf7]">
              <th
                scope="col"
                className={cn(
                  STICKY_LABEL,
                  'w-28 min-w-[7rem] border-b border-[#d4e2d9] bg-[#f6faf7] p-2.5 text-left align-bottom sm:w-48 sm:min-w-[12rem] sm:p-4'
                )}
              >
                <div className="flex items-center gap-1.5 text-2xs font-extrabold text-[#435c53] uppercase tracking-wider">
                  <ArrowRightLeft className="size-3.5 shrink-0 text-[#124b3b]" />
                  <span>Attributes</span>
                </div>
              </th>

              {universities.map((university, index) => {
                const logo = resolveThumbnail(university.logo, 160, university.name);
                const location = [university.city, university.state].filter(Boolean).join(', ');

                return (
                  <th
                    key={university.documentId}
                    scope="col"
                    className="min-w-[13.5rem] border-b border-l border-[#d4e2d9] bg-white p-3.5 text-left align-top sm:min-w-[16rem] sm:p-4.5"
                  >
                    <div className="flex flex-col justify-between h-full gap-3">
                      <div className="flex items-start justify-between gap-2">
                        <div className="flex h-14 w-28 sm:h-16 sm:w-36 shrink-0 items-center justify-center overflow-hidden rounded-xl border border-[#d4e2d9] bg-white p-2 shadow-2xs">
                          {logo ? (
                            <Image
                              src={logo.src}
                              alt={logo.alt || `${university.name} Logo`}
                              width={logo.width ?? 140}
                              height={logo.height ?? 60}
                              className="max-h-full max-w-full object-contain"
                            />
                          ) : (
                            <span className="font-display text-xl font-bold text-[#124b3b]">
                              {university.name.charAt(0)}
                            </span>
                          )}
                        </div>

                        <RemoveButton slug={university.slug} label={university.name} selected={selectedSlugs} />
                      </div>

                      <div>
                        <div className="flex flex-wrap items-center gap-1.5">
                          <span className="inline-flex size-5 shrink-0 items-center justify-center rounded-full bg-[#e9f2ec] text-2xs font-extrabold text-[#124b3b] ring-1 ring-[#cfe2d5]">
                            #{index + 1}
                          </span>
                          {university.tag ? (
                            <Badge tone="brand" className="py-0 text-2xs">
                              {university.tag.name}
                            </Badge>
                          ) : null}
                        </div>

                        <h3 className="mt-1.5 font-display text-sm font-bold text-[#183a31] leading-snug">
                          <Link
                            href={`/university/${university.slug}`}
                            className="hover:text-[#124b3b] transition-colors"
                          >
                            {university.name}
                          </Link>
                        </h3>

                        {location ? (
                          <p className="mt-1 flex items-center gap-1 text-2xs text-[#435c53]">
                            <MapPin className="size-2.5 text-[#124b3b] shrink-0" />
                            <span className="truncate">{location}</span>
                          </p>
                        ) : null}
                      </div>

                      {/* Top Header Quick Apply Action */}
                      {university.show_apply_button ? (
                        <div className="mt-1 flex gap-1.5 border-t border-[#e4eee7] pt-2">
                          <ButtonLink
                            href={`/common-application-form?university=${university.slug}`}
                            size="sm"
                            className="min-h-11 w-full py-2 text-xs font-bold shadow-xs"
                          >
                            {university.apply_button_text || 'Apply now'}
                          </ButtonLink>
                        </div>
                      ) : null}
                    </div>
                  </th>
                );
              })}

              {single ? (
                <th
                  scope="col"
                  className="min-w-[14rem] border-b border-l border-dashed border-[#d4e2d9] bg-[#f6faf7] p-6 text-center align-middle"
                >
                  <div className="mx-auto flex size-10 items-center justify-center rounded-xl bg-[#e9f2ec] text-[#124b3b] mb-2">
                    <ArrowRightLeft className="size-5" />
                  </div>
                  <p className="text-xs font-bold text-[#183a31]">Add a 2nd University</p>
                  <p className="mt-1 text-2xs text-[#435c53]">
                    Search using the picker to add another institution side by side.
                  </p>
                </th>
              ) : null}
            </tr>
          </thead>

          <tbody>
            {categories.map(([categoryName, catRows]: [string, CompareRow[]]) => (
              <Fragment key={categoryName}>
                {/* Category Header Row */}
                <tr className="border-y border-[#d4e2d9] bg-[#e9f2ec]">
                  <th
                    colSpan={universities.length + (single ? 2 : 1)}
                    scope="colgroup"
                    className="border-y border-[#cfe2d5] bg-[#e9f2ec] px-3 py-2.5 text-left text-2xs font-extrabold uppercase tracking-wider text-[#124b3b] sm:px-4"
                  >
                    <span className="sticky left-3 sm:left-4">{categoryName}</span>
                  </th>
                </tr>

                {catRows.map((row: CompareRow) => (
                  <tr key={row.label} className="group hover:bg-[#f6faf7] transition-colors">
                    <th
                      scope="row"
                      className={cn(
                        STICKY_LABEL,
                        'group-hover:bg-[#f6faf7]',
                        'border-b border-[#e4eee7] p-2.5 sm:p-4 text-left align-top font-semibold text-[#183a31]'
                      )}
                    >
                      <div className="flex items-start gap-1.5 sm:items-center sm:gap-2">
                        <span className="mt-0.5 shrink-0 sm:mt-0">{row.icon}</span>
                        <span className="break-words">{row.label}</span>
                      </div>
                    </th>

                    {universities.map((university) => (
                      <td
                        key={university.documentId}
                        className="border-b border-l border-[#e4eee7] p-3 sm:p-4 align-top text-[#183a31] text-xs sm:text-sm"
                      >
                        {row.render(university)}
                      </td>
                    ))}

                    {single ? (
                      <td className="border-b border-l border-dashed border-[#d4e2d9] bg-[#f6faf7]/50" />
                    ) : null}
                  </tr>
                ))}
              </Fragment>
            ))}

            {/* Bottom Action Footer Row */}
            <tr className="border-t-2 border-[#124b3b] bg-[#f6faf7]">
              <th scope="row" className={cn(STICKY_LABEL, 'p-3 sm:p-4 text-left font-bold text-[#183a31] bg-[#f6faf7]')}>
                Take Next Step
              </th>
              {universities.map((university) => (
                <td key={university.documentId} className="border-l border-[#e4eee7] p-3 sm:p-4">
                  <div className="flex flex-col gap-2">
                    {university.show_apply_button ? (
                      <ButtonLink
                        href={`/common-application-form?university=${university.slug}`}
                        size="sm"
                        className="min-h-11 w-full text-xs font-bold"
                      >
                        {university.apply_button_text || 'Apply now'}
                      </ButtonLink>
                    ) : null}
                    <ButtonLink
                      href={`/university/${university.slug}`}
                      variant="outline"
                      size="sm"
                      className="min-h-11 w-full text-2xs"
                    >
                      View University Profile
                    </ButtonLink>
                  </div>
                </td>
              ))}
              {single ? <td className="border-l border-dashed border-[#d4e2d9] bg-[#f6faf7]/50" /> : null}
            </tr>
          </tbody>
        </table>
      </div>
    </div>
  );
}
