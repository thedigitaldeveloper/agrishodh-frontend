import { permanentRedirect } from 'next/navigation';

import { PostDetailView } from '@/components/blog/post-detail-view';
import { cmsNotFound } from '@/lib/cms/health';
import {
  canonicalPostPath,
  getBlogBySlug,
  getBlogSlugs,
  getRelatedPosts,
} from '@/lib/cms/repositories/blog';
import { SITE_URL } from '@/lib/env';
import { buildMetadata } from '@/lib/metadata';

const SECTION = 'articles' as const;

export async function generateStaticParams() {
  const slugs = await getBlogSlugs(SECTION, 100);
  return slugs.map((slug) => ({ slug }));
}

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const post = await getBlogBySlug(slug);
  if (!post) return buildMetadata({ title: 'Not found', path: `/${SECTION}/${slug}` });

  const canonical = canonicalPostPath(post);
  return buildMetadata({
    seo: post.seo ? { ...post.seo, canonicalURL: SITE_URL + canonical } : null,
    title: post.name,
    description: post.description ?? undefined,
    path: canonical,
    image: post.image?.url || post.thumbnail?.url,
  });
}

export default async function ArticleDetailPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const post = await getBlogBySlug(slug);
  if (!post) cmsNotFound();

  const canonical = canonicalPostPath(post);
  if (canonical !== `/${SECTION}/${slug}`) permanentRedirect(canonical);

  const related = await getRelatedPosts(post);
  return <PostDetailView post={post} section={SECTION} related={related} />;
}
