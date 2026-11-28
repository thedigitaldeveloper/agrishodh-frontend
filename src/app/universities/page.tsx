import type { Metadata } from 'next';

import type { SearchParams } from '@/components/ui/pagination';
import { UniversityDirectoryView } from '@/components/university/university-directory-view';
import { buildMetadata } from '@/lib/metadata';

export const metadata: Metadata = buildMetadata({
  title: 'Agriculture Universities in India — Compare Campuses, Approvals & Programmes',
  description:
    'Browse verified agriculture universities across India. Filter by state, stream, ownership and approval, and compare them side by side.',
  path: '/universities',
});

export default async function UniversitiesPage({
  searchParams,
}: {
  searchParams: Promise<SearchParams>;
}) {
  return (
    <UniversityDirectoryView
      basePath="/universities"
      title="Agriculture Universities in India"
      crumbLabel="Universities"
      description="Browse verified agriculture universities across India. Filter by state, ownership, ICAR/UGC/NAAC approvals and academic streams, or compare campuses side by side."
      searchParams={await searchParams}
    />
  );
}
