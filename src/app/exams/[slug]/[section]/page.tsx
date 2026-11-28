import { permanentRedirect } from 'next/navigation';

import { ExamDetailView } from '@/components/exam/exam-detail-view';
import { cmsNotFound } from '@/lib/cms/health';
import { getContentSection } from '@/lib/cms/repositories/content';
import { getExamBySlug } from '@/lib/cms/repositories/exam';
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

export async function generateMetadata({ params }: PageProps<'/exams/[slug]/[section]'>) {
  const { slug, section: sectionSlug } = await params;
  const [exam, section] = await Promise.all([
    getExamBySlug(slug),
    getContentSection('examination', slug, sectionSlug),
  ]);

  if (!exam || !section) {
    return buildMetadata({
      title: 'Not found',
      path: `/exams/${slug}/${sectionSlug}`,
      noindex: true,
    });
  }

  const label = section.display_name || section.name || sectionSlug;

  return buildMetadata({
    seo: section.seo,
    title: section.heading || `${exam.name} — ${label}`,
    description: `${label} details for ${exam.name}.`,
    path: `/exams/${slug}/${sectionSlug}`,
  });
}

export default async function ExamSectionPage({ params }: PageProps<'/exams/[slug]/[section]'>) {
  const { slug, section: sectionSlug } = await params;
  if (sectionSlug.toLowerCase() === 'overview') {
    permanentRedirect(`/exams/${slug}`);
  }

  const [exam, section] = await Promise.all([
    getExamBySlug(slug),
    getContentSection('examination', slug, sectionSlug),
  ]);

  if (!exam || !section) cmsNotFound();

  return <ExamDetailView exam={exam} section={section} activeSlug={sectionSlug} />;
}
