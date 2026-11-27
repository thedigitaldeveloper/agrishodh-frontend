import Link from 'next/link';
import Image from 'next/image';
import { ArrowRight, ChevronDown, ExternalLink } from 'lucide-react';
import { mediaUrl } from '@/lib/cms/media';
import { isPermittedSourceLink } from '../../lib/agrico/source-links';

export interface PublicationImage {
  role: string;
  src: string;
  alt: string;
  caption?: string;
  source_page?: string;
  background?: string;
  width?: number;
  height?: number;
}

export interface PublicationSource {
  id: string;
  title: string;
  url: string;
  kind?: string;
  note?: string;
  notes?: string;
  access?: string;
  checked_on?: string;
  link_status?: string;
}

export interface PublicationCard {
  id?: number;
  slug?: string;
  name?: string;
  title?: string;
  href?: string;
  path?: string;
  description: string;
  kind?: string;
  media?: PublicationImage[];
}

export interface PublicationSection {
  id: string;
  heading: string;
  paragraphs: string[];
  bullets?: string[];
  source_ids?: string[];
  table?: { columns: string[]; rows: string[][] };
  subsections?: {
    heading: string;
    paragraphs: string[];
    bullets?: string[];
    source_ids?: string[];
  }[];
  images?: PublicationImage[];
  official_link?: { label: string; href: string };
  university_cards?: PublicationCard[];
  post_cards?: PublicationCard[];
}

export interface PublicationDocument {
  id: string;
  institution_id?: number;
  kind: 'University' | 'UniversityTab' | 'Articles' | 'Blog' | 'News' | 'State';
  slug: string;
  path: string;
  title: string;
  name?: string;
  meta_title: string;
  description: string;
  summary: string;
  byline: string;
  reviewed_on: string;
  published_on?: string;
  event_date?: string;
  notice_published_on?: string;
  indexing?: { index: boolean; reviewed_on: string; reasons: string[] };
  tab_slug?: string;
  tab_label?: string;
  parent_path?: string;
  parent_title?: string;
  tabs?: { id: string; label: string; href: string }[];
  tab_pages?: PublicationDocument[];
  eyebrow?: string;
  identity?: {
    kind: string;
    short_name?: string;
    city: string;
    state: string;
    ownership: string;
    established?: number | string | null;
    parent_university?: string | null;
    website: string;
    admissions_url?: string;
  };
  hero_media?: PublicationImage[];
  sections: PublicationSection[];
  toc: { id: string; title: string }[];
  faqs: { question: string; answer: string; source_ids?: string[] }[];
  sources: PublicationSource[];
  related_universities: PublicationCard[];
  related_posts: PublicationCard[];
}

export function isPublicationDocument(value: unknown, slug: string): value is PublicationDocument {
  if (!value || typeof value !== 'object') return false;
  const doc = value as Partial<PublicationDocument>;
  const prefixes = {
    University: '/university/',
    UniversityTab: '/university/',
    Articles: '/articles/',
    Blog: '/blogs/',
    News: '/news/',
    State: '/agriculture-colleges/',
  } as const;
  const prefix = doc.kind && prefixes[doc.kind as keyof typeof prefixes];
  const allowedTabs = [
    'admission-process',
    'course-fee',
    'scholarship',
    'training-and-placements',
    'cut-off',
    'infrastructure',
    'campus-life',
    'gallery',
    'news-and-notifications',
    'faqs',
  ];
  const expected =
    doc.kind === 'UniversityTab' && doc.tab_slug && allowedTabs.includes(doc.tab_slug)
      ? '/university/' + slug + '/' + doc.tab_slug
      : prefix + slug;
  return (
    !!prefix &&
    doc.slug === slug &&
    doc.path === expected &&
    typeof doc.title === 'string' &&
    typeof doc.summary === 'string' &&
    typeof doc.byline === 'string' &&
    typeof doc.reviewed_on === 'string' &&
    Array.isArray(doc.sections) &&
    doc.sections.every(
      (section) =>
        typeof section.id === 'string' &&
        typeof section.heading === 'string' &&
        Array.isArray(section.paragraphs)
    ) &&
    Array.isArray(doc.toc) &&
    Array.isArray(doc.sources) &&
    Array.isArray(doc.faqs) &&
    Array.isArray(doc.related_universities) &&
    Array.isArray(doc.related_posts)
  );
}

