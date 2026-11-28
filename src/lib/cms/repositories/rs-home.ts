import 'server-only';
import { blocksToText } from '../blocks';
import { cmsCollection, cmsFetchOptional } from '../client';
import { resolveImage } from '../media';
import { collectionTag } from '../tags';
import { getHomePageData, type HomeOfferingSelection } from './home';
import { BLOG_SECTIONS, listBlogs, type BlogCard } from './blog';
import { listExams } from './exam';
import { listStateDirectoryPages } from './page';
import { listQuestions } from './qna';
import { listScholarships } from './scholarship';
import { listTestimonials, type TestimonialCard } from './testimonial';
import type { ProgramCard } from './program';
import { getRsCatalogue, type CatalogueProgram, type CatalogueUniversity } from './rs-catalogue';
import type { AgricultureProgramme } from '@/components/agrico/home-data';
import type { HomeUniversity, Offering, RsHomeData } from '@/components/rs/home-types';

function resolveSelection(selection: HomeOfferingSelection | null | undefined, catalogue: Offering[]) {
  return selection
    ? catalogue.find(item => item.programSlug === selection.programSlug && item.universitySlug === selection.universitySlug) ?? null
    : null;
}

function selectedOfferings(selections: HomeOfferingSelection[], catalogue: Offering[]) {
  const seen = new Set<string>();
  return selections.flatMap(selection => {
    const item = resolveSelection(selection, catalogue);
    if (!item || seen.has(item.id)) return [];
    seen.add(item.id);
    return [item];
  });
}

const post = (p: BlogCard, section: 'news' | 'blogs' | 'articles') => {
  const image = resolveImage(p.thumbnail || p.image);
  return {
    id: p.documentId,
    title: p.name,
    summary: p.description || '',
    date: p.dateTime,
    image: image?.src || null,
    imageAlt: image?.alt || '',
    category: p.tags?.[0]?.name || undefined,
    href: '/' + section + '/' + p.slug,
  };
};

function toHomeProgramme(program: ProgramCard | CatalogueProgram): AgricultureProgramme {
  const slug = program.slug;
  const fullName = program.full_name || program.name;
  const shortName = program.short_name || program.name || fullName;
  const navName = program.nav_name || shortName;
  const level = program.course?.level?.name || '';
  const duration =
    program.duration_text?.trim() ||
    (program.duration && program.duration_type?.name ? `${program.duration} ${program.duration_type.name}` : '');
  const description = blocksToText(program.short_description).trim();
  const topics = Array.isArray(program.topics)
    ? program.topics
        .filter((t): t is { title: string; description: string; art?: number } => Boolean(t?.title))
        .map((t, idx) => ({
          title: t.title,
          description: t.description || '',
          art: typeof t.art === 'number' ? t.art : [6, 1, 3, 4, 2, 0, 7, 8][idx % 8],
        }))
    : [];

  return {
    id: slug,
    slug,
    name: fullName,
    fullName,
    full_name: program.full_name,
    shortName,
    short_name: program.short_name,
    navName,
    nav_name: program.nav_name,
    level,
    duration,
    durationText: program.duration_text,
    duration_text: program.duration_text,
    mode: program.course_mode?.name || null,
    fee: program.fee ?? null,
    averagePackage: program.average_package ?? null,
    average_package: program.average_package ?? null,
    regulator:
      ('regulator' in program ? program.regulator : null) ||
      program.exams?.map(e => e.name).filter(Boolean)[0] ||
      program.stream?.name ||
      null,
    description,
    short_description: program.short_description ?? null,
    focus: program.focus || program.stream?.name || '',
    subjects: program.subjects_summary || '',
    subjectsSummary: program.subjects_summary,
    subjects_summary: program.subjects_summary,
    practical: program.practical_training || '',
    practicalTraining: program.practical_training,
    practical_training: program.practical_training,
    careers: program.career_outcomes || '',
    careerOutcomes: program.career_outcomes,
    career_outcomes: program.career_outcomes,
    topics,
    source: program.official_source_url || '',
    officialSourceUrl: program.official_source_url,
    official_source_url: program.official_source_url,
    course: program.course,
    course_mode: program.course_mode,
    stream: program.stream,
    exams: program.exams ?? null,
    programme_content: 'programme_content' in program ? program.programme_content ?? null : null,
  };
}

async function curatedRecords<T extends { documentId: string }>(path: string, ids: string[], tag: Parameters<typeof collectionTag>[0]): Promise<T[]> {
  if (!ids.length) return [];
  return cmsFetchOptional(async () => {
    const records: T[] = [];
    for (let page = 1; ; page++) {
      const { data, meta } = await cmsCollection<T>(path, { status: 'published', filters: { documentId: { $in: ids } }, pagination: { page, pageSize: 100 } }, { tags: [collectionTag(tag)] });
      records.push(...data);
      if (!data.length || page >= (meta.pagination?.pageCount ?? 1)) break;
    }
    const byId = new Map(records.map(record => [record.documentId, record]));
    return ids.flatMap(id => byId.has(id) ? [byId.get(id)!] : []);
  }, []);
}

