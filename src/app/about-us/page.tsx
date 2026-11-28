import type { Metadata } from 'next';

import { DynamicZone } from '@/components/cms/dynamic-zone';
import { ButtonLink } from '@/components/ui/button';
import { EmptyState } from '@/components/ui/empty-state';
import { PageHeader } from '@/components/ui/page-header';
import { getAboutPage, type AboutPageContent, type SingleTypePage } from '@/lib/cms/repositories/page';
import { getSiteSettings } from '@/lib/cms/repositories/settings';
import { SITE_NAME } from '@/lib/env';
import { buildMetadata } from '@/lib/metadata';
import { JsonLdGraph } from '@/lib/seo/json-ld';
import { breadcrumbSchema, customSchema } from '@/lib/seo/schemas';

const TRAIL = [
  { name: 'Home', path: '/' },
  { name: 'About us', path: '/about-us' },
];

type AboutPageData = SingleTypePage<AboutPageContent>;

export async function generateMetadata(): Promise<Metadata> {
  const [rawPage, siteSettings] = await Promise.all([getAboutPage(), getSiteSettings()]);
  const page = rawPage as AboutPageData | null;
  const brandName = siteSettings.brandName?.trim() || SITE_NAME;
  return buildMetadata({
    seo: page?.seo,
    title: page?.name ?? `About ${brandName}`,
    description:
      page?.seo?.metaDescription ??
      page?.page_content?.intro ??
      `Learn more about ${brandName} and our source-verified higher education discovery platform.`,
    path: '/about-us',
  });
}

export default async function AboutPage() {
  const [rawPage, siteSettings] = await Promise.all([getAboutPage(), getSiteSettings()]);
  const page = rawPage as AboutPageData | null;
  const brandName = siteSettings.brandName?.trim() || SITE_NAME;
  const pageContent = page?.page_content ?? null;
  const blocks = page?.content ?? [];
  const metrics = pageContent?.metrics ?? [];
  const hasContent = blocks.length > 0 || Boolean(pageContent?.heading || pageContent?.intro || metrics.length);

  return (
    <div className="container-page py-6 lg:py-10">
      <JsonLdGraph items={[breadcrumbSchema(TRAIL), customSchema(page?.seo)]} />

      <PageHeader
        eyebrow={pageContent?.eyebrow}
        title={page?.name ?? `About ${brandName}`}
        description={pageContent?.heading ? undefined : pageContent?.intro}
        crumbs={TRAIL}
      />

      <div className="mt-8 space-y-10">
        {!hasContent ? (
          <EmptyState
            title={`About ${brandName} is being updated`}
            description="Details for this page are managed in the CMS and will appear here once published."
            action={
              <ButtonLink href="/" variant="outline">
                Back to homepage
              </ButtonLink>
            }
          />
        ) : (
          <>
            {pageContent?.heading ? (
              <section className="rounded-2xl border border-ink-200 bg-white p-6 shadow-card sm:p-8">
                <h2 className="font-display text-2xl font-bold text-ink-950 lg:text-3xl">
                  {pageContent.heading}
                </h2>
                {pageContent.intro ? (
                  <p className="mt-3 max-w-3xl text-base leading-relaxed text-ink-700">
                    {pageContent.intro}
                  </p>
                ) : null}
              </section>
            ) : null}

            <DynamicZone blocks={blocks} />

            {metrics.length > 0 ? (
              <section aria-label={`${brandName} metrics`} className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
                {metrics.map((metric) => (
                  <div
                    key={metric.label}
                    className="rounded-2xl border border-ink-200 bg-white p-6 shadow-card"
                  >
                    <p className="font-display text-3xl font-extrabold text-brand-900">
                      {metric.value}
                    </p>
                    <p className="mt-1 text-sm font-bold text-ink-900">{metric.label}</p>
                    {metric.detail ? (
                      <p className="mt-1.5 text-xs leading-relaxed text-ink-600">{metric.detail}</p>
                    ) : null}
                  </div>
                ))}
              </section>
            ) : null}
          </>
        )}
      </div>

      {pageContent?.cta?.heading || pageContent?.cta?.description ? (
        <section className="surface-inverse mt-10 rounded-card bg-brand-900 px-6 py-8 text-center text-white lg:px-12">
          {pageContent.cta.heading ? (
            <h2 className="font-display text-2xl font-extrabold text-balance text-white lg:text-3xl">
              {pageContent.cta.heading}
            </h2>
          ) : null}
          {pageContent.cta.description ? (
            <p className="mx-auto mt-3 max-w-2xl text-white/80">
              {pageContent.cta.description}
            </p>
          ) : null}
          <div className="mt-7 flex flex-wrap justify-center gap-3">
            <ButtonLink href="/contact-us" variant="accent" size="lg">
              Contact our admissions desk
            </ButtonLink>
            <ButtonLink href="/agriculture-colleges" variant="inverse" size="lg">
              Explore agriculture colleges
            </ButtonLink>
          </div>
        </section>
      ) : null}
    </div>
  );
}
