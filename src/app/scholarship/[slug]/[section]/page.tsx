import { permanentRedirect } from 'next/navigation';

import { ScholarshipDetailView } from '@/components/scholarship/scholarship-detail-view';
import { cmsNotFound } from '@/lib/cms/health';
import { getContentSection } from '@/lib/cms/repositories/content';
import { getScholarshipBySlug } from '@/lib/cms/repositories/scholarship';
import { buildMetadata } from '@/lib/metadata';

/**
 * An empty list makes this route ISR rather than dynamic: nothing is built
 * ahead of time, and each section is rendered on its first visit, cached, and
 * regenerated when one of its CMS tags is revalidated. Without it every tab
 * view rendered from scratch on every request.
 */
export function generateStaticParams() {
  return [];
}

export async function generateMetadata({ params }: PageProps<'/scholarship/[slug]/[section]'>) {
  const { slug, section: sectionSlug } = await params;
  const [scholarship, section] = await Promise.all([
    getScholarshipBySlug(slug),
    getContentSection('scheme', slug, sectionSlug),
  ]);

  if (!scholarship || !section) {
    return buildMetadata({
      title: 'Not found',
      path: `/scholarship/${slug}/${sectionSlug}`,
      noindex: true,
    });
  }

  const label = section.display_name || section.name || sectionSlug;

  return buildMetadata({
    seo: section.seo,
    title: section.heading || `${scholarship.name} — ${label}`,
    description: `${label} details for ${scholarship.name}.`,
    path: `/scholarship/${slug}/${sectionSlug}`,
  });
}

export default async function ScholarshipSectionPage({
  params,
}: PageProps<'/scholarship/[slug]/[section]'>) {
  const { slug, section: sectionSlug } = await params;
  if (sectionSlug.toLowerCase() === 'overview') {
    permanentRedirect(`/scholarship/${slug}`);
  }

  const [scholarship, section] = await Promise.all([
    getScholarshipBySlug(slug),
    getContentSection('scheme', slug, sectionSlug),
  ]);

  if (!scholarship || !section) cmsNotFound();

  return (
    <ScholarshipDetailView
      scholarship={scholarship}
      section={section}
      activeSlug={sectionSlug}
    />
  );
}
