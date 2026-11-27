import { blocksToText, type BlocksContent } from '@/lib/cms/blocks';
import { mediaUrl, resolveImage } from '@/lib/cms/media';
import { offeringHref } from '@/lib/cms/paths';
import type { ContentSection } from '@/lib/cms/repositories/content';
import type { ProgramCard, ProgramDetail } from '@/lib/cms/repositories/program';
import type { ContentSectionRef, UniversityCard, UniversityDetail } from '@/lib/cms/repositories/university';
import { durationLabel, offeringFee, offeringFeeSpread, offeringsByUniversity } from '@/components/program/program-facts';

export interface ProgrammeSource {
  id: string;
  url: string;
  title: string;
  kind?: string;
  access?: string;
  checked_on?: string;
  notes?: string | null;
}

export interface ProgrammeContent {
  slug: string;
  name: string;
  short_name?: string;
  level: string;
  discipline?: string;
  duration?: string | null;
  duration_note?: string | null;
  mode?: string | null;
  regulator?: string | null;
  hero?: { eyebrow?: string; summary?: string };
  overview?: { heading?: string; paragraphs?: string[]; highlights?: { label: string; value: string }[] };
  who_should_apply?: string[];
  curriculum?: {
    heading?: string;
    intro?: string;
    structure?: { stage: string; focus?: string; courses?: string[] }[];
    specialisations?: string[];
    practical_learning?: { name: string; description: string }[];
  };
  eligibility?: { points?: string[] };
  admission?: {
    routes?: { name: string; description: string }[];
    exams?: { name: string; conducting_body?: string | null; url?: string | null; note?: string | null }[];
    steps?: { title: string; text: string }[];
    documents?: string[];
  };
  fees?: {
    summary?: string;
    observed_examples?: { institution: string; amount_inr: number | null; period?: string | null; academic_year?: string | null }[];
    verification?: string;
  };
  careers?: {
    heading?: string;
    intro?: string;
    roles?: { title: string; description: string }[];
    sectors?: string[];
    public_sector_routes?: string[];
    higher_study?: string[];
  };
  skills?: string[];
  faqs?: { question: string; answer: string }[];
  seo?: { title?: string; description?: string; keywords?: string[] };
  related?: string[];
  sources?: ProgrammeSource[];
  editorial_status?: string;
}

export type CmsProgramDetail = ProgramDetail & {
  short_name?: string | null;
  nav_name?: string | null;
  focus?: string | null;
  subjects_summary?: string | null;
  practical_training?: string | null;
  career_outcomes?: string | null;
  official_source_url?: string | null;
  topics?: Array<{ title: string; description: string; art?: number }> | null;
  programme_content?: ProgrammeContent | null;
};

export type CmsUniversityDetail = UniversityDetail & {
  short_mark?: string | null;
  official_website?: string | null;
  admissions_url?: string | null;
  short_description?: string | null;
};

export interface DetailListing {
  name: string;
  href: string;
  description: string;
  level?: string;
  duration?: string;
  fee?: number | null;
  feeNote?: string | null;
  mark?: string;
  logo?: string | null;
}

export interface DetailContext {
  programName?: string;
  universityName?: string;
  programSlug?: string;
  universitySlug?: string;
}

export interface ProgrammeTopic {
  title: string;
  description: string;
  art: number;
}

export interface ProgrammeModel {
  name: string;
  slug: string;
  path: string;
  description: string;
  richDescription?: BlocksContent | null;
  level: string;
  duration: string;
  mode: string;
  focus: string;
  subjects: string;
  practical?: string;
  careers: string;
  topics: ProgrammeTopic[];
  fee: number | null;
  feeNote?: string | null;
  feeLabel?: string;
  highlights?: { key: string; value: string }[];
  averagePackage?: string | null;
  eligibility: string[];
  exams: { name: string; href: string }[];
  resources: { name: string; href: string }[];
  source?: string;
  universities: DetailListing[];
  related: DetailListing[];
  section: ContentSection | null;
  sections: ContentSectionRef[];
  activeSlug?: string | null;
  context: DetailContext;
  universityPath?: string;
  offeredAt?: string;
  offering?: boolean;
  /** Structured programme content stored on Strapi `program.programme_content`. */
  content?: ProgrammeContent;
}

export interface UniversityModel {
  name: string;
  slug: string;
  mark: string;
  city: string;
  state: string;
  ownership: string;
  description: string;
  image?: { src: string; alt: string } | null;
  logo?: string | null;
  established?: string | null;
  address?: string | null;
  whatsapp?: string | null;
  phone?: string | null;
  approvals: string[];
  affiliations?: string[];
  rankings?: string[];
  highlights: { key: string; value: string }[];
  resources: { name: string; href: string }[];
  programmes: DetailListing[];
  related: DetailListing[];
  context: DetailContext;
  section: ContentSection | null;
  sections: ContentSectionRef[];
  activeSlug?: string | null;
  faculties?: UniversityDetail['faculties'];
  recruiters?: UniversityDetail['recruiters'];
  source?: string;
  admissions?: string;
  editorial?: boolean;
}

