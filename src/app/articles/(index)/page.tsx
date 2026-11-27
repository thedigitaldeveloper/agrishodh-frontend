import { PostListing } from '@/components/blog/post-listing';
import type { SearchParams } from '@/components/ui/pagination';
import { SITE_NAME } from '@/lib/env';
import { buildMetadata } from '@/lib/metadata';

export const metadata = buildMetadata({
  title: `Agriculture Guides — ${SITE_NAME}`,
  description: `Understand eligibility, ICAR accreditation, fee categories, practical learning and admission routes with ${SITE_NAME}.`,
  path: '/articles',
});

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