function toHomeUniversity(university: CatalogueUniversity, catalogue: Offering[]): HomeUniversity {
  const image = resolveImage(university.image);
  const universityOfferings = catalogue.filter(item => item.universitySlug === university.slug);
  const rating = university.rating == null ? NaN : Number(university.rating);
  const cmsLogo = resolveImage(university.logo)?.src || null;
  const cmsCardLogo = resolveImage(university.card_logo)?.src || null;
  const finalLogo = cmsLogo || cmsCardLogo || null;
  const state = university.state || '';
  const location = [university.city, university.state].filter(Boolean).join(', ');
  const ownership = university.ownership_type?.name || '';
  const establishedYear = university.established_year ? String(university.established_year) : university.establish?.slice(0, 4) || '';
  const degrees = [
    ...new Set(
      universityOfferings.length > 0
        ? universityOfferings.map(item => item.degree)
        : (university.programs ?? []).map(p => p.short_name || p.name).filter(Boolean)
    ),
  ];

  return {
    id: university.documentId,
    name: university.name,
    slug: university.slug,
    shortMark: university.short_mark || null,
    short_mark: university.short_mark || null,
    location,
    state,
    logo: finalLogo,
    cardLogo: cmsCardLogo || finalLogo,
    image: image?.src || null,
    imageAlt: image?.alt || university.name,
    degrees,
    ownership,
    approvals: (university.approvals ?? []).map(item => item.name).filter(Boolean),
    rankings: (university.rankings ?? []).map(item => item.name).filter(Boolean),
    modes: [...new Set([...(university.course_modes ?? []).map(item => item.name), ...universityOfferings.map(item => item.mode)].filter(Boolean))],
    establishedYear,
    rating: Number.isFinite(rating) && rating > 0 && rating <= 5 ? rating : null,
    programmeCount: universityOfferings.length || (university.programs ?? []).length,
    highlights: (university.highlights ?? [])
      .filter((h): h is { id: number; key: string; value: string } => Boolean(h?.key && h?.value))
      .map(h => ({ key: h.key, value: h.value })),
  };
}

function universityPriorityScore(university: HomeUniversity): number {
  const approvals = university.approvals ?? [];
  const hasIcar = approvals.some(item => /\bicar\b/i.test(item));
  const hasApprovals = approvals.length > 0;
  const isPublicOrCentral = /\b(public|central|state|government)\b/i.test(university.ownership || '');
  const hasLogo = Boolean(university.logo || university.cardLogo);
  return (hasIcar ? 8 : 0) + (hasApprovals ? 4 : 0) + (isPublicOrCentral ? 2 : 0) + (hasLogo ? 1 : 0);
}

