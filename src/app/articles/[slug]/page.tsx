import {
  EditorialRoute,
  editorialMetadata,
  editorialStaticParams,
} from '@/components/agrico/editorial-route';

const SECTION = 'articles' as const;

export function generateStaticParams() {
  return editorialStaticParams(SECTION);
}

export function generateMetadata({ params }: { params: Promise<{ slug: string }> }) {
  return editorialMetadata(SECTION, params);
}

export default function ArticleDetailPage({ params }: { params: Promise<{ slug: string }> }) {
  return <EditorialRoute section={SECTION} params={params} />;
}
