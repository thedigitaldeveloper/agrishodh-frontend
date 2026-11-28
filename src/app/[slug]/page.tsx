import Image from 'next/image';
import Link from 'next/link';
import { permanentRedirect } from 'next/navigation';
import { ShieldCheck, FileText, Mail, Calendar, CheckCircle2 } from 'lucide-react';

import { CourseDetailView } from '@/components/course/course-detail-view';
import { AgricoProgrammeDetail } from '@/components/agrico/detail-pages';
import { cmsProgrammeModel, type CmsProgramDetail } from '@/components/agrico/detail-models';
import { HtmlSection, type HtmlSectionBlock } from '@/components/cms/html-section';
import { RichText } from '@/components/cms/rich-text';
import { Breadcrumbs } from '@/components/ui/breadcrumbs';
import { ButtonLink } from '@/components/ui/button';
import { EmptyState } from '@/components/ui/empty-state';
import { resolveImage } from '@/lib/cms/media';
import { splitHyphenatedProgramSectionSlug, toCleanSectionSuffix } from '@/lib/cms/paths';
import { getCourseBySlug, getCourseSlugs } from '@/lib/cms/repositories/course';
import {
  getContentSection,
  getFirstContentSection,
  sectionFaqs,
  type ContentSection,
} from '@/lib/cms/repositories/content';
import { getHomePageData, type DetailDefaultsConfig } from '@/lib/cms/repositories/home';
import {
  getProgramBySlug,
  getProgramSlugs,
  listRelatedPrograms,
  type ProgramCard,
} from '@/lib/cms/repositories/program';
import { getLegalEntries, getStandalonePage, getStandaloneSlugs } from '@/lib/cms/repositories/page';
import { getSiteSettings } from '@/lib/cms/repositories/settings';
import { cmsSlugIndex } from '@/lib/cms/client';
import { cmsNotFound } from '@/lib/cms/health';
import { collectionTag } from '@/lib/cms/tags';
import { buildMetadata } from '@/lib/metadata';
import { JsonLdGraph } from '@/lib/seo/json-ld';
import { breadcrumbSchema, customSchema, faqSchema, programSchema } from '@/lib/seo/schemas';
import { SITE_NAME } from '@/lib/env';

/**
 * Which lookups can possibly match this slug using cached Strapi slug indexes.
 */
async function rootLookups(slug: string) {
  const [programs, courses, legals, masters] = await Promise.all([
    cmsSlugIndex('/programs', [collectionTag('program')]),
    cmsSlugIndex('/courses', [collectionTag('course')]),
    cmsSlugIndex('/legals', [collectionTag('legal')]),
    cmsSlugIndex('/masters', [collectionTag('master')]),
  ]);
  const mayBeProgram = (value: string) =>
    !programs || programs.has(value.toLowerCase());
  const key = slug.toLowerCase();
  return {
    program: mayBeProgram(slug),
    course: !courses || courses.has(key),
    page: !legals || !masters || legals.has(key) || masters.has(key),
    mayBeProgram,
  };
}

export async function generateStaticParams() {
  const [standaloneSlugs, courseSlugs, programSlugs] = await Promise.all([
    getStandaloneSlugs(),
    getCourseSlugs(100),
    getProgramSlugs(100),
  ]);

  const unique = new Set([...standaloneSlugs, ...courseSlugs, ...programSlugs]);
  return Array.from(unique).map((slug) => ({ slug }));
}

