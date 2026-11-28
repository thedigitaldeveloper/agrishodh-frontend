import type { Metadata } from 'next';

import { DynamicZone } from '@/components/cms/dynamic-zone';
import { EnquiryForm } from '@/components/forms/enquiry-form';
import { EmptyState } from '@/components/ui/empty-state';
import { PageHeader } from '@/components/ui/page-header';
import { getContactPage, type ContactPageContent, type SingleTypePage } from '@/lib/cms/repositories/page';
import { getSiteSettings } from '@/lib/cms/repositories/settings';
import { SITE_NAME } from '@/lib/env';
import { buildMetadata } from '@/lib/metadata';
import { JsonLdGraph } from '@/lib/seo/json-ld';
import { breadcrumbSchema, customSchema } from '@/lib/seo/schemas';

const TRAIL = [
  { name: 'Home', path: '/' },
  { name: 'Contact us', path: '/contact-us' },
];

type ContactPageData = SingleTypePage<ContactPageContent>;

export async function generateMetadata(): Promise<Metadata> {
  const [rawPage, siteSettings] = await Promise.all([getContactPage(), getSiteSettings()]);
  const page = rawPage as ContactPageData | null;
  const brandName = siteSettings.brandName?.trim() || SITE_NAME;
  return buildMetadata({
    seo: page?.seo,
    title: page?.name ?? `Contact Us — ${brandName}`,
    description:
      page?.seo?.metaDescription ??
      page?.page_content?.description ??
      `Contact ${brandName} for academic guidance, university comparisons, and admissions support.`,
    path: '/contact-us',
  });
}

export default async function ContactPage() {
  const [rawPage, siteSettings] = await Promise.all([
    getContactPage(),
    getSiteSettings(),
  ]);

  const brandName = siteSettings.brandName?.trim() || SITE_NAME;
  const page = rawPage as ContactPageData | null;
  const pageContent = page?.page_content ?? null;
  const blocks = page?.content ?? [];

  const officeHours = siteSettings.officeHours?.trim() || pageContent?.hours?.trim() || '';
  const officeAddress = siteSettings.officeAddress?.trim() || pageContent?.address?.trim() || '';
  const contactEmail = siteSettings.contactEmail?.trim() || pageContent?.email?.trim() || '';
  const contactPhone = siteSettings.contactPhone?.trim() || pageContent?.phone?.trim() || '';
  const whatsappRaw = siteSettings.whatsappNumber?.trim() || '';
  const whatsappDigits = whatsappRaw.replace(/[^\d]/g, '');

  const infoCards: Array<{ label: string; value: string; href?: string; external?: boolean }> = [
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
    ...(whatsappDigits
      ? [
          {
            label: 'WhatsApp',
            value: whatsappRaw,
            href: `https://wa.me/${whatsappDigits}?text=${encodeURIComponent(`Hi ${brandName}, I would like admission guidance.`)}`,
            external: true,
          },
        ]
      : []),
  ];

  const hasInlineHeadingCard = Boolean(pageContent?.heading && blocks.length === 0);
  const hasLeftContent =
    blocks.length > 0 ||
    Boolean(pageContent?.heading || pageContent?.description) ||
    infoCards.length > 0;

  return (
    <div className="container-page py-6 lg:py-10">
      <JsonLdGraph items={[breadcrumbSchema(TRAIL), customSchema(page?.seo)]} />

      <PageHeader
        eyebrow={pageContent?.eyebrow ?? (siteSettings.counsellingDeskName?.trim() || undefined)}
        title={page?.name ?? 'Contact us'}
        description={hasInlineHeadingCard ? undefined : pageContent?.description}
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
              {hasInlineHeadingCard ? (
                <div className="rounded-2xl border border-ink-200 bg-white p-6 shadow-card">
                  <h2 className="font-display text-2xl font-bold text-ink-950">
                    {pageContent!.heading}
                  </h2>
                  {pageContent?.description ? (
                    <p className="mt-3 text-sm leading-relaxed text-ink-700">
                      {pageContent.description}
                    </p>
                  ) : null}
                </div>
              ) : null}

              <DynamicZone blocks={blocks} />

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
                          target={card.external ? '_blank' : undefined}
                          rel={card.external ? 'noopener noreferrer' : undefined}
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
