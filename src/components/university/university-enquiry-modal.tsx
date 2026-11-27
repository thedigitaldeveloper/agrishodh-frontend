'use client';

import { createContext, useCallback, useContext, useEffect, useId, useRef, useState, type ReactNode } from 'react';
import { ArrowUpRight, Award, BookOpen, Building2, CheckCircle2, MessageCircle, ShieldCheck, Sprout, X } from 'lucide-react';
import { EnquiryForm } from '@/components/forms/enquiry-form';
import { useSiteSettings } from '@/components/providers/site-settings-provider';
import { BRAND } from '@/lib/brand';
import './university-enquiry-modal.css';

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
  const settings = useSiteSettings();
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

  const openModal = useCallback((next: ModalOpenOptions) => {
    setOptions(next);
    setIsOpen(true);
  }, []);

  const closeModal = useCallback(() => setIsOpen(false), []);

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
    const timer = window.setTimeout(() => {
      setOptions(current =>
        current ?? {
          universitySlug: '',
          universityName: deskName,
          programName: 'B.Sc. Agriculture & AgriTech Pathways',
          source: 'counselling',
          title: defaultTitle,
          subtitle: defaultSubtitle,
        }
      );
      setIsOpen(true);
    }, 450);
    return () => window.clearTimeout(timer);
  }, [autoOpenFirstVisit, deskName, defaultTitle, defaultSubtitle]);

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

  const rawWa =
    settings.whatsappNumber ||
    settings.contactPhone ||
    (typeof process !== 'undefined' ? process.env?.NEXT_PUBLIC_WHATSAPP_NUMBER || '' : '');
  const digits = rawWa.replace(/\D/g, '');
  const waDigits = digits.length === 10 ? `91${digits}` : digits.length >= 10 ? digits : '';
  const message = encodeURIComponent(
    `Hello ${deskName}, I need admission guidance for ${options?.universityName || 'Agriculture Universities'}${options?.programName ? ' (' + options.programName + ')' : ''}.`
  );

  return (
    <EnquiryModalContext.Provider value={{ openModal, closeModal, isOpen, options }}>
      {children}
      <dialog
        ref={dialog}
        className="ag-popup-dialog"
        aria-labelledby={`${id}-title`}
        aria-describedby={options?.programName ? `${id}-university ${id}-course` : `${id}-university`}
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

              <div className="ag-popup-chips" aria-label="Selected study context">
                <div className="ag-popup-chip" id={`${id}-university`}>
                  <Building2 size={14} aria-hidden="true" />
                  <span>{options.universityName}</span>
                </div>
                {options.programName ? (
                  <div className="ag-popup-chip ag-popup-chip--accent" id={`${id}-course`}>
                    <BookOpen size={14} aria-hidden="true" />
                    <span>{options.programName}</span>
                  </div>
                ) : null}
              </div>
            </header>

            <div className="ag-popup-trust-strip" aria-label="Advisory highlights">
              <span>
                <CheckCircle2 size={13} aria-hidden="true" />
                ICAR-Aligned Info
              </span>
              <span>
                <Award size={13} aria-hidden="true" />
                Fee &amp; Scholarship Check
              </span>
              <span>
                <ShieldCheck size={13} aria-hidden="true" />
                Zero Spam Promise
              </span>
            </div>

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
