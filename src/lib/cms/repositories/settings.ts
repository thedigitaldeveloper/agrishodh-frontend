/**
 * Site-wide settings, read from the CMS `Site Setting` single type.
 *
 * Editors change brand, navigation, contact details and WhatsApp numbers in
 * Strapi rather than in deployment environment variables. Cached for an hour
 * and tagged `site-setting`, so a publish invalidates immediately.
 *
 * Defaults are deliberately empty/null rather than hardcoded brand or phone
 * values so unset CMS fields fail visibly or defer to provider configuration.
 */

import { cmsFetch } from '../client';
import { mediaUrl } from '../media';
import { GLOBAL_TAG, collectionTag } from '../tags';
import type { Media, Seo } from '../types';

export interface SiteHeaderNavSubItem {
  label: string;
  href: string;
}

export interface SiteHeaderNavItem {
  label: string;
  href: string;
  items?: SiteHeaderNavSubItem[];
}

export interface SiteFooterLinkItem {
  label: string;
  href: string;
}

export interface SiteFooterColumn {
  title: string;
  links: SiteFooterLinkItem[];
}

export interface SiteFooterResourceLink {
  label: string;
  href: string;
}

export interface SiteSettings {
  whatsappNumber: string;
  contactEmail: string;
  contactPhone: string;
  footerTagline: string;
  brandName?: string;
  brandTagline?: string;
  copyrightText: string;
  searchPlaceholder: string;
  headerCtaLabel: string;
  counsellingDeskName?: string;
  counsellingModalTitle?: string;
  counsellingModalSubtitle?: string;
  officeAddress: string;
  officeHours: string;
  logoUrl?: string | null;
  logoInverseUrl?: string | null;
  brandMarkUrl?: string | null;
  headerNav: SiteHeaderNavItem[];
  footerColumns: SiteFooterColumn[];
  footerLegalLinks: SiteFooterLinkItem[];
  footerResourceLink?: SiteFooterResourceLink | null;
  defaultSeo?: Seo | null;
}

interface SiteSettingEntry {
  whatsapp_number?: string | null;
  contact_email?: string | null;
  contact_phone?: string | null;
  footer_tagline?: string | null;
  brand_name?: string | null;
  brand_tagline?: string | null;
  copyright_text?: string | null;
  search_placeholder?: string | null;
  header_cta_label?: string | null;
  counselling_desk_name?: string | null;
  counselling_modal_title?: string | null;
  counselling_modal_subtitle?: string | null;
  office_address?: string | null;
  office_hours?: string | null;
  logo?: Media | null;
  logo_inverse?: Media | null;
  brand_mark?: Media | null;
  header_nav?: unknown;
  footer_columns?: unknown;
  footer_legal_links?: unknown;
  footer_resource_link?: unknown;
  default_seo?: Seo | null;
}

const DEFAULTS: SiteSettings = {
  whatsappNumber: '',
  contactEmail: '',
  contactPhone: '',
  footerTagline: '',
  brandName: '',
  brandTagline: '',
  copyrightText: '',
  searchPlaceholder: '',
  headerCtaLabel: '',
  counsellingDeskName: '',
  counsellingModalTitle: '',
  counsellingModalSubtitle: '',
  officeAddress: '',
  officeHours: '',
  logoUrl: null,
  logoInverseUrl: null,
  brandMarkUrl: null,
  headerNav: [],
  footerColumns: [],
  footerLegalLinks: [],
  footerResourceLink: null,
  defaultSeo: null,
};

function str(value: unknown): string {
  return typeof value === 'string' ? value.trim() : '';
}

function parseLinkList(raw: unknown): SiteFooterLinkItem[] {
  if (!Array.isArray(raw)) return [];
  return raw.flatMap((item) => {
    if (!item || typeof item !== 'object') return [];
    const rec = item as Record<string, unknown>;
    const label = str(rec.label);
    const href = str(rec.href);
    return label && href ? [{ label, href }] : [];
  });
}

function parseHeaderNav(raw: unknown): SiteHeaderNavItem[] {
  if (!Array.isArray(raw)) return [];
  return raw.flatMap((item) => {
    if (!item || typeof item !== 'object') return [];
    const rec = item as Record<string, unknown>;
    const label = str(rec.label);
    const href = str(rec.href);
    if (!label || !href) return [];
    const subItems = parseLinkList(rec.items);
    return [subItems.length > 0 ? { label, href, items: subItems } : { label, href }];
  });
}

function parseFooterColumns(raw: unknown): SiteFooterColumn[] {
  if (!Array.isArray(raw)) return [];
  return raw.flatMap((item) => {
    if (!item || typeof item !== 'object') return [];
    const rec = item as Record<string, unknown>;
    const title = str(rec.title);
    const links = parseLinkList(rec.links);
    return title && links.length > 0 ? [{ title, links }] : [];
  });
}

function parseResourceLink(raw: unknown): SiteFooterResourceLink | null {
  if (!raw || typeof raw !== 'object') return null;
  const rec = raw as Record<string, unknown>;
  const label = str(rec.label);
  const href = str(rec.href);
  return label && href ? { label, href } : null;
}

/**
 * Fetch site settings from Strapi.
 * Missing settings remain empty, including during CMS outages.
 */
export async function getSiteSettings(): Promise<SiteSettings> {
  try {
    const json = await cmsFetch<{ data: SiteSettingEntry | null }>(
      '/site-setting',
      undefined,
      { revalidate: 3600, tags: [collectionTag('site-setting'), GLOBAL_TAG] }
    );
    const d = json?.data;

    if (!d) return DEFAULTS;

    return {
      whatsappNumber: str(d.whatsapp_number),
      contactEmail: str(d.contact_email),
      contactPhone: str(d.contact_phone),
      footerTagline: str(d.footer_tagline),
      brandName: str(d.brand_name),
      brandTagline: str(d.brand_tagline),
      copyrightText: str(d.copyright_text),
      searchPlaceholder: str(d.search_placeholder),
      headerCtaLabel: str(d.header_cta_label),
      counsellingDeskName: str(d.counselling_desk_name),
      counsellingModalTitle: str(d.counselling_modal_title),
      counsellingModalSubtitle: str(d.counselling_modal_subtitle),
      officeAddress: str(d.office_address),
      officeHours: str(d.office_hours),
      logoUrl: mediaUrl(d.logo?.url),
      logoInverseUrl: mediaUrl(d.logo_inverse?.url),
      brandMarkUrl: mediaUrl(d.brand_mark?.url),
      headerNav: parseHeaderNav(d.header_nav),
      footerColumns: parseFooterColumns(d.footer_columns),
      footerLegalLinks: parseLinkList(d.footer_legal_links),
      footerResourceLink: parseResourceLink(d.footer_resource_link),
      defaultSeo: d.default_seo ?? null,
    };
  } catch {
    // CMS unreachable during build / dev – use empty defaults
    return DEFAULTS;
  }
}
