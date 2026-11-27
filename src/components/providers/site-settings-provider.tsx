'use client';

import { createContext, useContext, useMemo, type ReactNode } from 'react';
import { BRAND } from '@/lib/brand';
import type { SiteSettings } from '@/lib/cms/repositories/settings';

export interface HeaderNavSubItem {
  label: string;
  href: string;
}

export interface HeaderNavItem {
  label: string;
  href: string;
  items?: HeaderNavSubItem[];
}

export interface FooterLinkItem {
  label: string;
  href: string;
}

export interface FooterColumn {
  title: string;
  links: FooterLinkItem[];
}

export interface FooterResourceLink {
  label: string;
  href: string;
}

export interface FullSiteSettings {
  whatsappNumber: string;
  contactEmail: string;
  contactPhone: string;
  footerTagline: string;
  brandName: string;
  brandTagline: string;
  copyrightText: string;
  searchPlaceholder: string;
  headerCtaLabel: string;
  counsellingDeskName: string;
  counsellingModalTitle: string;
  counsellingModalSubtitle: string;
  officeAddress: string;
  officeHours: string;
  logoUrl?: string | null;
  logoInverseUrl?: string | null;
  brandMarkUrl?: string | null;
  headerNav: HeaderNavItem[];
  footerColumns: FooterColumn[];
  footerLegalLinks: FooterLinkItem[];
  footerResourceLink?: FooterResourceLink | null;
}

/**
 * Only reached by a component rendered outside the provider, which the root
 * layout makes impossible — WhatsApp/contact fields remain empty rather than a
 * placeholder number on purpose. `wa.me/<digits>` resolves to whoever owns
 * those digits, so a stand-in here would route real enquiries to a stranger
 * instead of failing visibly. Real values come from the CMS; see
 * lib/cms/repositories/settings.ts.
 */
const DEFAULT_SITE_SETTINGS: FullSiteSettings = {
  whatsappNumber: '',
  contactEmail: '',
  contactPhone: '',
  footerTagline: '',
  brandName: BRAND.name,
  brandTagline: 'Agriculture Education & Admissions',
  copyrightText: 'All rights reserved.',
  searchPlaceholder: 'Search programmes, universities…',
  headerCtaLabel: 'Talk to a counsellor',
  counsellingDeskName: `${BRAND.name} Admission Desk`,
  counsellingModalTitle: 'Plan Your Agriculture Degree & Campus',
  counsellingModalSubtitle:
    'Compare ICAR-aligned universities, fee structures, scholarships and eligibility with a personal counsellor.',
  officeAddress: '',
  officeHours: '',
  logoUrl: null,
  logoInverseUrl: null,
  brandMarkUrl: null,
  headerNav: [],
  footerColumns: [],
  footerLegalLinks: [],
  footerResourceLink: null,
};

function resolveSiteSettings(settings: SiteSettings & Partial<FullSiteSettings>): FullSiteSettings {
  const brandName = settings.brandName?.trim() || DEFAULT_SITE_SETTINGS.brandName;
  return {
    ...DEFAULT_SITE_SETTINGS,
    ...settings,
    brandName,
    brandTagline: settings.brandTagline?.trim() || DEFAULT_SITE_SETTINGS.brandTagline,
    copyrightText: settings.copyrightText?.trim() || DEFAULT_SITE_SETTINGS.copyrightText,
    searchPlaceholder: settings.searchPlaceholder?.trim() || DEFAULT_SITE_SETTINGS.searchPlaceholder,
    headerCtaLabel: settings.headerCtaLabel?.trim() || DEFAULT_SITE_SETTINGS.headerCtaLabel,
    counsellingDeskName: settings.counsellingDeskName?.trim() || `${brandName} Admission Desk`,
    counsellingModalTitle:
      settings.counsellingModalTitle?.trim() || DEFAULT_SITE_SETTINGS.counsellingModalTitle,
    counsellingModalSubtitle:
      settings.counsellingModalSubtitle?.trim() || DEFAULT_SITE_SETTINGS.counsellingModalSubtitle,
    officeAddress: settings.officeAddress?.trim() || '',
    officeHours: settings.officeHours?.trim() || '',
    logoUrl: settings.logoUrl ?? null,
    logoInverseUrl: settings.logoInverseUrl ?? null,
    brandMarkUrl: settings.brandMarkUrl ?? null,
    headerNav: Array.isArray(settings.headerNav) ? settings.headerNav : DEFAULT_SITE_SETTINGS.headerNav,
    footerColumns: Array.isArray(settings.footerColumns)
      ? settings.footerColumns
      : DEFAULT_SITE_SETTINGS.footerColumns,
    footerLegalLinks: Array.isArray(settings.footerLegalLinks)
      ? settings.footerLegalLinks
      : DEFAULT_SITE_SETTINGS.footerLegalLinks,
    footerResourceLink: settings.footerResourceLink ?? null,
  };
}

const SiteSettingsContext = createContext<FullSiteSettings>(DEFAULT_SITE_SETTINGS);

export function SiteSettingsProvider({
  settings,
  children,
}: {
  settings: SiteSettings;
  children: ReactNode;
}) {
  const value = useMemo(
    () => resolveSiteSettings(settings as SiteSettings & Partial<FullSiteSettings>),
    [settings]
  );

  return <SiteSettingsContext value={value}>{children}</SiteSettingsContext>;
}

/** Access CMS-managed site settings from any client component. */
export function useSiteSettings(): FullSiteSettings {
  return useContext(SiteSettingsContext);
}
