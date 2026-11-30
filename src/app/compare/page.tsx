import type { Metadata } from 'next';
import Image from 'next/image';
import Link from 'next/link';
import { Fragment, Suspense, type ReactNode } from 'react';
import {
  ArrowRight,
  ArrowRightLeft,
  Award,
  BookOpen,
  Building2,
  Calendar,
  GraduationCap,
  MapPin,
  MessageCircle,
  ShieldCheck,
  Sparkles,
  Star,
  Trophy,
} from 'lucide-react';

import { ComparePicker, RemoveButton } from '@/components/compare/compare-picker';
import { MAX_COMPARE } from '@/components/compare/limits';
import { Badge } from '@/components/ui/badge';
import { ButtonLink } from '@/components/ui/button';
import { InnerDirectoryHero } from '@/components/ui/inner-directory-hero';
import { cmsFetchOptional } from '@/lib/cms/client';
import { isUnoptimizableAsset, resolveThumbnail } from '@/lib/cms/media';
import { getHomePageData } from '@/lib/cms/repositories/home';
import { getSiteSettings } from '@/lib/cms/repositories/settings';
import {
  getUniversityBySlug,
  listUniversities,
  type Taxonomy,
  type UniversityCard,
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

async function comparisonOptions(): Promise<UniversityCard[]> {
  const first = await listUniversities({ pageSize: 100 });
  const universities = [...first.universities];
  for (let page = 2; page <= first.pagination.pageCount; page += 1) {
    const next = await listUniversities({ page, pageSize: 100 });
    universities.push(...next.universities);
    if (!next.universities.length) break;
  }
  return universities.filter(
    (university, index) =>
      university.slug && universities.findIndex((entry) => entry.slug === university.slug) === index
  );
}

function baseFlagshipScore(university: UniversityCard): number {
  let score = 0;

  // ICAR approval (+5)
  if (university.approvals?.some((approval) => /\bicar\b/i.test(approval.name))) {
    score += 5;
  }

  // State Agricultural University / Public / Central ownership (+4)
  if (
    university.ownership_type?.name &&
    /\b(?:public|central|government|agricultural university|sau)\b/i.test(university.ownership_type.name)
  ) {
    score += 4;
  }

  // Real logo (+0.5 tie-breaker without overriding flagship SAUs)
  if (
    resolveThumbnail(university.card_logo || university.logo, 96, university.name)
  ) {
    score += 0.5;
  }

  // CMS rating
  if (typeof university.rating === 'number' && Number.isFinite(university.rating) && university.rating > 0) {
    score += university.rating;
  }

  // Highlights / program_fees / rankings richness (+1.5)
  const detailLike = university as Partial<UniversityDetail>;
  if (
    (detailLike.highlights && detailLike.highlights.length > 0) ||
    (detailLike.program_fees && detailLike.program_fees.length > 0) ||
    (university.rankings && university.rankings.length > 0) ||
    (university.streams && university.streams.length >= 2)
  ) {
    score += 1.5;
  }

  return score;
}

/**
 * Ranks universities for default comparison starters & Quick Add:
 * 1) Honors curated `home.comparisonUniversities` slugs first.
 * 2) Ranks remaining universities by CMS flagship signals + state diversity bonus.
 */
function rankFlagshipUniversities(
  universities: UniversityCard[],
  curatedSlugs: string[]
): UniversityCard[] {
  if (universities.length <= 1) return universities;

  const bySlug = new Map(universities.map((u) => [u.slug, u]));
  const curated: UniversityCard[] = [];
  const used = new Set<string>();

  for (const slug of curatedSlugs) {
    const match = bySlug.get(slug);
    if (match && !used.has(match.slug)) {
      curated.push(match);
      used.add(match.slug);
    }
  }

  const remaining = universities
    .filter((u) => !used.has(u.slug))
    .map((u) => ({ university: u, base: baseFlagshipScore(u) }));

  // Pick top 12 non-curated candidates greedily with a state diversity bonus (+2.5)
  // so flagship SAUs across states (PAU, IARI, TNAU, GBPUAT, etc.) lead naturally.
  const seenStates = new Set(
    curated
      .map((u) => u.state?.trim().toLowerCase())
      .filter((s): s is string => Boolean(s))
  );

  const diversified: UniversityCard[] = [];
  const pool = [...remaining];
  const targetDiversified = Math.min(12, pool.length);

  while (diversified.length < targetDiversified && pool.length > 0) {
    let bestIdx = 0;
    let bestScore = -Infinity;

    for (let i = 0; i < pool.length; i += 1) {
      const { university, base } = pool[i];
      const stateKey = university.state?.trim().toLowerCase();
      const diversityBonus = stateKey && !seenStates.has(stateKey) ? 2.5 : 0;
      const total = base + diversityBonus;

      if (total > bestScore) {
        bestScore = total;
        bestIdx = i;
      }
    }

    const [picked] = pool.splice(bestIdx, 1);
    diversified.push(picked.university);
    const pickedState = picked.university.state?.trim().toLowerCase();
    if (pickedState) seenStates.add(pickedState);
  }

  const rest = pool
    .sort((a, b) => b.base - a.base || a.university.name.localeCompare(b.university.name))
    .map((entry) => entry.university);

  return [...curated, ...diversified, ...rest];
}

function universityMonogram(university: UniversityCard): string {
  const shortMark = university.short_mark?.trim();
  if (shortMark && shortMark.length <= 8) return shortMark.toUpperCase();

  const paren = university.name.match(/\(([A-Za-z0-9]{2,8})\)/);
  if (paren) return paren[1].toUpperCase();

  const words = university.name
    .replace(/[^A-Za-z0-9\s]/g, ' ')
    .split(/\s+/)
    .filter((w) => w && !/^(?:of|for|and|the|in|at|on|university|college|institute)$/i.test(w));

  const initials = words
    .slice(0, 4)
    .map((w) => w[0]?.toUpperCase() ?? '')
    .join('');

  return initials.length >= 2 ? initials : university.name.slice(0, 3).toUpperCase();
}

type SearchParams = Record<string, string | string[] | undefined>;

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

  const [rawOptions, selected, siteSettings, homeData] = await Promise.all([
    cmsFetchOptional(comparisonOptions, []),
    Promise.all(slugs.map((slug) => resolveCompareUniversity(slug))),
    getSiteSettings(),
    cmsFetchOptional(getHomePageData, null),
  ]);

  const curatedSlugs = [
    ...(homeData?.comparisonUniversities?.map((u) => u.slug) ?? []),
    ...(homeData?.comparisonSection?.defaultSlugs ?? []),
  ];
  const rankedOptions = rankFlagshipUniversities(rawOptions, curatedSlugs);

  const chosen = selected.filter((entry): entry is UniversityDetail => entry !== null);
  const dropped = requested.length - chosen.length;

  const stateCount = new Set(
    rankedOptions.map((u) => u.state?.trim()).filter((s): s is string => Boolean(s))
  ).size;

  const stats = [
    { label: 'Universities Available', value: rankedOptions.length },
    { label: 'Max Side-by-Side', value: MAX_COMPARE },
    ...(stateCount > 0 ? [{ label: 'States Covered', value: stateCount }] : []),
  ];

  return (
    <div className="min-h-screen bg-[#f6faf7] pb-14">
      <InnerDirectoryHero
        eyebrow="University Comparison"
        title="Compare Universities"
        description={`Evaluate published approvals, ownership, study modes, programme fees and institutional highlights across up to ${MAX_COMPARE} agricultural universities side by side.`}
        crumbs={CRUMBS}
        headingId="compare-heading"
        stats={stats}
        actions={
          <>
            <ButtonLink href="/universities" variant="outline" size="sm">
              Browse Directory
            </ButtonLink>
            <ButtonLink href="/common-application-form" variant="accent" size="sm">
              Request Guidance
            </ButtonLink>
          </>
        }
      />

      {/* Main Workspace Layout: Sticky Sidebar + Main Table Area */}
      <div className="container-page pt-7 sm:pt-8">
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-[19rem_minmax(0,1fr)] lg:gap-8">
          {/* Left Sticky Selector Rail */}
          <aside aria-label="Comparison picker" className="min-w-0 lg:sticky lg:top-24 lg:self-start">
            <Suspense fallback={<PickerSkeleton />}>
              <ComparePicker
                options={rankedOptions.map((university) => ({
                  slug: university.slug,
                  name: university.name,
                  location: [university.city, university.state].filter(Boolean).join(', '),
                  state: university.state,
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
            <div className="mt-4 rounded-2xl border border-[#D6E2DB] bg-gradient-to-br from-[#E9F2EC]/80 to-white p-4 shadow-xs">
              <div className="flex items-center gap-2 text-xs font-bold text-[#183A31]">
                <Sparkles className="size-4 shrink-0 text-[#124B3B]" aria-hidden="true" />
                <span>Need Expert Guidance?</span>
              </div>
              <p className="mt-1 text-xs leading-relaxed text-[#4F655E]">
                Ask an advisor about current programme fees, ICAR accreditation and admission cutoffs.
              </p>
              <div className="mt-3 flex gap-2">
                <ButtonLink
                  href="/common-application-form"
                  size="sm"
                  className="min-h-11 flex-1 py-2 text-xs font-bold"
                >
                  Request Guidance
                </ButtonLink>
                {siteSettings.whatsappNumber ? (
                  <a
                    href={`https://wa.me/${siteSettings.whatsappNumber}?text=${encodeURIComponent(`Hi ${SITE_NAME}, I am comparing universities and would like admission guidance.`)}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex min-h-11 min-w-11 items-center justify-center rounded-lg border border-[#D6E2DB] bg-[#E9F2EC] px-3 py-2 text-[#124B3B] transition-colors hover:bg-[#DCE9BB]"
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
              <CompareEmptyState options={rankedOptions} />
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
  return <div className="h-64 animate-pulse rounded-2xl border border-[#D6E2DB] bg-white" />;
}

function buildStarterPairs(options: UniversityCard[]): [UniversityCard, UniversityCard][] {
  if (options.length < 2) return [];

  const top = options.slice(0, 8);
  const pairs: [UniversityCard, UniversityCard][] = [];
  const usedPairs = new Set<string>();

  const tryAdd = (a?: UniversityCard, b?: UniversityCard) => {
    if (!a || !b || a.slug === b.slug) return;
    const key = [a.slug, b.slug].sort().join('::');
    if (usedPairs.has(key)) return;
    usedPairs.add(key);
    pairs.push([a, b]);
  };

  // Prefer distinct institutions and distinct states across the 4 starter cards.
  tryAdd(top[0], top[1]);
  tryAdd(top[2], top[3]);
  if (top.length >= 6) {
    tryAdd(top[4], top[5]);
    tryAdd(top[0], top[2]);
  } else {
    tryAdd(top[0], top[2]);
    tryAdd(top[1], top[3]);
  }

  // Backfill up to 4 pairs if catalog is small.
  for (let i = 0; i < top.length && pairs.length < 4; i += 1) {
    for (let j = i + 1; j < top.length && pairs.length < 4; j += 1) {
      tryAdd(top[i], top[j]);
    }
  }

  return pairs.slice(0, 4);
}

function UniversityStarterThumb({ university }: { university: UniversityCard }) {
  const logo = resolveThumbnail(university.card_logo || university.logo, 96, university.name);
  const monogram = universityMonogram(university);
  const ownership = university.ownership_type?.name;

  return (
    <div className="flex min-w-0 items-start gap-2.5">
      {logo ? (
        <div className="flex size-10 shrink-0 items-center justify-center overflow-hidden rounded-xl border border-[#D6E2DB] bg-[#f6faf7] p-1 shadow-2xs">
          <Image
            src={logo.src}
            alt=""
            width={logo.width ?? 48}
            height={logo.height ?? 48}
            unoptimized={isUnoptimizableAsset(logo.src)}
            className="size-full object-contain"
          />
        </div>
      ) : (
        <div
          aria-hidden="true"
          className="flex size-10 shrink-0 items-center justify-center rounded-xl border border-[#D6E2DB] bg-[#E9F2EC] text-[11px] font-extrabold text-[#124B3B]"
        >
          {monogram}
        </div>
      )}

      <div className="min-w-0 flex-1">
        <p className="line-clamp-2 font-sans text-xs font-bold leading-snug text-[#183A31]">
          {university.name}
        </p>
        <div className="mt-1 flex flex-wrap items-center gap-1">
          {university.state ? (
            <span className="inline-flex max-w-full items-center truncate rounded-full border border-[#D6E2DB] bg-white px-2 py-0.5 text-[10px] font-semibold text-[#4F655E]">
              {university.state}
            </span>
          ) : null}
          {ownership ? (
            <span className="inline-flex max-w-full items-center truncate rounded-full bg-[#E9F2EC] px-2 py-0.5 text-[10px] font-bold text-[#124B3B]">
              {ownership}
            </span>
          ) : null}
        </div>
      </div>
    </div>
  );
}

/** Quick starts use CMS-scored flagship universities across states. */
function CompareEmptyState({ options }: { options: UniversityCard[] }) {
  const starterPairs = buildStarterPairs(options);

  return (
    <div className="rounded-2xl border border-[#D6E2DB] bg-white p-4 shadow-xs sm:p-6 lg:p-7">
      <div className="mx-auto max-w-xl text-center">
        <div className="mx-auto flex size-12 items-center justify-center rounded-2xl border border-[#D6E2DB] bg-[#E9F2EC] text-[#124B3B] shadow-2xs sm:size-13">
          <ArrowRightLeft className="size-5 sm:size-6" aria-hidden="true" />
        </div>

        <h2 className="mt-3 font-sans text-lg font-bold text-[#183A31] sm:mt-3.5 sm:text-xl">
          Select Universities to Begin Comparison
        </h2>
        <p className="mt-1.5 text-xs leading-relaxed text-[#4F655E] sm:text-sm">
          {options.length
            ? `Choose up to ${MAX_COMPARE} universities using the left picker, or launch a flagship comparison below.`
            : 'University information is being updated. Explore programmes or request guidance while the catalogue is refreshed.'}
        </p>
      </div>

      {/* 4 Visual University A vs University B Starter Comparison Cards */}
      {starterPairs.length > 0 ? (
        <div className="mt-5 grid gap-3 sm:mt-6 sm:gap-4 md:grid-cols-2">
          {starterPairs.map(([first, second]) => {
            const query = new URLSearchParams();
            query.append('u', first.slug);
            query.append('u', second.slug);
            const href = `/compare?${query.toString()}`;

            return (
              <Link
                key={`${first.slug}:${second.slug}`}
                href={href}
                className="group relative flex flex-col justify-between rounded-2xl border border-[#D6E2DB] bg-[#f6faf7] p-3.5 transition-all duration-200 hover:-translate-y-0.5 hover:border-[#124B3B] hover:bg-white hover:shadow-card-hover sm:p-4"
              >
                <div className="space-y-2.5 sm:space-y-3">
                  <UniversityStarterThumb university={first} />

                  <div className="relative flex items-center justify-center">
                    <span className="h-px w-full bg-[#D6E2DB]" aria-hidden="true" />
                    <span className="absolute inline-flex items-center rounded-full border border-[#c5d996] bg-[#DCE9BB] px-2.5 py-0.5 text-[10px] font-extrabold tracking-wider text-[#183A31]">
                      VS
                    </span>
                  </div>

                  <UniversityStarterThumb university={second} />
                </div>

                <div className="mt-3.5 flex items-center justify-between border-t border-[#D6E2DB]/80 pt-2.5 text-xs font-bold text-[#124B3B] group-hover:text-[#0E3C2F] sm:mt-4 sm:pt-3">
                  <span>Launch Comparison</span>
                  <span className="inline-flex size-6 items-center justify-center rounded-full bg-[#E9F2EC] text-[#124B3B] transition-all duration-200 group-hover:translate-x-0.5 group-hover:bg-[#124B3B] group-hover:text-white">
                    <ArrowRight className="size-3" aria-hidden="true" />
                  </span>
                </div>
              </Link>
            );
          })}
        </div>
      ) : null}

      {/* Flagship Quick Add Chips */}
      <div className="mt-7 border-t border-[#D6E2DB]/80 pt-5">
        <h3 className="text-center text-[11px] font-bold uppercase tracking-wider text-[#4F655E]">
          {options.length ? 'Or start by picking a flagship university' : 'Continue exploring'}
        </h3>
        <ul className="mt-3 flex flex-wrap justify-center gap-2">
          {options.slice(0, 8).map((university) => (
            <li key={university.documentId}>
              <Link
                href={`/compare?u=${encodeURIComponent(university.slug)}`}
                className="inline-flex min-h-10 items-center gap-1.5 rounded-full border border-[#D6E2DB] bg-white px-3.5 py-1.5 text-xs font-semibold text-[#183A31] shadow-2xs transition-all hover:border-[#124B3B] hover:bg-[#E9F2EC] hover:text-[#124B3B]"
              >
                <span>{university.name}</span>
                <span className="text-xs font-extrabold text-[#124B3B]">+</span>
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
    icon: <ShieldCheck className="size-4 text-[#124B3B]" />,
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
    icon: <Award className="size-4 text-[#124B3B]" />,
    render: (u) => {
      const naac = u.approvals.find((a) => isNaacApproval(a.name));
      return naac ? (
        <Badge tone="brand" className="font-extrabold">
          {naac.name}
        </Badge>
      ) : (
        <span className="text-[#4F655E]">Not published</span>
      );
    },
  },
  {
    category: 'Accreditation & Approvals',
    label: 'Statutory Approvals',
    icon: <Award className="size-4 text-[#124B3B]" />,
    render: (u) => {
      const statutory = u.approvals.filter((a) => isOtherStatutoryApproval(a.name));
      return <TermChips items={statutory} tone="neutral" />;
    },
  },
  {
    category: 'Accreditation & Approvals',
    label: 'Rankings & Recognition',
    icon: <Trophy className="size-4 text-[#124B3B]" />,
    render: (u) => <TermChips items={u.rankings} tone="brand" />,
  },
  {
    category: 'Accreditation & Approvals',
    label: 'Affiliations',
    icon: <Award className="size-4 text-[#4F655E]" />,
    render: (u) => <TermChips items={u.affiliations} tone="neutral" />,
  },
  {
    category: 'Accreditation & Approvals',
    label: 'Institute Tier',
    icon: <Building2 className="size-4 text-[#4F655E]" />,
    render: (u) => <TermChips items={u.institute_tiers} tone="brand" />,
  },

  // 2. Institutional Profile
  {
    category: 'Institutional Profile',
    label: 'Ownership Type',
    icon: <Building2 className="size-4 text-[#124B3B]" />,
    render: (u) =>
      u.ownership_type ? (
        <Badge tone="brand">{u.ownership_type.name}</Badge>
      ) : (
        <span className="text-[#4F655E]">—</span>
      ),
  },
  {
    category: 'Institutional Profile',
    label: 'Year Established',
    icon: <Calendar className="size-4 text-[#4F655E]" />,
    render: (u) => (
      <span className="font-semibold text-[#183A31]">{universityEstablishedYear(u) ?? '—'}</span>
    ),
  },
  {
    category: 'Institutional Profile',
    label: 'Location / State',
    icon: <MapPin className="size-4 text-[#4F655E]" />,
    render: (u) => {
      const loc = [u.city, u.state].filter(Boolean).join(', ');
      return loc ? (
        <span className="inline-flex items-center gap-1 font-medium text-[#183A31]">
          <MapPin className="size-3 shrink-0 text-[#124B3B]" />
          <span>{loc}</span>
        </span>
      ) : (
        <span className="text-[#4F655E]">—</span>
      );
    },
  },
  {
    category: 'Institutional Profile',
    label: 'Student Rating',
    icon: <Star className="size-4 text-[#124B3B]" />,
    render: (u) => {
      const rating = numericRating(u.rating);
      return rating !== null ? (
        <span className="inline-flex items-center gap-1 font-bold text-[#183A31]">
          <Star className="size-3.5 fill-[#124B3B] text-[#124B3B]" />
          {rating.toFixed(1)}
          <span className="text-xs font-normal text-[#4F655E]">/ 5.0</span>
        </span>
      ) : (
        <span className="text-[#4F655E]">—</span>
      );
    },
  },

  // 3. Academics & Modes
  {
    category: 'Academics & Offerings',
    label: 'Study Modes',
    icon: <GraduationCap className="size-4 text-[#124B3B]" />,
    render: (u) => <TermChips items={u.course_modes} tone="brand" />,
  },
  {
    category: 'Academics & Offerings',
    label: 'Programme Fees',
    icon: <BookOpen className="size-4 text-[#124B3B]" />,
    render: (u) => {
      const fees = (u.program_fees ?? []).filter((entry) => entry.program?.slug);
      if (!fees.length) return <span className="text-[#4F655E]">Request current programme fees</span>;
      return (
        <ul className="space-y-3">
          {fees.map((entry) => {
            const fee = entry.fee === null || entry.fee === undefined ? null : Number(entry.fee);
            const published = fee !== null && Number.isFinite(fee) && fee >= 0;
            return (
              <li key={entry.id}>
                <Link
                  href={`/university/${u.slug}/${entry.program!.slug}`}
                  className="font-semibold text-[#124B3B] underline-offset-4 hover:underline"
                >
                  {entry.program!.name}
                </Link>
                <p className="mt-1 font-semibold text-[#183A31]">
                  {published ? formatFee(fee) : 'On request'}
                </p>
                {entry.note ? (
                  <p className="mt-1 text-xs leading-relaxed text-[#4F655E]">{entry.note}</p>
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
    icon: <BookOpen className="size-4 text-[#4F655E]" />,
    render: (u) => <TermChips items={u.streams} tone="neutral" />,
  },
  {
    category: 'Academics & Offerings',
    label: 'Key Programs',
    icon: <GraduationCap className="size-4 text-[#4F655E]" />,
    render: (u) => <TermChips items={u.courses} tone="neutral" />,
  },
  {
    category: 'Academics & Offerings',
    label: 'Exams Accepted',
    icon: <Award className="size-4 text-[#4F655E]" />,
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
    icon: <Sparkles className="size-4 text-[#124B3B]" />,
    render: (university: UniversityDetail) => {
      const val = university.highlights.find((h) => h.key?.trim() === key)?.value;
      return val ? (
        <span className="font-semibold text-[#183A31]">{val}</span>
      ) : (
        <span className="text-[#4F655E]">—</span>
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
  if (!items || items.length === 0) return <span className="text-[#4F655E]">Not published</span>;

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
          <span className="text-xs font-bold text-[#4F655E]">+{rest} more</span>
        </li>
      ) : null}
    </ul>
  );
}

const STICKY_LABEL = 'sticky left-0 z-20 bg-white shadow-[1px_0_0_0_#D6E2DB]';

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
        <div className="mb-2.5 flex md:hidden">
          <span className="inline-flex items-center gap-1.5 rounded-full border border-[#D6E2DB] bg-[#E9F2EC] px-3 py-1 text-xs font-semibold text-[#124B3B] shadow-2xs">
            Swipe horizontally to compare columns →
          </span>
        </div>
      ) : null}
      <div className="w-full max-w-full overflow-x-auto rounded-2xl border border-[#D6E2DB] bg-white shadow-sm [-webkit-overflow-scrolling:touch]">
        <table className={cn('w-full border-collapse text-xs sm:text-sm', !single && 'min-w-[38rem] sm:min-w-[48rem]')}>
          <caption className="sr-only">University Comparison Table</caption>
          <thead>
            <tr className="border-b border-[#D6E2DB] bg-[#f6faf7]">
              <th
                scope="col"
                className={cn(
                  STICKY_LABEL,
                  'w-28 min-w-[7rem] border-b border-[#D6E2DB] bg-[#f6faf7] p-2.5 text-left align-bottom sm:w-48 sm:min-w-[12rem] sm:p-4'
                )}
              >
                <div className="flex items-center gap-1.5 text-[11px] font-extrabold uppercase tracking-wider text-[#4F655E]">
                  <ArrowRightLeft className="size-3.5 shrink-0 text-[#124B3B]" />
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
                    className="min-w-[13.5rem] border-b border-l border-[#D6E2DB] bg-white p-3.5 text-left align-top sm:min-w-[16rem] sm:p-4.5"
                  >
                    <div className="flex h-full flex-col justify-between gap-3">
                      <div className="flex items-start justify-between gap-2">
                        <div className="flex h-14 w-28 shrink-0 items-center justify-center overflow-hidden rounded-xl border border-[#D6E2DB] bg-white p-2 shadow-2xs sm:h-16 sm:w-36">
                          {logo ? (
                            <Image
                              src={logo.src}
                              alt={logo.alt || `${university.name} Logo`}
                              width={logo.width ?? 140}
                              height={logo.height ?? 60}
                              className="max-h-full max-w-full object-contain"
                            />
                          ) : (
                            <span className="font-sans text-lg font-bold text-[#124B3B]">
                              {universityMonogram(university)}
                            </span>
                          )}
                        </div>

                        <RemoveButton slug={university.slug} label={university.name} selected={selectedSlugs} />
                      </div>

                      <div>
                        <div className="flex flex-wrap items-center gap-1.5">
                          <span className="inline-flex size-5 shrink-0 items-center justify-center rounded-full border border-[#D6E2DB] bg-[#E9F2EC] text-[11px] font-extrabold text-[#124B3B]">
                            #{index + 1}
                          </span>
                          {university.tag ? (
                            <Badge tone="brand" className="py-0 text-[11px]">
                              {university.tag.name}
                            </Badge>
                          ) : null}
                        </div>

                        <h3 className="mt-1.5 font-sans text-sm font-bold leading-snug text-[#183A31]">
                          <Link
                            href={`/university/${university.slug}`}
                            className="transition-colors hover:text-[#124B3B]"
                          >
                            {university.name}
                          </Link>
                        </h3>

                        {location ? (
                          <p className="mt-1 flex items-center gap-1 text-[11px] text-[#4F655E]">
                            <MapPin className="size-2.5 shrink-0 text-[#124B3B]" />
                            <span className="truncate">{location}</span>
                          </p>
                        ) : null}
                      </div>

                      {university.show_apply_button ? (
                        <div className="mt-1 flex gap-1.5 border-t border-[#D6E2DB]/70 pt-2">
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
                  className="min-w-[14rem] border-b border-l border-dashed border-[#D6E2DB] bg-[#f6faf7] p-6 text-center align-middle"
                >
                  <div className="mx-auto mb-2 flex size-10 items-center justify-center rounded-xl bg-[#E9F2EC] text-[#124B3B]">
                    <ArrowRightLeft className="size-5" />
                  </div>
                  <p className="text-xs font-bold text-[#183A31]">Add a 2nd University</p>
                  <p className="mt-1 text-xs text-[#4F655E]">
                    Search using the picker to add another institution side by side.
                  </p>
                </th>
              ) : null}
            </tr>
          </thead>

          <tbody>
            {categories.map(([categoryName, catRows]: [string, CompareRow[]]) => (
              <Fragment key={categoryName}>
                <tr className="border-y border-[#D6E2DB] bg-[#E9F2EC]">
                  <th
                    colSpan={universities.length + (single ? 2 : 1)}
                    scope="colgroup"
                    className="border-y border-[#D6E2DB] bg-[#E9F2EC] px-3 py-2.5 text-left text-[11px] font-extrabold uppercase tracking-wider text-[#124B3B] sm:px-4"
                  >
                    <span className="sticky left-3 sm:left-4">{categoryName}</span>
                  </th>
                </tr>

                {catRows.map((row: CompareRow) => (
                  <tr key={row.label} className="group transition-colors hover:bg-[#f6faf7]">
                    <th
                      scope="row"
                      className={cn(
                        STICKY_LABEL,
                        'group-hover:bg-[#f6faf7]',
                        'border-b border-[#D6E2DB]/70 p-2.5 text-left align-top font-semibold text-[#183A31] sm:p-4'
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
                        className="border-b border-l border-[#D6E2DB]/70 p-3 align-top text-xs text-[#183A31] sm:p-4 sm:text-sm"
                      >
                        {row.render(university)}
                      </td>
                    ))}

                    {single ? (
                      <td className="border-b border-l border-dashed border-[#D6E2DB] bg-[#f6faf7]/50" />
                    ) : null}
                  </tr>
                ))}
              </Fragment>
            ))}

            {/* Bottom Action Footer Row */}
            <tr className="border-t-2 border-[#124B3B] bg-[#f6faf7]">
              <th scope="row" className={cn(STICKY_LABEL, 'bg-[#f6faf7] p-3 text-left font-bold text-[#183A31] sm:p-4')}>
                Take Next Step
              </th>
              {universities.map((university) => (
                <td key={university.documentId} className="border-l border-[#D6E2DB]/70 p-3 sm:p-4">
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
                      className="min-h-11 w-full text-xs"
                    >
                      View University Profile
                    </ButtonLink>
                  </div>
                </td>
              ))}
              {single ? <td className="border-l border-dashed border-[#D6E2DB] bg-[#f6faf7]/50" /> : null}
            </tr>
          </tbody>
        </table>
      </div>
    </div>
  );
}
