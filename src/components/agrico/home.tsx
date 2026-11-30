'use client';

import {
  Fragment,
  useActionState,
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type FormEvent,
  type ReactNode,
} from 'react';
import Image from 'next/image';
import Link from 'next/link';
import {
  ArrowDown,
  ArrowLeftRight,
  ArrowRight,
  BookOpen,
  Building2,
  Check,
  CheckCircle2,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  ClipboardCheck,
  Compass,
  Drone,
  Factory,
  FlaskConical,
  GraduationCap,
  Layers3,
  Leaf,
  LoaderCircle,
  MapPin,
  MessageCircle,
  Minus,
  Plus,
  Search,
  Sprout,
  UsersRound,
  Waves,
  X,
} from 'lucide-react';
import { useSiteSettings } from '@/components/providers/site-settings-provider';
import { useOptionalEnquiryModal } from '@/components/university/university-enquiry-modal';
import { submitEnquiry } from '@/lib/actions';
import { blocksToText } from '@/lib/cms/blocks';
import type { FormState } from '@/lib/form-state';
import { resolveLink } from '@/lib/links';
import type { Offering, RsHomeData } from '@/components/rs/home-types';
import type {
  AgricultureProgramme,
  AgricoHeroSlide,
  DynamicRsHomeData,
  DynamicSiteSettings,
  HomeGuideItem,
  ProgrammeTopicItem,
  StudyLevel,
} from './home-data';
import {
  HomeCommunitySplit,
  HomeCompareTray,
  HomeExamsHub,
  HomeScholarshipsSpotlight,
} from './home-platform-sections';
import { GuideArt } from './guide-art';
import { AcademicArt } from './academic-art';

type DialogContent =
  | { type: 'programme'; id: string }
  | { type: 'guide'; id: string }
  | { type: 'comparison' }
  | { type: 'universities' }
  | { type: 'enquiry'; programmeId?: string; sourceTitle?: string };

const normalise = (value: string) => value.toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim();

const ICON_MAP: Record<string, typeof BookOpen> = {
  BookOpen,
  Building2,
  UsersRound,
  Compass,
  Sprout,
  FlaskConical,
  Drone,
  Factory,
  ClipboardCheck,
  Layers3,
  Leaf,
  Waves,
  GraduationCap,
};

const LEVEL_SORT_ORDER = ['Undergraduate', 'Postgraduate', 'Diploma', 'Doctoral'];

interface OfficialUniversityItem {
  id: string;
  mark: string;
  name: string;
  state: string;
  location: string;
  source: string;
  href: string;
  external: boolean;
  match: string[];
  logo?: string | null;
  cardLogo?: string | null;
  image?: string | null;
  degrees?: string[];
  ownership?: string;
  approvals?: string[];
  rankings?: string[];
  establishedYear?: string;
  rating?: number | null;
  programmeCount?: number;
}

function scrollToSection(id: string) {
  document
    .getElementById(id)
    ?.scrollIntoView({
      behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth',
    });
}

function getUniversityInitials(name: string): string {
  const words = name
    .replace(/[^a-zA-Z0-9\s]/g, '')
    .split(/\s+/)
    .filter(
      w =>
        w.length > 0 &&
        !/^(of|and|the|in|for|deemed|to|be|college|university|institute|sciences|technology|research)$/i.test(w)
    );
  if (words.length >= 2) {
    return words
      .slice(0, 4)
      .map(w => w[0].toUpperCase())
      .join('');
  }
  return name.replace(/[^a-zA-Z0-9]/g, '').slice(0, 4).toUpperCase() || 'UNI';
}

function normalizeStudyLevel(raw?: string | null): StudyLevel {
  const value = (raw || '').trim();
  const lower = value.toLowerCase();
  if (lower.includes('undergraduate')) return 'Undergraduate';
  if (lower.includes('postgraduate')) return 'Postgraduate';
  if (lower.includes('diploma')) return 'Diploma';
  if (lower.includes('doctoral') || lower.includes('phd') || lower.includes('ph.d')) return 'Doctoral';
  return value;
}

function formatProgramFee(fee: number | null | undefined): string | null {
  if (fee == null || !Number.isFinite(fee) || fee <= 0) return null;
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    maximumFractionDigits: 0,
  }).format(fee);
}

function formatPostDate(iso?: string | null): string | null {
  if (!iso) return null;
  const parsed = new Date(iso);
  if (Number.isNaN(parsed.getTime())) {
    const trimmed = iso.trim();
    return trimmed || null;
  }
  return parsed.toLocaleDateString('en-IN', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  });
}

function ownershipBucket(raw?: string | null): string | null {
  const value = (raw || '').trim();
  if (!value) return null;
  if (/central/i.test(value)) return 'Central';
  if (/deemed/i.test(value)) return 'Deemed';
  if (/state|public|government/i.test(value)) return 'State Public';
  if (/private/i.test(value)) return 'Private';
  return value;
}

function normalizeProgram(raw: AgricultureProgramme, index: number): AgricultureProgramme {
  const slug = raw.slug || raw.id || `program-${index}`;
  const name = raw.fullName || raw.full_name || raw.name;
  const shortName = raw.shortName || raw.short_name || raw.name || name;
  const navName = raw.navName || raw.nav_name || shortName;
  const rawLevel =
    (typeof raw.level === 'string' ? raw.level : null) ||
    raw.course?.level?.name ||
    '';
  const level = normalizeStudyLevel(rawLevel);
  const duration =
    raw.durationText ||
    raw.duration_text ||
    (typeof raw.duration === 'string' && raw.duration.trim()
      ? raw.duration
      : raw.programme_content?.duration || '');
  const mode = raw.mode || raw.course_mode?.name || raw.programme_content?.mode || null;
  const feeLabel = raw.feeLabel || formatProgramFee(raw.fee) || raw.averagePackage || raw.average_package || null;
  const regulator =
    raw.regulator ||
    raw.exams?.map(e => e.name).filter(Boolean)[0] ||
    raw.stream?.name ||
    null;
  const description =
    raw.description ||
    blocksToText(raw.short_description) ||
    raw.programme_content?.hero?.summary ||
    '';
  const focus = raw.focus || raw.programme_content?.discipline || raw.stream?.name || '';
  const subjects = raw.subjects || raw.subjectsSummary || raw.subjects_summary || '';
  const practical = raw.practical || raw.practicalTraining || raw.practical_training || '';
  const careers = raw.careers || raw.careerOutcomes || raw.career_outcomes || '';
  const source = raw.source || raw.officialSourceUrl || raw.official_source_url || '';
  const topics: ProgrammeTopicItem[] = Array.isArray(raw.topics)
    ? raw.topics
        .filter(t => t && t.title)
        .map((t, tIdx) => ({
          title: t.title,
          description: t.description || '',
          art: typeof t.art === 'number' ? t.art : [6, 1, 3, 4, 2, 0, 7, 8][tIdx % 8],
        }))
    : [];

  return {
    ...raw,
    id: raw.id || slug,
    slug,
    name,
    shortName,
    navName,
    level,
    duration,
    mode,
    feeLabel,
    regulator,
    description,
    focus,
    subjects,
    practical,
    careers,
    topics,
    source,
  };
}

function normalizeProgramsFromCatalogue(catalogue: Offering[]): AgricultureProgramme[] {
  const seen = new Set<string>();
  const list: AgricultureProgramme[] = [];
  for (const item of catalogue) {
    if (!item.programSlug || seen.has(item.programSlug)) continue;
    seen.add(item.programSlug);
    list.push({
      id: item.programSlug,
      slug: item.programSlug,
      name: item.program || item.degree,
      shortName: item.degree || item.program,
      navName: item.degree || item.program,
      level: normalizeStudyLevel(item.level),
      duration: item.duration || '',
      mode: item.mode || null,
      feeLabel: formatProgramFee(item.fee),
      regulator: null,
      description: item.summary || '',
      focus: item.degree || '',
      subjects: item.syllabus || item.program || '',
      practical: '',
      careers: '',
      topics: [],
      source: '',
    });
  }
  return list;
}

const courseMatches = (course: AgricultureProgramme, value: string) => {
  const text = normalise(value);
  const nameText = normalise(`${course.name} ${course.shortName} ${course.slug}`);
  return Boolean(text && nameText && (text.includes(normalise(course.shortName)) || nameText.includes(text)));
};

function Eyebrow({ children, light = false }: { children: ReactNode; light?: boolean }) {
  return <p className={'ag-eyebrow' + (light ? ' ag-eyebrow--light' : '')}>{children}</p>;
}

function TextButton({
  children,
  onClick,
  className = '',
}: {
  children: ReactNode;
  onClick: () => void;
  className?: string;
}) {
  return (
    <button type="button" className={'ag-text-link ' + className} onClick={onClick}>
      {children}
      <ArrowRight size={16} />
    </button>
  );
}

