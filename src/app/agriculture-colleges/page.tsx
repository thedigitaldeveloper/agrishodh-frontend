import { AgricoPublicationIndex } from '@/components/agrico/publication-index';
import type { SearchParams } from '@/components/ui/pagination';
import { buildMetadata } from '@/lib/metadata';

export const metadata = buildMetadata({
  title: 'Agriculture Colleges & Universities in India',
  description:
    'Explore researched agriculture and allied institution profiles across India, with programme details, admission routes and source-specific fee information.',
  path: '/agriculture-colleges',
});

export default async function Page({ searchParams }: { searchParams: Promise<SearchParams> }) {
  return <AgricoPublicationIndex kind="universities" searchParams={await searchParams} />;
}
