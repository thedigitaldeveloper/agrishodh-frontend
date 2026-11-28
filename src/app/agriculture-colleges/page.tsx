import type { Metadata } from 'next';

import type { SearchParams } from '@/components/ui/pagination';
import { UniversityDirectoryView } from '@/components/university/university-directory-view';
import { buildMetadata } from '@/lib/metadata';

export const metadata: Metadata = buildMetadata({
  title: 'Agriculture Colleges & Universities in India',
  description:
    'Explore researched agriculture and allied institution profiles across India, with programme details, state guides, approvals and admission pathways.',
  path: '/agriculture-colleges',
});

export default async function AgricultureCollegesPage({
  searchParams,
}: {
  searchParams: Promise<SearchParams>;
}) {
  return (
    <UniversityDirectoryView
      basePath="/agriculture-colleges"
      title="Agriculture Colleges & Universities in India"
      crumbLabel="Agriculture Colleges & Universities"
      description="Explore researched agriculture and allied institution profiles across India — compare ICAR-accredited SAUs, central institutes and private campuses by state, ownership and programmes."
      searchParams={await searchParams}
    />
  );
}
