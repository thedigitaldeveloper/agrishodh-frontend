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
    title: 'Agriculture News & Official Updates',
    description: `Dated, sourced updates on agricultural education, entrance exams and counselling from ${SITE_NAME}.`,
    path: '/news',
    noindex: Boolean(one(params.q)?.trim()),
  });
}

export default async function NewsPage({
  searchParams,
}: {
  searchParams: Promise<SearchParams>;
}) {
  return (
    <PostListing
      section="news"
      title="Agriculture News & Updates"
      description="Dated, sourced updates. Historical notices are identified by their event dates; confirm the current position with the official authority."
      searchParams={await searchParams}
    />
  );
}