export function withRelatedEditorial(
  doc: PublicationDocument,
  posts: { title: string; path: string; description: string; kind: string }[]
): PublicationDocument {
  if (!posts.length) return doc;
  const merged = [...doc.related_posts];
  for (const post of posts) {
    if (!merged.some((item) => item.path === post.path)) merged.push(post);
  }
  return {
    ...doc,
    related_posts: merged,
    sections: doc.sections.map((section) =>
      section.id === 'updates-guides' ? { ...section, post_cards: merged } : section
    ),
  };
}

const safeHref = (href: string) =>
  (href.startsWith('/') && !href.startsWith('//')) || isPermittedSourceLink(href);

function Inline({ text }: { text: string }) {
  const parts = text.split(/(\[[^\]]+\]\([^)]+\))/g);
  return (
    <>
      {parts.map((part, index) => {
        const match = part.match(/^\[([^\]]+)\]\(([^)]+)\)$/);
        if (!match || !safeHref(match[2])) return <span key={index}>{part}</span>;
        return match[2].startsWith('/') ? (
          <Link key={index} href={match[2]}>{match[1]}</Link>
        ) : (
          <a key={index} href={match[2]} target="_blank" rel="noopener noreferrer">{match[1]}</a>
        );
      })}
    </>
  );
}

function References(_props: { ids?: string[]; sources: PublicationSource[] }) {
  return null;
}

export function PublicationCards({ cards }: { cards: PublicationCard[] }) {
  return (
    <div className="ag-publication-cards">
      {cards.map((card) => {
        const image =
          card.media?.find((item) => item.role === 'card_logo') ||
          card.media?.find((item) => item.role === 'logo');
        const imgSrc = image?.src ? mediaUrl(image.src) || image.src : null;
        const href = card.path || card.href || '/agriculture-colleges';
        return (
          <Link href={href} className="ag-publication-card min-w-0" key={href}>
            {imgSrc ? (
              <span className={'ag-publication-card-logo ' + (image?.background === 'dark' ? 'is-dark' : '')}>
                <Image
                  src={imgSrc}
                  alt={image?.alt || card.name || card.title || ''}
                  width={130}
                  height={65}
                  unoptimized={imgSrc.endsWith('.svg')}
                />
              </span>
            ) : (
              <span className="ag-publication-card-kind">{card.kind || 'Explore'}</span>
            )}
            <h3>{card.title || card.name}</h3>
            <p>{card.description}</p>
            <span className="ag-text-link">
              Read more<ArrowRight size={15} />
            </span>
          </Link>
        );
      })}
    </div>
  );
}

