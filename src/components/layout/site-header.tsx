import { cache } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { ArrowRight, Search } from 'lucide-react';
import { RsDesktopNav, RsMobileNav, type RsNavigationData } from './rs-mobile-nav';
import { BRAND } from '@/lib/brand';
import { getDynamicMegaMenuData } from '@/lib/cms/repositories/navigation';
import { getHomePageData } from '@/lib/cms/repositories/home';
import { getSiteSettings, type SiteSettings } from '@/lib/cms/repositories/settings';

type ExtraSettings = SiteSettings & {
  brandName?: string;
  logoUrl?: string | null;
  headerCtaLabel?: string;
};

export const getRsNavigation = cache(async (): Promise<RsNavigationData> => {
  const [data, home] = await Promise.all([getDynamicMegaMenuData(), getHomePageData()]);
  const degrees = new Map(
    data.programStreams
      .flatMap(stream => stream.degrees)
      .filter(degree => degree.specializations.length > 0)
      .map(degree => [degree.degreeName, { label: degree.degreeName, href: '/programs?q=' + encodeURIComponent(degree.degreeName) }])
  );
  const universities = new Map(
    data.universityCategories
      .flatMap(category => category.universities)
      .map(university => [university.slug, { label: university.name, href: '/university/' + university.slug }])
  );
  return {
    counsellingHref: home.sectionVisibility.callback === false ? '/contact-us' : '/#guidance',
    programmes: [...degrees.values()].slice(0, 6),
    universities: [...universities.values()].slice(0, 6),
    resources: [
      { label: 'Entrance exams', href: '/exams' },
      { label: 'Scholarships', href: '/scholarships' },
      { label: 'Admission mentors', href: '/mentors' },
      { label: 'Questions & answers', href: '/qna' },
    ],
    student: [
      { label: 'Application form', href: '/common-application-form' },
      { label: 'Student dashboard', href: '/dashboard' },
    ],
  };
});

export async function SiteHeader() {
  const [navigation, rawSettings] = await Promise.all([getRsNavigation(), getSiteSettings()]);
  const settings = rawSettings as ExtraSettings;
  const brandName = settings.brandName?.trim() || BRAND.name;
  const logoSrc = settings.logoUrl || BRAND.logo;
  const ctaLabel = settings.headerCtaLabel?.trim() || 'Talk to a counsellor';

  return (
    <header className="rs-header overflow-x-clip">
      <div className="rs-container rs-header-inner">
        <Link href="/" aria-label={`${brandName} home`} className="min-w-0 shrink">
          <Image
            className="rs-header-logo"
            src={logoSrc}
            alt={brandName}
            width={204}
            height={40}
            priority
            unoptimized={Boolean(settings.logoUrl)}
          />
        </Link>
        <RsDesktopNav navigation={navigation} />
        <div className="rs-header-actions">
          <Link href="/search" className="rs-header-search" aria-label="Search programmes and universities">
            <Search size={20} />
          </Link>
          <Link href="/login" className="rs-header-login">
            Sign in
          </Link>
          <Link href={navigation.counsellingHref} className="rs-button">
            {ctaLabel} <ArrowRight size={16} />
          </Link>
        </div>
        <RsMobileNav navigation={navigation} />
      </div>
    </header>
  );
}
