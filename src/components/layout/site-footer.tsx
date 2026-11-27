import Image from 'next/image';
import Link from 'next/link';
import { BRAND } from '@/lib/brand';
import { getSiteSettings, type SiteSettings } from '@/lib/cms/repositories/settings';
import { getRsNavigation } from './site-header';

type ExtraSettings = SiteSettings & {
  brandName?: string;
  logoUrl?: string | null;
  copyrightText?: string;
  footerLegalLinks?: Array<{ label: string; href: string }>;
};

export async function SiteFooter() {
  const [rawSettings, navigation] = await Promise.all([getSiteSettings(), getRsNavigation()]);
  const settings = rawSettings as ExtraSettings;
  const brandName = settings.brandName?.trim() || BRAND.name;
  const logoSrc = settings.logoUrl || BRAND.logo;
  const copyrightText = settings.copyrightText?.trim() || 'All rights reserved.';
  const legalLinks =
    Array.isArray(settings.footerLegalLinks) && settings.footerLegalLinks.length > 0
      ? settings.footerLegalLinks
      : [
          { label: 'Privacy policy', href: '/privacy-policy' },
          { label: 'Terms of use', href: '/terms-and-conditions' },
        ];

  return (
    <footer className="rs-footer overflow-x-clip">
      <div className="rs-container">
        <div className="rs-footer-grid">
          <div className="rs-footer-intro">
            <Link href="/" aria-label={`${brandName} home`}>
              <Image
                src={logoSrc}
                alt={brandName}
                width={204}
                height={40}
                className="rs-footer-logo"
                unoptimized={Boolean(settings.logoUrl)}
              />
            </Link>
            <p>
              {settings.footerTagline ||
                'Explore university programmes. Understand your options. Take your next step with clarity.'}
            </p>
          </div>
          <div>
            <h2>Programmes</h2>
            <nav aria-label="Programmes">
              {navigation.programmes.slice(0, 3).map(item => (
                <Link key={item.href} href={item.href} prefetch={false}>
                  {item.label}
                </Link>
              ))}
              <Link href="/programs">All programmes</Link>
              {navigation.student.map(item => (
                <Link key={item.href} href={item.href} prefetch={false}>
                  {item.label}
                </Link>
              ))}
            </nav>
          </div>
          <div>
            <h2>Universities</h2>
            <nav aria-label="Universities">
              {navigation.universities.slice(0, 4).map(item => (
                <Link key={item.href} href={item.href} prefetch={false}>
                  {item.label}
                </Link>
              ))}
              <Link href="/universities">All universities</Link>
              <Link href="/compare">Compare universities</Link>
            </nav>
          </div>
          <div>
            <h2>Resources</h2>
            <nav aria-label="Resources">
              <Link href="/news">News &amp; updates</Link>
              <Link href="/blogs">Blogs</Link>
              {navigation.resources.map(item => (
                <Link key={item.href} href={item.href} prefetch={false}>
                  {item.label}
                </Link>
              ))}
            </nav>
          </div>
          <div>
            <h2>Contact</h2>
            <address>
              {settings.contactEmail ? <a href={'mailto:' + settings.contactEmail}>{settings.contactEmail}</a> : null}
              {settings.contactPhone ? <a href={'tel:' + settings.contactPhone}>{settings.contactPhone}</a> : null}
              <Link href="/contact-us">Contact us</Link>
              <Link href={navigation.counsellingHref}>Admission guidance</Link>
              <Link href="/about-us">About us</Link>
              <Link href="/login">Student login</Link>
            </address>
          </div>
        </div>
        <div className="rs-footer-bottom">
          <span>
            © {new Date().getFullYear()} {brandName}. {copyrightText}
          </span>
          <nav aria-label="Policies">
            {legalLinks.map(link => (
              <Link key={`${link.label}:${link.href}`} href={link.href}>
                {link.label}
              </Link>
            ))}
          </nav>
        </div>
      </div>
    </footer>
  );
}
