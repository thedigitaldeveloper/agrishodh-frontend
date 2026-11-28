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
  headerSignInLabel: string;
  defaultEnquiryProgramLabel: string;
  enquiryModalTrustBadges: string[];
  counsellingDeskName: string;
  counsellingModalTitle: string;
  counsellingModalSubtitle: string;
  officeAddress: string;
  officeHours: string;
  logoUrl?: string | null;
  logoInverseUrl?: string | null;
  brandMarkUrl?: string | null;
  socialShareImageUrl?: string | null;
  defaultProgrammeHeroImageUrl?: string | null;
  headerNav: HeaderNavItem[];
  footerColumns: FooterColumn[];
  footerLegalLinks: FooterLinkItem[];
  footerResourceLink?: FooterResourceLink | null;
}

/**
 * Minimal structural defaults only — CMS `site-setting` is authoritative for
 * editorial copy, contact details and navigation.
 */
const DEFAULT_SITE_SETTINGS: FullSiteSettings = {
  whatsappNumber: '',
  contactEmail: '',
  contactPhone: '',
  footerTagline: '',
  brandName: BRAND.name,
  brandTagline: '',
  copyrightText: '',
  searchPlaceholder: '',
  headerCtaLabel: '',
  headerSignInLabel: '',
  defaultEnquiryProgramLabel: '',
  enquiryModalTrustBadges: [],
  counsellingDeskName: '',
  counsellingModalTitle: '',
  counsellingModalSubtitle: '',
  officeAddress: '',
  officeHours: '',
  logoUrl: null,
  logoInverseUrl: null,
  brandMarkUrl: null,
  socialShareImageUrl: null,
  defaultProgrammeHeroImageUrl: null,
  headerNav: [],
  footerColumns: [],
  footerLegalLinks: [],
  footerResourceLink: null,
};

function resolveSiteSettings(settings: SiteSettings & Partial<FullSiteSettings>): FullSiteSettings {
  const brandName = settings.brandName?.trim() || BRAND.name;
  return {
    ...DEFAULT_SITE_SETTINGS,
    ...settings,
    whatsappNumber: settings.whatsappNumber?.trim() || '',
    contactEmail: settings.contactEmail?.trim() || '',
    contactPhone: settings.contactPhone?.trim() || '',
    footerTagline: settings.footerTagline?.trim() || '',
    brandName,
    brandTagline: settings.brandTagline?.trim() || '',
    copyrightText: settings.copyrightText?.trim() || '',
    searchPlaceholder: settings.searchPlaceholder?.trim() || '',
    headerCtaLabel: settings.headerCtaLabel?.trim() || '',
    headerSignInLabel: settings.headerSignInLabel?.trim() || '',
    defaultEnquiryProgramLabel: settings.defaultEnquiryProgramLabel?.trim() || '',
    enquiryModalTrustBadges: Array.isArray(settings.enquiryModalTrustBadges)
      ? settings.enquiryModalTrustBadges
      : DEFAULT_SITE_SETTINGS.enquiryModalTrustBadges,
    counsellingDeskName: settings.counsellingDeskName?.trim() || '',
    counsellingModalTitle: settings.counsellingModalTitle?.trim() || '',
    counsellingModalSubtitle: settings.counsellingModalSubtitle?.trim() || '',
    officeAddress: settings.officeAddress?.trim() || '',
    officeHours: settings.officeHours?.trim() || '',
    logoUrl: settings.logoUrl ?? null,
    logoInverseUrl: settings.logoInverseUrl ?? null,
    brandMarkUrl: settings.brandMarkUrl ?? null,
    socialShareImageUrl: settings.socialShareImageUrl ?? null,
    defaultProgrammeHeroImageUrl: settings.defaultProgrammeHeroImageUrl ?? null,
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
