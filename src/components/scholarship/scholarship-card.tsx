import Image from 'next/image';
import Link from 'next/link';
import { ArrowRight, Globe, MapPin } from 'lucide-react';

import { resolveThumbnail } from '@/lib/cms/media';
import type { ScholarshipCard as Scholarship } from '@/lib/cms/repositories/scholarship';

function buildProviderMonogram(provider: string | null | undefined, fallbackName: string): string {
  const source = (provider || fallbackName).trim();
  const words = source
    .replace(/[^A-Za-z0-9\s]/g, ' ')
    .split(/\s+/)
    .filter((w) => w && !/^(?:of|for|and|the|in|to|at|on|under|by)$/i.test(w));

  if (words.length === 0) return source.slice(0, 2).toUpperCase() || 'SC';
  if (words.length === 1) return words[0].slice(0, 3).toUpperCase();
  return words
    .slice(0, 3)
    .map((w) => w[0]?.toUpperCase() ?? '')
    .join('');
}

export function ScholarshipCard({ scholarship }: { scholarship: Scholarship }) {
  const href = `/scholarship/${scholarship.slug}`;
  const logo = resolveThumbnail(scholarship.logo, 96, scholarship.name);
  const scopeLabel = scholarship.state?.trim() || 'All India';
  const isAllIndia = !scholarship.state?.trim() || /^all india$/i.test(scholarship.state.trim());
  const providerName = scholarship.provider?.trim() || null;
  const monogram = buildProviderMonogram(providerName, scholarship.name);
  const summaryText =
    scholarship.summary?.trim() ||
    (scholarship.full_name && scholarship.full_name !== scholarship.name ? scholarship.full_name : null);

  return (
    <article className="group relative flex h-full w-full flex-col justify-between overflow-hidden rounded-2xl border border-[#D6E2DB] bg-white p-5 shadow-xs transition-all duration-200 hover:-translate-y-1 hover:border-[#124B3B] hover:shadow-card-hover">
      <div>
        {/* Top Header: Provider Monogram Crest / Logo + Geographic Scope Pill */}
        <div className="flex items-start justify-between gap-3">
          <div className="flex min-w-0 items-center gap-3">
            {logo ? (
              <div className="flex size-12 shrink-0 items-center justify-center overflow-hidden rounded-xl border border-[#D6E2DB] bg-white p-1.5 shadow-2xs">
                <Image
                  src={logo.src}
                  alt=""
                  width={logo.width ?? 64}
                  height={logo.height ?? 64}
                  className="size-full object-contain"
                />
              </div>
            ) : (
              <div
                aria-hidden="true"
                className="flex size-12 shrink-0 items-center justify-center rounded-xl border border-[#D6E2DB] bg-[#E9F2EC] font-sans text-xs font-extrabold tracking-tight text-[#124B3B] shadow-2xs transition-colors group-hover:bg-[#124B3B] group-hover:text-white"
              >
                {monogram}
              </div>
            )}

            <div className="min-w-0">
              {providerName ? (
                <p className="line-clamp-2 text-xs font-semibold leading-snug text-[#4F655E]">
                  {providerName}
                </p>
              ) : (
                <p className="text-xs font-semibold text-[#4F655E]">Financial Aid Scheme</p>
              )}
            </div>
          </div>

          <span className="inline-flex shrink-0 items-center gap-1 rounded-full border border-[#D6E2DB] bg-[#E9F2EC] px-2.5 py-0.5 text-[11px] font-bold text-[#124B3B]">
            {isAllIndia ? (
              <Globe className="size-3 shrink-0 text-[#124B3B]" aria-hidden="true" />
            ) : (
              <MapPin className="size-3 shrink-0 text-[#124B3B]" aria-hidden="true" />
            )}
            <span className="max-w-[7.5rem] truncate">{scopeLabel}</span>
          </span>
        </div>

        {/* Scholarship Name */}
        <div className="mt-4">
          <h3 className="line-clamp-2 font-sans text-base font-bold leading-snug text-[#183A31] transition-colors group-hover:text-[#124B3B]">
            <Link href={href} className="before:absolute before:inset-0">
              {scholarship.name}
            </Link>
          </h3>
        </div>

        {/* Prominent Benefit Amount Highlight Box */}
        <div className="mt-3.5 rounded-xl border border-[#c5d996] bg-[#DCE9BB] px-3.5 py-2.5">
          <p className="text-[10px] font-bold uppercase tracking-wider text-[#124B3B]">
            Fellowship / Benefit
          </p>
          <p className="mt-0.5 text-sm font-semibold leading-snug text-[#183A31]">
            {scholarship.benefit_amount?.trim() || 'View scholarship & fee support details'}
          </p>
        </div>

        {/* 2–3 line clamped summary */}
        {summaryText ? (
          <p className="mt-3 line-clamp-3 text-xs leading-relaxed text-[#4F655E]">
            {summaryText}
          </p>
        ) : null}
      </div>

      {/* Action Bar Footer */}
      <div className="mt-4 border-t border-[#D6E2DB]/80 pt-3">
        <div className="flex items-center justify-between text-xs font-semibold text-[#124B3B] transition-colors group-hover:text-[#0E3C2F]">
          <span>View Eligibility &amp; Apply</span>
          <span className="flex size-6 items-center justify-center rounded-full bg-[#E9F2EC] text-[#124B3B] transition-all duration-200 group-hover:translate-x-0.5 group-hover:bg-[#124B3B] group-hover:text-white">
            <ArrowRight className="size-3" aria-hidden="true" />
          </span>
        </div>
      </div>
    </article>
  );
}