export async function generateMetadata({ params }: PageProps<'/[slug]'>) {
  const { slug } = await params;
  if (slug.toLowerCase().startsWith('agriculture-colleges-')) {
    return buildMetadata({
      title: 'Agriculture Colleges & Universities',
      path: `/agriculture-colleges/${slug.replace(/^agriculture-colleges-/i, '')}`,
    });
  }
  const lookups = await rootLookups(slug);
  const path = `/${slug}`;

  // 1. Strapi CMS Program
  const program = (lookups.program ? await getProgramBySlug(slug) : null) as CmsProgramDetail | null;
  if (program) {
    const contentSeo = program.programme_content?.seo;
    const programDisplayName =
      program.full_name ||
      program.programme_content?.name ||
      (program.course ? `${program.course.name} in ${program.name}` : program.name);

    return buildMetadata({
      seo: program.seo,
      title:
        program.seo?.metaTitle ||
        contentSeo?.title ||
        `${programDisplayName} — Fees, Duration, Eligibility & Top Colleges`,
      description:
        program.seo?.metaDescription ||
        contentSeo?.description ||
        program.programme_content?.hero?.summary ||
        `Everything about ${programDisplayName}: fees, duration, eligibility, entrance exams, syllabus and the top approved agriculture universities that offer it.`,
      path,
    });
  }

  // 2. Strapi CMS Course
  const course = lookups.course ? await getCourseBySlug(slug) : null;
  if (course) {
    return buildMetadata({
      seo: course.seo,
      title: `${course.name} — Specialisations, Fees & Colleges`,
      description: `Compare every ${course.name} specialisation: fees, duration and the agriculture universities that offer each one.`,
      path,
    });
  }

  // 3. Strapi CMS Standalone Page (Legal / Master)
  const page = lookups.page ? await getStandalonePage(slug) : null;
  if (page) {
    return buildMetadata({
      seo: page.seo,
      title: page.name,
      description:
        page.kind === 'master'
          ? (page.description ?? undefined)
          : `Read the official ${page.name} for ${SITE_NAME}. Statutory compliance, data protection, and student rights.`,
      path,
    });
  }

  // 4. Hyphenated Program Section (e.g. `/bsc-agriculture-syllabus`)
  const parsed = splitHyphenatedProgramSectionSlug(slug);
  if (parsed && lookups.mayBeProgram(parsed.programSlug)) {
    const [secProgram, section] = await Promise.all([
      getProgramBySlug(parsed.programSlug),
      getContentSection('program', parsed.programSlug, parsed.sectionSuffix),
    ]);
    if (secProgram && section) {
      const label = section.display_name || section.name || parsed.sectionSuffix;
      const programDisplayName =
        secProgram.full_name ||
        (secProgram.course ? `${secProgram.course.name} in ${secProgram.name}` : secProgram.name);
      const cleanSuffix = toCleanSectionSuffix(section.secondary_slug || section.slug);

      return buildMetadata({
        seo: section.seo,
        title: section.heading || `${programDisplayName} — ${label}`,
        description: `${label} details, syllabus and admission guidelines for ${programDisplayName}.`,
        path: cleanSuffix === 'overview' ? `/${secProgram.slug}` : `/${secProgram.slug}-${cleanSuffix}`,
      });
    }
  }

  return buildMetadata({ title: 'Not found', path });
}

function renderProgramPage(
  program: CmsProgramDetail,
  section: ContentSection | null,
  related: ProgramCard[],
  activeSlug: string | null,
  defaults?: DetailDefaultsConfig
) {
  const model = cmsProgrammeModel(program, section, related, activeSlug);
  const hasAuthored = Boolean(section?.content?.length);
  const authoredHasFaqBlocks = Boolean(section?.content?.some((b) => b.__component === 'college.faq-section') && sectionFaqs(section).length > 0);
  // SectionBody already emits FAQPage JSON-LD when authored section content renders college.faq-section blocks.
  const pageFaqs = hasAuthored
    ? []
    : (model.content?.faqs?.length
        ? model.content.faqs
        : (defaults?.programmeFaqs ?? [])
      ).filter((faq) => faq.question?.trim() && faq.answer?.trim());

  const isoDuration =
    program.duration && Number.isFinite(Number(program.duration)) && Number(program.duration) > 0
      ? `P${program.duration}${program.duration_type?.name?.toLowerCase().startsWith('month') ? 'M' : 'Y'}`
      : undefined;
  const courseLd = {
    ...programSchema(program),
    ...(isoDuration ? { timeRequired: isoDuration } : {}),
  };

  const faqLd = !authoredHasFaqBlocks && pageFaqs.length ? faqSchema(pageFaqs) : null;
  const isSubTab = Boolean(
    activeSlug &&
      toCleanSectionSuffix(activeSlug) !== 'overview' &&
      (section?.display_name || section?.name)
  );
  const breadcrumbTrail = [
    { name: 'Home', path: '/' },
    { name: 'Programmes', path: '/programs' },
    { name: model.name, path: model.path },
    ...(isSubTab
      ? [
          {
            name: section!.display_name || section!.name!,
            path: `${model.path}-${toCleanSectionSuffix(activeSlug!)}`,
          },
        ]
      : []),
  ];

  return (
    <>
      <JsonLdGraph
        items={[
          courseLd,
          breadcrumbSchema(breadcrumbTrail),
          ...(faqLd ? [faqLd] : []),
          customSchema(section?.seo ?? program.seo),
        ]}
      />
      <AgricoProgrammeDetail model={model} defaults={defaults} />
    </>
  );
}

