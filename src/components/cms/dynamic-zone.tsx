import Image from 'next/image';

import { CustomSection, isCustomSection } from '@/components/cms/custom-section';
import { FaqAccordion } from '@/components/cms/faq-accordion';
import { HtmlSection, isHtmlSection } from '@/components/cms/html-section';
import { RichText } from '@/components/cms/rich-text';
import { isPermittedSourceLink } from '@/lib/agrico/source-links';
import type { BlocksContent } from '@/lib/cms/blocks';
import { resolveImage } from '@/lib/cms/media';
import {
  answeredFaqs,
  isFaqSection,
  isHighlightList,
  isRichText,
} from '@/lib/cms/repositories/content';
import type { DynamicZoneComponent, Media } from '@/lib/cms/types';

/**
 * Renders the dynamic zones used by the About and Contact pages.
 *
 * `__component` discriminates the union, and anything unrecognised is skipped
 * rather than thrown on — a component added in the CMS should degrade the page,
 * not break the route.
 */

const VIDEO_EMBED_HOSTS = new Set([
  'youtube.com',
  'www.youtube.com',
  'youtube-nocookie.com',
  'www.youtube-nocookie.com',
  'player.vimeo.com',
]);

const MAP_EMBED_HOSTS = new Set([
  'www.google.com',
  'google.com',
  'maps.google.com',
]);

export function safeVideoEmbedUrl(raw: string | null | undefined): string | null {
  const value = raw?.trim();
  if (!value) return null;
  try {
    const parsed = new URL(value);
    if (parsed.protocol !== 'https:') return null;
    const host = parsed.hostname.toLowerCase();
    if (!VIDEO_EMBED_HOSTS.has(host)) return null;
    if (host.includes('youtube') && !parsed.pathname.startsWith('/embed/')) return null;
    if (host === 'player.vimeo.com' && !parsed.pathname.startsWith('/video/')) return null;
    return parsed.href;
  } catch {
    return null;
  }
}

export function safeMapEmbedUrl(raw: string | null | undefined): string | null {
  const value = raw?.trim();
  if (!value) return null;
  try {
    const parsed = new URL(value);
    if (parsed.protocol !== 'https:') return null;
    const host = parsed.hostname.toLowerCase();
    if (!MAP_EMBED_HOSTS.has(host)) return null;
    if (!parsed.pathname.startsWith('/maps')) return null;
    return parsed.href;
  } catch {
    return null;
  }
}

function safeSocialHref(raw: string | null | undefined): string | null {
  const value = raw?.trim();
  if (!value) return null;
  try {
    const parsed = new URL(value);
    if (parsed.protocol === 'mailto:' || parsed.protocol === 'tel:') return value;
    if ((parsed.protocol === 'https:' || parsed.protocol === 'http:') && isPermittedSourceLink(parsed.href)) {
      return parsed.href;
    }
    return null;
  } catch {
    return null;
  }
}

interface AboutCard extends DynamicZoneComponent {
  __component: 'home.about-card';
  name: string | null;
  short_description: string | null;
  description: BlocksContent | null;
  image: Media | null;
}

interface VideoCard extends DynamicZoneComponent {
  __component: 'common.videocard';
  name: string | null;
  description: string | null;
  embedded_video_link: string | null;
}

interface ContactCards extends DynamicZoneComponent {
  __component: 'contact.rp-contact';
  cards: { id: number; name: string | null; description: string | null }[];
}

interface MapCard extends DynamicZoneComponent {
  __component: 'common.gmapcard';
  name: string | null;
  link: string | null;
  description: string | null;
}

interface SocialSection extends DynamicZoneComponent {
  __component: 'contact.social-section';
  helper_text: string | null;
  sociallinks: {
    name: string | null;
    socials: { id: number; name: string | null; link: string | null }[];
  } | null;
}

export function DynamicZone({ blocks }: { blocks: DynamicZoneComponent[] }) {
  if (!blocks?.length) return null;

  return (
    <div className="space-y-12">
      {blocks.map((block) => (
        <Block key={`${block.__component}-${block.id}`} block={block} />
      ))}
    </div>
  );
}

