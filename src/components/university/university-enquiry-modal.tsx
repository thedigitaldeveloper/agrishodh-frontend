'use client';

import { createContext, useCallback, useContext, useEffect, useId, useRef, useState, type ReactNode } from 'react';
import { usePathname } from 'next/navigation';
import { ArrowUpRight, Award, BookOpen, Building2, CheckCircle2, MessageCircle, ShieldCheck, Sprout, X } from 'lucide-react';
import { EnquiryForm } from '@/components/forms/enquiry-form';
import { useSiteSettings } from '@/components/providers/site-settings-provider';
import { BRAND } from '@/lib/brand';
import { WHATSAPP_NUMBER } from '@/lib/env';
import './university-enquiry-modal.css';

const ENQUIRY_SEEN_STORAGE_KEY = 'agrishodh:enquiry-seen';
const SUPPRESSED_AUTO_OPEN_ROUTES = [
  '/login',
  '/register',
  '/forgot-password',
  '/reset-password',
  '/dashboard',
  '/contact-us',
  '/common-application-form',
];
const DEFAULT_TRUST_ITEMS = [
  'ICAR-Aligned Info',
  'Fee & Scholarship Check',
  'Zero Spam Promise',
];
const TRUST_ICONS = [CheckCircle2, Award, ShieldCheck] as const;

function markEnquirySeen() {
  if (typeof window === 'undefined') return;
  try {
    window.sessionStorage.setItem(ENQUIRY_SEEN_STORAGE_KEY, '1');
  } catch {
    // Ignore storage failures in restricted contexts.
  }
}

function hasSeenEnquiryModal(): boolean {
  if (typeof window === 'undefined') return false;
  try {
    return Boolean(window.sessionStorage.getItem(ENQUIRY_SEEN_STORAGE_KEY));
  } catch {
    return false;
  }
}

function isSuppressedRoute(pathname: string | null): boolean {
  if (!pathname) return false;
  return SUPPRESSED_AUTO_OPEN_ROUTES.some(
    (route) => pathname === route || pathname.startsWith(`${route}/`)
  );
}

type Source = 'application-form' | 'counselling' | 'brochure' | 'contact' | 'sidebar';
export interface ModalOpenOptions {
  universitySlug: string;
  universityName: string;
  programSlug?: string;
  programName?: string;
  source?: Source;
  title?: string;
  subtitle?: string;
}
interface EnquiryModalContextValue {
  openModal: (options: ModalOpenOptions) => void;
  closeModal: () => void;
  isOpen: boolean;
  options: ModalOpenOptions | null;
}
const EnquiryModalContext = createContext<EnquiryModalContextValue | null>(null);

export function useEnquiryModal() {
  const context = useContext(EnquiryModalContext);
  if (!context) throw new Error('useEnquiryModal must be used within an EnquiryModalProvider');
  return context;
}

export function useOptionalEnquiryModal() {
  return useContext(EnquiryModalContext);
}