export default async function DynamicSlugPage({ params }: PageProps<'/[slug]'>) {
  const { slug } = await params;

  if (slug.toLowerCase().startsWith('agriculture-colleges-')) {
    permanentRedirect('/agriculture-colleges/' + slug.replace(/^agriculture-colleges-/i, ''));
  }

  const lookups = await rootLookups(slug);

  // 1. Strapi CMS Program
  const program = (lookups.program ? await getProgramBySlug(slug) : null) as CmsProgramDetail | null;
  if (program) {
    const [section, related, home] = await Promise.all([
      getFirstContentSection('program', slug),
      listRelatedPrograms(program),
      getHomePageData(),
    ]);
    return renderProgramPage(program, section, related, 'overview', home.detailDefaults ?? undefined);
  }

  // 2. Strapi CMS Course
  const course = lookups.course ? await getCourseBySlug(slug) : null;
  if (course) {
    const courseTrail = [
      { name: 'Home', path: '/' },
      { name: 'Programs', path: '/programs' },
      { name: course.name, path: `/${course.slug}` },
    ];
    return (
      <>
        <JsonLdGraph items={[breadcrumbSchema(courseTrail), customSchema(course.seo)]} />
        <CourseDetailView course={course} />
      </>
    );
  }

  // 3. Strapi CMS Standalone Page (Legal / Master)
  const page = lookups.page ? await getStandalonePage(slug) : null;
  if (page) {
    const [{ contactEmail }, legalEntries] = await Promise.all([
      getSiteSettings(),
      page.kind === 'legal' ? getLegalEntries() : Promise.resolve([]),
    ]);
    const hero = page.kind === 'master' ? resolveImage(page.image, page.name) : null;
    const body = page.kind === 'legal' ? page.description : page.long_description;
    const legalExtra = page as unknown as { effective_date?: string | null; body_html?: HtmlSectionBlock | null };
    const trail = [
      { name: 'Home', path: '/' },
      { name: page.name, path: `/${slug}` },
    ];

    return (
      <div className="bg-ink-50/40 py-10 lg:py-16">
        <JsonLdGraph items={[breadcrumbSchema(trail)]} />

        <div className="container-page max-w-5xl">
          <Breadcrumbs items={trail} tone="page" className="mb-6" />

          <div className="rounded-3xl border border-ink-200 bg-white p-6 sm:p-10 shadow-2xs">
            <div className="flex flex-wrap items-center gap-2.5">
              <span className="inline-flex items-center gap-1.5 rounded-full bg-brand-50 px-3 py-1 text-2xs font-extrabold text-brand-800 ring-1 ring-brand-200/60">
                {page.kind === 'legal' ? <ShieldCheck className="size-3.5" /> : <FileText className="size-3.5" />}
                <span>{page.kind === 'legal' ? 'Official Policy & Compliance' : 'Official Page'}</span>
              </span>

              {legalExtra.effective_date && (
                <span className="inline-flex items-center gap-1.5 rounded-full bg-ink-100 px-3 py-1 text-2xs font-semibold text-ink-600">
                  <Calendar className="size-3 text-ink-500" />
                  <span>Effective Date: {legalExtra.effective_date}</span>
                </span>
              )}
            </div>

            <h1 className="mt-4 font-display text-2xl font-extrabold tracking-tight text-ink-950 sm:text-3xl lg:text-4xl text-balance">
              {page.name}
            </h1>

            {page.kind === 'master' && page.description ? (
              <p className="mt-3 text-base leading-relaxed text-ink-600 sm:text-lg">
                {page.description}
              </p>
            ) : (
              <p className="mt-3 text-xs leading-relaxed text-ink-600 sm:text-sm">
                Applicable to all visitors, applicants, and registered students on {SITE_NAME}.
              </p>
            )}

            {page.kind === 'legal' && legalEntries.length > 0 ? (
              <div className="mt-6 flex flex-wrap gap-2 border-t border-ink-150 pt-5">
                {legalEntries.map((tab) => {
                  const isActive = tab.slug === slug;
                  return (
                    <Link
                      key={tab.slug}
                      href={`/${encodeURIComponent(tab.slug)}`}
                      className={`inline-flex items-center gap-1.5 rounded-pill px-3.5 py-1.5 text-xs font-semibold transition-all ${
                        isActive
                          ? 'bg-brand-900 text-white shadow-xs'
                          : 'bg-ink-100 text-ink-700 hover:bg-ink-200 hover:text-ink-900'
                      }`}
                    >
                      <FileText className="size-3.5" />
                      <span>{tab.name}</span>
                    </Link>
                  );
                })}
              </div>
            ) : null}
          </div>

          {hero ? (
            <Image
              src={hero.src}
              alt={hero.alt}
              width={hero.width ?? 1200}
              height={hero.height ?? 675}
              preload
              sizes="(min-width: 1024px) 48rem, 100vw"
              className="mt-8 h-auto w-full rounded-3xl border border-ink-200 shadow-2xs"
            />
          ) : null}

          <article className="mt-8 min-w-0 rounded-3xl border border-ink-200 bg-white p-6 sm:p-10 shadow-2xs">
            {legalExtra.body_html?.code?.html ? (
              <div className="min-w-0 max-w-full [&_table]:block [&_table]:max-w-full [&_table]:overflow-x-auto">
                <HtmlSection block={legalExtra.body_html} />
              </div>
            ) : body ? (
              <div className="prose prose-ink max-w-none min-w-0 text-ink-800 [&_table]:block [&_table]:max-w-full [&_table]:overflow-x-auto">
                <RichText content={body} />
              </div>
            ) : (
              <EmptyState
                title="This page has no content yet"
                description="It is published in the CMS but still being written."
                action={
                  <ButtonLink href="/" variant="outline">
                    Back to the homepage
                  </ButtonLink>
                }
              />
            )}

            {page.kind === 'legal' && contactEmail ? (
              <div className="mt-12 rounded-2xl border border-brand-200/80 bg-brand-50/50 p-5 sm:p-6">
                <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
                  <div className="space-y-1">
                    <div className="flex items-center gap-2">
                      <CheckCircle2 className="size-4 text-emerald-700" />
                      <h3 className="text-xs font-bold text-ink-900 uppercase tracking-wide">
                        Grievance Officer &amp; Legal Inquiries
                      </h3>
                    </div>
                    <p className="text-xs text-ink-600 leading-relaxed">
                      Have a question or request regarding your personal data, neutrality verification, or statutory disclosures?
                    </p>
                  </div>
                  <div className="shrink-0 flex items-center gap-2">
                    <a
                      href={`mailto:${contactEmail}`}
                      className="inline-flex items-center gap-1.5 rounded-pill bg-brand-900 px-4 py-2 text-xs font-bold text-white shadow-xs hover:bg-brand-800 transition-colors"
                    >
                      <Mail className="size-3.5" />
                      <span>{contactEmail}</span>
                    </a>
                  </div>
                </div>
              </div>
            ) : null}
          </article>
        </div>
      </div>
    );
  }

  // 4. Hyphenated Program Section (e.g. `/bsc-agriculture-syllabus`)
  const parsed = splitHyphenatedProgramSectionSlug(slug);
  if (parsed && lookups.mayBeProgram(parsed.programSlug)) {
    if (parsed.sectionSuffix === 'overview') {
      const secProgram = await getProgramBySlug(parsed.programSlug);
      if (secProgram) {
        permanentRedirect(`/${secProgram.slug}`);
      }
    } else {
      const [secProgram, section, home] = await Promise.all([
        getProgramBySlug(parsed.programSlug),
        getContentSection('program', parsed.programSlug, parsed.sectionSuffix),
        getHomePageData(),
      ]);
      if (secProgram && section) {
        const related = await listRelatedPrograms(secProgram);
        return renderProgramPage(
          secProgram as CmsProgramDetail,
          section,
          related,
          section.secondary_slug || section.slug,
          home.detailDefaults ?? undefined
        );
      }
    }
  }

  cmsNotFound();
}
