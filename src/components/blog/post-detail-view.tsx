import Image from 'next/image';

import { PostCard } from '@/components/blog/post-card';
import { HtmlSection } from '@/components/cms/html-section';
import { RichText } from '@/components/cms/rich-text';
import { formatDate } from '@/components/exam/exam-card';
import { Badge } from '@/components/ui/badge';
import { Breadcrumbs } from '@/components/ui/breadcrumbs';
import { CardGrid } from '@/components/ui/card-grid';
import { EmptyState } from '@/components/ui/empty-state';
import { FactCard } from '@/components/ui/fact-card';
import { Section } from '@/components/ui/section';
import { BRAND } from '@/lib/brand';
import { stripPublicationImageCreditLinks } from '@/lib/agrico/publication-html';
import { resolveImage } from '@/lib/cms/media';
import type { BlogCard, BlogDetail, BlogSection } from '@/lib/cms/repositories/blog';
import { JsonLdGraph } from '@/lib/seo/json-ld';
import { articleSchema, breadcrumbSchema, customSchema } from '@/lib/seo/schemas';

const SECTION_LABEL: Record<BlogSection, string> = {
  articles: 'Guides',
  news: 'News',
  blogs: 'Blogs',
};

interface EditorialSectionShape {
  id?: string;
  heading?: string;
  paragraphs?: string[];
  bullets?: string[];
  table?: { columns?: string[]; rows?: Array<Array<string | number>> };
}

interface EditorialContentShape {
  sections?: EditorialSectionShape[];
  faqs?: Array<{ question: string; answer: string }>;
}

function getEditorialContent(raw: unknown): EditorialContentShape | null {
  if (!raw || typeof raw !== 'object') return null;
  const candidate = raw as EditorialContentShape;
  if (Array.isArray(candidate.sections) && candidate.sections.length > 0) {
    return candidate;
  }
  return null;
}

