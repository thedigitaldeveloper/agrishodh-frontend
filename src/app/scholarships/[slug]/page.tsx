import { permanentRedirect } from 'next/navigation';

export default async function LegacyScholarshipRedirectPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  permanentRedirect(`/scholarship/${slug}`);
}

