import Link from 'next/link';
import { ChevronRight } from 'lucide-react';
import { AgricoPublicationPage } from '@/components/agrico/publication-page';
import { PublicationCards, isPublicationDocument } from '@/components/agrico/publication-body';
import { RichText } from '@/components/cms/rich-text';
import { ButtonLink } from '@/components/ui/button';
import { EmptyState } from '@/components/ui/empty-state';
import { ErrorState } from '@/components/ui/error-state';
import { cmsNotFound } from '@/lib/cms/health';
import { mediaUrl } from '@/lib/cms/media';
import {
  getStateDirectoryPage,
  listStateDirectoryPages,
  type MasterPage,
} from '@/lib/cms/repositories/page';
import { listUniversities } from '@/lib/cms/repositories/university';
import { buildMetadata } from '@/lib/metadata';
import { publicationMetadata } from '@/lib/agrico/publication-seo';
import { JsonLdGraph } from '@/lib/seo/json-ld';
import { breadcrumbSchema, customSchema } from '@/lib/seo/schemas';
import '@/components/agrico/detail.css';
import '@/components/agrico/publication.css';

const SMALL_WORDS = new Set(['and', 'of', 'the', 'in', 'on']);

function toTitleCaseState(slug: string): string {
  return slug
    .split('-')
    .filter(Boolean)
    .map((word, index) => {
      const lower = word.toLowerCase();
      if (index > 0 && SMALL_WORDS.has(lower)) return lower;
      return lower.charAt(0).toUpperCase() + lower.slice(1);
    })
    .join(' ');
}

function resolveStateName(stateSlug: string, masterName?: string | null): string {
  const match = masterName?.match(/^(?:Private )?agriculture colleges(?: and universities)? in (.+)$/i);
  const extracted = match?.[1]?.trim();
  return extracted || toTitleCaseState(stateSlug);
}

export async function generateStaticParams() {
  const states = await listStateDirectoryPages();
  return states.map((entry) => ({
    state: entry.stateSlug,
  }));
}

export async function generateMetadata({ params }: { params: Promise<{ state: string }> }) {
  const { state } = await params;
  const master = (await getStateDirectoryPage(state)) as MasterPage | null;
  if (!master) {
    return buildMetadata({ title: 'Not found', path: `/agriculture-colleges/${state}` });
  }
  if (isPublicationDocument(master.editorial_content, state)) {
    return publicationMetadata(master.editorial_content);
  }
  return buildMetadata({
    seo: master.seo,
    title: master.name,
    description: master.description || undefined,
    path: `/agriculture-colleges/${state}`,
    image: master.image?.url ?? null,
  });
}

export default async function StatePage({ params }: { params: Promise<{ state: string }> }) {
  const { state } = await params;
  const master = (await getStateDirectoryPage(state)) as MasterPage | null;
  if (!master) {
    cmsNotFound();
  }

  if (isPublicationDocument(master.editorial_content, state)) {
    return <AgricoPublicationPage doc={master.editorial_content} />;
  }

  const stateName = resolveStateName(state, master.name);
  const { universities, error: cmsError } = await listUniversities({ state: stateName, pageSize: 50 });
  const cards = universities.map((u) => {
    const logoSrc = mediaUrl((u.card_logo || u.logo)?.url);
    return {
      id: u.id,
      slug: u.slug,
      name: u.name,
      href: '/university/' + u.slug,
      description: [u.city, u.state].filter(Boolean).join(', '),
      media: logoSrc ? [{ role: 'card_logo', src: logoSrc, alt: u.name }] : undefined,
    };
  });

  const crumbs = [
    { name: 'Home', path: '/' },
    { name: 'Universities & colleges', path: '/agriculture-colleges' },
    { name: master.name, path: `/agriculture-colleges/${state}` },
  ];

  return (
    <div className="ag-detail">
      <JsonLdGraph items={[breadcrumbSchema(crumbs), customSchema(master.seo)]} />
      <div className="ag-container ag-publication-index min-w-0">
        <nav className="ag-detail-crumbs" aria-label="Breadcrumb">
          <Link href="/">Home</Link>
          <ChevronRight size={12} aria-hidden="true" />
          <Link href="/agriculture-colleges">Universities &amp; colleges</Link>
          <ChevronRight size={12} aria-hidden="true" />
          <span aria-current="page">{master.name}</span>
        </nav>
        <div className="ag-publication-index-intro">
          <p className="ag-eyebrow">State agriculture directory</p>
          <h1>{master.name}</h1>
          {master.description && <p>{master.description}</p>}
        </div>
        {master.long_description && (
          <div className="ag-publication-body min-w-0 max-w-full">
            <RichText content={master.long_description} />
          </div>
        )}
        <section className="ag-publication-section">
          <h2>Institutions in {stateName}</h2>
          {cmsError ? (
            <ErrorState
              headingLevel={2}
              title={`Unable to load institutions in ${stateName}`}
              description="The university directory is temporarily unavailable. Please try again in a moment."
            />
          ) : cards.length > 0 ? (
            <PublicationCards cards={cards} />
          ) : (
            <EmptyState
              title={`No agriculture institutions listed in ${stateName} yet`}
              description="Explore our full directory of agriculture universities and colleges across India."
              action={
                <ButtonLink href="/agriculture-colleges" variant="outline">
                  Browse all institutions
                </ButtonLink>
              }
            />
          )}
        </section>
      </div>
    </div>
  );
}
