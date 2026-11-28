import Link from 'next/link';
import Image from 'next/image';
import { ArrowRight, ChevronDown, ExternalLink } from 'lucide-react';
import { mediaUrl } from '@/lib/cms/media';
import { isPermittedSourceLink } from '@/lib/agrico/source-links';
import {
  isPublicationDocument,
  withRelatedEditorial,
  type PublicationCard,
  type PublicationDocument,
  type PublicationImage,
  type PublicationSection,
  type PublicationSource,
} from '@/lib/agrico/publication';

export {
  isPublicationDocument,
  withRelatedEditorial,
  type PublicationCard,
  type PublicationDocument,
  type PublicationImage,
  type PublicationSection,
  type PublicationSource,
};

const safeHref = (href: string) =>
  (href.startsWith('/') && !href.startsWith('//')) || isPermittedSourceLink(href);

const isSvgOrIco = (src: string) => /\.(?:svg|ico)(?:[?#]|$)/i.test(src);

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

export function PublicationCards({ cards }: { cards: PublicationCard[] }) {
  return (
    <div className="ag-publication-cards">
      {cards.map((card, index) => {
        const image =
          card.media?.find((item) => item.role === 'card_logo') ||
          card.media?.find((item) => item.role === 'logo');
        const imgSrc = image?.src ? mediaUrl(image.src) || image.src : null;
        const href = card.path || card.href || '/agriculture-colleges';
        return (
          <Link href={href} className="ag-publication-card min-w-0" key={`${href}-${card.id ?? card.slug ?? index}`}>
            {imgSrc ? (
              <span className={'ag-publication-card-logo ' + (image?.background === 'dark' ? 'is-dark' : '')}>
                <Image
                  src={imgSrc}
                  alt={image?.alt || card.name || card.title || ''}
                  width={130}
                  height={65}
                  unoptimized={isSvgOrIco(imgSrc)}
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
                {section.table.columns.map((column, index) => (
                  <th scope="col" key={`${column}-${index}`}>{column}</th>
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
        </div>
      ))}
      {!!section.images?.length && (
        <div className="ag-publication-gallery">
          {section.images.map((image, index) => {
            const imgSrc = mediaUrl(image.src) || image.src;
            return (
              <figure key={`${imgSrc}-${index}`}>
                <a href={imgSrc} target="_blank" rel="noopener noreferrer">
                  <Image
                    src={imgSrc}
                    alt={image.alt}
                    width={image.width || 800}
                    height={image.height || 500}
                    sizes="(max-width: 600px) 100vw, 42vw"
                    unoptimized={isSvgOrIco(imgSrc)}
                  />
                </a>
                {image.caption ? <figcaption>{image.caption}</figcaption> : null}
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
          {doc.faqs.map((faq, index) => (
            <details key={`${faq.question}-${index}`}>
              <summary>
                <span>{faq.question}</span>
                <ChevronDown size={16} />
              </summary>
              <p><Inline text={faq.answer} /></p>
            </details>
          ))}
        </div>
      )}
    </section>
  );
}

export function AgricoPublicationContent({
  doc,
  hideToc = false,
}: {
  doc: PublicationDocument;
  hideToc?: boolean;
}) {
  const isUniversity = doc.kind === 'University' || doc.kind === 'UniversityTab';
  const tocItems = doc.toc.filter((item) => item.id && item.id !== 'sources-review');
  const visibleSections = doc.sections.filter((section) => section.id !== 'sources-review');
  const hasStickyNav = Boolean(doc.tabs?.length) || tocItems.length > 0;
  const shouldRenderToc =
    !hideToc && tocItems.length > 0 && !(hasStickyNav && visibleSections.length <= 3);

  return (
    <article className="ag-publication-body min-w-0 max-w-full" data-agrishodh-document={doc.path}>
      {shouldRenderToc && (
        <nav className="ag-publication-toc" aria-label="Table of Contents">
          <p className="ag-eyebrow">On this page</p>
          <h2>Table of Contents</h2>
          <ol>
            {tocItems.map((item, index) => (
              <li key={`${item.id}-${index}`}>
                <a href={'#' + item.id}>{item.title}</a>
              </li>
            ))}
          </ol>
        </nav>
      )}
      {visibleSections.map((section, index) => (
        <ContentSection key={`${section.id}-${index}`} section={section} doc={doc} />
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
