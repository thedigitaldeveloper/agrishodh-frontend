import type { Metadata } from 'next';
import { notFound } from 'next/navigation';

import AgricultureCollegesPage, { metadata as agricultureCollegesMeta } from '../../agriculture-colleges/page';
import ArticlesPage, { generateMetadata as articlesMeta } from '../../articles/(index)/page';
import BlogsPage, { generateMetadata as blogsMeta } from '../../blogs/(index)/page';
import ExamsPage, { generateMetadata as examsMeta } from '../../exams/(index)/page';
import MentorsPage, { metadata as mentorsMeta } from '../../mentors/(index)/page';
import NewsPage, { generateMetadata as newsMeta } from '../../news/(index)/page';
import ProgramsPage, { metadata as programsMeta } from '../../programs/page';
import QnaPage, { metadata as qnaMeta } from '../../qna/(index)/page';
import ScholarshipsPage, { generateMetadata as scholarshipsMeta } from '../../scholarships/(index)/page';
import UniversitiesPage, { metadata as universitiesMeta } from '../../universities/page';
import { LISTING_PATHS, type ListingName } from '@/lib/static-listings';

/**
 * The unfiltered first page of each listing, prerendered.
 *
 * A listing route reads searchParams, which makes Next render it on every
 * request — even the plain `/universities` that nearly every visitor and crawler
 * lands on. next.config.ts rewrites exactly that case (none of the listing
 * query params) here, so it is served as cached static HTML and regenerated
 * only when one of its CMS tags is revalidated. Filtered, searched and paged
 * URLs still reach the real route and render per request.
 *
 * The listing components are reused as-is with an empty query, so the two can
 * never drift apart. Canonical URLs come from each page's own metadata, which
 * names its public path, not this one.
 */
type ListingPage = (props: { searchParams: Promise<Record<string, never>> }) => Promise<React.ReactNode>;
type ListingMetadata = Metadata | ((props: { searchParams: Promise<Record<string, never>> }) => Promise<Metadata>);

const LISTINGS: Record<ListingName, { Page: ListingPage; metadata: ListingMetadata }> = {
  universities: { Page: UniversitiesPage, metadata: universitiesMeta },
  programs: { Page: ProgramsPage, metadata: programsMeta },
  exams: { Page: ExamsPage, metadata: examsMeta },
  scholarships: { Page: ScholarshipsPage, metadata: scholarshipsMeta },
  mentors: { Page: MentorsPage, metadata: mentorsMeta },
  articles: { Page: ArticlesPage, metadata: articlesMeta },
  blogs: { Page: BlogsPage, metadata: blogsMeta },
  news: { Page: NewsPage, metadata: newsMeta },
  qna: { Page: QnaPage, metadata: qnaMeta },
  'agriculture-colleges': { Page: AgricultureCollegesPage, metadata: agricultureCollegesMeta },
};

export const dynamicParams = false;

export function generateStaticParams() {
  return LISTING_PATHS.map((name) => ({ name }));
}

function listing(name: string) {
  return (LISTINGS as Record<string, (typeof LISTINGS)[ListingName] | undefined>)[name];
}

export async function generateMetadata({ params }: { params: Promise<{ name: string }> }): Promise<Metadata> {
  const { name } = await params;
  const entry = listing(name);
  if (!entry) return {};
  return typeof entry.metadata === 'function'
    ? entry.metadata({ searchParams: Promise.resolve({}) })
    : entry.metadata;
}

export default async function StaticListingPage({ params }: { params: Promise<{ name: string }> }) {
  const { name } = await params;
  const entry = listing(name);
  if (!entry) notFound();
  const { Page } = entry;
  return <Page searchParams={Promise.resolve({})} />;
}
