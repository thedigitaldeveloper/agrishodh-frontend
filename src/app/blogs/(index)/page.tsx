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
    title: 'Agriculture Student Planning & Blogs',
    description: `Practical checklists for comparing campuses, reading fee letters and planning applications on ${SITE_NAME}.`,
    path: '/blogs',
    noindex: Boolean(one(params.q)?.trim()),
  });
}

export default async function BlogsPage({
  searchParams,
}: {
  searchParams: Promise<SearchParams>;
}) {
  return (
    <PostListing
      section="blogs"
      title="Blogs & Student Planning"
      description="Practical checklists for comparing campuses, reading fee letters and planning applications."
      searchParams={await searchParams}
    />
  );
}
