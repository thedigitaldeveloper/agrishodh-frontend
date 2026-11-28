import type { Metadata } from 'next';
import localFont from 'next/font/local';

import { AgricoSiteChrome } from '@/components/agrico/chrome';
import { SiteSettingsProvider } from '@/components/providers/site-settings-provider';
import { EnquiryModalProvider } from '@/components/university/university-enquiry-modal';
import { BRAND } from '@/lib/brand';
import { mediaUrl } from '@/lib/cms/media';
import { getSiteSettings } from '@/lib/cms/repositories/settings';
import { SITE_NAME, SITE_URL } from '@/lib/env';
import { JsonLdGraph } from '@/lib/seo/json-ld';
import { organizationSchema, websiteSchema } from '@/lib/seo/schemas';
import './globals.css';
import './rs.css';

// One self-hosted font across the site, with no render-blocking Google request.
const dmSans = localFont({
  src: './fonts/dm-sans-latin.woff2',
  weight: '100 1000',
  style: 'normal',
  variable: '--font-dm-sans',
  display: 'swap',
});

export async function generateMetadata(): Promise<Metadata> {
  const siteSettings = await getSiteSettings();
  const brandName = siteSettings.brandName?.trim() || SITE_NAME;
  const defaultTitle =
    siteSettings.defaultSeo?.metaTitle?.trim() ||
    `${brandName} — Compare Agriculture Universities, Degrees & Entrance Exams`;
  const defaultDescription =
    siteSettings.defaultSeo?.metaDescription?.trim() ||
    'Compare ICAR-aligned agriculture degrees, State Agricultural Universities, private farm campuses, entrance exams and fees in India.';
  const socialImage =
    mediaUrl(siteSettings.defaultSeo?.metaImage?.url) ||
    siteSettings.socialShareImageUrl ||
    BRAND.social;

  return {
    metadataBase: new URL(SITE_URL),
    applicationName: brandName,
    title: {
      default: defaultTitle,
      template: `%s | ${brandName}`,
    },
    description: defaultDescription,
    formatDetection: { telephone: false },
    openGraph: {
      type: 'website',
      siteName: brandName,
      title: defaultTitle,
      description: defaultDescription,
      images: [{ url: socialImage, width: 1200, height: 630, alt: brandName }],
    },
    twitter: {
      card: 'summary_large_image',
      title: defaultTitle,
      description: defaultDescription,
      images: [socialImage],
    },
  };
}

export default async function RootLayout({ children }: LayoutProps<'/'>) {
  const siteSettings = await getSiteSettings();

  return (
    <html lang="en" data-scroll-behavior="smooth" className={`${dmSans.variable} overflow-x-clip`}>
      <body className="flex min-h-dvh flex-col overflow-x-clip bg-white text-ink-900 antialiased selection:bg-brand-100 selection:text-brand-900">
        <a
          href="#main"
          className="sr-only focus:not-sr-only focus:absolute focus:top-3 focus:left-3 focus:z-50 focus:rounded-md focus:bg-brand-800 focus:px-4 focus:py-2 focus:text-white"
        >
          Skip to content
        </a>
        <SiteSettingsProvider settings={siteSettings}>
          <EnquiryModalProvider autoOpenFirstVisit>
            <AgricoSiteChrome>{children}</AgricoSiteChrome>
          </EnquiryModalProvider>
        </SiteSettingsProvider>
        {/* Site-wide identity and the sitelinks search box, emitted once. */}
        <JsonLdGraph items={[organizationSchema(siteSettings), websiteSchema(siteSettings)]} />
      </body>
    </html>
  );
}