export function feeText(value?: number | null) {
  return value !== null && value !== undefined && Number.isFinite(Number(value)) && Number(value) >= 0
    ? new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR', maximumFractionDigits: 0 }).format(Number(value))
    : 'Request current fees';
}

const initials = (name: string) =>
  name
    .split(/\s+/)
    .filter((word) => !/^(of|the|and)$/i.test(word))
    .slice(0, 3)
    .map((word) => word[0])
    .join('');

export const programmeListing = (p: ProgramCard): DetailListing => ({
  name: p.full_name || p.name,
  href: '/' + p.slug,
  description: p.course?.name || p.stream?.name || 'Explore programme details and admission requirements.',
  level: p.course?.level?.name,
  duration: durationLabel(p),
  fee: p.fee,
});

export const universityListing = (u: UniversityCard): DetailListing => ({
  name: u.name,
  href: '/university/' + u.slug,
  description: [u.city, u.state].filter(Boolean).join(', '),
  mark: initials(u.name),
  logo: mediaUrl((u.card_logo || u.logo)?.url),
});

const ART_CYCLE = [6, 1, 3, 4, 2, 0, 7, 8];

const firstSentence = (text?: string) => {
  if (!text) return '';
  const sentences = text.split(/(?<=\.)\s+/);
  if (sentences[0] && sentences[0].length < 45 && sentences[1]) {
    return `${sentences[0]} ${sentences[1]}`;
  }
  return sentences[0] || '';
};

export function cmsProgrammeModel(
  program: CmsProgramDetail,
  section: ContentSection | null,
  related: ProgramCard[],
  activeSlug?: string | null,
  _legacyContent?: ProgrammeContent | null
): ProgrammeModel {
  const content =
    program.programme_content && typeof program.programme_content === 'object'
      ? program.programme_content
      : undefined;

  const name =
    program.full_name ||
    content?.name ||
    (program.course ? program.course.name + ' in ' + program.name : program.name);

  const fees = offeringsByUniversity(program.program_offerings);
  const spread = offeringFeeSpread(program.program_offerings);

  const officialSource = content?.sources?.find(
    (source) => source.kind === 'regulator' || source.kind === 'official'
  );
  const officialSourceUrl = program.official_source_url || officialSource?.url || undefined;

  const cmsResources = [
    { name: 'Programme brochure', href: mediaUrl(program.brochure?.url) },
    { name: 'Programme syllabus', href: mediaUrl(program.syllabus?.url) },
    ...(officialSourceUrl
      ? [{ name: officialSource?.title || 'Official academic information', href: officialSourceUrl }]
      : []),
  ].filter((r): r is { name: string; href: string } => !!r.href);

  const structure = content?.curriculum?.structure || [];
  const rawTopics = Array.isArray(program.topics) ? program.topics : [];
  const topics: ProgrammeTopic[] = rawTopics.length
    ? rawTopics
        .filter((t) => t && t.title)
        .map((t, index) => ({
          title: t.title,
          description: t.description || '',
          art: typeof t.art === 'number' ? t.art : ART_CYCLE[index % ART_CYCLE.length],
        }))
    : structure.length
      ? structure.slice(0, 6).map((stage, index) => ({
          title: stage.stage,
          description: stage.focus || (stage.courses || []).slice(0, 4).join(', '),
          art: ART_CYCLE[index % ART_CYCLE.length],
        }))
      : [
          {
            title: 'Your curriculum',
            description: 'Explore the subjects and areas covered by the programme.',
            art: 3,
          },
          {
            title: 'Practical learning',
            description: 'Ask about laboratories, projects and field learning.',
            art: 4,
          },
          {
            title: 'Your next step',
            description: 'Connect your study interests with future opportunities.',
            art: 8,
          },
        ];

  const cmsHighlights = (program.highlights || []).filter(
    (h): h is typeof h & { key: string; value: string } => !!h.key && !!h.value
  );
  const highlights = cmsHighlights.length
    ? cmsHighlights
    : (content?.overview?.highlights || [])
        .filter((item) => item.label && item.value)
        .map((item) => ({ key: item.label, value: item.value }));

  const cmsEligibility = (program.eligibilities || []).map((e) => e.name).filter(Boolean);
  const eligibility = cmsEligibility.length ? cmsEligibility : content?.eligibility?.points || [];

  const description =
    blocksToText(program.short_description) ||
    content?.hero?.summary ||
    content?.overview?.paragraphs?.[0] ||
    'Explore the curriculum, entry requirements, university options and practical learning behind this programme.';

  const feeLabel =
    spread?.label ||
    (program.fee !== null && program.fee !== undefined
      ? feeText(program.fee)
      : content?.fees?.summary
        ? 'Varies by university'
        : undefined);

  const feeNote = spread
    ? 'Published fees across ' +
      spread.count +
      ' universities. Confirm the fee period and included charges with your chosen university.'
    : content?.fees?.summary
      ? firstSentence(content.fees.summary)
      : null;

  return {
    name,
    slug: program.slug,
    path: '/' + program.slug,
    description,
    richDescription: program.short_description,
    level: program.course?.level?.name || content?.level || '',
    duration: durationLabel(program) || content?.duration || '',
    mode: program.course_mode?.name || content?.mode || 'Full-time, campus-based',
    focus: program.focus || content?.discipline || program.stream?.name || '',
    subjects:
      program.subjects_summary ||
      (content?.curriculum?.specialisations || []).slice(0, 3).join(', ') ||
      firstSentence(content?.curriculum?.intro) ||
      'University-specific curriculum',
    practical:
      program.practical_training ||
      (content?.curriculum?.practical_learning || [])
        .map((item) => item.name)
        .slice(0, 2)
        .join(' & ') ||
      undefined,
    careers:
      program.career_outcomes ||
      (content?.careers?.sectors || []).slice(0, 3).join(', ') ||
      'Programme-specific career pathways',
    topics,
    fee: program.fee,
    feeLabel,
    feeNote,
    averagePackage: program.average_package,
    highlights,
    eligibility,
    exams: (program.exams || []).map((e) => ({ name: e.name, href: '/exams/' + e.slug })),
    resources: cmsResources,
    source: officialSourceUrl,
    universities: (program.universities || []).map((u) => ({
      ...universityListing(u),
      fee:
        offeringFee(fees.get(u.slug)) ??
        u.program_fees?.find((f) => f.program?.slug === program.slug)?.fee ??
        null,
    })),
    related: related.map(programmeListing),
    context: { programName: name, programSlug: program.slug },
    section,
    sections: program.university_contents || [],
    activeSlug: activeSlug ?? section?.secondary_slug ?? section?.slug ?? (content ? 'overview' : null),
    content,
  };
}

