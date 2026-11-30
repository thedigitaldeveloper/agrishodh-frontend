import type { ReactNode } from 'react';

import { Breadcrumbs } from '@/components/ui/breadcrumbs';
import { cn } from '@/lib/cn';
import './inner-directory-hero.css';

export interface InnerDirectoryHeroStat {
  label: string;
  value: string | number;
}

export interface InnerDirectoryHeroProps {
  title: string;
  description?: ReactNode;
  eyebrow?: string;
  /** Same shape `breadcrumbSchema` takes, so one array feeds the trail and JSON-LD. */
  crumbs?: { name: string; path?: string }[];
  stats?: InnerDirectoryHeroStat[];
  actions?: ReactNode;
  children?: ReactNode;
  headingId?: string;
  className?: string;
}

/**
 * Unified Concept B (AgriTech Campus) header band for directory and listing routes.
 * Renders a soft sage band with breadcrumbs, eyebrow, DM Sans heading, optional KPI
 * pills, right-aligned CTA actions, and an overlapping white filter/search dock card
 * when `children` are provided.
 */
export function InnerDirectoryHero({
  title,
  description,
  eyebrow,
  crumbs,
  stats,
  actions,
  children,
  headingId,
  className,
}: InnerDirectoryHeroProps) {
  const hasDock = Boolean(children);

  return (
    <div className={cn('ag-dir-hero-root', className)}>
      <section
        aria-labelledby={headingId}
        className={cn('ag-dir-hero', hasDock ? 'pt-5 pb-9 sm:pt-8 sm:pb-14' : 'py-6 sm:py-10')}
      >
        <div className="ag-dir-hero__pattern" aria-hidden="true" />
        <svg
          className="ag-dir-hero__leaf"
          viewBox="0 0 280 220"
          fill="none"
          aria-hidden="true"
        >
          <path
            d="M248 16C174 20 118 62 92 128c-10 26-13 52-10 74 34-6 66-22 92-48 44-44 68-92 74-138Z"
            stroke="currentColor"
            strokeWidth="1.5"
          />
          <path
            d="M242 22C184 74 134 128 84 198"
            stroke="currentColor"
            strokeWidth="1.25"
            strokeLinecap="round"
          />
          <path
            d="M172 88c-22-4-44 2-62 12M146 118c-20-2-38 4-54 14M196 58c-18-4-36 0-52 8"
            stroke="currentColor"
            strokeWidth="1"
            strokeLinecap="round"
          />
        </svg>

        <div className="container-page relative">
          {crumbs && crumbs.length > 0 ? (
            <Breadcrumbs items={crumbs} tone="page" className="mb-3.5 text-xs sm:mb-4 sm:text-sm" />
          ) : null}

          <div className="flex flex-col gap-4 sm:gap-5 md:flex-row md:items-end md:justify-between">
            <div className="min-w-0 flex-1 space-y-2.5 sm:space-y-3">
              {eyebrow ? (
                <p className="ag-dir-hero__eyebrow">
                  <span className="ag-dir-hero__eyebrow-bar" aria-hidden="true" />
                  <span>{eyebrow}</span>
                </p>
              ) : null}

              <h1 id={headingId} className="ag-dir-hero__title">
                {title}
              </h1>

              {description ? <p className="ag-dir-hero__description">{description}</p> : null}

              {stats && stats.length > 0 ? (
                <ul className="flex flex-wrap items-center gap-1.5 pt-0.5 sm:gap-2 sm:pt-1" aria-label="Directory highlights">
                  {stats.map((stat) => (
                    <li
                      key={`${stat.label}-${stat.value}`}
                      className="inline-flex max-w-full items-center gap-1.5 rounded-full border border-[#D6E2DB] bg-white/90 px-2.5 py-1 text-[11px] font-semibold text-[#124B3B] shadow-2xs sm:px-3 sm:py-1.5 sm:text-xs"
                    >
                      <span className="font-bold text-[#183A31] tabular-nums">{stat.value}</span>
                      <span className="truncate text-[#4F655E]">{stat.label}</span>
                    </li>
                  ))}
                </ul>
              ) : null}
            </div>

            {actions ? (
              <div className="ag-dir-hero__actions flex shrink-0 flex-wrap items-center gap-2 sm:gap-2.5 md:pb-0.5">
                {actions}
              </div>
            ) : null}
          </div>
        </div>
      </section>

      {hasDock ? (
        <div className="container-page ag-dir-hero__dock-wrap -mt-5 sm:-mt-6">
          <div className="ag-dir-hero__dock min-w-0 max-w-full rounded-2xl border border-[#D6E2DB] bg-white p-3.5 sm:p-5">
            {children}
          </div>
        </div>
      ) : null}
    </div>
  );
}
