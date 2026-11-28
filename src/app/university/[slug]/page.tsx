import { cmsNotFound } from '@/lib/cms/health';

import { UniversityDetailView } from '@/components/university/university-detail-view';
import { AgricoPublicationPage } from '@/components/agrico/publication-page';
import { isPublicationDocument, withRelatedEditorial } from '@/components/agrico/publication-body';
import { getFirstContentSection, getContentSection } from '@/lib/cms/repositories/content';
import { listUniversityPrograms } from '@/lib/cms/repositories/program';
import {
  getRelatedUniversities,
  getUniversityBySlug,
  getUniversitySlugs,
} from '@/lib/cms/repositories/university';
import { canonicalPostPath } from '@/lib/cms/repositories/blog';
import { cmsFetchOptional } from '@/lib/cms/client';
import { buildMetadata } from '@/lib/metadata';
import { publicationMetadata } from '@/lib/agrico/publication-seo';
import { publicationHtmlState } from '@/lib/agrico/publication-html';

export async function generateStaticParams() {
  const slugs = await getUniversitySlugs(100);
  return [...new Set(slugs)].map((slug) => ({ slug }));
}

export async function generateMetadata({ params }: PageProps<'/university/[slug]'>) {
  const { slug } = await params;
  const university = await cmsFetchOptional(() => getUniversityBySlug(slug), null);

  if (!university) {
    return buildMetadata({ title: 'Not found', path: `/university/${slug}` });
  }

  if (isPublicationDocument(university.agriculture_content, slug)) {
    const section = await cmsFetchOptional(() => getContentSection('university', slug, 'overview'), null);
    return publicationMetadata(
      publicationHtmlState(university.agriculture_content, section, university.university_contents).doc
    );
  }

  return buildMetadata({
    seo: university.seo,
    title: university.heading || `${university.name} — Admission, Courses, Fees & Placements`,
    description:
      `Explore ${university.name}` +
      (university.city ? ` in ${university.city}, ${university.state}` : '') +
      '. Compare courses, fees, approvals, rankings and placements.',
    path: `/university/${slug}`,
    image: university.logo?.url ?? null,
    icon: university.fav_icon?.url,
  });
}

export default async function UniversityPage({ params }: PageProps<'/university/[slug]'>) {
  const { slug } = await params;
  const university = await getUniversityBySlug(slug);
  if (!university) {
    cmsNotFound();
  }

  if (isPublicationDocument(university.agriculture_content, slug)) {
    const section = await cmsFetchOptional(() => getContentSection('university', slug, 'overview'), null);
    const relatedPosts = (university.editorial_posts || [])
      .filter((post) => post.publishedAt)
      .map((post) => ({
        title: post.name,
        path: canonicalPostPath(post),
        description: post.description || '',
        kind: post.type || 'Article',
      }));
    const state = publicationHtmlState(
      withRelatedEditorial(university.agriculture_content, relatedPosts),
      section,
      university.university_contents
    );
    return <AgricoPublicationPage doc={state.doc} htmlBlock={state.htmlBlock} university={university} />;
  }

  const [section, related, programs] = await Promise.all([
    getFirstContentSection('university', slug),
    getRelatedUniversities(university),
    listUniversityPrograms(slug),
  ]);

  return (
    <UniversityDetailView
      university={university}
      section={section}
      activeSlug={null}
      related={related}
      programs={programs}
    />
  );
}
