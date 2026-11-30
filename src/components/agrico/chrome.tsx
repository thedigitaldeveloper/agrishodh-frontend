'use client';

import { useEffect, useRef, useState, type ReactNode } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { ArrowRight, ChevronDown, Globe, Menu, Search, X } from 'lucide-react';
import { useSiteSettings } from '@/components/providers/site-settings-provider';
import { useOptionalEnquiryModal } from '@/components/university/university-enquiry-modal';
import { BRAND } from '@/lib/brand';
import { isUnoptimizableAsset } from '@/lib/cms/media';
import { resolveLink } from '@/lib/links';
import './agrico.css';

function NavAnchor({
  rawHref,
  className,
  ariaLabel,
  onClick,
  onMouseEnter,
  onFocus,
  children,
}: {
  rawHref: string;
  className?: string;
  ariaLabel?: string;
  onClick?: () => void;
  onMouseEnter?: () => void;
  onFocus?: () => void;
  children: ReactNode;
}) {
  const resolved = resolveLink(rawHref);
  if (!resolved) return null;
  if (resolved.external) {
    return (
      <a
        href={resolved.href}
        target="_blank"
        rel="noopener noreferrer"
        className={className}
        aria-label={ariaLabel}
        onClick={onClick}
        onMouseEnter={onMouseEnter}
        onFocus={onFocus}
      >
        {children}
      </a>
    );
  }
  return (
    <Link
      href={resolved.href}
      className={className}
      aria-label={ariaLabel}
      onClick={onClick}
      onMouseEnter={onMouseEnter}
      onFocus={onFocus}
    >
      {children}
    </Link>
  );
}

export function AgrishodhBrand({ inverse = false }: { inverse?: boolean }) {
  const settings = useSiteSettings();
  const brandName = settings.brandName || BRAND.name;
  const brandTagline = settings.brandTagline;
  const logoSrc = inverse ? settings.logoInverseUrl || BRAND.logoInverse : settings.logoUrl;

  if (logoSrc) {
    return (
      <span className={'ag-brand' + (inverse ? ' ag-brand--inverse' : '')}>
        <Image
          src={logoSrc}
          alt={brandName}
          width={180}
          height={38}
          className="h-8 w-auto max-w-[132px] object-contain min-[701px]:h-9 min-[701px]:max-w-[180px]"
          unoptimized={isUnoptimizableAsset(logoSrc) || !logoSrc.startsWith('/')}
        />
      </span>
    );
  }

  return (
    <span className={'ag-brand' + (inverse ? ' ag-brand--inverse' : '')}>
      {settings.brandMarkUrl ? (
        <Image
          src={settings.brandMarkUrl}
          alt=""
          aria-hidden="true"
          width={37}
          height={38}
          className="h-[38px] w-[37px] shrink-0 object-contain"
          unoptimized={isUnoptimizableAsset(settings.brandMarkUrl) || !settings.brandMarkUrl.startsWith('/')}
        />
      ) : (
        <svg viewBox="0 0 42 42" fill="none" aria-hidden="true">
          <path
            d="M21 36c-5-5-11-7-18-6V9c7-1 13 1 18 6m0 21c5-5 11-7 18-6V9c-7-1-13 1-18 6v21Z"
            stroke="currentColor"
            strokeWidth="2.1"
            strokeLinejoin="round"
          />
          <path d="M7 13v13c5 0 9 2 11 4M35 13v13c-5 0-9 2-11 4" stroke="currentColor" strokeWidth="1.5" />
          <path d="M21 14V6m0 3c-5 0-7-3-7-7 5 0 7 3 7 7Zm1-3c0-4 3-6 7-6 0 4-3 7-7 7" fill="currentColor" />
        </svg>
      )}
      <span>
        <strong>{brandName.toLowerCase()}</strong>
        {brandTagline ? <small>{brandTagline}</small> : null}
      </span>
    </span>
  );
}