export function cmsUniversityModel(
  university: CmsUniversityDetail,
  section: ContentSection | null,
  related: UniversityCard[],
  programs: ProgramCard[],
  activeSlug?: string | null
): UniversityModel {
  const feeRows = new Map(
    (university.program_fees || [])
      .filter((row) => row.program)
      .map((row) => [row.program!.slug, row])
  );
  const resources = [
    ...(university.brochure?.url
      ? [{ name: 'University brochure', href: mediaUrl(university.brochure.url)! }]
      : []),
    ...(university.official_website
      ? [{ name: 'Official university website', href: university.official_website }]
      : []),
  ];
  return {
    name: university.name,
    slug: university.slug,
    mark: university.short_mark || initials(university.name),
    city: university.city || '',
    state: university.state || '',
    ownership: university.ownership_type?.name || '',
    description:
      university.short_description ||
      'Explore programmes, practical learning and admission information at ' +
        university.name +
        '. Build a shortlist around what you want to study and how you want to learn.',
    image: resolveImage(university.image, university.name + ' campus'),
    logo: mediaUrl((university.card_logo || university.logo)?.url),
    established:
      university.establish ||
      (university.established_year ? String(university.established_year) : null),
    address: university.address,
    whatsapp: university.whatsapp_number,
    phone: university.toll_free_number,
    approvals: (university.approvals || []).map((a) => a.name),
    affiliations: (university.affiliations || []).map((a) => a.name),
    rankings: (university.rankings || []).map((a) => a.name),
    highlights: (university.highlights || []).filter(
      (h): h is typeof h & { key: string; value: string } => !!h.key && !!h.value
    ),
    resources,
    programmes: programs.map((p) => ({
      ...programmeListing(p),
      href: offeringHref(university, p.slug),
      fee: feeRows.get(p.slug)?.fee ?? null,
      feeNote: feeRows.get(p.slug)?.note,
    })),
    related: related.map(universityListing),
    faculties: university.faculties,
    recruiters: university.recruiters,
    source: university.official_website || undefined,
    admissions: university.admissions_url || undefined,
    context: { universityName: university.name, universitySlug: university.slug },
    section,
    sections: university.university_contents || [],
    activeSlug,
  };
}
