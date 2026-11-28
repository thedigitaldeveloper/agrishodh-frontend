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
        className={cn('ag-dir-hero', hasDock ? 'pt-6 pb-11 sm:pt-8 sm:pb-14' : 'py-7 sm:py-10')}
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
            <Breadcrumbs items={crumbs} tone="page" className="mb-4 text-xs sm:text-sm" />
          ) : null}

          <div className="flex flex-col gap-5 md:flex-row md:items-end md:justify-between">
            <div className="min-w-0 flex-1 space-y-3">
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
                <ul className="flex flex-wrap items-center gap-2 pt-1" aria-label="Directory highlights">
                  {stats.map((stat) => (
                    <li
                      key={`${stat.label}-${stat.value}`}
                      className="inline-flex max-w-full items-center gap-1.5 rounded-full border border-[#D6E2DB] bg-white/85 px-3 py-1.5 text-xs font-semibold text-[#124B3B] shadow-2xs"
                    >
                      <span className="font-bold text-[#183A31] tabular-nums">{stat.value}</span>
                      <span className="text-[#4F655E]">{stat.label}</span>
                    </li>
                  ))}
                </ul>
              ) : null}
            </div>

            {actions ? (
              <div className="flex shrink-0 flex-wrap items-center gap-2.5 md:pb-0.5">{actions}</div>
            ) : null}
          </div>
        </div>
      </section>

      {hasDock ? (
        <div className="container-page ag-dir-hero__dock-wrap -mt-6">
          <div className="min-w-0 rounded-2xl border border-[#D6E2DB] bg-white p-4 shadow-sm sm:p-5">
            {children}
          </div>
        </div>
      ) : null}
    </div>
  );
}