export function AgricoHome({ data, initialQuery = '' }: { data: RsHomeData | null; initialQuery?: string }) {
  const dynData = data as DynamicRsHomeData | null;
  const home = dynData?.home ?? null;
  const rawPrograms = dynData?.programs;
  const rawCatalogue = dynData?.catalogue;
  const rawUniversities = dynData?.universities;
  const rawAllUniversities = dynData?.allUniversities;
  const rawUniversityOptions = dynData?.universityOptions;
  const rawStateDirectories = dynData?.stateDirectories;
  const rawExams = dynData?.exams;
  const rawScholarships = dynData?.scholarships;
  const stateDirectories = useMemo(() => rawStateDirectories ?? [], [rawStateDirectories]);
  const exams = useMemo(() => rawExams ?? [], [rawExams]);
  const totalExamCount = dynData?.totalExamCount ?? exams.length;
  const scholarships = useMemo(() => rawScholarships ?? [], [rawScholarships]);
  const totalScholarshipCount = dynData?.totalScholarshipCount ?? scholarships.length;
  const questions = dynData?.questions ?? [];
  const totalQuestionCount = dynData?.totalQuestionCount ?? questions.length;
  const testimonials = dynData?.testimonials ?? [];
  const rawSlides = dynData?.slides;
  const rawNews = dynData?.news;
  const rawArticles = dynData?.articles;
  const rawBlogs = dynData?.blogs;
  const rawFaqs = dynData?.faqs;
  const rawServiceLinks = home?.serviceLinks;
  const rawGuides = home?.guidesSection?.items;
  const rawAdmissionResources = home?.admissionResources;
  const rawComparisonRows = home?.comparisonSection?.rows;
  const comparisonDefaultSlugs = home?.comparisonSection?.defaultSlugs;
  const pathwaySlugs = home?.pathwaySection?.programmeSlugs;

  const globalEnquiryModal = useOptionalEnquiryModal();
  const siteSettings = useSiteSettings() as DynamicSiteSettings;
  const brandName = siteSettings.brandName?.trim() || '';
  const rawWa = siteSettings.whatsappNumber || siteSettings.contactPhone || '';
  const waDigits = rawWa.replace(/\D/g, '');
  const fullWa = waDigits.length === 10 ? '91' + waDigits : waDigits;

  const programs = useMemo<AgricultureProgramme[]>(() => {
    if (rawPrograms && rawPrograms.length > 0) {
      return rawPrograms.map((p, idx) => normalizeProgram(p, idx));
    }
    if (rawCatalogue && rawCatalogue.length > 0) {
      return normalizeProgramsFromCatalogue(rawCatalogue);
    }
    return [];
  }, [rawPrograms, rawCatalogue]);

  const levels = useMemo<StudyLevel[]>(() => {
    const seen = new Set<StudyLevel>();
    for (const prog of programs) {
      if (prog.level) seen.add(prog.level);
    }
    return [...seen].sort((a, b) => {
      const ia = LEVEL_SORT_ORDER.indexOf(a);
      const ib = LEVEL_SORT_ORDER.indexOf(b);
      if (ia !== -1 && ib !== -1) return ia - ib;
      if (ia !== -1) return -1;
      if (ib !== -1) return 1;
      return a.localeCompare(b);
    });
  }, [programs]);

  const findProgram = useCallback(
    (identifier?: string | null) => {
      if (!identifier) return undefined;
      return programs.find(p => p.slug === identifier || p.id === identifier);
    },
    [programs]
  );

  const initialCourse =
    programs.find(
      course =>
        initialQuery &&
        normalise(`${course.name} ${course.shortName} ${course.navName}`).includes(normalise(initialQuery))
    ) ??
    programs[0];

  const [level, setLevel] = useState<StudyLevel>(initialCourse?.level || '');
  const [activeId, setActiveId] = useState<string>(initialCourse?.id || '');
  const [query, setQuery] = useState(initialQuery);
  const [submittedQuery, setSubmittedQuery] = useState(initialQuery);
  const [heroSearchOpen, setHeroSearchOpen] = useState(false);
  const [uniQuery, setUniQuery] = useState('');
  const [uniState, setUniState] = useState('All');
  const [uniOwnership, setUniOwnership] = useState('All');
  const [showAllCampuses, setShowAllCampuses] = useState(false);
  const [compareIds, setCompareIds] = useState<string[]>([]);
  const [selectedUniversities, setSelectedUniversities] = useState<string[]>([]);
  const [interest, setInterest] = useState('');
  const [announcement, setAnnouncement] = useState('');
  const [dialog, setDialog] = useState<DialogContent | null>(null);
  const [previousDialog, setPreviousDialog] = useState<DialogContent | null>(null);
  const dialogRef = useRef<HTMLDialogElement>(null);
  const heroSearchRef = useRef<HTMLFormElement>(null);

  const activeLevel = levels.includes(level) ? level : levels[0] || level;
  const visibleCourses = useMemo(() => {
    const matching = programs.filter(course => course.level === activeLevel);
    return matching.length > 0 ? matching : programs;
  }, [programs, activeLevel]);

  const active =
    visibleCourses.find(course => course.id === activeId || course.slug === activeId) ??
    findProgram(activeId) ??
    visibleCourses[0] ??
    programs[0];

  const catalogue = dynData?.catalogue ?? [];

  const selectedCourses = useMemo(() => {
    if (compareIds.length === 2) {
      const matched = programs.filter(course => compareIds.includes(course.id) || compareIds.includes(course.slug));
      if (matched.length === 2) return matched;
    }
    const defaultSlugs = comparisonDefaultSlugs ?? [];
    if (defaultSlugs.length >= 2) {
      const defaults = defaultSlugs
        .map(slug => findProgram(slug))
        .filter((p): p is AgricultureProgramme => Boolean(p));
      if (defaults.length >= 2) return defaults.slice(0, 2);
    }
    return programs.slice(0, 2);
  }, [compareIds, programs, comparisonDefaultSlugs, findProgram]);

  const officialUniversities = useMemo<OfficialUniversityItem[]>(() => {
    const list = rawUniversities ?? [];
    return list.map(u => {
      const parts = u.location ? u.location.split(',').map(s => s.trim()) : [];
      const state = (u.state || '').trim() || (parts.length > 1 ? parts[parts.length - 1] : parts[0] || '');
      const mark = (u.shortMark || u.short_mark)?.trim() || getUniversityInitials(u.name);
      return {
        id: u.slug,
        mark,
        name: u.name,
        state,
        location: u.location || state,
        source: '/university/' + u.slug,
        href: '/university/' + u.slug,
        external: false,
        match: [normalise(u.name), normalise(mark), normalise(state)].filter(Boolean),
        logo: u.cardLogo || u.logo,
        cardLogo: u.cardLogo || u.logo,
        image: u.image,
        degrees: u.degrees,
        ownership: u.ownership,
        approvals: u.approvals,
        rankings: u.rankings,
        establishedYear: u.establishedYear,
        rating: u.rating,
        programmeCount: u.programmeCount,
      };
    });
  }, [rawUniversities]);

  const allDirectoryUniversities = useMemo<OfficialUniversityItem[]>(() => {
    const list = rawAllUniversities && rawAllUniversities.length > 0 ? rawAllUniversities : null;
    if (!list) return officialUniversities;
    return list.map(u => {
      const parts = u.location ? u.location.split(',').map(s => s.trim()) : [];
      const state = (u.state || '').trim() || (parts.length > 1 ? parts[parts.length - 1] : parts[0] || '');
      const mark = (u.shortMark || u.short_mark)?.trim() || getUniversityInitials(u.name);
      return {
        id: u.slug,
        mark,
        name: u.name,
        state,
        location: u.location || state,
        source: '/university/' + u.slug,
        href: '/university/' + u.slug,
        external: false,
        match: [normalise(u.name), normalise(mark), normalise(state)].filter(Boolean),
        logo: u.cardLogo || u.logo,
        cardLogo: u.cardLogo || u.logo,
        image: u.image,
        degrees: u.degrees,
        ownership: u.ownership,
        approvals: u.approvals,
        rankings: u.rankings,
        establishedYear: u.establishedYear,
        rating: u.rating,
        programmeCount: u.programmeCount,
      };
    });
  }, [rawAllUniversities, officialUniversities]);

  const allUniversityOptions = useMemo<OfficialUniversityItem[]>(() => {
    if (allDirectoryUniversities.length > 0) {
      const fullMap = new Map(allDirectoryUniversities.map(u => [u.id, u]));
      const opts = rawUniversityOptions ?? [];
      if (opts.length === 0) return allDirectoryUniversities;
      const merged = [...allDirectoryUniversities];
      for (const u of opts) {
        if (!fullMap.has(u.slug)) {
          const mark = getUniversityInitials(u.name);
          merged.push({
            id: u.slug,
            mark,
            name: u.name,
            state: '',
            location: '',
            source: '/university/' + u.slug,
            href: '/university/' + u.slug,
            external: false,
            match: [normalise(u.name), normalise(mark)],
          });
        }
      }
      return merged;
    }
    return officialUniversities;
  }, [rawUniversityOptions, allDirectoryUniversities, officialUniversities]);

  const totalUniversityCount =
    dynData?.totalUniversityCount ??
    (rawUniversityOptions?.length || allDirectoryUniversities.length);

  const availableStates = useMemo(() => {
    const set = new Set<string>();
    for (const u of allDirectoryUniversities) {
      if (u.state?.trim()) set.add(u.state.trim());
    }
    return [...set].sort((a, b) => a.localeCompare(b));
  }, [allDirectoryUniversities]);

  const availableOwnerships = useMemo(() => {
    const order = ['State Public', 'Central', 'Private', 'Deemed'];
    const present = new Set<string>();
    for (const u of allDirectoryUniversities) {
      const bucket = ownershipBucket(u.ownership);
      if (bucket) present.add(bucket);
    }
    return ['All', ...order.filter(item => present.has(item))];
  }, [allDirectoryUniversities]);

  const filteredUniversities = useMemo(() => {
    const q = normalise(uniQuery);
    return allDirectoryUniversities.filter(u => {
      if (uniState !== 'All' && u.state.trim().toLowerCase() !== uniState.toLowerCase()) {
        return false;
      }
      if (uniOwnership !== 'All' && ownershipBucket(u.ownership) !== uniOwnership) {
        return false;
      }
      if (q) {
        const haystack = normalise(
          [
            u.name,
            u.mark,
            u.location,
            u.state,
            u.ownership || '',
            ...(u.approvals ?? []),
            ...(u.degrees ?? []),
          ].join(' ')
        );
        if (!haystack.includes(q)) return false;
      }
      return true;
    });
  }, [allDirectoryUniversities, uniQuery, uniState, uniOwnership]);

  const visibleUniversities = useMemo(
    () => (showAllCampuses ? filteredUniversities : filteredUniversities.slice(0, 6)),
    [filteredUniversities, showAllCampuses]
  );

  const compareTrayUniversities = useMemo(() => {
    const byId = new Map(allDirectoryUniversities.map(u => [u.id, u]));
    return selectedUniversities
      .map(id => byId.get(id))
      .filter((u): u is OfficialUniversityItem => Boolean(u))
      .map(u => ({ id: u.id, name: u.name, mark: u.mark }));
  }, [allDirectoryUniversities, selectedUniversities]);

  const [leftCourse, rightCourse] = selectedCourses;

  const heroSlides = useMemo<AgricoHeroSlide[]>(() => {
    return (rawSlides ?? [])
      .filter(s => Boolean(s.image))
      .map((s, index) => ({
        id: s.id || `cms-slide-${index}`,
        image: s.image,
        alt: s.alt || s.heading || '',
        href: s.href || null,
        eyebrow: s.eyebrow ?? null,
        heading: s.heading ?? null,
        description: s.description ?? null,
        tag: s.tag || s.ctaLabel || s.eyebrow || null,
        ctaLabel: s.ctaLabel ?? null,
        external: s.external,
        newTab: s.newTab,
      }));
  }, [rawSlides]);

  const [activeSlide, setActiveSlide] = useState(0);
  const [isPaused, setIsPaused] = useState(false);
  const touchStartX = useRef<number | null>(null);

  useEffect(() => {
    if (isPaused || heroSlides.length <= 1) return;
    const timer = setInterval(() => {
      setActiveSlide(current => (current + 1) % heroSlides.length);
    }, 4500);
    return () => clearInterval(timer);
  }, [isPaused, heroSlides.length]);

  const nextSlide = useCallback(() => {
    if (heroSlides.length <= 1) return;
    setActiveSlide(current => (current + 1) % heroSlides.length);
  }, [heroSlides.length]);

  const prevSlide = useCallback(() => {
    if (heroSlides.length <= 1) return;
    setActiveSlide(current => (current - 1 + heroSlides.length) % heroSlides.length);
  }, [heroSlides.length]);

  const safeSlideIndex = heroSlides.length > 0 ? activeSlide % heroSlides.length : 0;
  const currentSlide = heroSlides[safeSlideIndex] ?? null;

  const handleTouchStart = (e: React.TouchEvent) => {
    touchStartX.current = e.touches[0].clientX;
  };
  const handleTouchEnd = (e: React.TouchEvent) => {
    if (touchStartX.current === null) return;
    const diff = touchStartX.current - e.changedTouches[0].clientX;
    if (Math.abs(diff) > 40) {
      if (diff > 0) nextSlide();
      else prevSlide();
    }
    touchStartX.current = null;
  };

  useEffect(() => {
    const node = dialogRef.current;
    if (!node) return;

    if (dialog) {
      if (!node.open) node.showModal();
      node.scrollTop = 0;
      const content = node.querySelector<HTMLElement>('.ag-dialog__content');
      if (content) content.scrollTop = 0;
      requestAnimationFrame(() => {
        node.scrollTop = 0;
        if (content) content.scrollTop = 0;
      });
    } else if (node.open) {
      node.close();
    }

    if (!dialog) return;
    const previous = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = previous;
    };
  }, [dialog]);

  const guidanceSection = home?.guidanceSection ?? null;

  const requestGuidance = useCallback(
    (id?: string, sourceTitle?: string, uniSlug?: string) => {
      const matchedCourse = id ? findProgram(id) : undefined;
      const deskName =
        siteSettings.counsellingDeskName?.trim() ||
        (brandName ? `${brandName} Admission Desk` : 'Admission Desk');
      if (globalEnquiryModal) {
        setDialog(null);
        globalEnquiryModal.openModal({
          universitySlug: uniSlug || '',
          universityName: sourceTitle && !matchedCourse ? sourceTitle : deskName,
          programSlug: matchedCourse?.slug || id,
          programName: matchedCourse?.name || sourceTitle || siteSettings.defaultEnquiryProgramLabel || '',
          source: 'application-form',
          title: sourceTitle
            ? `Apply / Enquire — ${sourceTitle}`
            : siteSettings.counsellingModalTitle || 'Get Admission Guidance',
          subtitle: siteSettings.counsellingModalSubtitle || guidanceSection?.description || undefined,
        });
        if (matchedCourse?.slug || id) setInterest(matchedCourse?.slug || id || '');
        return;
      }
      setDialog(current => {
        if (current && current.type !== 'enquiry') {
          setPreviousDialog(current);
        }
        return {
          type: 'enquiry',
          programmeId: matchedCourse?.slug || id,
          sourceTitle: sourceTitle || matchedCourse?.name,
        };
      });
      if (matchedCourse?.slug || id) setInterest(matchedCourse?.slug || id || '');
    },
    [
      brandName,
      findProgram,
      globalEnquiryModal,
      guidanceSection?.description,
      siteSettings.counsellingDeskName,
      siteSettings.counsellingModalSubtitle,
      siteSettings.counsellingModalTitle,
      siteSettings.defaultEnquiryProgramLabel,
    ]
  );

  useEffect(() => {
    const handleOpenEnquiry = (event: Event) => {
      const customEvent = event as CustomEvent<{ programmeId?: string; sourceTitle?: string }>;
      requestGuidance(customEvent.detail?.programmeId, customEvent.detail?.sourceTitle);
    };
    window.addEventListener('agrishodh:open-enquiry', handleOpenEnquiry);
    return () => window.removeEventListener('agrishodh:open-enquiry', handleOpenEnquiry);
  }, [requestGuidance]);

  const chooseCourse = (id: string, scroll = false) => {
    const course = findProgram(id);
    if (!course) return;
    setActiveId(course.id);
    setLevel(course.level);
    if (scroll) scrollToSection('programmes');
  };

  const chooseLevel = (next: StudyLevel) => {
    setLevel(next);
    const course = programs.find(item => item.level === next);
    if (course) setActiveId(course.id);
  };

  const findProgrammes = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setHeroSearchOpen(false);
    setSubmittedQuery(query.trim());
    if (!query.trim()) {
      if (active) chooseCourse(active.id, true);
      else scrollToSection('programmes');
      return;
    }
    const text = normalise(query);
    const course = programs.find(item =>
      normalise(`${item.name} ${item.shortName} ${item.navName} ${item.subjects} ${item.focus}`).includes(text)
    );
    if (course) {
      chooseCourse(course.id, true);
      return;
    }
    const university = allUniversityOptions.find(item =>
      normalise(`${item.name} ${item.mark} ${item.state}`).includes(text)
    );
    if (university) {
      scrollToSection('universities');
      return;
    }
    const examMatch = exams.find(item =>
      normalise(`${item.name} ${item.full_name || ''} ${item.conducting_body || ''}`).includes(text)
    );
    if (examMatch) {
      scrollToSection('exams');
      return;
    }
    const scholarshipMatch = scholarships.find(item =>
      normalise(`${item.name} ${item.provider || ''} ${item.state || ''}`).includes(text)
    );
    scrollToSection(scholarshipMatch ? 'scholarships' : 'programmes');
  };

  useEffect(() => {
    if (!heroSearchOpen) return;
    const handlePointerDown = (event: PointerEvent) => {
      if (heroSearchRef.current && !heroSearchRef.current.contains(event.target as Node)) {
        setHeroSearchOpen(false);
      }
    };
    document.addEventListener('pointerdown', handlePointerDown);
    return () => document.removeEventListener('pointerdown', handlePointerDown);
  }, [heroSearchOpen]);

  const toggleComparison = (id: string) => {
    if (compareIds.includes(id)) {
      setCompareIds(compareIds.filter(value => value !== id));
      setAnnouncement('Programme removed from your comparison.');
    } else if (compareIds.length < 2) {
      setCompareIds([...compareIds, id]);
      setAnnouncement('Programme added to your comparison.');
    } else {
      setAnnouncement('You can compare two programmes. Remove one before adding another.');
    }
  };

  const openComparison = () => {
    if (compareIds.length === 1) {
      setAnnouncement('Select one more programme to compare your choices.');
      scrollToSection('programmes');
    } else {
      setDialog({ type: 'comparison' });
    }
  };

  const toggleUniversity = (id: string) =>
    setSelectedUniversities(current => {
      if (current.includes(id)) return current.filter(value => value !== id);
      if (current.length >= 3) {
        setAnnouncement('You can compare up to 3 universities at once. Remove one to add another.');
        return current;
      }
      return [...current, id];
    });

  const liveSearchMatches = useMemo(() => {
    const trimmed = query.trim();
    if (trimmed.length < 2) return null;
    const text = normalise(trimmed);
    if (!text) return null;
    const matchedCourses = programs.filter(course =>
      normalise(`${course.name} ${course.shortName} ${course.navName} ${course.subjects} ${course.focus}`).includes(text)
    );
    const matchedUniversities = allUniversityOptions.filter(university =>
      normalise(`${university.name} ${university.mark} ${university.state} ${university.location}`).includes(text)
    );
    const matchedExams = exams.filter(exam =>
      normalise(`${exam.name} ${exam.full_name || ''} ${exam.conducting_body || ''}`).includes(text)
    );
    const matchedScholarships = scholarships.filter(item =>
      normalise(`${item.name} ${item.provider || ''} ${item.state || ''} ${item.summary || ''}`).includes(text)
    );
    return {
      courses: matchedCourses,
      universities: matchedUniversities,
      exams: matchedExams,
      scholarships: matchedScholarships,
      total:
        matchedCourses.length +
        matchedUniversities.length +
        matchedExams.length +
        matchedScholarships.length,
    };
  }, [query, programs, allUniversityOptions, exams, scholarships]);

  const searchMatches = useMemo(() => {
    if (!submittedQuery) return null;
    const text = normalise(submittedQuery);
    return {
      courses: programs.filter(course =>
        normalise(`${course.name} ${course.shortName} ${course.navName} ${course.subjects} ${course.focus}`).includes(text)
      ),
      universities: allUniversityOptions.filter(university =>
        normalise(`${university.name} ${university.mark} ${university.state}`).includes(text)
      ),
      exams: exams.filter(exam =>
        normalise(`${exam.name} ${exam.full_name || ''} ${exam.conducting_body || ''}`).includes(text)
      ),
      scholarships: scholarships.filter(item =>
        normalise(`${item.name} ${item.provider || ''} ${item.state || ''}`).includes(text)
      ),
    };
  }, [submittedQuery, programs, allUniversityOptions, exams, scholarships]);

  const displayUpdates = useMemo(() => {
    const cmsPosts = [...(rawNews ?? []), ...(rawArticles ?? []), ...(rawBlogs ?? [])];
    return cmsPosts.slice(0, 9).map(item => ({
      title: item.title,
      category: item.category || '',
      date: formatPostDate(item.date),
      text: item.summary || '',
      image: item.image || null,
      alt: item.imageAlt || item.title,
      href: item.href,
    }));
  }, [rawNews, rawArticles, rawBlogs]);

  const updatesRef = useRef<HTMLDivElement>(null);
  const [updatesPage, setUpdatesPage] = useState(0);
  const [updatesPageCount, setUpdatesPageCount] = useState(1);

  const measureUpdates = useCallback(() => {
    const track = updatesRef.current;
    if (!track || track.clientWidth === 0) return;
    const pages = Math.max(1, Math.ceil((track.scrollWidth - 4) / track.clientWidth));
    setUpdatesPageCount(pages);
    setUpdatesPage(Math.min(pages - 1, Math.round(track.scrollLeft / track.clientWidth)));
  }, []);

  useEffect(() => {
    measureUpdates();
    window.addEventListener('resize', measureUpdates);
    return () => window.removeEventListener('resize', measureUpdates);
  }, [measureUpdates, displayUpdates.length]);

  const syncUpdatesPage = () => {
    const track = updatesRef.current;
    if (!track || track.clientWidth === 0) return;
    const atEnd = track.scrollLeft + track.clientWidth >= track.scrollWidth - 4;
    setUpdatesPage(atEnd ? updatesPageCount - 1 : Math.round(track.scrollLeft / track.clientWidth));
  };

  const goToUpdatesPage = (page: number) => {
    const track = updatesRef.current;
    if (track) track.scrollTo({ left: page * track.clientWidth, behavior: 'smooth' });
  };

  const scrollUpdates = (direction: 1 | -1) =>
    goToUpdatesPage(Math.max(0, Math.min(updatesPageCount - 1, updatesPage + direction)));

  const serviceItems = useMemo(() => {
    return (rawServiceLinks ?? []).map(s => ({
      icon: (s.iconName && ICON_MAP[s.iconName]) || BookOpen,
      title: s.title,
      text: s.description,
      href: s.href,
    }));
  }, [rawServiceLinks]);

  const guidesList = useMemo<HomeGuideItem[]>(() => rawGuides ?? [], [rawGuides]);
  const admissionResources = useMemo(() => rawAdmissionResources ?? [], [rawAdmissionResources]);
  const faqList = useMemo(() => rawFaqs ?? [], [rawFaqs]);

  const dialogCourse = dialog?.type === 'programme' ? findProgram(dialog.id) : null;
  const dialogGuide = dialog?.type === 'guide' ? guidesList.find(guide => guide.id === dialog.id) : null;

  const comparisonRows = useMemo(() => {
    return (rawComparisonRows ?? []).map(r => {
      const mappedKey: 'focus' | 'subjects' | 'practical' | 'careers' =
        r.key === 'subjects_summary' || r.key === 'subjects'
          ? 'subjects'
          : r.key === 'practical_training' || r.key === 'practical'
            ? 'practical'
            : r.key === 'career_outcomes' || r.key === 'careers'
              ? 'careers'
              : 'focus';
      return {
        label: r.label,
        key: mappedKey,
        icon: (r.icon && ICON_MAP[r.icon]) || Compass,
      };
    });
  }, [rawComparisonRows]);

  const pathwayCourses = useMemo(() => {
    const slugs = pathwaySlugs ?? [];
    if (slugs.length > 0) {
      const matched = slugs.map(slug => findProgram(slug)).filter((p): p is AgricultureProgramme => Boolean(p));
      if (matched.length > 0) return matched;
    }
    return programs.slice(0, 3);
  }, [pathwaySlugs, findProgram, programs]);

  const heroHeadingLines = (home?.heroHeading || '').split('\n').filter(Boolean);
  const popularSearches = home?.popularSearches ?? [];
  const campusCheckCard = home?.campusCheckCard ?? null;
  const learningSection = home?.learningSection ?? null;
  const rawLearningPhotoUrl =
    home?.learningPhoto?.src || learningSection?.photoUrl || learningSection?.photo_url || '';
  const learningPhotoUrl = rawLearningPhotoUrl.replace(/^\/images\/agrico\//, '/images/agrishodh/');
  const learningPhotoAlt =
    home?.learningPhoto?.alt ||
    learningSection?.photoAlt ||
    learningSection?.photo_alt ||
    learningSection?.heading ||
    '';
  const learningCtaLabel = learningSection?.ctaLabel || learningSection?.cta_label || '';
  const learningPrimarySlug = learningSection?.items?.[0]?.programmeSlug;
  const learningPrimaryCourse = findProgram(learningPrimarySlug) ?? active ?? programs[0];

  const admissionsSection = home?.admissionsSection ?? null;
  const checklistHeading = admissionsSection?.checklistHeading || admissionsSection?.checklist_heading || '';
  const checklistDescription =
    admissionsSection?.checklistDescription || admissionsSection?.checklist_description || '';
  const checklistItems = admissionsSection?.checklistItems || admissionsSection?.checklist_items || [];
  const admissionsCtaLabel = admissionsSection?.ctaLabel || admissionsSection?.cta_label || '';
  const defaultGuideId =
    guidesList.find(g => g.id === 'counselling')?.id || guidesList[0]?.id || '';

  const guidanceBadgeLabel = guidanceSection?.badgeLabel || guidanceSection?.badge_label || '';
  const guidancePrivacyLabel = guidanceSection?.privacyLabel || guidanceSection?.privacy_label || '';
  const detailDefaults = home?.detailDefaults ?? null;
  const universityChecklist =
    detailDefaults?.universityChecklistItems ??
    detailDefaults?.admissionSteps?.map(step => step.title) ??
    [];

  const sectionVisibility = home?.sectionVisibility ?? {};

  return (
    <div className="ag-home">
      {/* 01 — Dynamic Hero Section with Interactive Photo Slider */}
      <section
        className="ag-hero"
        aria-labelledby="ag-hero-title"
        onMouseEnter={() => setIsPaused(true)}
        onMouseLeave={() => setIsPaused(false)}
        onTouchStart={handleTouchStart}
        onTouchEnd={handleTouchEnd}
        aria-roledescription="carousel"
        aria-label={brandName ? `${brandName} homepage hero slider` : 'Homepage hero slider'}
      >
        <div className="ag-container ag-hero__inner">
          <div className="ag-hero__copy">
            {home?.heroEyebrow && <Eyebrow>{home.heroEyebrow}</Eyebrow>}
            {heroHeadingLines.length > 0 && (
              <h1 id="ag-hero-title">
                {heroHeadingLines.map((line, i) => (
                  <Fragment key={line + i}>
                    {i > 0 && <br />}
                    {line}
                  </Fragment>
                ))}
              </h1>
            )}
            {home?.heroDescription && <p className="ag-hero__description">{home.heroDescription}</p>}

            <form
              ref={heroSearchRef}
              onSubmit={findProgrammes}
              className="ag-finder"
              role="search"
              onKeyDown={event => {
                if (event.key === 'Escape') setHeroSearchOpen(false);
              }}
            >
              <div className="ag-finder__control">
                <Search size={20} aria-hidden="true" className="ag-finder__icon" />
                <input
                  aria-label="Search programmes, universities, exams or scholarships"
                  placeholder={home?.heroSearchPlaceholder || 'Search programmes, universities…'}
                  value={query}
                  onFocus={() => setHeroSearchOpen(true)}
                  onChange={event => {
                    setQuery(event.target.value);
                    setHeroSearchOpen(true);
                  }}
                  maxLength={120}
                />
                <button className="ag-button" type="submit">
                  {home?.heroCtaLabel || 'Find programmes'} <ArrowRight size={16} />
                </button>
              </div>

              {heroSearchOpen && liveSearchMatches && (
                <div className="ag-finder-dropdown" role="region" aria-label="Live search suggestions">
                  {liveSearchMatches.total === 0 ? (
                    <div className="ag-finder-dropdown__empty">
                      No exact matches for <strong>“{query.trim()}”</strong>. Press Enter to search all programmes.
                    </div>
                  ) : (
                    <>
                      {liveSearchMatches.courses.length > 0 && (
                        <div className="ag-finder-group">
                          <span className="ag-finder-group__title">Programmes</span>
                          {liveSearchMatches.courses.slice(0, 4).map(course => (
                            <Link
                              key={course.id}
                              href={`/${course.slug}`}
                              className="ag-finder-item"
                              onClick={() => setHeroSearchOpen(false)}
                            >
                              <span>{course.name}</span>
                              <small>{[course.level, course.duration].filter(Boolean).join(' · ')}</small>
                            </Link>
                          ))}
                        </div>
                      )}
                      {liveSearchMatches.universities.length > 0 && (
                        <div className="ag-finder-group">
                          <span className="ag-finder-group__title">Universities &amp; Campuses</span>
                          {liveSearchMatches.universities.slice(0, 4).map(u => (
                            <Link
                              key={u.id}
                              href={u.href}
                              className="ag-finder-item"
                              onClick={() => setHeroSearchOpen(false)}
                            >
                              <span>{u.name}</span>
                              <small>{u.location || u.state || 'Campus profile'}</small>
                            </Link>
                          ))}
                        </div>
                      )}
                      {liveSearchMatches.exams.length > 0 && (
                        <div className="ag-finder-group">
                          <span className="ag-finder-group__title">Entrance Exams</span>
                          {liveSearchMatches.exams.slice(0, 3).map(exam => (
                            <Link
                              key={exam.documentId || exam.slug}
                              href={`/exams/${exam.slug}`}
                              className="ag-finder-item"
                              onClick={() => setHeroSearchOpen(false)}
                            >
                              <span>{exam.name}</span>
                              <small>{[exam.exam_level, exam.exam_mode].filter(Boolean).join(' · ') || 'Exam details'}</small>
                            </Link>
                          ))}
                        </div>
                      )}
                      {liveSearchMatches.scholarships.length > 0 && (
                        <div className="ag-finder-group">
                          <span className="ag-finder-group__title">Scholarships</span>
                          {liveSearchMatches.scholarships.slice(0, 3).map(item => (
                            <Link
                              key={item.documentId || item.slug}
                              href={`/scholarship/${item.slug}`}
                              className="ag-finder-item"
                              onClick={() => setHeroSearchOpen(false)}
                            >
                              <span>{item.name}</span>
                              <small>{item.benefit_amount || item.state || 'Scholarship'}</small>
                            </Link>
                          ))}
                        </div>
                      )}
                    </>
                  )}
                </div>
              )}
            </form>

            {popularSearches.length > 0 && (
              <div className="ag-hero__quick-links ag-popular-searches">
                <span className="ag-hero__quick-label">Popular:</span>
                {popularSearches.map(chip =>
                  chip.action === 'counselling' ? (
                    <button
                      key={chip.label}
                      type="button"
                      className="ag-hero__counsel-tag"
                      onClick={() => requestGuidance(undefined, chip.label)}
                    >
                      <Sprout size={13} /> {chip.label}
                    </button>
                  ) : (
                    <button
                      key={chip.label}
                      type="button"
                      onClick={() => {
                        if (chip.programmeSlug && findProgram(chip.programmeSlug)) {
                          chooseCourse(chip.programmeSlug, true);
                        } else {
                          scrollToSection('programmes');
                        }
                      }}
                    >
                      {chip.label}
                    </button>
                  )
                )}
              </div>
            )}

            {(() => {
              const proofItems = [
                programs.length > 0 ? { count: programs.length, label: 'Verified Programmes' } : null,
                totalUniversityCount > 0 ? { count: totalUniversityCount, label: 'Agriculture Campuses' } : null,
                totalExamCount > 0 ? { count: totalExamCount, label: 'Entrance Exams' } : null,
                totalScholarshipCount > 0 ? { count: totalScholarshipCount, label: 'Scholarships' } : null,
              ].filter((item): item is { count: number; label: string } => Boolean(item));
              if (proofItems.length === 0) return null;
              return (
                <div className="ag-hero__proof" aria-label="Platform directory counts">
                  {proofItems.map(item => (
                    <div className="ag-hero__proof-pill" key={item.label}>
                      <strong className="ag-hero__proof-num">{item.count}</strong>
                      <span className="ag-hero__proof-label">{item.label}</span>
                    </div>
                  ))}
                </div>
              );
            })()}
          </div>

          {heroSlides.length > 0 && currentSlide && (
            <div className="ag-hero__visual">
              <div className="ag-hero__slider-card">
                {heroSlides.length > 1 && (
                  <div className="ag-hero__progress-bars" role="tablist" aria-label="Slide indicators">
                    {heroSlides.map((slide, i) => (
                      <button
                        key={slide.id}
                        type="button"
                        role="tab"
                        aria-selected={i === safeSlideIndex}
                        aria-label={`Slide ${i + 1}: ${slide.tag || slide.heading || 'Highlight'}`}
                        className={`ag-hero__progress-bar ${i === safeSlideIndex ? 'is-active' : ''}`}
                        onClick={() => setActiveSlide(i)}
                      />
                    ))}
                  </div>
                )}

                <div className="ag-hero__slider-slides">
                  {heroSlides.map((slide, i) => (
                    <div
                      key={slide.id}
                      className={`ag-hero__slide ${i === safeSlideIndex ? 'is-active' : ''}`}
                    >
                      <Image
                        src={slide.image}
                        alt={slide.alt}
                        fill
                        preload={i === 0}
                        sizes="(max-width: 900px) 100vw, 48vw"
                        className="ag-hero__slide-img"
                      />
                      <div className="ag-hero__slide-gradient" />
                    </div>
                  ))}
                </div>

                <div className="ag-hero__slider-overlay">
                  <div className="ag-hero__slide-info min-w-0 flex-1">
                    {currentSlide.tag && (
                      <span className="ag-hero__slide-tag">{currentSlide.tag}</span>
                    )}
                    {(() => {
                      const normalizedHero = normalise(home?.heroHeading || '');
                      const rawHeading = currentSlide.heading || '';
                      const isDuplicateHeading = Boolean(
                        normalizedHero && rawHeading && normalise(rawHeading) === normalizedHero
                      );
                      const slideHeadline = isDuplicateHeading
                        ? (currentSlide.eyebrow || currentSlide.tag || 'Campus Research & Labs')
                        : rawHeading.replace(/\n/g, ' ');
                      if (!slideHeadline) return null;
                      return currentSlide.href ? (
                        currentSlide.href.startsWith('#') ? (
                          <a
                            href={currentSlide.href}
                            className="ag-hero__slide-headline hover:underline"
                          >
                            {slideHeadline}
                          </a>
                        ) : (
                          <Link
                            href={currentSlide.href}
                            className="ag-hero__slide-headline hover:underline"
                          >
                            {slideHeadline}
                          </Link>
                        )
                      ) : (
                        <div className="ag-hero__slide-headline">{slideHeadline}</div>
                      );
                    })()}
                  </div>

                  {heroSlides.length > 1 && (
                    <div className="ag-hero__slider-controls">
                      <div className="ag-hero__slide-counter" aria-live="polite">
                        <span>{String(safeSlideIndex + 1).padStart(2, '0')}</span>
                        <span className="ag-hero__slide-sep">/</span>
                        <span>{String(heroSlides.length).padStart(2, '0')}</span>
                      </div>

                      <div className="ag-hero__slide-nav">
                        <button
                          type="button"
                          className="ag-hero__nav-btn"
                          onClick={prevSlide}
                          aria-label="Previous slide"
                        >
                          <ChevronLeft size={16} />
                        </button>
                        <button
                          type="button"
                          className="ag-hero__nav-btn"
                          onClick={nextSlide}
                          aria-label="Next slide"
                        >
                          <ChevronRight size={16} />
                        </button>
                      </div>
                    </div>
                  )}
                </div>
              </div>
            </div>
          )}
        </div>
      </section>

      {/* 02 — Help strip */}
      {sectionVisibility.services !== false && serviceItems.length > 0 && (
        <section
          className="ag-help-strip"
          aria-label={home?.servicesEyebrow || (brandName ? `How ${brandName} helps you` : 'Our services')}
        >
          <div className="ag-container ag-help-strip__inner">
            {home?.servicesEyebrow && (
              <Eyebrow>
                {home.servicesEyebrow.split('\n').filter(Boolean).map((line, i) => (
                  <Fragment key={line + i}>
                    {i > 0 && <br />}
                    {line}
                  </Fragment>
                ))}
              </Eyebrow>
            )}
            {serviceItems.map(item => (
              <a
                key={item.title}
                href={item.href}
                className="ag-service"
                onClick={
                  item.href === '#guidance'
                    ? e => {
                        e.preventDefault();
                        requestGuidance(undefined, item.title);
                      }
                    : undefined
                }
              >
                <span className="ag-service__icon">
                  <item.icon size={29} strokeWidth={1.65} />
                </span>
                <span>
                  <strong>{item.title}</strong>
                  <small>{item.text}</small>
                </span>
              </a>
            ))}
          </div>
        </section>
      )}

      {/* 03 — Programme explorer */}
      {sectionVisibility.programmes !== false && programs.length > 0 && active && (
        <section id="programmes" className="ag-section ag-programmes" aria-labelledby="ag-programme-title">
          <div className="ag-container">
            <div className="ag-section-heading">
              <div>
                {home?.programsHeader?.eyebrow && <Eyebrow>{home.programsHeader.eyebrow}</Eyebrow>}
                {home?.programsHeader?.heading && (
                  <h2 id="ag-programme-title">{home.programsHeader.heading}</h2>
                )}
              </div>
              {levels.length > 0 && (
                <div className="ag-level-tabs flex-wrap" aria-label="Study level">
                  {levels.map(item => (
                    <button
                      type="button"
                      key={item}
                      aria-pressed={activeLevel === item}
                      onClick={() => chooseLevel(item)}
                    >
                      {item}
                    </button>
                  ))}
                </div>
              )}
            </div>

            {searchMatches && (
              <div className="ag-search-results" role="status">
                <span>
                  {searchMatches.courses.length +
                  searchMatches.universities.length +
                  searchMatches.exams.length +
                  searchMatches.scholarships.length ? (
                    <>
                      Results for <strong>“{submittedQuery}”</strong>
                    </>
                  ) : (
                    <>
                      No exact matches for <strong>“{submittedQuery}”</strong>. Explore the programmes below or ask a counsellor.
                    </>
                  )}
                </span>
                <div>
                  {searchMatches.courses.map(course => (
                    <button key={course.id} type="button" onClick={() => chooseCourse(course.id)}>
                      {course.shortName}
                      <ArrowDown size={13} />
                    </button>
                  ))}
                  {searchMatches.universities.slice(0, 4).map(university => (
                    <Link key={university.id} href={university.href}>
                      {university.mark}
                      <ArrowRight size={13} />
                    </Link>
                  ))}
                  {searchMatches.exams.slice(0, 3).map(exam => (
                    <Link key={exam.documentId || exam.slug} href={`/exams/${exam.slug}`}>
                      {exam.name}
                      <ArrowRight size={13} />
                    </Link>
                  ))}
                  {searchMatches.scholarships.slice(0, 3).map(item => (
                    <Link key={item.documentId || item.slug} href={`/scholarship/${item.slug}`}>
                      {item.name}
                      <ArrowRight size={13} />
                    </Link>
                  ))}
                  <button
                    type="button"
                    aria-label="Clear search results"
                    onClick={() => {
                      setSubmittedQuery('');
                      setQuery('');
                    }}
                  >
                    <X size={15} />
                  </button>
                </div>
              </div>
            )}

            <div className="ag-programme-explorer">
              <div className="ag-degree-index" aria-label="Select a degree programme">
                <div className="ag-degree-index__list">
                  {visibleCourses.map(course => (
                    <button
                      type="button"
                      key={course.id}
                      className={active.id === course.id ? 'is-active' : ''}
                      aria-pressed={active.id === course.id}
                      onClick={() => chooseCourse(course.id)}
                    >
                      <span className="min-w-0 break-words">{course.navName}</span>
                      <ChevronRight size={18} />
                    </button>
                  ))}
                </div>
                <Link href="/programs" className="ag-degree-index__all">
                  <span>Browse all {programs.length} programmes</span>
                  <ArrowRight size={14} />
                </Link>
              </div>

              <article
                className="ag-course-panel flex flex-col justify-between"
                aria-label={active.name}
              >
                <div className="ag-course-panel__heading">
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <h3 className="min-w-0 break-words">
                      <Link href={`/${active.slug}`} className="hover:underline">
                        {active.name}
                      </Link>
                    </h3>
                  </div>

                  {(() => {
                    const formattedFee = formatProgramFee(active.fee);
                    const feeDisplay = formattedFee
                      ? `Indicative fee: ${formattedFee}`
                      : active.averagePackage
                        ? `Avg. package: ${active.averagePackage}`
                        : active.feeLabel
                          ? `Indicative fee: ${active.feeLabel}`
                          : null;
                    if (!active.level && !active.duration && !active.mode && !feeDisplay && !active.regulator) {
                      return null;
                    }
                    return (
                      <div className="ag-uni-meta-line my-2">
                        {active.level && (
                          <span className="ag-uni-pill ag-uni-pill--accent max-w-full whitespace-normal">
                            {active.level}
                          </span>
                        )}
                        {active.duration && (
                          <span className="ag-uni-pill max-w-full whitespace-normal">
                            {active.duration}
                          </span>
                        )}
                        {active.mode && (
                          <span className="ag-uni-pill ag-uni-pill--ownership max-w-full whitespace-normal">
                            {active.mode}
                          </span>
                        )}
                        {feeDisplay && (
                          <span className="ag-uni-pill ag-uni-pill--degrees max-w-full whitespace-normal">
                            {feeDisplay}
                          </span>
                        )}
                        {active.regulator && (
                          <span className="ag-uni-pill ag-uni-pill--accent max-w-full whitespace-normal">
                            {active.regulator}
                          </span>
                        )}
                      </div>
                    );
                  })()}

                  {active.description && <p>{active.description}</p>}
                </div>

                {active.topics.length > 0 && (
                  <div className="ag-subject-grid">
                    {active.topics.slice(0, 3).map(topic => (
                      <div className="ag-subject" key={topic.title}>
                        <AcademicArt cell={topic.art} />
                        <h4>{topic.title}</h4>
                        <p>{topic.description}</p>
                      </div>
                    ))}
                  </div>
                )}

                <div className="ag-course-panel__actions border-t border-[#e7efe9] pt-3">
                  <Link href={`/${active.slug}`} className="ag-button min-w-0">
                    View programme <ArrowRight size={15} />
                  </Link>
                  <button
                    type="button"
                    className="ag-button ag-button--sage min-w-0"
                    onClick={() => requestGuidance(active.slug, active.name)}
                  >
                    Apply / Enquire <ArrowRight size={15} />
                  </button>
                  {fullWa ? (
                    <a
                      className="ag-button ag-button--outline min-w-0"
                      href={`https://wa.me/${fullWa}?text=${encodeURIComponent(
                        `Hi${brandName ? ` ${brandName}` : ''}, I would like admission guidance & fee details for ${active.name}.`
                      )}`}
                      target="_blank"
                      rel="noopener noreferrer"
                    >
                      <MessageCircle size={15} /> WhatsApp
                    </a>
                  ) : null}
                  <label className="ag-check">
                    <input
                      type="checkbox"
                      checked={compareIds.includes(active.id)}
                      onChange={() => toggleComparison(active.id)}
                    />
                    <span>Add to compare</span>
                  </label>
                </div>
              </article>
            </div>

            <p className="ag-live-message" role="status" aria-live="polite">
              {announcement}
              {compareIds.length > 0 && (
                <>
                  {' '}
                  <button type="button" className="ag-inline-button" onClick={openComparison}>
                    Compare {compareIds.length} selected <ArrowRight size={14} />
                  </button>{' '}
                  <button
                    className="ag-inline-button"
                    type="button"
                    onClick={() => {
                      setCompareIds([]);
                      setAnnouncement('Comparison selection cleared.');
                    }}
                  >
                    Clear
                  </button>
                </>
              )}
            </p>
          </div>
        </section>
      )}

      {/* 04 — University directory */}
      {sectionVisibility.universities !== false && allDirectoryUniversities.length > 0 && (
        <section id="universities" className="ag-section ag-universities" aria-labelledby="ag-universities-title">
          <div className="ag-container ag-university-layout">
            <div>
              <div className="ag-section-heading">
                <div>
                  {home?.universitiesHeader?.eyebrow && <Eyebrow>{home.universitiesHeader.eyebrow}</Eyebrow>}
                  {home?.universitiesHeader?.heading && (
                    <h2 id="ag-universities-title">{home.universitiesHeader.heading}</h2>
                  )}
                </div>
                <Link href="/agriculture-colleges" className="ag-text-link">
                  All {totalUniversityCount} Colleges <ArrowRight size={15} />
                </Link>
              </div>

              <div className="ag-university-toolbar" role="region" aria-label="Filter universities">
                <div className="ag-university-toolbar__controls">
                  <div className="ag-directory-search">
                    <Search size={15} aria-hidden="true" />
                    <input
                      type="search"
                      aria-label="Filter campuses by name, city, approval or degree"
                      placeholder="Filter by campus, city or ICAR…"
                      value={uniQuery}
                      onChange={event => {
                        setUniQuery(event.target.value);
                        setShowAllCampuses(false);
                      }}
                    />
                    {uniQuery && (
                      <button
                        type="button"
                        className="ag-clear-btn"
                        aria-label="Clear campus search"
                        onClick={() => setUniQuery('')}
                      >
                        <X size={14} />
                      </button>
                    )}
                  </div>

                  {availableStates.length > 0 && (
                    <div className="ag-select-wrap ag-uni-state-wrap">
                      <select
                        aria-label="Filter campuses by state"
                        value={uniState}
                        onChange={event => {
                          setUniState(event.target.value);
                          setShowAllCampuses(false);
                        }}
                      >
                        <option value="All">All States ({availableStates.length})</option>
                        {availableStates.map(state => (
                          <option key={state} value={state}>
                            {state}
                          </option>
                        ))}
                      </select>
                      <ChevronDown size={14} className="ag-select-chevron" aria-hidden="true" />
                    </div>
                  )}
                </div>

                <div className="ag-university-toolbar__pills">
                  {availableOwnerships.length > 1 && (
                    <div className="ag-state-pills" role="group" aria-label="Filter by ownership">
                      {availableOwnerships.map(option => (
                        <button
                          key={option}
                          type="button"
                          className={'ag-state-pill' + (uniOwnership === option ? ' is-active' : '')}
                          aria-pressed={uniOwnership === option}
                          onClick={() => {
                            setUniOwnership(option);
                            setShowAllCampuses(false);
                          }}
                        >
                          {option}
                        </button>
                      ))}
                    </div>
                  )}
                  <span className="ag-directory-count" aria-live="polite">
                    Showing {visibleUniversities.length} of {filteredUniversities.length} campuses
                  </span>
                </div>
              </div>

              <div className="ag-university-directory">
                {visibleUniversities.length === 0 ? (
                  <div className="ag-directory-empty">
                    <p>No published campuses match the selected filters.</p>
                    <button
                      type="button"
                      className="ag-button ag-button--outline"
                      onClick={() => {
                        setUniQuery('');
                        setUniState('All');
                        setUniOwnership('All');
                        setShowAllCampuses(false);
                      }}
                    >
                      Reset directory filters
                    </button>
                  </div>
                ) : (
                  <div className="ag-uni-cards-grid">
                    {visibleUniversities.map((university, uniIndex) => {
                      const isSelectedForCompare = selectedUniversities.includes(university.id);
                      const shortOwner = (() => {
                        const bucket = ownershipBucket(university.ownership);
                        if (bucket === 'State Public') return 'Public';
                        if (bucket) return bucket;
                        return null;
                      })();
                      const bannerMeta = [
                        shortOwner,
                        university.establishedYear ? `Est. ${university.establishedYear}` : null,
                      ]
                        .filter(Boolean)
                        .join(' · ');
                      const progCount =
                        university.programmeCount && university.programmeCount > 0
                          ? university.programmeCount
                          : university.degrees?.length ?? 0;

                      return (
                        <article className="ag-home-uni-card" key={university.id}>
                          <div className="ag-home-uni-card__banner">
                            {university.image ? (
                              <Image
                                src={university.image}
                                alt={`${university.name} campus`}
                                fill
                                sizes="(max-width: 640px) 100vw, 480px"
                                loading={uniIndex < 6 ? 'eager' : 'lazy'}
                                className="ag-home-uni-card__banner-img"
                                unoptimized={/\.(?:svg|ico)(?:[?#]|$)/i.test(university.image)}
                              />
                            ) : (
                              <div className="ag-home-uni-card__banner-fallback" aria-hidden="true">
                                <span>{university.mark}</span>
                              </div>
                            )}
                            <div className="ag-home-uni-card__banner-scrim" aria-hidden="true" />

                            <div className="ag-home-uni-card__banner-top">
                              {bannerMeta ? (
                                <span className="ag-home-uni-card__badge">{bannerMeta}</span>
                              ) : (
                                <span />
                              )}
                              <button
                                type="button"
                                className={
                                  'ag-home-uni-card__compare' +
                                  (isSelectedForCompare ? ' is-added' : '')
                                }
                                aria-pressed={isSelectedForCompare}
                                aria-label={
                                  isSelectedForCompare
                                    ? `Remove ${university.name} from comparison`
                                    : `Add ${university.name} to comparison`
                                }
                                onClick={() => toggleUniversity(university.id)}
                              >
                                {isSelectedForCompare ? (
                                  <>
                                    <Check size={12} /> Added
                                  </>
                                ) : (
                                  <>
                                    <Plus size={12} /> Compare
                                  </>
                                )}
                              </button>
                            </div>
                          </div>

                          <div className="ag-home-uni-card__body">
                            <Link
                              href={university.href}
                              className="ag-home-uni-card__crest"
                              tabIndex={-1}
                              aria-hidden="true"
                            >
                              {university.logo ? (
                                <Image
                                  src={university.logo}
                                  alt=""
                                  width={48}
                                  height={48}
                                  loading={uniIndex < 6 ? 'eager' : 'lazy'}
                                  className="ag-home-uni-card__logo-img"
                                  unoptimized={/\.(?:svg|ico)(?:[?#]|$)/i.test(university.logo)}
                                />
                              ) : (
                                <span className="ag-home-uni-card__monogram">
                                  {university.mark}
                                </span>
                              )}
                            </Link>

                            <h3 className="ag-home-uni-card__title">
                              <Link href={university.href}>{university.name}</Link>
                            </h3>

                            {(university.location || university.state) && (
                              <p className="ag-home-uni-card__location">
                                <MapPin size={13} aria-hidden="true" />
                                <span>{university.location || university.state}</span>
                              </p>
                            )}

                            {((university.approvals && university.approvals.length > 0) ||
                              progCount > 0) && (
                              <div className="ag-home-uni-card__pills">
                                {university.approvals?.slice(0, 2).map(approval => (
                                  <span key={approval} className="ag-uni-pill ag-uni-pill--accent">
                                    {approval}
                                  </span>
                                ))}
                                {progCount > 0 ? (
                                  <span className="ag-uni-pill ag-uni-pill--degrees">
                                    <BookOpen size={11} aria-hidden="true" />
                                    {progCount} {progCount === 1 ? 'Programme' : 'Programmes'}
                                  </span>
                                ) : null}
                              </div>
                            )}

                            <div
                              className={
                                'ag-home-uni-card__actions' +
                                (!fullWa ? ' ag-home-uni-card__actions--two' : '')
                              }
                            >
                              <Link
                                href={university.href}
                                className="ag-button ag-home-uni-card__btn-view"
                              >
                                <span>View Campus</span>
                                <ArrowRight size={14} aria-hidden="true" />
                              </Link>
                              <button
                                type="button"
                                className="ag-button ag-button--outline ag-home-uni-card__btn-enquire"
                                onClick={() =>
                                  requestGuidance(undefined, university.name, university.id)
                                }
                              >
                                Enquire
                              </button>
                              {fullWa ? (
                                <a
                                  className="ag-uni-wa-btn ag-home-uni-card__btn-wa"
                                  href={`https://wa.me/${fullWa}?text=${encodeURIComponent(
                                    `Hi${brandName ? ` ${brandName}` : ''}, I would like admission guidance for ${university.name}.`
                                  )}`}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  aria-label={`Chat on WhatsApp about ${university.name}`}
                                  title="Chat on WhatsApp"
                                >
                                  <MessageCircle size={15} />
                                </a>
                              ) : null}
                            </div>
                          </div>
                        </article>
                      );
                    })}
                  </div>
                )}

                <div className="ag-directory-footer">
                  <div className="ag-directory-footer__left">
                    {filteredUniversities.length > 6 && (
                      <button
                        type="button"
                        className="ag-inline-button"
                        onClick={() => setShowAllCampuses(prev => !prev)}
                      >
                        {showAllCampuses
                          ? 'Show top 6 campuses'
                          : `Show all ${filteredUniversities.length} matching`}
                      </button>
                    )}
                    {home?.universitiesHeader?.description && (
                      <span>
                        {home.universitiesHeader.description.replace(
                          /\{\{?count\}\}?/gi,
                          String(totalUniversityCount)
                        )}
                      </span>
                    )}
                  </div>
                  <Link href="/agriculture-colleges" className="ag-inline-button">
                    All {totalUniversityCount} Colleges <ArrowRight size={13} />
                  </Link>
                </div>
              </div>
            </div>

            {(campusCheckCard || stateDirectories.length > 0) && (
              <aside className="ag-discovery-rail" aria-label="Campus discovery tools">
                {campusCheckCard && (
                  <div className="ag-campus-check">
                    {campusCheckCard.heading && <h3>{campusCheckCard.heading}</h3>}
                    {campusCheckCard.description && <p>{campusCheckCard.description}</p>}
                    {(campusCheckCard.items ?? []).map(item => {
                      const Icon = (item.icon && ICON_MAP[item.icon]) || BookOpen;
                      if (item.action === 'link' && item.href) {
                        return (
                          <a key={item.label} href={item.href}>
                            <Icon size={21} />
                            <span>{item.label}</span>
                            <ArrowRight size={15} />
                          </a>
                        );
                      }
                      return (
                        <button
                          key={item.label}
                          type="button"
                          onClick={() => {
                            const targetId = item.guideId || defaultGuideId;
                            if (targetId && guidesList.some(g => g.id === targetId)) {
                              setDialog({ type: 'guide', id: targetId });
                            } else {
                              scrollToSection('guides');
                            }
                          }}
                        >
                          <Icon size={21} />
                          <span>{item.label}</span>
                          <ArrowRight size={15} />
                        </button>
                      );
                    })}
                  </div>
                )}

                {stateDirectories.length > 0 && (
                  <div className="ag-rail-card">
                    <h3>Explore Colleges by State</h3>
                    <p>Browse state-wise ICAR &amp; agricultural university directories.</p>
                    <div className="ag-rail-state-grid">
                      {stateDirectories.slice(0, 8).map(item => (
                        <Link key={item.slug} href={item.href} className="ag-rail-state-link">
                          <span>{item.stateName}</span>
                          {item.count > 0 && <small>({item.count})</small>}
                        </Link>
                      ))}
                    </div>
                  </div>
                )}

                <div className="ag-rail-card ag-rail-card--compare">
                  <div className="ag-rail-compare-head">
                    <ArrowLeftRight size={18} aria-hidden="true" />
                    <h3>Side-by-Side Compare</h3>
                  </div>
                  <p>Compare ICAR approvals, fees, ownership and study modes across up to 3 campuses.</p>
                  <Link
                    href={
                      selectedUniversities.length >= 2
                        ? `/compare?${selectedUniversities.map(u => `u=${encodeURIComponent(u)}`).join('&')}`
                        : '/compare'
                    }
                    className="ag-button ag-button--sage ag-rail-compare-btn"
                  >
                    {selectedUniversities.length >= 2
                      ? `Compare ${selectedUniversities.length} Selected`
                      : 'Open Compare Tool'}{' '}
                    <ArrowRight size={14} />
                  </Link>
                </div>
              </aside>
            )}
          </div>
        </section>
      )}

      {/* 04B — Entrance Exams Hub */}
      {sectionVisibility.exams !== false && exams.length > 0 && (
        <HomeExamsHub
          exams={exams}
          totalExamCount={totalExamCount}
          header={home?.examsHeader}
        />
      )}

      {/* 05 — Study areas & practical learning (AgriTech) */}
      {sectionVisibility.learning !== false && learningSection && (
        <section id="agritech" className="ag-technology" aria-labelledby="ag-technology-title">
          <div className="ag-container ag-technology__grid">
            <div className="ag-technology__copy">
              {learningSection.eyebrow && <Eyebrow light>{learningSection.eyebrow}</Eyebrow>}
              {learningSection.heading && <h2 id="ag-technology-title">{learningSection.heading}</h2>}
              {(learningSection.items ?? []).length > 0 && (
                <div className="ag-tech-paths">
                  {(learningSection.items ?? []).map(item => {
                    const Icon = (item.icon && ICON_MAP[item.icon]) || Sprout;
                    const matched = findProgram(item.programmeSlug) ?? learningPrimaryCourse;
                    return (
                      <button
                        type="button"
                        key={item.title}
                        onClick={() => {
                          if (matched) {
                            chooseCourse(matched.id);
                            setDialog({ type: 'programme', id: matched.id });
                          } else {
                            scrollToSection('programmes');
                          }
                        }}
                      >
                        <span className="ag-tech-icon">
                          <Icon size={28} strokeWidth={1.35} />
                        </span>
                        <span className="min-w-0">
                          <strong>{item.title}</strong>
                          <small>{item.text}</small>
                        </span>
                        <ChevronRight size={18} />
                      </button>
                    );
                  })}
                </div>
              )}
              <div className="ag-tech-cta-row">
                {learningCtaLabel && (
                  <button
                    type="button"
                    className="ag-button ag-button--lime"
                    onClick={() => {
                      if (learningPrimaryCourse) chooseCourse(learningPrimaryCourse.id, true);
                      else scrollToSection('programmes');
                    }}
                  >
                    {learningCtaLabel} <ArrowRight size={16} />
                  </button>
                )}
                <button
                  type="button"
                  className="ag-tech-enquire-btn"
                  onClick={() =>
                    requestGuidance(
                      learningPrimaryCourse?.slug,
                      learningPrimaryCourse?.name || learningSection.heading
                    )
                  }
                >
                  <Sprout size={14} /> Enquire for AgriTech <ArrowRight size={15} />
                </button>
              </div>
            </div>
            {learningPhotoUrl && (
              <div className="ag-technology__photo">
                <Image
                  src={learningPhotoUrl}
                  alt={learningPhotoAlt}
                  fill
                  sizes="(max-width: 760px) 100vw, 48vw"
                />
              </div>
            )}
          </div>
        </section>
      )}

      {/* 06 — Pathway comparison */}
      {sectionVisibility.compare !== false && leftCourse && rightCourse && (
        <section id="compare" className="ag-section ag-comparison" aria-labelledby="ag-comparison-title">
          <div className="ag-container">
            <div className="ag-section-heading">
              <div>
                {home?.compareHeader?.eyebrow && <Eyebrow>{home.compareHeader.eyebrow}</Eyebrow>}
                {home?.compareHeader?.heading && (
                  <h2 id="ag-comparison-title">{home.compareHeader.heading}</h2>
                )}
              </div>
              {compareIds.length > 0 && (
                <button
                  type="button"
                  className="ag-inline-button"
                  onClick={() => {
                    setCompareIds([]);
                    setAnnouncement('Comparison selection cleared.');
                  }}
                >
                  Clear selection
                </button>
              )}
            </div>
            <div className="ag-comparison__pair">
              {[leftCourse, rightCourse].map((course, index) => {
                const populatedRows = comparisonRows.filter(row => Boolean(course[row.key]));
                return (
                  <article
                    className={'ag-comparison-card' + (index === 0 ? ' ag-comparison-card--science' : '')}
                    key={course.id}
                  >
                    <div className="ag-comparison-card__header">
                      <div>
                        <h3>{course.name}</h3>
                        {course.description && <p>{course.description}</p>}
                      </div>
                      <AcademicArt cell={course.topics[0]?.art ?? (index === 0 ? 3 : 4)} />
                    </div>
                    <dl className="ag-comparison-facts">
                      {populatedRows.map(row => (
                        <div key={row.key}>
                          <dt>
                            <row.icon size={17} />
                            {row.label}
                          </dt>
                          <dd className="break-words">{course[row.key]}</dd>
                        </div>
                      ))}
                      <div>
                        <dt>
                          <ClipboardCheck size={17} />
                          Eligibility
                        </dt>
                        <dd>
                          <button
                            type="button"
                            className="ag-inline-button"
                            onClick={() => setDialog({ type: 'programme', id: course.id })}
                          >
                            View programme requirements
                          </button>
                        </dd>
                      </div>
                    </dl>
                    <div className="ag-comparison-card__action">
                      <Link href={`/${course.slug}`} className="ag-button">
                        View programme <ArrowRight size={15} />
                      </Link>
                    </div>
                  </article>
                );
              })}
              <span className="ag-comparison-connector" aria-hidden="true">
                <ArrowLeftRight size={20} />
              </span>
            </div>
            {home?.compareHeader?.ctaLabel && (
              <div className="ag-comparison__footer">
                <button type="button" className="ag-button ag-button--sage" onClick={openComparison}>
                  {home.compareHeader.ctaLabel} <ArrowRight size={16} />
                </button>
              </div>
            )}
          </div>
        </section>
      )}

      {/* 06B — Scholarships & Fellowships */}
      {sectionVisibility.scholarships !== false && scholarships.length > 0 && (
        <HomeScholarshipsSpotlight
          scholarships={scholarships}
          totalScholarshipCount={totalScholarshipCount}
          header={home?.scholarshipsHeader}
        />
      )}

      {/* 07 — Admission guidance */}
      {sectionVisibility.admissions !== false && admissionsSection && (
        <section id="admissions" className="ag-section ag-admissions" aria-labelledby="ag-admissions-title">
          <div className="ag-container ag-admissions__grid">
            <div>
              {admissionsSection.eyebrow && <Eyebrow>{admissionsSection.eyebrow}</Eyebrow>}
              {admissionsSection.heading && <h2 id="ag-admissions-title">{admissionsSection.heading}</h2>}
              {(admissionsSection.steps ?? []).length > 0 && (
                <ol className="ag-admission-steps">
                  {(admissionsSection.steps ?? []).map((step, index) => {
                    const Icon = (step.icon && ICON_MAP[step.icon]) || BookOpen;
                    const handleStepAction = () => {
                      const targetId = (step.target || '').replace(/^#/, '');
                      if (targetId) {
                        scrollToSection(targetId);
                        if (targetId === 'guidance') {
                          document.getElementById('ag-full-name')?.focus();
                        }
                      } else if (programs[0]) {
                        chooseCourse(programs[0].id, true);
                      }
                    };
                    return (
                      <li key={step.title}>
                        <span className="ag-step-number">{index + 1}</span>
                        <button
                          type="button"
                          className="ag-step-icon"
                          onClick={handleStepAction}
                          aria-label={step.title}
                        >
                          <Icon size={30} strokeWidth={1.7} />
                        </button>
                        <div>
                          <button type="button" className="ag-step-title" onClick={handleStepAction}>
                            {step.title}
                          </button>
                          <p>{step.text}</p>
                        </div>
                      </li>
                    );
                  })}
                </ol>
              )}
            </div>

            {(checklistHeading || checklistItems.length > 0) && (
              <aside className="ag-question-sheet">
                {checklistHeading && <h3>{checklistHeading}</h3>}
                {checklistDescription && <p>{checklistDescription}</p>}
                {checklistItems.map(item => {
                  const Icon = (item.icon && ICON_MAP[item.icon]) || BookOpen;
                  return (
                    <button
                      type="button"
                      key={item.title}
                      onClick={() => {
                        if (defaultGuideId) setDialog({ type: 'guide', id: defaultGuideId });
                        else requestGuidance(undefined, item.title);
                      }}
                    >
                      <Icon size={27} strokeWidth={1.6} />
                      <span className="min-w-0">
                        <strong>{item.title}</strong>
                        <small>{item.text}</small>
                      </span>
                      <ChevronRight size={17} />
                    </button>
                  );
                })}
                {admissionsCtaLabel && (
                  <TextButton
                    className="ag-button"
                    onClick={() => {
                      if (defaultGuideId) setDialog({ type: 'guide', id: defaultGuideId });
                      else scrollToSection('guides');
                    }}
                  >
                    {admissionsCtaLabel}
                  </TextButton>
                )}
              </aside>
            )}
          </div>
        </section>
      )}

      {/* 08 — Degree-to-career pathways */}
      {sectionVisibility.pathways !== false && home?.pathwaySection && pathwayCourses.length > 0 && (
        <section id="learning" className="ag-section ag-learning" aria-labelledby="ag-learning-title">
          <div className="ag-container">
            <div className="ag-section-heading">
              <div>
                {home.pathwaySection.eyebrow && <Eyebrow>{home.pathwaySection.eyebrow}</Eyebrow>}
                {home.pathwaySection.heading && (
                  <h2 id="ag-learning-title">{home.pathwaySection.heading}</h2>
                )}
              </div>
              {home.pathwaySection.note && <p className="ag-section-note">{home.pathwaySection.note}</p>}
            </div>

            <div className="ag-pathway-table" role="table" aria-label="Degree study and career pathways">
              {(home.pathwaySection.columns?.length ?? 0) > 0 && (
                <div className="ag-pathway-table__head" role="row">
                  {home.pathwaySection.columns!.map(col => (
                    <span role="columnheader" key={col}>
                      {col}
                    </span>
                  ))}
                </div>
              )}
              {pathwayCourses.map((course, index) => {
                const StudyIcon = index === 0 ? Sprout : index === 1 ? Layers3 : Leaf;
                const CareerIcon = index === 0 ? Leaf : index === 1 ? Waves : UsersRound;
                return (
                  <div className="ag-pathway-row" role="row" key={course.id}>
                    <div className="ag-pathway-degree" role="cell">
                      <AcademicArt cell={course.topics[0]?.art ?? 6 + index} />
                      <div className="min-w-0">
                        <h3>{course.shortName}</h3>
                        {(course.duration || course.stream?.name || course.level) && (
                          <div className="ag-pathway-tags">
                            {course.duration && <span className="ag-uni-pill">{course.duration}</span>}
                            {(course.stream?.name || course.level) && (
                              <span className="ag-uni-pill ag-uni-pill--accent">
                                {course.stream?.name || course.level}
                              </span>
                            )}
                          </div>
                        )}
                        {course.description && <p className="ag-pathway-desc">{course.description}</p>}
                      </div>
                    </div>
                    <div className="ag-pathway-detail" role="cell">
                      <StudyIcon size={27} />
                      <div className="min-w-0">
                        {course.subjects && <h4>{course.subjects}</h4>}
                        {course.practical && <p>{course.practical}</p>}
                      </div>
                    </div>
                    <div className="ag-pathway-detail" role="cell">
                      <CareerIcon size={25} />
                      <div className="min-w-0">
                        {course.careers && <h4>{course.careers}</h4>}
                        {course.focus && <p>{course.focus}</p>}
                      </div>
                    </div>
                    <div className="ag-pathway-action" role="cell">
                      <TextButton onClick={() => setDialog({ type: 'programme', id: course.id })}>
                        Explore
                      </TextButton>
                      <button
                        type="button"
                        className="ag-pathway-enquire-btn"
                        onClick={() => requestGuidance(course.slug, course.name)}
                      >
                        Enquire <ArrowRight size={13} />
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </section>
      )}

      {/* 09 — Student guides */}
      {sectionVisibility.guides !== false && guidesList.length > 0 && (
        <section id="guides" className="ag-section ag-guides" aria-labelledby="ag-guides-title">
          <div className="ag-container">
            {home?.guidesSection?.eyebrow && <Eyebrow>{home.guidesSection.eyebrow}</Eyebrow>}
            {home?.guidesSection?.heading && (
              <h2 id="ag-guides-title">{home.guidesSection.heading}</h2>
            )}
            <div className="ag-guide-grid">
              {guidesList.map(guide => (
                <article className="ag-guide-card" key={guide.id}>
                  <span className="ag-guide-number">{guide.number}</span>
                  <h3>{guide.title}</h3>
                  <p>{guide.description}</p>
                  <GuideArt variant={guide.id} />
                  <TextButton onClick={() => setDialog({ type: 'guide', id: guide.id })}>
                    Read guide
                  </TextButton>
                </article>
              ))}
            </div>
          </div>
        </section>
      )}

      {/* 09B — Peer Q&A & Student Voices */}
      <HomeCommunitySplit
        questions={questions}
        totalQuestionCount={totalQuestionCount}
        testimonials={testimonials}
        qnaHeader={home?.qnaHeader}
        testimonialsHeader={home?.testimonialsHeader}
        showQna={sectionVisibility.qna !== false}
        showTestimonials={sectionVisibility.testimonials !== false}
      />

      {/* 10 — News & updates carousel */}
      {sectionVisibility.news !== false && displayUpdates.length > 0 && (
        <section id="updates" className="ag-section ag-updates" aria-labelledby="ag-updates-title">
          <div className="ag-container">
            <div className="ag-section-heading">
              <div>
                {home?.newsHeader?.eyebrow && <Eyebrow>{home.newsHeader.eyebrow}</Eyebrow>}
                {home?.newsHeader?.heading && (
                  <h2 id="ag-updates-title">{home.newsHeader.heading}</h2>
                )}
              </div>
              <div className="ag-updates-controls">
                {home?.newsHeader?.ctaLabel && home?.newsHeader?.ctaLink && (
                  <Link href={home.newsHeader.ctaLink} className="ag-text-link">
                    {home.newsHeader.ctaLabel} <ArrowRight size={16} />
                  </Link>
                )}
                {displayUpdates.length > 1 && (
                  <>
                    <button
                      type="button"
                      className="ag-updates-nav"
                      aria-label="Previous updates"
                      disabled={updatesPage === 0}
                      onClick={() => scrollUpdates(-1)}
                    >
                      <ChevronLeft size={18} />
                    </button>
                    <button
                      type="button"
                      className="ag-updates-nav"
                      aria-label="Next updates"
                      disabled={updatesPage >= updatesPageCount - 1}
                      onClick={() => scrollUpdates(1)}
                    >
                      <ChevronRight size={18} />
                    </button>
                  </>
                )}
              </div>
            </div>

            <div
              className="ag-updates-track"
              ref={updatesRef}
              onScroll={syncUpdatesPage}
              role="region"
              aria-roledescription="carousel"
              aria-label="News and updates"
              tabIndex={0}
            >
              {displayUpdates.map((post, index) => (
                <article
                  className="ag-update-card"
                  key={post.href + post.title}
                  aria-roledescription="slide"
                  aria-label={`${index + 1} of ${displayUpdates.length}`}
                >
                  {post.image ? (
                    <div className="ag-update-image">
                      <Image
                        src={post.image}
                        alt={post.alt}
                        fill
                        sizes="(max-width: 600px) 85vw, (max-width: 1000px) 45vw, 380px"
                      />
                    </div>
                  ) : (
                    <div className="ag-update-cover" aria-hidden="true">
                      <div className="ag-update-cover__top">
                        <span className="ag-update-cover__cat">{post.category || 'Update'}</span>
                        <span className="ag-update-cover__badge">Editorial</span>
                      </div>
                      {post.date && <span className="ag-update-cover__date">{post.date}</span>}
                    </div>
                  )}
                  <div className="ag-update-copy">
                    <div className="ag-update-copy__meta">
                      {post.category && <span className="ag-tag">{post.category}</span>}
                      {post.date && <time className="ag-update-date">{post.date}</time>}
                    </div>
                    <h3>{post.title}</h3>
                    {post.text && <p>{post.text}</p>}
                    <Link className="ag-text-link" href={post.href}>
                      Read update <ArrowRight size={15} />
                    </Link>
                  </div>
                </article>
              ))}
            </div>

            {updatesPageCount > 1 && (
              <div className="ag-updates-dots" role="tablist" aria-label="Choose updates page">
                {Array.from({ length: updatesPageCount }, (_, i) => (
                  <button
                    key={i}
                    type="button"
                    role="tab"
                    aria-selected={i === updatesPage}
                    aria-label={`Updates page ${i + 1}`}
                    className={i === updatesPage ? 'is-active' : ''}
                    onClick={() => goToUpdatesPage(i)}
                  />
                ))}
              </div>
            )}
          </div>
        </section>
      )}

      {/* 11 — FAQs */}
      {sectionVisibility.faq !== false && faqList.length > 0 && (
        <section id="faqs" className="ag-section ag-faqs" aria-labelledby="ag-faqs-title">
          <div className="ag-container">
            {home?.faqsHeader?.eyebrow && <Eyebrow>{home.faqsHeader.eyebrow}</Eyebrow>}
            {home?.faqsHeader?.heading && <h2 id="ag-faqs-title">{home.faqsHeader.heading}</h2>}
            <div className="ag-faq-list">
              {faqList.map((faq, index) => (
                <details key={faq.question} open={index === 0}>
                  <summary>
                    <span className="ag-faq-symbol">
                      <Plus className="ag-faq-plus" size={15} />
                      <Minus className="ag-faq-minus" size={15} />
                    </span>
                    <span className="min-w-0 break-words">{faq.question}</span>
                  </summary>
                  <p>{faq.answer}</p>
                </details>
              ))}
            </div>
            {(home?.faqsHeader?.description || home?.faqsHeader?.ctaLabel) && (
              <div className="ag-faq-cta">
                <div>
                  {home.faqsHeader.badges?.[0] && <strong>{home.faqsHeader.badges[0]}</strong>}
                  {home.faqsHeader.description && <p>{home.faqsHeader.description}</p>}
                </div>
                {home.faqsHeader.ctaLabel && (() => {
                  const faqCta =
                    home.faqsHeader.ctaLink && home.faqsHeader.ctaLink !== '#guidance'
                      ? resolveLink(home.faqsHeader.ctaLink)
                      : null;
                  if (faqCta) {
                    return faqCta.external ? (
                      <a
                        href={faqCta.href}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="ag-button ag-button--primary"
                      >
                        {home.faqsHeader.ctaLabel} <ArrowRight size={15} />
                      </a>
                    ) : (
                      <Link href={faqCta.href} className="ag-button ag-button--primary">
                        {home.faqsHeader.ctaLabel} <ArrowRight size={15} />
                      </Link>
                    );
                  }
                  return (
                    <button
                      type="button"
                      className="ag-button ag-button--primary"
                      onClick={() =>
                        requestGuidance(undefined, home.faqsHeader?.heading || home.faqsHeader?.ctaLabel)
                      }
                    >
                      {home.faqsHeader.ctaLabel} <ArrowRight size={15} />
                    </button>
                  );
                })()}
              </div>
            )}
          </div>
        </section>
      )}

      {/* 12 — Admission counselling callback form */}
      {sectionVisibility.callback !== false && (
        <section id="guidance" className="ag-section ag-counselling" aria-labelledby="ag-guidance-title">
          <div className="ag-container">
            {guidanceSection?.eyebrow && <Eyebrow>{guidanceSection.eyebrow}</Eyebrow>}
            {guidanceSection?.heading && <h2 id="ag-guidance-title">{guidanceSection.heading}</h2>}
            <div className="ag-counselling__grid">
              <AgricoCallbackForm
                interest={interest}
                setInterest={setInterest}
                catalogue={catalogue}
                programs={programs}
                brandName={brandName}
                privacyLabel={guidancePrivacyLabel}
              />
              <div className="ag-counselling__copy">
                {guidanceSection?.subheading && <h3>{guidanceSection.subheading}</h3>}
                {guidanceSection?.description && <p>{guidanceSection.description}</p>}
              </div>
              <div className="ag-counselling__art">
                {guidanceBadgeLabel && <span className="ag-counselling-label">{guidanceBadgeLabel}</span>}
                {home?.guidanceIllustration?.src ? (
                  <span aria-hidden="true" className="ag-art">
                    <Image
                      src={home.guidanceIllustration.src}
                      alt={home.guidanceIllustration.alt || ''}
                      width={home.guidanceIllustration.width ?? 418}
                      height={home.guidanceIllustration.height ?? 306}
                      className="ag-art__image"
                      unoptimized={/\.(?:svg|ico)(?:[?#]|$)/i.test(home.guidanceIllustration.src)}
                    />
                  </span>
                ) : (
                  <AcademicArt cell={5} />
                )}
              </div>
            </div>
          </div>
        </section>
      )}

      {/* Modals */}
      <dialog
        ref={dialogRef}
        className={`ag-dialog ${dialog?.type === 'enquiry' ? 'ag-dialog--enquiry' : ''}`}
        aria-labelledby="ag-dialog-title"
        onCancel={() => {
          setDialog(null);
          setPreviousDialog(null);
        }}
        onClose={() => {
          setDialog(null);
          setPreviousDialog(null);
        }}
        onClick={event => {
          if (event.target === event.currentTarget) {
            setDialog(null);
            setPreviousDialog(null);
          }
        }}
      >
        <button
          type="button"
          className="ag-dialog-close"
          aria-label="Close dialog"
          onClick={() => {
            setDialog(null);
            setPreviousDialog(null);
          }}
        >
          <X size={20} />
        </button>

        <div className="ag-dialog__content">
          {dialog?.type === 'enquiry' && (
            <AgricoModalEnquiryForm
              initialProgrammeId={dialog.programmeId || interest}
              sourceTitle={dialog.sourceTitle}
              catalogue={catalogue}
              programs={programs}
              brandName={brandName}
              siteSettings={siteSettings}
              guidanceSection={guidanceSection}
              hasBack={Boolean(previousDialog)}
              onBack={
                previousDialog
                  ? () => {
                      setDialog(previousDialog);
                      setPreviousDialog(null);
                    }
                  : undefined
              }
              onClose={() => {
                setDialog(null);
                setPreviousDialog(null);
              }}
            />
          )}

          {dialogCourse && (
            <>
              <div className="ag-dialog-eyebrow-row">
                <Eyebrow>Programme guide</Eyebrow>
                <button
                  type="button"
                  className="ag-modal-quick-enquire-btn"
                  onClick={() => requestGuidance(dialogCourse.slug, dialogCourse.name)}
                >
                  <Sprout size={13} /> Enquire Now
                </button>
              </div>
              <h2 id="ag-dialog-title">{dialogCourse.name}</h2>
              {dialogCourse.description && <p className="ag-dialog-lead">{dialogCourse.description}</p>}
              {(dialogCourse.level || dialogCourse.duration || dialogCourse.mode) && (
                <div className="ag-dialog-tags">
                  {dialogCourse.level && <span className="ag-tag">{dialogCourse.level}</span>}
                  {dialogCourse.duration && <span className="ag-tag">{dialogCourse.duration}</span>}
                  {dialogCourse.mode && <span className="ag-tag ag-tag--accent">{dialogCourse.mode}</span>}
                </div>
              )}
              {comparisonRows.some(row => Boolean(dialogCourse[row.key])) && (
                <dl className="ag-dialog-facts">
                  {comparisonRows
                    .filter(row => Boolean(dialogCourse[row.key]))
                    .map(row => (
                      <div key={row.key}>
                        <dt>{row.label}</dt>
                        <dd>{dialogCourse[row.key]}</dd>
                      </div>
                    ))}
                </dl>
              )}
              {detailDefaults?.programmeChecklistHeading && (
                <h3>{detailDefaults.programmeChecklistHeading}</h3>
              )}
              {detailDefaults?.programmeChecklistDescription && (
                <p>{detailDefaults.programmeChecklistDescription}</p>
              )}
              {!detailDefaults?.programmeChecklistDescription &&
                detailDefaults?.admissionSteps &&
                detailDefaults.admissionSteps.length > 0 && (
                  <ul>
                    {detailDefaults.admissionSteps.map(step => (
                      <li key={step.title}>
                        <strong>{step.title}:</strong> {step.description}
                      </li>
                    ))}
                  </ul>
                )}
              <div className="ag-dialog-actions ag-dialog-actions--programme">
                <Link
                  href={`/${dialogCourse.slug}`}
                  className="ag-button ag-button--primary"
                  onClick={() => setDialog(null)}
                >
                  View full programme guide &amp; syllabus <ArrowRight size={16} />
                </Link>
                <button
                  type="button"
                  className="ag-button ag-button--lime"
                  onClick={() => requestGuidance(dialogCourse.slug, dialogCourse.name)}
                >
                  <Sprout size={15} /> Get admission guidance
                </button>
                <button
                  type="button"
                  className="ag-button ag-button--outline"
                  onClick={() => {
                    toggleComparison(dialogCourse.id);
                    setDialog(null);
                  }}
                >
                  Add to comparison <Plus size={16} />
                </button>
              </div>
              {dialogCourse.source && (
                <a
                  className="ag-text-link ag-dialog-source-link"
                  href={dialogCourse.source}
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  Official university / regulatory portal <ArrowRight size={14} />
                </a>
              )}
            </>
          )}

          {dialogGuide && (
            <>
              <div className="ag-dialog-eyebrow-row">
                <Eyebrow>Student guide</Eyebrow>
                <button
                  type="button"
                  className="ag-modal-quick-enquire-btn"
                  onClick={() => requestGuidance(undefined, dialogGuide.title)}
                >
                  <Sprout size={13} /> Talk to a Counsellor
                </button>
              </div>
              <h2 id="ag-dialog-title">{dialogGuide.title}</h2>
              <p className="ag-dialog-lead">{dialogGuide.description}</p>
              {dialogGuide.sections.map(section => (
                <section className="ag-reading-section" key={section.title}>
                  <h3>{section.title}</h3>
                  <p>{section.text}</p>
                </section>
              ))}
              {dialogGuide.source && (
                <a
                  className="ag-text-link"
                  href={dialogGuide.source}
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  Explore official education information <ArrowRight size={16} />
                </a>
              )}
              <div className="ag-dialog-actions">
                <button
                  type="button"
                  className="ag-button ag-button--primary"
                  onClick={() => requestGuidance(undefined, dialogGuide.title)}
                >
                  Talk to a counsellor <ArrowRight size={16} />
                </button>
              </div>
              {dialogGuide.id === 'counselling' && admissionResources.length > 0 && (
                <div className="ag-official-resources">
                  <h3>Official admission resources</h3>
                  {admissionResources.map(resource => (
                    <a
                      key={resource.title}
                      href={resource.href}
                      target="_blank"
                      rel="noopener noreferrer"
                    >
                      <span>
                        <strong>{resource.title}</strong>
                        <small>{resource.description}</small>
                      </span>
                      <ArrowRight size={17} />
                    </a>
                  ))}
                </div>
              )}
            </>
          )}

          {dialog?.type === 'comparison' && selectedCourses.length > 0 && (
            <>
              <Eyebrow>Programme comparison</Eyebrow>
              <h2 id="ag-dialog-title">Compare your study pathways.</h2>
              <div className="ag-full-comparison">
                <table>
                  <thead>
                    <tr>
                      <th>What to compare</th>
                      {selectedCourses.map(course => (
                        <th key={course.id}>{course.name}</th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {selectedCourses.some(c => Boolean(c.level)) && (
                      <tr>
                        <th>Study level</th>
                        {selectedCourses.map(course => (
                          <td key={course.id}>{course.level || '—'}</td>
                        ))}
                      </tr>
                    )}
                    {comparisonRows
                      .filter(row => selectedCourses.some(course => Boolean(course[row.key])))
                      .map(row => (
                        <tr key={row.key}>
                          <th>{row.label}</th>
                          {selectedCourses.map(course => (
                            <td key={course.id}>{course[row.key] || '—'}</td>
                          ))}
                        </tr>
                      ))}
                    <tr>
                      <th>Programme guide</th>
                      {selectedCourses.map(course => (
                        <td key={course.id}>
                          <Link href={`/${course.slug}`} onClick={() => setDialog(null)}>
                            View programme details
                          </Link>
                        </td>
                      ))}
                    </tr>
                  </tbody>
                </table>
              </div>
              {detailDefaults?.comparisonNote && (
                <p className="ag-dialog-note">{detailDefaults.comparisonNote}</p>
              )}
              <button
                type="button"
                className="ag-button ag-button--primary"
                onClick={() => requestGuidance(undefined, 'Programme Comparison')}
              >
                Discuss your options <ArrowRight size={16} />
              </button>
            </>
          )}

          {dialog?.type === 'universities' && (
            <>
              <Eyebrow>Your university shortlist</Eyebrow>
              <h2 id="ag-dialog-title">Compare your university options.</h2>
              <div className="ag-university-modal-grid">
                {allDirectoryUniversities
                  .filter(university => selectedUniversities.includes(university.id))
                  .map(university => (
                    <article key={university.id}>
                      {university.logo ? (
                        <div
                          className="ag-university-logo-box"
                          style={{ width: '70px', height: '50px', margin: '0 auto 12px' }}
                        >
                          <Image
                            src={university.logo}
                            alt={university.name}
                            width={60}
                            height={42}
                            className="ag-university-logo-img"
                            unoptimized={/\.(?:svg|ico)(?:[?#]|$)/i.test(university.logo)}
                          />
                        </div>
                      ) : (
                        <span className="ag-university-mark">{university.mark}</span>
                      )}
                      <h3>{university.name}</h3>
                      {(university.location || university.state) && (
                        <p>
                          <MapPin size={15} />
                          {university.location || university.state}
                        </p>
                      )}
                      {universityChecklist.length > 0 && (
                        <ul>
                          {universityChecklist.map(item => (
                            <li key={item}>{item}</li>
                          ))}
                        </ul>
                      )}
                      <Link href={university.href} className="ag-text-link">
                        View university <ArrowRight size={15} />
                      </Link>
                    </article>
                  ))}
              </div>
              <button
                type="button"
                className="ag-button ag-button--primary"
                onClick={() => requestGuidance(undefined, 'University Shortlist')}
              >
                Get help with your shortlist <ArrowRight size={16} />
              </button>
            </>
          )}
        </div>
      </dialog>

      <HomeCompareTray
        selected={compareTrayUniversities}
        onRemove={toggleUniversity}
        onClear={() => setSelectedUniversities([])}
      />
    </div>
  );
}

function AgricoCallbackForm({
  interest,
  setInterest,
  catalogue,
  programs,
  brandName,
  privacyLabel,
}: {
  interest: string;
  setInterest: (value: string) => void;
  catalogue: Offering[];
  programs: AgricultureProgramme[];
  brandName: string;
  privacyLabel?: string;
}) {
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [consent, setConsent] = useState(false);
  const [state, action, pending] = useActionState<FormState, FormData>(submitEnquiry, {
    status: 'idle',
    message: '',
  });
  const selected = programs.find(
    programme => programme.id === interest || programme.slug === interest
  );
  const offering = selected
    ? catalogue.find(
        item =>
          item.programSlug === selected.slug ||
          courseMatches(selected, item.degree + ' ' + item.fullName)
      )
    : null;
  const selectValue = offering?.programSlug || selected?.slug || interest;
  const invalid = (field: string) => state.invalid?.includes(field);

  if (state.status === 'success') {
    return (
      <div className="ag-form-success" role="status">
        <CheckCircle2 size={36} />
        <h3>We have your request.</h3>
        <p>{state.message}</p>
        <p>Keep your programme questions and academic details handy for your conversation.</p>
      </div>
    );
  }

  return (
    <form action={action} className="ag-callback-form" aria-busy={pending}>
      <input type="hidden" name="source" value="homepage-callback" />
      <input type="text" name="website" tabIndex={-1} autoComplete="off" aria-hidden="true" className="hidden" />
      <input type="hidden" name="university" value="" />
      <input
        type="hidden"
        name="message"
        value={
          selected
            ? `${brandName ? `${brandName} ` : ''}programme interest: ${selected.name}`
            : `${brandName ? `${brandName} ` : ''}agriculture education and admission guidance enquiry.`
        }
      />
      <div className="ag-form-grid">
        <label htmlFor="ag-full-name">
          Full name
          <input
            id="ag-full-name"
            name="name"
            autoComplete="name"
            placeholder="Enter your full name"
            required
            minLength={2}
            maxLength={120}
            value={name}
            onChange={event => setName(event.target.value)}
            aria-invalid={invalid('name')}
            aria-describedby={invalid('name') ? 'ag-form-status' : undefined}
          />
        </label>
        <label htmlFor="ag-mobile-number">
          Mobile number
          <input
            id="ag-mobile-number"
            name="phone"
            type="tel"
            inputMode="tel"
            autoComplete="tel"
            placeholder="Enter your mobile number"
            required
            minLength={8}
            maxLength={20}
            value={phone}
            onChange={event => setPhone(event.target.value)}
            aria-invalid={invalid('phone')}
            aria-describedby={invalid('phone') ? 'ag-form-status' : undefined}
          />
        </label>
        <label htmlFor="ag-programme-interest" className="ag-form-wide">
          Programme of interest
          <div className="ag-select-wrap">
            <select
              id="ag-programme-interest"
              name="program"
              value={selectValue}
              onChange={event => setInterest(event.target.value)}
            >
              <option value="">Select a programme</option>
              {programs.map(course => (
                <option key={course.slug} value={course.slug}>
                  {course.name}
                </option>
              ))}
            </select>
            <ChevronDown size={15} className="ag-select-chevron" aria-hidden="true" />
          </div>
        </label>
      </div>
      <label className="ag-form-consent">
        <input
          type="checkbox"
          name="consent"
          checked={consent}
          onChange={event => setConsent(event.target.checked)}
          required
          aria-invalid={invalid('consent')}
        />
        <span>
          {privacyLabel ||
            (brandName
              ? `I agree to be contacted by the ${brandName} team for counselling and guidance.`
              : 'I agree to be contacted for counselling and guidance.')}{' '}
          <Link href="/privacy-policy" target="_blank" rel="noopener noreferrer">
            Privacy policy
          </Link>
        </span>
      </label>
      {state.message && (
        <p id="ag-form-status" className="ag-form-status" role="alert">
          {state.message}
        </p>
      )}
      <button type="submit" className="ag-button" disabled={pending}>
        {pending ? (
          <>
            <LoaderCircle size={16} className="ag-spin" />
            Sending your request…
          </>
        ) : (
          <>
            Request a callback <ArrowRight size={15} />
          </>
        )}
      </button>
    </form>
  );
}

function AgricoModalEnquiryForm({
  initialProgrammeId,
  sourceTitle,
  catalogue,
  programs,
  brandName,
  siteSettings,
  guidanceSection,
  onClose,
  onBack,
  hasBack,
}: {
  initialProgrammeId?: string;
  sourceTitle?: string;
  catalogue: Offering[];
  programs: AgricultureProgramme[];
  brandName: string;
  siteSettings: DynamicSiteSettings;
  guidanceSection?: DynamicRsHomeData['home'] extends infer H
    ? H extends { guidanceSection?: infer G }
      ? G
      : never
    : never;
  onClose: () => void;
  onBack?: () => void;
  hasBack?: boolean;
}) {
  const [interest, setInterest] = useState(initialProgrammeId || '');
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [city, setCity] = useState('');
  const [email, setEmail] = useState('');
  const [consent, setConsent] = useState(false);
  const [state, action, pending] = useActionState<FormState, FormData>(submitEnquiry, {
    status: 'idle',
    message: '',
  });
  const selected = programs.find(p => p.id === interest || p.slug === interest);
  const offering = selected
    ? catalogue.find(
        item =>
          item.programSlug === selected.slug ||
          courseMatches(selected, item.degree + ' ' + item.fullName)
      )
    : null;
  const selectValue = offering?.programSlug || selected?.slug || interest || '';
  const invalid = (field: string) => state.invalid?.includes(field);

  const badgeText =
    guidanceSection?.badgeLabel ||
    guidanceSection?.badge_label ||
    siteSettings.counsellingDeskName?.trim() ||
    '';
  const modalTitle = sourceTitle
    ? `Enquire for ${sourceTitle}`
    : siteSettings.counsellingModalTitle?.trim() ||
      guidanceSection?.heading ||
      'Speak with a Counsellor';
  const modalSubtitle =
    siteSettings.counsellingModalSubtitle?.trim() ||
    guidanceSection?.description ||
    guidanceSection?.subheading ||
    '';
  const privacyLabel =
    guidanceSection?.privacyLabel || guidanceSection?.privacy_label || '';

  if (state.status === 'success') {
    return (
      <div className="ag-modal-success" role="status">
        <div className="ag-modal-success__icon">
          <CheckCircle2 size={44} />
        </div>
        <h3>Request Received!</h3>
        <p className="ag-modal-success__lead">{state.message || 'Thanks for reaching out!'}</p>
        <p className="ag-modal-success__desc">
          {brandName
            ? `A ${brandName} counsellor will contact you shortly on your provided mobile number to help with your admission questions.`
            : 'A counsellor will contact you shortly on your provided mobile number to help with your admission questions.'}
        </p>
        <div className="ag-modal-success__details">
          {selected && (
            <div>
              <strong>Selected Programme:</strong>{' '}
              {selected.level ? `${selected.name} (${selected.level})` : selected.name}
            </div>
          )}
          <div>
            <strong>Next step:</strong> Keep your academic qualifications and questions ready for your
            counselling session.
          </div>
        </div>
        <button type="button" className="ag-button ag-button--primary" onClick={onClose}>
          Done <CheckCircle2 size={16} />
        </button>
      </div>
    );
  }

  return (
    <div className="ag-modal-enquiry">
      {hasBack && onBack && (
        <button type="button" className="ag-modal-back-btn" onClick={onBack}>
          <ChevronLeft size={16} /> Back to details
        </button>
      )}

      <div className="ag-modal-enquiry__header">
        {badgeText && (
          <span className="ag-modal-enquiry__badge">
            <Sprout size={14} /> {badgeText}
          </span>
        )}
        <h2 id="ag-dialog-title">{modalTitle}</h2>
        {modalSubtitle && <p className="ag-modal-enquiry__sub">{modalSubtitle}</p>}
      </div>

      <form action={action} className="ag-modal-form" aria-busy={pending}>
        <input type="hidden" name="source" value="homepage-modal-callback" />
        <input type="text" name="website" tabIndex={-1} autoComplete="off" aria-hidden="true" className="hidden" />
        <input type="hidden" name="university" value="" />
        <input
          type="hidden"
          name="message"
          value={
            selected
              ? `${brandName ? `${brandName} ` : ''}modal enquiry: ${selected.name} (${sourceTitle || 'General'})`
              : `${brandName ? `${brandName} ` : ''}admission enquiry: ${sourceTitle || 'General'}`
          }
        />

        <div className="ag-modal-form__grid">
          <label className="ag-modal-field">
            <span className="ag-modal-label">
              Your full name <span className="ag-req">*</span>
            </span>
            <input
              name="name"
              type="text"
              autoComplete="name"
              placeholder="Enter your full name"
              required
              minLength={2}
              maxLength={120}
              value={name}
              onChange={e => setName(e.target.value)}
              aria-invalid={invalid('name')}
            />
            {invalid('name') && <span className="ag-field-err">Please enter your full name</span>}
          </label>

          <label className="ag-modal-field">
            <span className="ag-modal-label">
              Mobile number <span className="ag-req">*</span>
            </span>
            <div className="ag-phone-input-wrap">
              <span className="ag-phone-prefix">+91</span>
              <input
                name="phone"
                type="tel"
                inputMode="tel"
                autoComplete="tel"
                placeholder="Enter your mobile number"
                required
                minLength={8}
                maxLength={20}
                value={phone}
                onChange={e => setPhone(e.target.value)}
                aria-invalid={invalid('phone')}
              />
            </div>
            {invalid('phone') && (
              <span className="ag-field-err">Please enter a valid mobile number</span>
            )}
          </label>

          <label className="ag-modal-field ag-modal-field--full">
            <span className="ag-modal-label">Programme of interest</span>
            <select
              name="program"
              value={selectValue}
              onChange={e => setInterest(e.target.value)}
              className="ag-modal-select"
            >
              <option value="">
                {siteSettings.defaultEnquiryProgramLabel || 'Select a programme'}
              </option>
              {programs.map(course => (
                <option key={course.slug} value={course.slug}>
                  {course.level ? `${course.name} (${course.level})` : course.name}
                </option>
              ))}
            </select>
          </label>

          <label className="ag-modal-field">
            <span className="ag-modal-label">
              Your city / state <small className="ag-opt">(Optional)</small>
            </span>
            <input
              name="city"
              type="text"
              placeholder="Enter your city or state"
              maxLength={80}
              value={city}
              onChange={e => setCity(e.target.value)}
            />
          </label>

          <label className="ag-modal-field">
            <span className="ag-modal-label">
              Email address <small className="ag-opt">(Optional)</small>
            </span>
            <input
              name="email"
              type="email"
              autoComplete="email"
              placeholder="Enter your email address"
              value={email}
              onChange={e => setEmail(e.target.value)}
              aria-invalid={invalid('email')}
            />
            {invalid('email') && <span className="ag-field-err">Please enter a valid email</span>}
          </label>
        </div>

        <label className="ag-modal-consent">
          <input
            type="checkbox"
            name="consent"
            checked={consent}
            onChange={e => setConsent(e.target.checked)}
            required
            aria-invalid={invalid('consent')}
          />
          <span>
            {privacyLabel ||
              (brandName
                ? `I agree to receive counselling assistance & admission updates from ${brandName}.`
                : 'I agree to receive counselling assistance & admission updates.')}{' '}
            <Link href="/privacy-policy" target="_blank" rel="noopener noreferrer">
              Privacy policy
            </Link>
          </span>
        </label>

        {state.message && (
          <p className="ag-form-status--modal" role="alert">
            {state.message}
          </p>
        )}

        <div className="ag-modal-actions">
          <button
            type="submit"
            className="ag-button ag-button--primary ag-modal-submit"
            disabled={pending}
          >
            {pending ? (
              <>
                <LoaderCircle size={16} className="ag-spin" /> Submitting request…
              </>
            ) : (
              <>
                Request Free Counselling <ArrowRight size={16} />
              </>
            )}
          </button>
          <button type="button" className="ag-button ag-button--outline" onClick={onClose}>
            Cancel
          </button>
        </div>
      </form>
    </div>
  );
}
