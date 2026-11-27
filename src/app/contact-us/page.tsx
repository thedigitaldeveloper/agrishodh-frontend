import type { Metadata } from 'next';

import { DynamicZone } from '@/components/cms/dynamic-zone';
import { RichText } from '@/components/cms/rich-text';
import { EnquiryForm } from '@/components/forms/enquiry-form';
import { EmptyState } from '@/components/ui/empty-state';
import { PageHeader } from '@/components/ui/page-header';
import type { BlocksContent } from '@/lib/cms/blocks';
import { cmsFetchOptional, cmsSingle } from '@/lib/cms/client';
import type { HighlightListBlock, RichTextBlock } from '@/lib/cms/repositories/content';
import { getContactPage, type SingleTypePage } from '@/lib/cms/repositories/page';
import { getSiteSettings } from '@/lib/cms/repositories/settings';
import { GLOBAL_TAG, collectionTag } from '@/lib/cms/tags';
import type { DynamicZoneComponent } from '@/lib/cms/types';
import { SITE_NAME } from '@/lib/env';
import { buildMetadata } from '@/lib/metadata';
import { JsonLdGraph } from '@/lib/seo/json-ld';
import { breadcrumbSchema } from '@/lib/seo/schemas';

const TRAIL = [
  { name: 'Home', path: '/' },
  { name: 'Contact us', path: '/contact-us' },
];

interface ContactPageContent {
  eyebrow?: string;
  heading?: string;
  description?: string;
  email?: string;
  phone?: string;
  address?: string;
  hours?: string;
}

type ContactPageData = SingleTypePage & { page_content?: ContactPageContent | null };

interface ExtendedSiteSettings {
  office_hours?: string | null;
  office_address?: string | null;
  counselling_desk_name?: string | null;
}

function isRichTextBlock(block: DynamicZoneComponent): block is RichTextBlock {
  return block.__component === 'common.rich-text';
}

function isHighlightListBlock(block: DynamicZoneComponent): block is HighlightListBlock {
  return block.__component === 'common.highlight-list';
}

export async function generateMetadata(): Promise<Metadata> {
  const page = (await getContactPage()) as ContactPageData | null;
  return buildMetadata({
    seo: page?.seo,
    title: page?.name ?? `Contact Us — ${SITE_NAME}`,
    description:
      page?.seo?.metaDescription ??
      page?.page_content?.description ??
      `Contact ${SITE_NAME} for academic guidance, university comparisons, and admissions support.`,
    path: '/contact-us',
  });
}