function ContentSection({ section, doc }: { section: PublicationSection; doc: PublicationDocument }) {
  if (section.id === 'sources-review') return null;
  return (
    <section id={section.id} className="ag-publication-section">
      <h2>{section.heading}</h2>
      {section.paragraphs.map((text, index) => (
        <p key={index}><Inline text={text} /></p>
      ))}
      {!!section.bullets?.length && (
        <ul>
          {section.bullets.map((text, index) => (
            <li key={index}><Inline text={text} /></li>
          ))}
        </ul>
      )}
      {section.table && (
        <div
          className="ag-publication-table w-full max-w-full overflow-x-auto"
          tabIndex={0}
          role="region"
          aria-label={section.heading + ' table'}
        >
          <table>
            <thead>
              <tr>
                {section.table.columns.map((column) => (
                  <th scope="col" key={column}>{column}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {section.table.rows.map((row, index) => (
                <tr key={index}>
                  {row.map((cell, cellIndex) =>
                    cellIndex === 0 ? (
                      <th scope="row" key={cellIndex}><Inline text={String(cell)} /></th>
                    ) : (
                      <td key={cellIndex}><Inline text={String(cell)} /></td>
                    )
                  )}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      {section.subsections?.map((item, index) => (
        <div className="ag-publication-subsection" key={index}>
          <h3>{item.heading}</h3>
          {item.paragraphs.map((text, pIndex) => (
            <p key={pIndex}><Inline text={text} /></p>
          ))}
          {!!item.bullets?.length && (
            <ul>
              {item.bullets.map((text, bIndex) => (
                <li key={bIndex}><Inline text={text} /></li>
              ))}
            </ul>
          )}
          <References ids={item.source_ids} sources={doc.sources} />
        </div>
      ))}
      {!!section.images?.length && (
        <div className="ag-publication-gallery">
          {section.images.map((image) => {
            const imgSrc = mediaUrl(image.src) || image.src;
            return (
              <figure key={imgSrc}>
                <a href={imgSrc} target="_blank" rel="noopener noreferrer">
                  <Image
                    src={imgSrc}
                    alt={image.alt}
                    width={image.width || 800}
                    height={image.height || 500}
                    sizes="(max-width: 600px) 100vw, 42vw"
                    unoptimized={imgSrc.endsWith('.svg')}
                  />
                </a>
                <figcaption>{image.caption}</figcaption>
              </figure>
            );
          })}
        </div>
      )}
      {!!section.university_cards?.length && <PublicationCards cards={section.university_cards} />}
      {!!section.post_cards?.length && <PublicationCards cards={section.post_cards} />}
      {section.official_link && safeHref(section.official_link.href) && (
        <a
          className="ag-text-link"
          href={section.official_link.href}
          target="_blank"
          rel="noopener noreferrer"
        >
          {section.official_link.label}
          <ExternalLink size={15} />
        </a>
      )}
      {section.id === 'faqs' && (
        <div className="ag-detail-faqs">
          {doc.faqs.map((faq) => (
            <details key={faq.question}>
              <summary>
                <span>{faq.question}</span>
                <ChevronDown size={16} />
              </summary>
              <p><Inline text={faq.answer} /></p>
              <References ids={faq.source_ids} sources={doc.sources} />
            </details>
          ))}
        </div>
      )}
      <References ids={section.source_ids} sources={doc.sources} />
    </section>
  );
}

export function AgricoPublicationContent({ doc }: { doc: PublicationDocument }) {
  const isUniversity = doc.kind === 'University' || doc.kind === 'UniversityTab';
  return (
    <article className="ag-publication-body min-w-0 max-w-full" data-agrico-document={doc.path}>
      <nav className="ag-publication-toc" aria-label="Table of Contents">
        <p className="ag-eyebrow">On this page</p>
        <h2>Table of Contents</h2>
        <ol>
          {doc.toc
            .filter((item) => item.id !== 'sources-review')
            .map((item) => (
              <li key={item.id}>
                <a href={'#' + item.id}>{item.title}</a>
              </li>
            ))}
        </ol>
      </nav>
      {doc.sections
        .filter((section) => section.id !== 'sources-review')
        .map((section) => (
          <ContentSection key={section.id} section={section} doc={doc} />
        ))}
      {!isUniversity && !!doc.related_universities.length && (
        <section className="ag-publication-section">
          <h2>Explore relevant institutions</h2>
          <PublicationCards cards={doc.related_universities} />
        </section>
      )}
      {!isUniversity && !!doc.related_posts.length && (
        <section className="ag-publication-section">
          <h2>Continue your reading</h2>
          <PublicationCards cards={doc.related_posts} />
        </section>
      )}
    </article>
  );
}
