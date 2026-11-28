import { permanentRedirect } from 'next/navigation';
import { cmsNotFound } from '@/lib/cms/health';
import { AgricoPublicationPage } from './publication-page';
import { isPublicationDocument } from './publication-body';
import { PostDetailView } from '@/components/blog/post-detail-view';
import { getBlogBySlug, getBlogSlugs, getRelatedPosts, canonicalPostPath, type BlogSection } from '@/lib/cms/repositories/blog';
import { buildMetadata } from '@/lib/metadata';
import { SITE_URL } from '@/lib/env';
import { publicationMetadata } from '@/lib/agrico/publication-seo';
import { publicationHtmlState } from '@/lib/agrico/publication-html';

async function resolvePost(slug: string) {
  const cms = await getBlogBySlug(slug);
  if (!cms) return { doc: null, cms: null, htmlBlock: null };
  const doc = isPublicationDocument(cms.editorial_content, slug) ? cms.editorial_content : null;
  const state = doc
    ? publicationHtmlState(
        doc,
        cms.body_html
          ? {
              content: [{ ...cms.body_html, __component: 'common.html-section' }],
              heading: cms.name,
              display_name: null,
              seo: cms.seo,
            }
          : null
      )
    : null;
  return { doc: state?.doc ?? null, cms, htmlBlock: state?.htmlBlock ?? null };
}

export async function editorialStaticParams(section: BlogSection) {
  const slugs = await getBlogSlugs(section, 100);
  return [...new Set(slugs)].map((slug) => ({ slug }));
}

export async function editorialMetadata(section: BlogSection, params: Promise<{ slug: string }>) {
  const { slug } = await params;
  const { doc, cms } = await resolvePost(slug);
  if (doc) return publicationMetadata(doc);
  if (!cms) return buildMetadata({ title: 'Not found', path: '/' + section + '/' + slug, noindex: true });

  const canonical = canonicalPostPath(cms);
  const metadata = buildMetadata({
    seo: cms.seo ? { ...cms.seo, canonicalURL: SITE_URL + canonical } : null,
    title: cms.name,
    description: cms.description || undefined,
    path: canonical,
    image: cms.image?.url || cms.thumbnail?.url,
  });
  const publishedTime = cms.dateTime ?? cms.createdAt;
  const modifiedTime = cms.reviewed_at ?? cms.updatedAt;
  metadata.openGraph = {
    ...metadata.openGraph,
    type: 'article',
    authors: cms.author_name?.trim() ? [cms.author_name.trim()] : [SITE_URL + '/editorial-policy'],
    ...(publishedTime ? { publishedTime } : {}),
    ...(modifiedTime ? { modifiedTime } : {}),
  };
  return metadata;
}

export async function EditorialRoute({
  section,
  params,
}: {
  section: BlogSection;
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const { doc, cms, htmlBlock } = await resolvePost(slug);
  const requested = '/' + section + '/' + slug;
  if (doc) {
    if (doc.path !== requested) permanentRedirect(doc.path);
    return <AgricoPublicationPage doc={doc} htmlBlock={htmlBlock} />;
  }
  if (!cms) cmsNotFound();
  const canonical = canonicalPostPath(cms);
  if (canonical !== requested) permanentRedirect(canonical);
  return <PostDetailView post={cms} section={section} related={await getRelatedPosts(cms)} />;
}