export function PostDetailView({
  post,
  section,
  related,
}: {
  post: BlogDetail;
  section: BlogSection;
  related: BlogCard[];
}) {
  const hero = resolveImage(post.image ?? post.thumbnail, post.name);
  const published = formatDate(post.dateTime ?? post.createdAt);
  const reviewed = formatDate(post.reviewed_at);
  const tags = [...post.tags, ...post.streams, ...post.courses];
  const editorial = getEditorialContent(post.editorial_content);
  const hasHtml = Boolean(post.body_html?.code?.html?.trim());
  const hasBlocks = Boolean(post.long_description?.length);
  const trail = [
    { name: 'Home', path: '/' },
    { name: SECTION_LABEL[section], path: `/${section}` },
    { name: post.name, path: `/${section}/${post.slug}` },
  ];

  const baseArticleSchema = articleSchema(post, section);
  const postArticleSchema = post.author_name?.trim()
    ? {
        ...baseArticleSchema,
        author: { '@type': 'Person', name: post.author_name.trim() },
      }
    : baseArticleSchema;

  return (
    <>
      <JsonLdGraph
        items={[
          postArticleSchema,
          breadcrumbSchema(trail),
          customSchema(post.seo),
        ]}
      />
      <div className="container-page py-8 lg:py-16">
        <Breadcrumbs items={trail} tone="page" className="mb-6" />

        <article className="mx-auto min-w-0 max-w-3xl [overflow-wrap:anywhere]">
          <header>
            <div className="flex flex-wrap items-center gap-3">
              <Badge tone="brand">
                {section === 'news'
                  ? post.type === 'Press release'
                    ? 'Press release'
                    : 'News'
                  : section === 'articles'
                    ? 'Guide'
                    : 'Blog'}
              </Badge>
              {published ? (
                <time dateTime={post.dateTime ?? post.createdAt} className="text-sm text-ink-500">
                  {published}
                </time>
              ) : null}
              <span className="text-sm text-ink-500">
                {post.author_name || `${BRAND.name} Editorial`}
              </span>
              {reviewed ? (
                <span className="text-sm text-ink-500">Reviewed {reviewed}</span>
              ) : null}
            </div>

            <h1 className="mt-5 font-display text-3xl leading-tight font-medium text-balance text-brand-800 sm:text-4xl lg:text-5xl">
              {post.name}
            </h1>

            {post.description ? (
              <p className="mt-5 text-base leading-8 text-ink-700 sm:text-lg">{post.description}</p>
            ) : null}
          </header>

          {hero ? (
            <Image
              src={hero.src}
              alt={hero.alt}
              width={hero.width ?? 1200}
              height={hero.height ?? 675}
              preload
              sizes="(min-width: 1024px) 48rem, 100vw"
              className="mt-8 h-auto w-full rounded-card"
            />
          ) : null}

          <div className="mt-10 min-w-0 space-y-8 [&_p]:text-base [&_p]:leading-8">
            {hasHtml && post.body_html ? (
              <HtmlSection
                block={{
                  ...post.body_html,
                  __component: 'common.html-section',
                  code: {
                    ...post.body_html.code,
                    html: stripPublicationImageCreditLinks(post.body_html.code?.html || ''),
                  },
                }}
              />
            ) : hasBlocks ? (
              <RichText content={post.long_description} />
            ) : editorial?.sections ? (
              <div className="space-y-8">
                {editorial.sections.map((sec, idx) => (
                  <section key={sec.id ?? idx} className="space-y-3">
                    {sec.heading ? (
                      <h2 className="font-display text-xl font-bold text-ink-950 sm:text-2xl">
                        {sec.heading}
                      </h2>
                    ) : null}
                    {sec.paragraphs?.map((para, pIdx) => (
                      <p key={pIdx} className="text-base leading-8 text-ink-800">
                        {para}
                      </p>
                    ))}
                    {sec.bullets?.length ? (
                      <ul className="list-disc space-y-2 pl-5 text-base leading-7 text-ink-800">
                        {sec.bullets.map((bullet, bIdx) => (
                          <li key={bIdx}>{bullet}</li>
                        ))}
                      </ul>
                    ) : null}
                    {sec.table?.rows?.length ? (
                      <div className="overflow-x-auto rounded-xl border border-ink-200 bg-white">
                        <table className="w-full min-w-[480px] border-collapse text-left text-sm">
                          {sec.table.columns?.length ? (
                            <thead className="border-b border-ink-200 bg-ink-50 text-ink-900">
                              <tr>
                                {sec.table.columns.map((col, cIdx) => (
                                  <th key={cIdx} scope="col" className="px-4 py-3 font-semibold">
                                    {col}
                                  </th>
                                ))}
                              </tr>
                            </thead>
                          ) : null}
                          <tbody className="divide-y divide-ink-150">
                            {sec.table.rows.map((row, rIdx) => (
                              <tr key={rIdx}>
                                {row.map((cell, cIdx) => (
                                  <td key={cIdx} className="px-4 py-3 text-ink-700">
                                    {String(cell)}
                                  </td>
                                ))}
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                    ) : null}
                  </section>
                ))}
              </div>
            ) : (
              <EmptyState
                title="Article body is being updated"
                description="This entry is published in the CMS and full details will appear shortly."
              />
            )}
          </div>

          {tags.length > 0 ? (
            <footer className="mt-10">
              <FactCard title="Topics" items={tags} />
            </footer>
          ) : null}
        </article>
      </div>

      {related.length > 0 ? (
        <Section
          title={
            section === 'news'
              ? 'More news & updates'
              : section === 'articles'
                ? 'Related reading'
                : 'Keep exploring the blog'
          }
          tone="raised"
        >
          <CardGrid
            items={related}
            getKey={(item) => item.documentId}
            cols="wide"
            label="More like this"
            className="gap-6 lg:gap-8 [&>li]:min-w-0"
          >
            {(item) => <PostCard post={item} section={section} />}
          </CardGrid>
        </Section>
      ) : null}
    </>
  );
}
