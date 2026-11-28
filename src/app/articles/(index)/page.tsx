import type { Metadata } from 'next';

import { PostListing } from '@/components/blog/post-listing';
import { one, type SearchParams } from '@/components/ui/pagination';
import { SITE_NAME } from '@/lib/env';
import { buildMetadata } from '@/lib/metadata';

export async function generateMetadata({
  searchParams,
}: {
  searchParams: Promise<SearchParams>;
}): Promise<Metadata> {
  const params = await searchParams;
  return buildMetadata({
    title: 'Agriculture Guides',
    description: `Understand eligibility, ICAR accreditation, fee categories, practical learning and admission routes with ${SITE_NAME}.`,
    path: '/articles',
    noindex: Boolean(one(params.q)?.trim()),
  });
}

export default async function ArticlesPage({
  searchParams,
}: {
  searchParams: Promise<SearchParams>;
}) {
  return (
    <PostListing
      section="articles"
      title="Agriculture Guides"
      description="Understand eligibility, ICAR accreditation, fee categories, practical learning and the different admission routes."
      searchParams={await searchParams}
    />
  );
}
