import type { HomePageData, SectionHeaderConfig } from '@/lib/cms/repositories/home';
import type { SiteSettings } from '@/lib/cms/repositories/settings';
import type { BlocksContent } from '@/lib/cms/blocks';
import type { Seo } from '@/lib/cms/types';
import type { HomePost, HomeSlide, HomeUniversity, RsHomeData } from '@/components/rs/home-types';

export interface HeroImage {
  src: string;
  alt: string;
  width: number | null;
  height: number | null;
}

/** A desktop image plus the optional portrait crop that replaces it on phones. */
export interface HeroPicture {
  desktop: HeroImage;
  mobile: HeroImage | null;
}

export type HeroMedia =
  | { kind: 'image'; picture: HeroPicture }
  | { kind: 'video'; src: string; mobileSrc: string | null; poster: HeroPicture | null }
  | { kind: 'youtube'; videoId: string; poster: HeroPicture | null }
  /** No media — the slide renders on the brand gradient. */
  | { kind: 'none' };

export interface HeroSlide {
  id: string;
  eyebrow: string | null;
  heading: string | null;
  description: string | null;
  media: HeroMedia;
  /** Applies to the whole slide surface, not just the call to action. */
  href: string | null;
  external: boolean;
  newTab: boolean;
  ctaLabel: string | null;
}

export type StudyLevel = 'Undergraduate' | 'Postgraduate' | 'Diploma' | (string & {});

export interface ProgrammeTopicItem {
  title: string;
  description: string;
  art: number;
}

export interface AgricultureProgramme {
  id: string;
  slug: string;
  name: string;
  fullName?: string | null;
  full_name?: string | null;
  shortName: string;
  short_name?: string | null;
  navName: string;
  nav_name?: string | null;
  level: StudyLevel;
  duration: string;
  durationText?: string | null;
  duration_text?: string | null;
  mode?: string | null;
  fee?: number | null;
  feeLabel?: string | null;
  averagePackage?: string | null;
  average_package?: string | null;
  regulator?: string | null;
  description: string;
  short_description?: BlocksContent | null;
  focus: string;
  subjects: string;
  subjectsSummary?: string | null;
  subjects_summary?: string | null;
  practical: string;
  practicalTraining?: string | null;
  practical_training?: string | null;
  careers: string;
  careerOutcomes?: string | null;
  career_outcomes?: string | null;
  topics: ProgrammeTopicItem[];
  source: string;
  officialSourceUrl?: string | null;
  official_source_url?: string | null;
  course?: { name?: string | null; slug?: string | null; level?: { name?: string | null; slug?: string | null } | null } | null;
  course_mode?: { name?: string | null; slug?: string | null } | null;
  stream?: { name?: string | null; slug?: string | null } | null;
  exams?: Array<{ name?: string | null; slug?: string | null }> | null;
  programme_content?: {
    hero?: { summary?: string | null } | null;
    discipline?: string | null;
    duration?: string | null;
    mode?: string | null;
  } | null;
}

export interface AgricoHeroSlide {
  id: string;
  image: string;
  alt: string;
  href?: string | null;
  eyebrow?: string | null;
  heading?: string | null;
  description?: string | null;
  tag?: string | null;
  ctaLabel?: string | null;
  external?: boolean;
  newTab?: boolean;
  media?: HeroMedia;
  offeringId?: string | null;
}

export interface HomeGuideSection {
  title: string;
  text: string;
}

export interface HomeGuideItem {
  id: string;
  number: string;
  title: string;
  description: string;
  art?: number;
  sections: HomeGuideSection[];
  source?: string;
}

export interface AdmissionResourceItem {
  title: string;
  description: string;
  href: string;
}

export interface PopularSearchItem {
  label: string;
  programmeSlug?: string | null;
  action?: 'programme' | 'counselling' | string;
}

export interface CampusCheckItem {
  label: string;
  icon?: string;
  action?: 'guide' | 'link' | string;
  guideId?: string;
  href?: string;
}

export interface CampusCheckCardConfig {
  heading?: string;
  description?: string;
  items?: CampusCheckItem[];
}

export interface LearningSectionItem {
  icon?: string;
  title: string;
  text: string;
  programmeSlug?: string;
}

export interface LearningSectionConfig {
  eyebrow?: string;
  heading?: string;
  ctaLabel?: string;
  cta_label?: string;
  photoUrl?: string;
  photo_url?: string;
  photoAlt?: string;
  photo_alt?: string;
  items?: LearningSectionItem[];
}

export interface ComparisonRowConfig {
  label: string;
  key: string;
  icon?: string;
}

export interface ComparisonSectionConfig {
  rows?: ComparisonRowConfig[];
  defaultSlugs?: string[];
}

export interface AdmissionStepItem {
  icon?: string;
  title: string;
  text: string;
  target?: string;
}

export interface AdmissionChecklistItem {
  icon?: string;
  title: string;
  text: string;
}

export interface AdmissionsSectionConfig {
  eyebrow?: string;
  heading?: string;
  steps?: AdmissionStepItem[];
  checklistHeading?: string;
  checklist_heading?: string;
  checklistDescription?: string;
  checklist_description?: string;
  checklistItems?: AdmissionChecklistItem[];
  checklist_items?: AdmissionChecklistItem[];
  ctaLabel?: string;
  cta_label?: string;
}

export interface PathwaySectionConfig {
  eyebrow?: string;
  heading?: string;
  note?: string;
  columns?: string[];
  programmeSlugs?: string[];
}

export interface GuidesSectionConfig {
  eyebrow?: string;
  heading?: string;
  items?: HomeGuideItem[];
}

export interface GuidanceSectionConfig {
  eyebrow?: string;
  heading?: string;
  subheading?: string;
  description?: string;
  badgeLabel?: string;
  badge_label?: string;
  privacyLabel?: string;
  privacy_label?: string;
}

export interface DynamicHomePageData extends HomePageData {
  heroEyebrow?: string;
  heroHeading?: string;
  heroDescription?: string;
  heroSearchPlaceholder?: string;
  heroCtaLabel?: string;
  popularSearches?: PopularSearchItem[];
  campusCheckCard?: CampusCheckCardConfig | null;
  learningSection?: LearningSectionConfig | null;
  comparisonSection?: ComparisonSectionConfig | null;
  admissionsSection?: AdmissionsSectionConfig | null;
  admissionResources?: AdmissionResourceItem[];
  pathwaySection?: PathwaySectionConfig | null;
  guidesSection?: GuidesSectionConfig | null;
  guidanceSection?: GuidanceSectionConfig | null;
  faqsHeader: SectionHeaderConfig | null;
}

export interface DynamicHomeUniversity extends HomeUniversity {
  shortMark?: string | null;
  short_mark?: string | null;
}

export interface DynamicHomeSlide extends HomeSlide {
  tag?: string | null;
}

export interface DynamicRsHomeData extends Omit<RsHomeData, 'home' | 'universities' | 'allUniversities' | 'slides'> {
  home: DynamicHomePageData | null;
  programs?: AgricultureProgramme[];
  totalUniversityCount?: number;
  seo?: Seo | null;
  universities: DynamicHomeUniversity[];
  allUniversities?: DynamicHomeUniversity[];
  slides: DynamicHomeSlide[];
  news: HomePost[];
  blogs: HomePost[];
  articles?: HomePost[];
}

export interface DynamicSiteSettings extends SiteSettings {
  brandName?: string;
  brandTagline?: string;
  counsellingDeskName?: string;
  counsellingModalTitle?: string;
  counsellingModalSubtitle?: string;
}
