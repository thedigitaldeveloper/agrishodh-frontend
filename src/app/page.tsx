import type { Metadata } from 'next';
import { AgricoHome } from '@/components/agrico/home';
import type { DynamicRsHomeData, DynamicSiteSettings } from '@/components/agrico/home-data';
import { getRsHomeData } from '@/lib/cms/repositories/rs-home';
import { getSiteSettings } from '@/lib/cms/repositories/settings';
import { buildMetadata } from '@/lib/metadata';
import { JsonLdGraph } from '@/lib/seo/json-ld';
import { faqSchema } from '@/lib/seo/schemas';

export async function generateMetadata(): Promise<Metadata> {
  const [data, siteSettings] = await Promise.all([
    getRsHomeData().catch(() => null),
    getSiteSettings().catch(() => null),
  ]);

  const dynData = data as DynamicRsHomeData | null;
  const dynSettings = siteSettings as DynamicSiteSettings | null;
  const seo = dynData?.seo ?? dynData?.home?.seo ?? dynSettings?.defaultSeo ?? null;
  const brandName = dynSettings?.brandName?.trim() || '';
  const heroHeadline = dynData?.home?.heroHeading?.replace(/\s*\n\s*/g, ' ').trim();
  const title = brandName
    ? heroHeadline
      ? `${brandName} — ${heroHeadline}`
      : brandName
    : heroHeadline || undefined;
  const description =
    dynData?.home?.heroDescription?.trim() ||
    dynSettings?.footerTagline?.trim() ||
    undefined;

  return buildMetadata({
    seo,
    title,
    description,
    image: dynSettings?.socialShareImageUrl ?? undefined,
    path: '/',
  });
}

export default async function HomePage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string | string[] }>;
}) {
  const [data, params] = await Promise.all([
    getRsHomeData().catch(() => null),
    searchParams,
  ]);
  const query = typeof params.q === 'string' ? params.q : '';
  const faqs = data?.faqs ?? [];

  return (
    <>
      <JsonLdGraph items={[faqSchema(faqs)]} />
      <AgricoHome data={data} initialQuery={query} />
    </>
  );
}
