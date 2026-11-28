import type { Metadata } from 'next';
import Link from 'next/link';
import { Calendar, Mail, ShieldCheck } from 'lucide-react';

import { HtmlSection } from '@/components/cms/html-section';
import { RichText } from '@/components/cms/rich-text';
import { Breadcrumbs } from '@/components/ui/breadcrumbs';
import { ButtonLink } from '@/components/ui/button';
import { EmptyState } from '@/components/ui/empty-state';
import { getStandalonePage } from '@/lib/cms/repositories/page';
import { getSiteSettings } from '@/lib/cms/repositories/settings';
import { SITE_NAME } from '@/lib/env';
import { buildMetadata } from '@/lib/metadata';
import { JsonLdGraph } from '@/lib/seo/json-ld';
import { breadcrumbSchema, customSchema } from '@/lib/seo/schemas';

const TRAIL = [
  { name: 'Home', path: '/' },
  { name: 'Editorial policy', path: '/editorial-policy' },
];

export async function generateMetadata(): Promise<Metadata> {
  const [page, siteSettings] = await Promise.all([
    getStandalonePage('editorial-policy'),
    getSiteSettings(),
  ]);
  const brandName = siteSettings.brandName?.trim() || SITE_NAME;
  return buildMetadata({
    seo: page?.seo,
    title: page?.name ?? `Editorial Policy & Sources — ${brandName}`,
    description:
      page?.seo?.metaDescription ??
      `How ${brandName} compiles, verifies, and reviews university and programme information.`,
    path: '/editorial-policy',
  });
}

export default async function EditorialPolicyPage() {
  const [page, siteSettings] = await Promise.all([
    getStandalonePage('editorial-policy'),
    getSiteSettings(),
  ]);

  const brandName = siteSettings.brandName?.trim() || SITE_NAME;
  const contactEmail = siteSettings.contactEmail;
  const htmlBlock =
    page?.kind === 'legal' && page.body_html?.code?.html?.trim()
      ? { ...page.body_html, __component: 'common.html-section' as const }
      : null;
  const body = page ? (page.kind === 'legal' ? page.description : page.long_description) : null;
  const effectiveDate =
    page && 'effective_date' in page && typeof page.effective_date === 'string'
      ? page.effective_date
      : null;

  return (
    <div className="bg-ink-50/40 py-8 lg:py-14">
      <JsonLdGraph items={[breadcrumbSchema(TRAIL), customSchema(page?.seo)]} />

      <div className="container-page max-w-5xl">
        <Breadcrumbs items={TRAIL} tone="page" className="mb-6" />

        <header className="rounded-3xl border border-ink-200 bg-white p-6 shadow-2xs sm:p-10">
          <div className="flex flex-wrap items-center gap-2.5">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-brand-50 px-3 py-1 text-2xs font-extrabold text-brand-800 ring-1 ring-brand-200/60">
              <ShieldCheck className="size-3.5" />
              <span>{brandName} Editorial</span>
            </span>
            {effectiveDate ? (
              <span className="inline-flex items-center gap-1.5 rounded-full bg-ink-100 px-3 py-1 text-2xs font-semibold text-ink-600">
                <Calendar className="size-3 text-ink-500" />
                <span>Reviewed: {effectiveDate}</span>
              </span>
            ) : null}
          </div>

          <h1 className="mt-4 font-display text-2xl font-extrabold tracking-tight text-balance text-ink-950 sm:text-3xl lg:text-4xl">
            {page?.name ?? 'Editorial Policy & Sources'}
          </h1>
        </header>

        <article className="mt-8 rounded-3xl border border-ink-200 bg-white p-6 shadow-2xs sm:p-10">
          {htmlBlock ? (
            <HtmlSection block={htmlBlock} />
          ) : body?.length ? (
            <RichText content={body} variant="prose" />
          ) : (
            <EmptyState
              title="Editorial policy is unavailable"
              description="This policy is managed in the CMS and will appear here once published."
              action={
                <ButtonLink href="/contact-us" variant="outline">
                  Contact us
                </ButtonLink>
              }
            />
          )}

          <div className="mt-10 flex flex-col gap-4 rounded-2xl border border-brand-200/80 bg-brand-50/50 p-5 sm:flex-row sm:items-center sm:justify-between sm:p-6">
            <div className="space-y-1">
              <h2 className="text-sm font-bold text-ink-900">Report a correction or source update</h2>
              <p className="text-xs leading-relaxed text-ink-600">
                Share the affected page and an official source link through our{' '}
                <Link href="/contact-us" className="font-semibold text-brand-800 underline">
                  contact page
                </Link>
                .
              </p>
            </div>
            {contactEmail ? (
              <a
                href={`mailto:${contactEmail}`}
                className="inline-flex min-h-11 shrink-0 items-center justify-center gap-1.5 rounded-pill bg-brand-900 px-4 py-2 text-xs font-bold text-white shadow-xs transition-colors hover:bg-brand-800"
              >
                <Mail className="size-3.5" />
                <span>{contactEmail}</span>
              </a>
            ) : null}
          </div>
        </article>
      </div>
    </div>
  );
}
