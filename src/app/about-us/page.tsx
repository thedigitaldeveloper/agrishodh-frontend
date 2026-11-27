import type { Metadata } from 'next';

import { DynamicZone } from '@/components/cms/dynamic-zone';
import { RichText } from '@/components/cms/rich-text';
import { ButtonLink } from '@/components/ui/button';
import { EmptyState } from '@/components/ui/empty-state';
import { PageHeader } from '@/components/ui/page-header';
import type { BlocksContent } from '@/lib/cms/blocks';
import type { HighlightListBlock, RichTextBlock } from '@/lib/cms/repositories/content';
import { getAboutPage, type SingleTypePage } from '@/lib/cms/repositories/page';
import type { DynamicZoneComponent } from '@/lib/cms/types';
import { SITE_NAME } from '@/lib/env';
import { buildMetadata } from '@/lib/metadata';
import { JsonLdGraph } from '@/lib/seo/json-ld';
import { breadcrumbSchema } from '@/lib/seo/schemas';

const TRAIL = [
  { name: 'Home', path: '/' },
  { name: 'About us', path: '/about-us' },
];

interface AboutPageContent {
  eyebrow?: string;
  heading?: string;
  intro?: string;
  metrics?: Array<{ value: string; label: string; detail?: string }>;
  cta?: { heading?: string; description?: string };
}

type AboutPageData = SingleTypePage & { page_content?: AboutPageContent | null };

function isRichTextBlock(block: DynamicZoneComponent): block is RichTextBlock {
  return block.__component === 'common.rich-text';
}

function isHighlightListBlock(block: DynamicZoneComponent): block is HighlightListBlock {
  return block.__component === 'common.highlight-list';
}

export async function generateMetadata(): Promise<Metadata> {
  const page = (await getAboutPage()) as AboutPageData | null;
  return buildMetadata({
    seo: page?.seo,
    title: page?.name ?? `About ${SITE_NAME}`,
    description:
      page?.seo?.metaDescription ??
      page?.page_content?.intro ??
      `Learn more about ${SITE_NAME} and our source-verified higher education discovery platform.`,
    path: '/about-us',
  });
}

export default async function AboutPage() {
  const page = (await getAboutPage()) as AboutPageData | null;
  const pageContent = page?.page_content ?? null;
  const blocks = page?.content ?? [];
  const metrics = pageContent?.metrics ?? [];
  const hasContent = blocks.length > 0 || Boolean(pageContent?.heading || pageContent?.intro || metrics.length);

  return (
    <div className="container-page py-6 lg:py-10">
      <JsonLdGraph items={[breadcrumbSchema(TRAIL)]} />

      <PageHeader
        eyebrow={pageContent?.eyebrow}
        title={page?.name ?? `About ${SITE_NAME}`}
        description={pageContent?.intro}
        crumbs={TRAIL}
      />

      <div className="mt-8 space-y-10">
        {!hasContent ? (
          <EmptyState
            title={`About ${SITE_NAME} is being updated`}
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

            {blocks.map((block) => {
              const key = `${block.__component}-${block.id}`;
              if (isRichTextBlock(block)) {
                return (
                  <section key={key} className="rounded-2xl border border-ink-200 bg-white p-6 shadow-card sm:p-8">
                    {block.heading ? (
                      <h2 className="mb-4 font-display text-xl font-bold text-ink-950 sm:text-2xl">
                        {block.heading}
                      </h2>
                    ) : null}
                    <RichText content={block.body as BlocksContent | null} />
                  </section>
                );
              }
              if (isHighlightListBlock(block) && block.items?.length) {
                return (
                  <section key={key} className="space-y-4">
                    {block.name ? (
                      <h2 className="font-display text-xl font-bold text-ink-950 sm:text-2xl">
                        {block.name}
                      </h2>
                    ) : null}
                    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
                      {block.items.map((item) => (
                        <div
                          key={item.id}
                          className="rounded-2xl border border-ink-200 bg-white p-6 shadow-card"
                        >
                          {item.key ? (
                            <p className="font-display text-base font-bold text-[#10281E]">{item.key}</p>
                          ) : null}
                          {item.value ? (
                            <p className="mt-2 text-xs leading-relaxed text-ink-600">{item.value}</p>
                          ) : null}
                        </div>
                      ))}
                    </div>
                  </section>
                );
              }
              return <DynamicZone key={key} blocks={[block]} />;
            })}

            {metrics.length > 0 ? (
              <section aria-label={`${SITE_NAME} metrics`} className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
                {metrics.map((metric) => (
                  <div
                    key={metric.label}
                    className="rounded-2xl border border-ink-200 bg-white p-6 shadow-card"
                  >
                    <p className="font-display text-3xl font-extrabold text-[#10281E]">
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
        <section className="surface-inverse mt-10 rounded-card bg-[#10281E] px-6 py-8 text-center text-white lg:px-12">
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
            <ButtonLink href="/mentors" variant="inverse" size="lg">
              Meet academic mentors
            </ButtonLink>
          </div>
        </section>
      ) : null}
    </div>
  );
}