function AgricoHeader() {
  const pathname = usePathname();
  const router = useRouter();
  const settings = useSiteSettings();
  const enquiryModal = useOptionalEnquiryModal();
  const [menuOpen, setMenuOpen] = useState(false);
  const [openNav, setOpenNav] = useState<string | null>(null);
  const menuRef = useRef<HTMLDialogElement>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const desktopNavRef = useRef<HTMLElement>(null);

  const brandName = settings.brandName || BRAND.name;
  const navItems = settings.headerNav ?? [];
  const searchPlaceholder = settings.searchPlaceholder || 'Search programmes, universities…';
  const ctaLabel = settings.headerCtaLabel || 'Talk to a counsellor';
  const isDashboard = pathname.startsWith('/dashboard');
  const accountHref = isDashboard ? '/dashboard' : '/login';
  const accountLabel = isDashboard ? 'Dashboard' : settings.headerSignInLabel || 'Sign in';
  const mobileAccountLabel = isDashboard ? 'Dashboard' : settings.headerSignInLabel || 'Student sign in';

  useEffect(() => {
    const dialog = menuRef.current;
    if (menuOpen && dialog && !dialog.open) dialog.showModal();
    if (!menuOpen && dialog?.open) dialog.close();
    if (!menuOpen) return;
    const previous = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = previous;
    };
  }, [menuOpen]);

  useEffect(() => {
    if (!openNav) return;
    const handlePointerDown = (event: PointerEvent) => {
      if (desktopNavRef.current && !desktopNavRef.current.contains(event.target as Node)) {
        setOpenNav(null);
      }
    };
    document.addEventListener('pointerdown', handlePointerDown);
    return () => document.removeEventListener('pointerdown', handlePointerDown);
  }, [openNav]);

  const closeMenu = () => {
    setMenuOpen(false);
    triggerRef.current?.focus();
  };

  const openCounsellingModal = (sourceTitle: string) => {
    if (enquiryModal) {
      enquiryModal.openModal({
        universitySlug: '',
        universityName: settings.counsellingDeskName || `${brandName} Admission Desk`,
        programName: settings.defaultEnquiryProgramLabel || 'Agriculture & AgriTech Degree Guidance',
        source: 'counselling',
        title: settings.counsellingModalTitle,
        subtitle: settings.counsellingModalSubtitle,
      });
    } else if (pathname === '/') {
      window.dispatchEvent(new CustomEvent('agrishodh:open-enquiry', { detail: { sourceTitle } }));
    } else {
      router.push('/#guidance');
    }
  };

  return (
    <header
      className="ag-header"
      onKeyDown={event => {
        if (event.key === 'Escape') setOpenNav(null);
      }}
    >
      <div className="ag-container ag-header__inner">
        <Link href="/" aria-label={`${brandName} home`} className="ag-brand-link min-w-0 shrink">
          <AgrishodhBrand />
        </Link>

        <nav
          ref={desktopNavRef}
          className="ag-desktop-nav"
          aria-label="Main navigation"
          onMouseLeave={() => setOpenNav(null)}
          onBlurCapture={event => {
            if (!event.currentTarget.contains(event.relatedTarget as Node | null)) {
              setOpenNav(null);
            }
          }}
        >
          {navItems.map(item => {
            const resolvedTop = resolveLink(item.href);
            if (!resolvedTop) return null;
            const validSubs = (item.items ?? []).filter(sub => Boolean(resolveLink(sub.href)));
            const hasItems = validSubs.length > 0;
            return (
              <div className="ag-nav-item" key={`${item.label}:${item.href}`}>
                <NavAnchor
                  rawHref={item.href}
                  onMouseEnter={() => setOpenNav(hasItems ? item.label : null)}
                  onFocus={() => setOpenNav(hasItems ? item.label : null)}
                  onClick={() => setOpenNav(null)}
                >
                  {item.label}
                </NavAnchor>
                {hasItems && (
                  <button
                    type="button"
                    className="ag-nav-toggle"
                    aria-label={`Show ${item.label} links`}
                    aria-expanded={openNav === item.label}
                    onClick={() => setOpenNav(openNav === item.label ? null : item.label)}
                  >
                    <ChevronDown size={12} />
                  </button>
                )}
                {hasItems && openNav === item.label && (
                  <div
                    className="ag-nav-dropdown"
                    onKeyDown={event => {
                      if (event.key === 'Escape') setOpenNav(null);
                    }}
                  >
                    {validSubs.map(sub => (
                      <NavAnchor
                        key={`${sub.label}:${sub.href}`}
                        rawHref={sub.href}
                        onClick={() => setOpenNav(null)}
                      >
                        {sub.label}
                        <ArrowRight size={14} />
                      </NavAnchor>
                    ))}
                  </div>
                )}
              </div>
            );
          })}
        </nav>

        <form action="/search" className="ag-header-search" role="search">
          <Search size={15} />
          <input name="q" aria-label="Search programmes and universities" placeholder={searchPlaceholder} />
        </form>

        <Link href={accountHref} className="ag-sign-in">
          {accountLabel}
        </Link>

        <button
          type="button"
          className="ag-button ag-header-cta"
          onClick={() => openCounsellingModal('Header Counselling')}
        >
          {ctaLabel}
        </button>

        <button
          ref={triggerRef}
          type="button"
          className="ag-mobile-trigger ag-icon-button"
          aria-label="Open navigation"
          aria-expanded={menuOpen}
          aria-controls="ag-mobile-menu"
          onClick={() => setMenuOpen(true)}
        >
          <Menu size={23} />
        </button>
      </div>

      <dialog
        ref={menuRef}
        id="ag-mobile-menu"
        className="ag-mobile-menu w-full max-w-full overflow-x-hidden"
        aria-label="Navigation"
        onCancel={closeMenu}
        onClose={() => setMenuOpen(false)}
        onClick={event => {
          if (event.target === event.currentTarget) closeMenu();
        }}
      >
        <div className="ag-mobile-menu__top">
          <Link href="/" aria-label={`${brandName} home`} onClick={closeMenu}>
            <AgrishodhBrand />
          </Link>
          <button type="button" className="ag-icon-button" aria-label="Close navigation" onClick={closeMenu}>
            <X size={22} />
          </button>
        </div>

        <form action="/search" role="search" className="ag-mobile-search" onSubmit={closeMenu}>
          <input name="q" placeholder={searchPlaceholder} aria-label="Mobile search" />
          <button type="submit" className="ag-icon-button" aria-label="Search">
            <Search size={19} />
          </button>
        </form>

        <nav aria-label="Mobile navigation">
          {navItems.map(item => {
            if (!resolveLink(item.href)) return null;
            const validSubs = (item.items ?? []).filter(sub => Boolean(resolveLink(sub.href)));
            return (
              <div key={`${item.label}:${item.href}`}>
                <NavAnchor rawHref={item.href} onClick={closeMenu}>
                  {item.label}
                  <ArrowRight size={17} />
                </NavAnchor>
                {validSubs.length > 0 && (
                  <div className="ag-mobile-sublinks">
                    {validSubs.map(sub => (
                      <NavAnchor key={`${sub.label}:${sub.href}`} rawHref={sub.href} onClick={closeMenu}>
                        {sub.label}
                      </NavAnchor>
                    ))}
                  </div>
                )}
              </div>
            );
          })}
        </nav>

        <div className="mt-4 flex flex-col gap-2.5">
          <button
            type="button"
            className="ag-button w-full justify-center"
            onClick={() => {
              closeMenu();
              openCounsellingModal('Mobile Nav Counselling');
            }}
          >
            <span>{ctaLabel}</span>
            <ArrowRight size={16} />
          </button>
          <Link className="ag-button ag-button--outline w-full justify-center" href={accountHref} onClick={closeMenu}>
            <span>{mobileAccountLabel}</span>
            <ArrowRight size={16} />
          </Link>
        </div>
      </dialog>
    </header>
  );
}

