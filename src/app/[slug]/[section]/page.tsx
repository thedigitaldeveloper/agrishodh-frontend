import { permanentRedirect } from 'next/navigation';
import { cmsNotFound } from '@/lib/cms/health';
import { toCleanSectionSuffix } from '@/lib/cms/paths';
import { getContentSection } from '@/lib/cms/repositories/content';
import { getProgramBySlug } from '@/lib/cms/repositories/program';

/**
 * Legacy `/[slug]/[section]` program section route.
 * Verifies program and section existence before permanently redirecting
 * to `/[slug]-[cleanSection]` (or `/[slug]` for overview).
 */
export default async function LegacyProgramSectionRedirectPage({
  params,
}: {
  params: Promise<{ slug: string; section: string }>;
}) {
  const { slug, section } = await params;
  const program = await getProgramBySlug(slug);
  if (!program) {
    cmsNotFound();
  }

  const clean = toCleanSectionSuffix(section);
  if (!clean || clean === 'overview') {
    permanentRedirect(`/${program.slug}`);
  }

  const contentSection = await getContentSection('program', program.slug, clean);
  if (!contentSection) {
    cmsNotFound();
  }

  const resolvedSuffix = toCleanSectionSuffix(
    contentSection.secondary_slug || contentSection.slug || clean
  );
  if (!resolvedSuffix || resolvedSuffix === 'overview') {
    permanentRedirect(`/${program.slug}`);
  }
  permanentRedirect(`/${program.slug}-${resolvedSuffix}`);
}