function Block({ block }: { block: DynamicZoneComponent }) {
  if (isCustomSection(block)) {
    return <CustomSection block={block} />;
  }

  if (isHtmlSection(block)) {
    return <HtmlSection block={block} />;
  }

  if (isFaqSection(block)) {
    return <FaqAccordion faqs={answeredFaqs(block)} />;
  }

  if (isRichText(block)) {
    if (!block.body?.length && !block.heading) return null;
    return (
      <section className="rounded-2xl border border-ink-200 bg-white p-6 shadow-card sm:p-8">
        {block.heading ? (
          <h2 className="mb-4 font-display text-xl font-bold text-ink-950 sm:text-2xl">
            {block.heading}
          </h2>
        ) : null}
        <RichText content={block.body} />
      </section>
    );
  }

  if (isHighlightList(block)) {
    if (!block.items?.length) return null;
    return (
      <section className="space-y-4">
        {block.name ? (
          <h2 className="font-display text-xl font-bold text-ink-950 sm:text-2xl">
            {block.name}
          </h2>
        ) : null}
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-[repeat(auto-fit,minmax(13.5rem,1fr))]">
          {block.items.map((item) => (
            <div
              key={item.id}
              className="rounded-2xl border border-ink-200 bg-white p-5 shadow-card sm:p-6"
            >
              {item.key ? (
                <p className="font-display text-base font-bold text-brand-900">{item.key}</p>
              ) : null}
              {item.value ? (
                <p className="mt-2 text-sm leading-relaxed text-ink-600">{item.value}</p>
              ) : null}
            </div>
          ))}
        </div>
      </section>
    );
  }

  switch (block.__component) {
    case 'home.about-card': {
      const card = block as AboutCard;
      const image = resolveImage(card.image, card.name ?? '');
      return (
        <section className="grid items-start gap-8 lg:grid-cols-2">
          <div>
            {card.name ? (
              <h2 className="text-2xl font-bold text-ink-900 lg:text-3xl">{card.name}</h2>
            ) : null}
            {card.short_description ? (
              <p className="mt-3 text-lg leading-relaxed text-ink-600">
                {card.short_description}
              </p>
            ) : null}
            <div className="mt-5">
              <RichText content={card.description} />
            </div>
          </div>
          {image ? (
            <Image
              src={image.src}
              alt={image.alt}
              width={image.width ?? 800}
              height={image.height ?? 600}
              sizes="(min-width: 1024px) 32rem, 100vw"
              className="h-auto w-full rounded-card"
            />
          ) : null}
        </section>
      );
    }

    case 'common.videocard': {
      const card = block as VideoCard;
      const embedSrc = safeVideoEmbedUrl(card.embedded_video_link);
      if (!embedSrc) return null;
      return (
        <section>
          {card.name ? (
            <h2 className="mb-4 text-2xl font-bold text-ink-900 lg:text-3xl">{card.name}</h2>
          ) : null}
          <div className="aspect-video w-full overflow-hidden rounded-card bg-ink-900">
            <iframe
              src={embedSrc}
              title={card.name ?? 'Video'}
              // The CSP allows youtube-nocookie; loading lazily keeps the
              // player's payload off the critical path.
              loading="lazy"
              allow="accelerometer; clipboard-write; encrypted-media; picture-in-picture"
              allowFullScreen
              className="size-full border-0"
            />
          </div>
          {card.description ? (
            <p className="mt-3 text-sm text-ink-600">{card.description}</p>
          ) : null}
        </section>
      );
    }

    case 'contact.rp-contact': {
      const section = block as ContactCards;
      if (!section.cards?.length) return null;
      return (
        <section>
          <ul className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {section.cards.map((card) => (
              <li
                key={card.id}
                className="rounded-card border border-ink-200 bg-white p-5 shadow-card"
              >
                {card.name ? (
                  <h3 className="font-display text-sm font-bold tracking-wide text-ink-900 uppercase">
                    {card.name}
                  </h3>
                ) : null}
                {card.description ? (
                  <p className="mt-2 text-base text-ink-700">{card.description}</p>
                ) : null}
              </li>
            ))}
          </ul>
        </section>
      );
    }

    case 'common.gmapcard': {
      const card = block as MapCard;
      const mapSrc = safeMapEmbedUrl(card.link);
      if (!mapSrc) return null;
      return (
        <section>
          {card.name ? (
            <h2 className="mb-4 text-2xl font-bold text-ink-900 lg:text-3xl">{card.name}</h2>
          ) : null}
          <div className="aspect-16/9 w-full overflow-hidden rounded-card border border-ink-200">
            <iframe
              src={mapSrc}
              title={card.name ?? 'Map'}
              loading="lazy"
              referrerPolicy="no-referrer-when-downgrade"
              className="size-full border-0"
            />
          </div>
        </section>
      );
    }

    case 'contact.social-section': {
      const section = block as SocialSection;
      const links = (section.sociallinks?.socials ?? []).flatMap((link) => {
        const href = safeSocialHref(link.link);
        return href ? [{ ...link, href }] : [];
      });
      if (links.length === 0) return null;
      return (
        <section>
          {section.helper_text ? (
            <p className="text-base text-ink-600">{section.helper_text}</p>
          ) : null}
          <ul className="mt-4 flex flex-wrap gap-2">
            {links.map((link) => (
              <li key={link.id}>
                <a
                  href={link.href}
                  target={link.href.startsWith('http') ? '_blank' : undefined}
                  rel={link.href.startsWith('http') ? 'noopener noreferrer' : undefined}
                  className="inline-flex rounded-pill border border-ink-300 px-4 py-2 text-sm font-semibold text-ink-700 transition-colors hover:border-brand-300 hover:text-brand-800"
                >
                  {link.name ?? 'Link'}
                </a>
              </li>
            ))}
          </ul>
        </section>
      );
    }

    default:
      return null;
  }
}