export async function getRsHomeData(): Promise<RsHomeData> {
  const home = await getHomePageData();
  const feed = async (section: 'news' | 'blogs', ids: string[]) => home.sectionVisibility[section] === false ? [] : home.sectionDisplay[section] === 'curated'
    ? (await curatedRecords<BlogCard>('/blogs', ids, 'blog')).filter(item => item.type && (BLOG_SECTIONS[section] as readonly string[]).includes(item.type))
    : cmsFetchOptional(async () => (await listBlogs({ section, pageSize: 6 })).posts, []);
  const [
    catalogueData,
    news,
    blogs,
    testimonials,
    articles,
    examList,
    scholarshipList,
    questionList,
    rawStateDirectories,
  ] = await Promise.all([
    getRsCatalogue(),
    feed('news', home.selectedNews),
    feed('blogs', home.selectedBlogs),
    home.sectionVisibility.testimonials === false
      ? []
      : home.sectionDisplay.testimonials === 'curated'
        ? curatedRecords<TestimonialCard>('/testimonials', home.selectedTestimonials, 'testimonial')
        : listTestimonials(6),
    home.sectionVisibility.news === false || home.sectionVisibility.articles === false
      ? []
      : cmsFetchOptional(async () => (await listBlogs({ section: 'articles', pageSize: 6 })).posts, []),
    listExams({ pageSize: 8 }),
    listScholarships({ pageSize: 6 }),
    listQuestions({ pageSize: 4 }),
    listStateDirectoryPages(),
  ]);
  const { programs: validPrograms, universities: validUniversities, offerings: catalogue } = catalogueData;
  const universityMap = new Map(validUniversities.map(university => [university.slug, university]));
  const spotlight = resolveSelection(home.spotlightOffering, catalogue);
  const spotlightImage = resolveImage(home.spotlightOffering?.image);

  // Merge home.featuredPrograms (preserving curated order) with remaining published programs.
  const catalogueProgramMap = new Map(validPrograms.map(p => [p.slug, p]));
  const mergedPrograms: AgricultureProgramme[] = [];
  const seenProgramSlugs = new Set<string>();
  for (const featured of home.featuredPrograms ?? []) {
    if (!featured?.slug || seenProgramSlugs.has(featured.slug)) continue;
    seenProgramSlugs.add(featured.slug);
    const full = catalogueProgramMap.get(featured.slug) ?? featured;
    mergedPrograms.push(toHomeProgramme(full));
  }
  for (const prog of validPrograms) {
    if (!prog?.slug || seenProgramSlugs.has(prog.slug)) continue;
    seenProgramSlugs.add(prog.slug);
    mergedPrograms.push(toHomeProgramme(prog));
  }

  const targetUniversities = home.featuredUniversities.length > 0
    ? home.featuredUniversities.flatMap(selection => {
        const university = universityMap.get(selection.slug);
        return university ? [university] : [];
      })
    : validUniversities;

  const featuredOrder = new Map(home.featuredUniversities.map((item, index) => [item.slug, index]));
  const mappedAllUniversities = validUniversities.map(university => toHomeUniversity(university, catalogue));
  const allUniversities = [...mappedAllUniversities].sort((a, b) => {
    const featuredA = featuredOrder.get(a.slug);
    const featuredB = featuredOrder.get(b.slug);
    if (featuredA !== undefined && featuredB !== undefined) return featuredA - featuredB;
    if (featuredA !== undefined) return -1;
    if (featuredB !== undefined) return 1;
    const priorityDiff = universityPriorityScore(b) - universityPriorityScore(a);
    if (priorityDiff !== 0) return priorityDiff;
    return a.name.localeCompare(b.name);
  });

  const stateCounts = new Map<string, number>();
  for (const university of validUniversities) {
    const key = university.state?.trim().toLowerCase();
    if (key) stateCounts.set(key, (stateCounts.get(key) ?? 0) + 1);
  }
  const stateDirectories = rawStateDirectories.map(entry => {
    const match = entry.name?.match(/^(?:Private )?agriculture colleges(?: and universities)? in (.+)$/i);
    const stateName = match?.[1]?.trim() || entry.title || entry.stateSlug.replace(/-/g, ' ');
    const count =
      stateCounts.get(stateName.toLowerCase()) ??
      stateCounts.get(entry.stateSlug.replace(/-/g, ' ').toLowerCase()) ??
      0;
    return {
      name: entry.name,
      slug: entry.slug,
      stateName,
      count,
      href: entry.path,
    };
  });

  return {
    home,
    seo: home.seo,
    catalogue,
    programmeChoices: [...new Set(validPrograms.map(program => program.course?.name?.trim() || program.name.trim()))],
    programs: mergedPrograms,
    offerings: selectedOfferings(home.featuredOfferings, catalogue),
    universities: targetUniversities.map(university => toHomeUniversity(university, catalogue)),
    allUniversities,
    totalUniversityCount: validUniversities.length,
    stateDirectories,
    universityOptions: validUniversities.map(({ documentId, name, slug }) => ({ documentId, name, slug })),
    spotlight: spotlight ? {
      ...spotlight,
      eyebrow: home.spotlightOffering?.eyebrow,
      heading: home.spotlightOffering?.heading,
      description: home.spotlightOffering?.description,
      image: spotlightImage?.src || spotlight.image,
      imageAlt: spotlightImage ? spotlightImage.alt || '' : spotlight.imageAlt || '',
    } : null,
    comparisonOfferings: selectedOfferings(home.comparisonOfferings, catalogue),
    exams: examList.exams,
    totalExamCount: examList.pagination.total,
    scholarships: scholarshipList.scholarships,
    totalScholarshipCount: scholarshipList.pagination.total,
    questions: questionList.questions,
    totalQuestionCount: questionList.pagination.total,
    testimonials,
    news: news.map(p => post(p, 'news')),
    blogs: blogs.map(p => post(p, 'blogs')),
    articles: articles.map(p => post(p, 'articles')),
    slides: home.slides.map(slide => {
      const picture = slide.media.kind === 'image' ? slide.media.picture
        : slide.media.kind === 'video' || slide.media.kind === 'youtube' ? slide.media.poster : null;
      return {
        id: slide.id,
        heading: slide.heading || '',
        description: slide.description || '',
        image: picture?.desktop.src || '',
        alt: slide.imageAlt || picture?.desktop.alt || slide.heading || '',
        media: slide.media,
        eyebrow: slide.eyebrow,
        tag: slide.tag || slide.ctaLabel || slide.eyebrow || null,
        href: slide.href,
        external: slide.external,
        newTab: slide.newTab,
        ctaLabel: slide.ctaLabel,
        offeringId: resolveSelection(slide.offering, catalogue)?.id || null,
      };
    }),
    faqs: home.faqs,
    steps: home.howItWorksSteps,
  };
}
