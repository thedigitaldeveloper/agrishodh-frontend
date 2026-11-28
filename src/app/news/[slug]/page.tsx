import {
  EditorialRoute,
  editorialMetadata,
  editorialStaticParams,
} from '@/components/agrico/editorial-route';

const SECTION = 'news' as const;

export function generateStaticParams() {
  return editorialStaticParams(SECTION);
}

export function generateMetadata({ params }: { params: Promise<{ slug: string }> }) {
  return editorialMetadata(SECTION, params);
}

export default function NewsDetailPage({ params }: { params: Promise<{ slug: string }> }) {
  return <EditorialRoute section={SECTION} params={params} />;
}