export function EnquiryModalProvider({
  children,
  autoOpenFirstVisit = false,
}: {
  children: ReactNode;
  autoOpenFirstVisit?: boolean;
}) {
  const settings = useSiteSettings() as ReturnType<typeof useSiteSettings> & {
    counsellingDefaultProgram?: string;
    defaultProgramLabel?: string;
    counsellingTrustItems?: string[];
    trustStripItems?: string[];
  };
  const pathname = usePathname();
  const id = useId();
  const dialog = useRef<HTMLDialogElement>(null);
  const [isOpen, setIsOpen] = useState(false);
  const [options, setOptions] = useState<ModalOpenOptions | null>(null);

  const brandName = settings.brandName || BRAND.name;
  const deskName = settings.counsellingDeskName || `${brandName} Admission Desk`;
  const defaultTitle = settings.counsellingModalTitle || 'Plan Your Agriculture Degree & Campus';
  const defaultSubtitle =
    settings.counsellingModalSubtitle ||
    'Compare ICAR-aligned universities, fee structures, scholarships and eligibility with an agriculture advisor.';
  const defaultProgramLabel =
    settings.counsellingDefaultProgram?.trim() ||
    settings.defaultProgramLabel?.trim() ||
    'B.Sc. Agriculture & AgriTech Pathways';
  const configuredTrustItems = settings.counsellingTrustItems ?? settings.trustStripItems;
  const trustItems =
    Array.isArray(configuredTrustItems) && configuredTrustItems.some((item) => typeof item === 'string' && item.trim())
      ? configuredTrustItems.filter((item): item is string => typeof item === 'string' && item.trim().length > 0).slice(0, 3)
      : DEFAULT_TRUST_ITEMS;

  const openModal = useCallback((next: ModalOpenOptions) => {
    markEnquirySeen();
    setOptions(next);
    setIsOpen(true);
  }, []);

  const closeModal = useCallback(() => {
    markEnquirySeen();
    setIsOpen(false);
  }, []);

  useEffect(() => {
    if (!isOpen) return;
    const node = dialog.current;
    if (!node) return;
    const previousFocus = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    if (!node.open) node.showModal();
    node.querySelector<HTMLInputElement>('input:not([type="hidden"])')?.focus();
    return () => {
      node.close();
      document.body.style.overflow = previousOverflow;
      if (previousFocus?.isConnected) previousFocus.focus();
    };
  }, [isOpen]);

  useEffect(() => {
    if (!autoOpenFirstVisit || typeof window === 'undefined') return;
    if (isSuppressedRoute(pathname) || hasSeenEnquiryModal()) return;
    const timer = window.setTimeout(() => {
      if (isSuppressedRoute(pathname) || hasSeenEnquiryModal()) return;
      markEnquirySeen();
      setOptions(current =>
        current ?? {
          universitySlug: '',
          universityName: deskName,
          programName: defaultProgramLabel,
          source: 'counselling',
          title: defaultTitle,
          subtitle: defaultSubtitle,
        }
      );
      setIsOpen(true);
    }, 450);
    return () => window.clearTimeout(timer);
  }, [autoOpenFirstVisit, pathname, deskName, defaultProgramLabel, defaultTitle, defaultSubtitle]);

  const badgeLabel =
    options?.source === 'brochure'
      ? 'Official Programme Prospectus'
      : options?.source === 'application-form'
        ? 'Direct Campus Application Desk'
        : 'AgriTech Campus Advisory';

  const title =
    options?.title ||
    (options?.source === 'brochure'
      ? 'Download Curriculum & Fee Brochure'
      : options?.source === 'application-form'
        ? 'Start Your Admission Enquiry'
        : defaultTitle);

  const rawWa = settings.whatsappNumber || settings.contactPhone || WHATSAPP_NUMBER;
  const digits = rawWa.replace(/\D/g, '');
  const waDigits = digits.length === 10 ? `91${digits}` : digits.length >= 10 ? digits : '';
  const message = encodeURIComponent(
    `Hello ${deskName}, I need admission guidance for ${options?.universityName || 'Agriculture Universities'}${options?.programName ? ' (' + options.programName + ')' : ''}.`
  );
  const universityName = options?.universityName?.trim() || '';
  const programName = options?.programName?.trim() || '';
  const describedBy =
    [universityName ? `${id}-university` : null, programName ? `${id}-course` : null]
      .filter(Boolean)
      .join(' ') || undefined;

  return (
    <EnquiryModalContext.Provider value={{ openModal, closeModal, isOpen, options }}>
      {children}
      <dialog
        ref={dialog}
        className="ag-popup-dialog"
        aria-labelledby={`${id}-title`}
        aria-describedby={describedBy}
        onCancel={event => {
          event.preventDefault();
          closeModal();
        }}
        onClose={closeModal}
        onClick={event => {
          if (event.target !== event.currentTarget) return;
          const box = event.currentTarget.getBoundingClientRect();
          if (event.clientX < box.left || event.clientX > box.right || event.clientY < box.top || event.clientY > box.bottom)
            closeModal();
        }}
      >
        {isOpen && options ? (
          <div className="ag-popup-card">
            <header className="ag-popup-canopy">
              <div className="ag-popup-canopy__top">
                <span className="ag-popup-badge">
                  <Sprout size={14} aria-hidden="true" />
                  {badgeLabel}
                </span>
                <button className="ag-popup-close" type="button" aria-label="Close enquiry popup" onClick={closeModal}>
                  <X size={18} aria-hidden="true" />
                </button>
              </div>

              <h2 id={`${id}-title`} className="ag-popup-title">
                {title}
              </h2>
              <p className="ag-popup-subtitle">{options.subtitle || defaultSubtitle}</p>

              {universityName || programName ? (
                <div className="ag-popup-chips" aria-label="Selected study context">
                  {universityName ? (
                    <div className="ag-popup-chip" id={`${id}-university`}>
                      <Building2 size={14} aria-hidden="true" />
                      <span>{universityName}</span>
                    </div>
                  ) : null}
                  {programName ? (
                    <div className="ag-popup-chip ag-popup-chip--accent" id={`${id}-course`}>
                      <BookOpen size={14} aria-hidden="true" />
                      <span>{programName}</span>
                    </div>
                  ) : null}
                </div>
              ) : null}
            </header>

            {trustItems.length > 0 ? (
              <div className="ag-popup-trust-strip" aria-label="Advisory highlights">
                {trustItems.map((item, index) => {
                  const Icon = TRUST_ICONS[index % TRUST_ICONS.length];
                  return (
                    <span key={`${item}-${index}`}>
                      <Icon size={13} aria-hidden="true" />
                      {item}
                    </span>
                  );
                })}
              </div>
            ) : null}

            <div className="ag-popup-body">
              <EnquiryForm
                key={[options.universitySlug, options.programSlug, options.programName, options.source].join(':')}
                source={options.source || 'counselling'}
                universitySlug={options.universitySlug}
                programSlug={options.programSlug}
                courseName={options.programName}
                compact
                submitLabel={
                  options.source === 'brochure'
                    ? 'Get Instant Brochure'
                    : options.source === 'application-form'
                      ? 'Submit Campus Enquiry'
                      : 'Request Free Callback'
                }
              />

              {waDigits ? (
                <div className="ag-popup-wa-bar">
                  <div className="ag-popup-wa-bar__copy">
                    <strong>Want an instant response?</strong>
                    <span>Connect directly with the {brandName} admission desk</span>
                  </div>
                  <a
                    href={`https://wa.me/${waDigits}?text=${message}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="ag-popup-wa-btn"
                  >
                    <MessageCircle size={15} aria-hidden="true" />
                    WhatsApp Desk
                    <ArrowUpRight size={14} aria-hidden="true" />
                    <span className="sr-only"> (opens in a new tab)</span>
                  </a>
                </div>
              ) : null}
            </div>
          </div>
        ) : null}
      </dialog>
    </EnquiryModalContext.Provider>
  );
}