export default async function ContactPage() {
  const [rawPage, siteSettings, extraSettings] = await Promise.all([
    getContactPage(),
    getSiteSettings(),
    cmsFetchOptional(
      () =>
        cmsSingle<ExtendedSiteSettings>(
          '/site-setting',
          { fields: ['office_hours', 'office_address', 'counselling_desk_name'] },
          { revalidate: 3600, tags: [collectionTag('site-setting'), GLOBAL_TAG] }
        ),
      null
    ),
  ]);

  const page = rawPage as ContactPageData | null;
  const pageContent = page?.page_content ?? null;
  const blocks = page?.content ?? [];

  const officeHours = extraSettings?.office_hours?.trim() || pageContent?.hours?.trim() || '';
  const officeAddress = extraSettings?.office_address?.trim() || pageContent?.address?.trim() || '';
  const contactEmail = siteSettings.contactEmail?.trim() || pageContent?.email?.trim() || '';
  const contactPhone = siteSettings.contactPhone?.trim() || pageContent?.phone?.trim() || '';

  const infoCards = [
    ...(officeHours ? [{ label: 'Counselling Hours', value: officeHours }] : []),
    ...(officeAddress ? [{ label: 'Office Address', value: officeAddress }] : []),
    ...(contactEmail ? [{ label: 'Email', value: contactEmail, href: `mailto:${contactEmail}` }] : []),
    ...(contactPhone
      ? [
          {
            label: 'Phone',
            value: contactPhone,
            href: `tel:${contactPhone.replace(/[^+\d]/g, '')}`,
          },
        ]
      : []),
  ];

  const hasLeftContent =
    blocks.length > 0 ||
    Boolean(pageContent?.heading || pageContent?.description) ||
    infoCards.length > 0;

  return (
    <div className="container-page py-6 lg:py-10">
      <JsonLdGraph items={[breadcrumbSchema(TRAIL)]} />

      <PageHeader
        eyebrow={pageContent?.eyebrow ?? extraSettings?.counselling_desk_name ?? undefined}
        title={page?.name ?? 'Contact us'}
        description={pageContent?.description}
        crumbs={TRAIL}
      />

      <div className="mt-8 grid grid-cols-1 gap-8 lg:grid-cols-[1fr_1.1fr]">
        <div className="min-w-0 space-y-6">
          {!hasLeftContent ? (
            <EmptyState
              title="Contact details unavailable"
              description="Use the enquiry form to reach our team directly."
            />
          ) : (
            <>
              {pageContent?.heading && blocks.length === 0 ? (
                <div className="rounded-2xl border border-ink-200 bg-white p-6 shadow-card">
                  <h2 className="font-display text-2xl font-bold text-ink-950">
                    {pageContent.heading}
                  </h2>
                  {pageContent.description ? (
                    <p className="mt-3 text-sm leading-relaxed text-ink-700">
                      {pageContent.description}
                    </p>
                  ) : null}
                </div>
              ) : null}

              {blocks.map((block) => {
                const key = `${block.__component}-${block.id}`;
                if (isRichTextBlock(block)) {
                  return (
                    <div key={key} className="rounded-2xl border border-ink-200 bg-white p-6 shadow-card">
                      {block.heading ? (
                        <h2 className="mb-3 font-display text-xl font-bold text-ink-950">
                          {block.heading}
                        </h2>
                      ) : null}
                      <RichText content={block.body as BlocksContent | null} />
                    </div>
                  );
                }
                if (isHighlightListBlock(block) && block.items?.length) {
                  return (
                    <div key={key} className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                      {block.items.map((item) => (
                        <div
                          key={item.id}
                          className="rounded-2xl border border-ink-200 bg-white p-5 shadow-card"
                        >
                          {item.key ? (
                            <p className="text-2xs font-extrabold uppercase tracking-wider text-emerald-800">
                              {item.key}
                            </p>
                          ) : null}
                          {item.value ? (
                            <p className="mt-1.5 text-sm leading-relaxed text-ink-700">{item.value}</p>
                          ) : null}
                        </div>
                      ))}
                    </div>
                  );
                }
                return <DynamicZone key={key} blocks={[block]} />;
              })}

              {infoCards.length > 0 ? (
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  {infoCards.map((card) => (
                    <div
                      key={card.label}
                      className="rounded-2xl border border-ink-200 bg-white p-5 shadow-card"
                    >
                      <p className="text-2xs font-extrabold uppercase tracking-wider text-emerald-800">
                        {card.label}
                      </p>
                      {card.href ? (
                        <a
                          href={card.href}
                          className="mt-1 inline-flex min-h-11 items-center font-display text-base font-bold break-all text-ink-950 underline decoration-ink-300 underline-offset-4 hover:text-brand-800"
                        >
                          {card.value}
                        </a>
                      ) : (
                        <p className="mt-1 font-display text-base font-bold break-words text-ink-950">
                          {card.value}
                        </p>
                      )}
                    </div>
                  ))}
                </div>
              ) : null}
            </>
          )}
        </div>

        <div className="min-w-0 rounded-card border border-ink-200 bg-white p-6 shadow-card lg:p-8">
          <h2 className="text-xl font-bold text-ink-900">Send us a message</h2>
          <div className="mt-6">
            <EnquiryForm source="contact" submitLabel="Send message" />
          </div>
        </div>
      </div>
    </div>
  );
}
