import Link from 'next/link';
import { AgricoPublicationPage } from '@/components/agrico/publication-page';
import { PublicationCards, isPublicationDocument } from '@/components/agrico/publication-body';
import { RichText } from '@/components/cms/rich-text';
import { cmsCollection, cmsFetchOptional, cmsFirst } from '@/lib/cms/client';
import { cmsNotFound } from '@/lib/cms/health';
import { mediaUrl } from '@/lib/cms/media';
import type { MasterPage } from '@/lib/cms/repositories/page';
import { listUniversities } from '@/lib/cms/repositories/university';
import { collectionTag, entryTag } from '@/lib/cms/tags';
import { buildMetadata } from '@/lib/metadata';
import { publicationMetadata } from '@/lib/agrico/publication-seo';

interface StateMasterPage extends MasterPage {
  editorial_content?: unknown;
}

async function listStateDirectoryMasters(): Promise<Array<{ slug: string; name: string }>> {
  return cmsFetchOptional(async () => {
    const { data } = await cmsCollection<{ slug: string; name: string }>(
      '/masters',
      {
        filters: { slug: { $startsWith: 'agriculture-colleges-' } },
        fields: ['slug', 'name'],
        sort: 'name:asc',
        pagination: { pageSize: 50 },
      },
      { tags: [collectionTag('master')] }
    );
    return data;
  }, []);
}

async function getStateDirectoryMaster(state: string): Promise<StateMasterPage | null> {
  const masterSlug = `agriculture-colleges-${state}`;
  return cmsFetchOptional(
    () =>
      cmsFirst<StateMasterPage>(
        '/masters',
        {
          filters: { slug: { $eqi: masterSlug } },
          populate: { seo: { populate: '*' }, image: true },
        },
        { tags: [collectionTag('master'), entryTag('master', masterSlug)] }
      ),
    null
  );
}

export async function generateStaticParams() {
  const states = await listStateDirectoryMasters();
  return states.map((entry) => ({
    state: entry.slug.replace(/^agriculture-colleges-/, ''),
  }));
}

export async function generateMetadata({ params }: { params: Promise<{ state: string }> }) {
  const { state } = await params;
  const master = await getStateDirectoryMaster(state);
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
  const master = await getStateDirectoryMaster(state);
  if (!master) {
    cmsNotFound();
  }

  if (isPublicationDocument(master.editorial_content, state)) {
    return <AgricoPublicationPage doc={master.editorial_content} />;
  }

  const stateName = state.replace(/-/g, ' ');
  const { universities } = await listUniversities({ state: stateName, pageSize: 50 });
  const cards = universities.map((u) => {
    const logoSrc = mediaUrl((u.card_logo || u.logo)?.url);
    return {
      name: u.name,
      href: '/university/' + u.slug,
      description: [u.city, u.state].filter(Boolean).join(', '),
      media: logoSrc ? [{ role: 'card_logo', src: logoSrc, alt: u.name }] : undefined,
    };
  });

  return (
    <div className="ag-detail">
      <div className="ag-container ag-publication-index min-w-0">
        <nav className="ag-detail-crumbs" aria-label="Breadcrumb">
          <Link href="/">Home</Link>
          <span>/</span>
          <Link href="/agriculture-colleges">Universities &amp; colleges</Link>
          <span>/</span>
          <span aria-current="page">{master.name}</span>
        </nav>
        <div className="ag-publication-index-intro">
          <p className="ag-eyebrow">State agriculture directory</p>
          <h1>{master.name}</h1>
          {master.description && <p>{master.description}</p>}
        </div>
        {master.long_description && (
          <div className="ag-publication-body min-w-0 max-w-full [&_table]:block [&_table]:max-w-full [&_table]:overflow-x-auto">
            <RichText content={master.long_description} />
          </div>
        )}
        {cards.length > 0 && (
          <section className="ag-publication-section">
            <h2>Institutions in {stateName}</h2>
            <PublicationCards cards={cards} />
          </section>
        )}
      </div>
    </div>
  );
}