function AgricoFooter() {
  const settings = useSiteSettings();
  const brandName = settings.brandName || BRAND.name;
  const footerColumns = settings.footerColumns ?? [];
  const legalLinks = settings.footerLegalLinks ?? [];
  const resourceLink = settings.footerResourceLink;
  const resolvedResource = resolveLink(resourceLink?.href);
  const copyrightText = settings.copyrightText;

  return (
    <footer className="ag-footer overflow-x-clip">
      <div className="ag-container ag-footer__grid">
        <div className="col-span-full flex flex-col gap-2 min-[961px]:col-span-1">
          <Link href="/" aria-label={`${brandName} home`}>
            <AgrishodhBrand inverse />
          </Link>
          {settings.footerTagline ? (
            <p className="mt-1 max-w-[260px] text-[12.5px] leading-relaxed text-[#d5e4da]">
              {settings.footerTagline}
            </p>
          ) : null}
          {settings.contactEmail || settings.contactPhone || settings.officeAddress ? (
            <address className="mt-1 flex flex-col gap-1.5 text-[12.5px] leading-snug text-[#d5e4da] not-italic">
              {settings.contactEmail ? (
                <a href={`mailto:${settings.contactEmail}`} className="text-[#d5e4da] hover:text-white">
                  {settings.contactEmail}
                </a>
              ) : null}
              {settings.contactPhone ? (
                <a
                  href={`tel:${settings.contactPhone.replace(/[^\d+]/g, '') || settings.contactPhone}`}
                  className="text-[#d5e4da] hover:text-white"
                >
                  {settings.contactPhone}
                </a>
              ) : null}
              {settings.officeAddress ? <span>{settings.officeAddress}</span> : null}
            </address>
          ) : null}
        </div>

        {footerColumns.map(column => (
          <div key={column.title}>
            <h2>{column.title}</h2>
            {(column.links ?? []).map(link => (
              <NavAnchor key={`${link.label}:${link.href}`} rawHref={link.href}>
                {link.label}
              </NavAnchor>
            ))}
          </div>
        ))}

        <div className="ag-footer__end">
          {resolvedResource ? (
            <NavAnchor
              rawHref={resolvedResource.href}
              className="ag-footer-resource"
              ariaLabel={resourceLink?.label || 'Official education resources'}
            >
              <Globe size={20} />
            </NavAnchor>
          ) : null}
          <p suppressHydrationWarning>
            © {new Date().getFullYear()} {brandName}.
            {copyrightText ? (
              <>
                <br />
                {copyrightText}
              </>
            ) : null}
          </p>
          {legalLinks.length > 0 ? (
            <div className="ag-footer__legal">
              {legalLinks.map(link => (
                <NavAnchor key={`${link.label}:${link.href}`} rawHref={link.href}>
                  {link.label}
                </NavAnchor>
              ))}
            </div>
          ) : null}
        </div>
      </div>
    </footer>
  );
}

export function AgricoSiteChrome({ children }: { children: ReactNode }) {
  return (
    <>
      <AgricoHeader />
      <main id="main" className="flex-1">
        {children}
      </main>
      <AgricoFooter />
    </>
  );
}
