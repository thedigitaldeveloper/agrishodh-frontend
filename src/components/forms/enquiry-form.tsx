'use client';

import { useActionState, useEffect, useId, useRef, useState } from 'react';
import Link from 'next/link';
import { AlertCircle, ArrowRight, Check, LoaderCircle, Mail, MapPin, Phone, User } from 'lucide-react';
import { submitEnquiry } from '@/lib/actions';
import { BRAND } from '@/lib/brand';
import { IDLE, type FormState } from '@/lib/form-state';
import { useSiteSettings } from '@/components/providers/site-settings-provider';
import './enquiry-form.css';

type Source = 'application-form' | 'counselling' | 'brochure' | 'contact' | 'sidebar';
export interface EnquiryFormProps {
  source?: Source;
  universitySlug?: string;
  programSlug?: string;
  courseName?: string;
  submitLabel?: string;
  compact?: boolean;
  onSuccessNavigate?: () => void;
}
const errors: Record<string, string> = {
  name: 'Enter your full name (at least 2 characters).',
  phone: 'Enter a valid 10-digit mobile number.',
  email: 'Enter a valid email address.',
  consent: 'Please accept the consent terms to proceed.',
};
const fields = [
  { name: 'name', label: 'Student full name', type: 'text', auto: 'name', placeholder: 'e.g. Aarav Verma', max: 120, required: true, icon: User },
  { name: 'phone', label: 'Mobile number', type: 'tel', auto: 'tel', placeholder: '10-digit mobile number', max: 20, required: true, icon: Phone },
  { name: 'email', label: 'Email ID', type: 'email', auto: 'email', placeholder: 'Enter your email address', max: 180, required: true, icon: Mail },
  { name: 'city', label: 'State / City', type: 'text', auto: 'address-level2', placeholder: 'e.g. Hisar, Haryana', max: 80, required: false, icon: MapPin },
] as const;

export function EnquiryForm({
  source = 'application-form',
  universitySlug,
  programSlug,
  courseName,
  submitLabel = 'Request Free Guidance',
  compact = false,
  onSuccessNavigate,
}: EnquiryFormProps) {
  const id = useId();
  const settings = useSiteSettings();
  const brandName = settings.brandName || BRAND.name;
  const deskName = settings.counsellingDeskName || `${brandName} Desk`;
  const form = useRef<HTMLFormElement>(null);
  const summary = useRef<HTMLDivElement>(null);
  const success = useRef<HTMLDivElement>(null);
  const [values, setValues] = useState({ name: '', phone: '', email: '', city: '', message: '' });
  const [consent, setConsent] = useState(false);
  const [state, action, pending] = useActionState<FormState, FormData>(submitEnquiry, IDLE);
  const [dismissed, setDismissed] = useState<{ state: FormState; fields: string[] } | null>(null);
  const invalid = (field: string) =>
    state.status === 'error' &&
    Boolean(state.invalid?.includes(field)) &&
    !(dismissed?.state === state && dismissed.fields.includes(field));
  const invalidFields = (state.invalid || []).filter(invalid);
  const hasError = state.status === 'error' && (!state.invalid?.length || invalidFields.length > 0);
  const edit = (field: string) =>
    setDismissed(current => ({
      state,
      fields: current?.state === state ? [...new Set([...current.fields, field])] : [field],
    }));

  useEffect(() => {
    if (state.status === 'success') {
      success.current?.focus();
      return;
    }
    if (state.status !== 'error') return;
    const target = state.invalid?.[0] ? form.current?.elements.namedItem(state.invalid[0]) : null;
    if (target instanceof HTMLElement) target.focus();
    else summary.current?.focus();
  }, [state]);

  if (state.status === 'success') {
    return (
      <div ref={success} tabIndex={-1} className="ag-lead-success" role="status">
        <span className="ag-lead-success__badge">
          <Check size={24} aria-hidden="true" />
        </span>
        <h3>Enquiry Registered with {deskName}</h3>
        <p>{state.message}</p>
        <Link href="/#universities" className="ag-lead-success__link" onClick={() => onSuccessNavigate?.()}>
          Browse ICAR &amp; partner campuses
          <ArrowRight size={15} aria-hidden="true" />
        </Link>
      </div>
    );
  }

  return (
    <form ref={form} className="ag-lead-form w-full min-w-0" action={action} noValidate aria-busy={pending}>
      <input type="hidden" name="source" value={source} />
      <input type="text" name="website" tabIndex={-1} autoComplete="off" aria-hidden="true" className="hidden" />
      {universitySlug ? <input type="hidden" name="university" value={universitySlug} /> : null}
      {programSlug ? (
        <input type="hidden" name="program" value={programSlug} />
      ) : courseName ? (
        <input type="hidden" name="course" value={courseName} />
      ) : null}

      {hasError ? (
        <div ref={summary} className="ag-lead-errors" role="alert" tabIndex={-1}>
          <AlertCircle size={18} aria-hidden="true" />
          <div>
            <strong>{invalidFields.length ? 'Please check the highlighted details:' : 'Could not submit your request.'}</strong>
            {invalidFields.length ? (
              <ul>
                {invalidFields.map(field => (
                  <li key={field}>
                    <a
                      href={`#${id}-${field}`}
                      onClick={event => {
                        event.preventDefault();
                        const target = form.current?.elements.namedItem(field);
                        if (target instanceof HTMLElement) target.focus();
                      }}
                    >
                      {errors[field] || state.message}
                    </a>
                  </li>
                ))}
              </ul>
            ) : (
              <p>{state.message}</p>
            )}
          </div>
        </div>
      ) : null}

      <div className="ag-lead-grid">
        {fields.map(field => {
          const Icon = field.icon;
          const isPhone = field.name === 'phone';
          return (
            <div className="ag-lead-field" key={field.name}>
              <label htmlFor={`${id}-${field.name}`}>
                <span>{field.label}</span>
                <em className={field.required ? 'is-req' : 'is-opt'}>{field.required ? 'Required' : 'Optional'}</em>
              </label>
              <div className={'ag-lead-input-shell' + (isPhone ? ' is-phone' : '') + (invalid(field.name) ? ' is-invalid' : '')}>
                {isPhone ? (
                  <span className="ag-lead-phone-code" aria-hidden="true">
                    +91
                  </span>
                ) : (
                  <span className="ag-lead-input-icon" aria-hidden="true">
                    <Icon size={15} />
                  </span>
                )}
                <input
                  id={`${id}-${field.name}`}
                  name={field.name}
                  type={field.type}
                  autoComplete={field.auto}
                  inputMode={isPhone ? 'tel' : field.name === 'email' ? 'email' : 'text'}
                  required={field.required}
                  minLength={field.name === 'name' ? 2 : undefined}
                  maxLength={field.max}
                  disabled={pending}
                  placeholder={field.placeholder}
                  value={values[field.name]}
                  aria-invalid={invalid(field.name)}
                  aria-describedby={invalid(field.name) ? `${id}-${field.name}-error` : undefined}
                  onChange={event => {
                    setValues(current => ({ ...current, [field.name]: event.target.value }));
                    edit(field.name);
                  }}
                />
              </div>
              {invalid(field.name) ? (
                <p className="ag-lead-field-error" id={`${id}-${field.name}-error`}>
                  {errors[field.name]}
                </p>
              ) : null}
            </div>
          );
        })}
      </div>

      {!compact ? (
        <div className="ag-lead-field ag-lead-message">
          <label htmlFor={`${id}-message`}>
            <span>Academic background or question</span>
            <em className="is-opt">Optional</em>
          </label>
          <textarea
            id={`${id}-message`}
            name="message"
            rows={3}
            maxLength={1800}
            disabled={pending}
            placeholder="Share your 12th stream (PCB/PCM/Agri), preferred state, or scholarship question"
            value={values.message}
            onChange={event => setValues(current => ({ ...current, message: event.target.value }))}
          />
        </div>
      ) : null}

      <div className="ag-lead-consent">
        <label htmlFor={`${id}-consent`}>
          <input
            id={`${id}-consent`}
            type="checkbox"
            name="consent"
            required
            checked={consent}
            disabled={pending}
            aria-invalid={invalid('consent')}
            aria-describedby={invalid('consent') ? `${id}-consent-error` : undefined}
            onChange={event => {
              setConsent(event.target.checked);
              edit('consent');
            }}
          />
          <span>
            Authorise {brandName} advisors to share degree fees, eligibility &amp; counselling updates via Call/WhatsApp (
            <Link href="/privacy-policy" target="_blank" rel="noopener noreferrer">
              Privacy Policy
            </Link>
            ).
          </span>
        </label>
        {invalid('consent') ? (
          <p className="ag-lead-field-error" id={`${id}-consent-error`}>
            {errors.consent}
          </p>
        ) : null}
      </div>

      <button className="ag-lead-submit" type="submit" disabled={pending}>
        {pending ? (
          <>
            <LoaderCircle className="ag-lead-spinner" size={17} aria-hidden="true" />
            <span>Registering request…</span>
          </>
        ) : (
          <>
            <span>{submitLabel}</span>
            <span className="ag-lead-submit__arrow" aria-hidden="true">
              <ArrowRight size={15} />
            </span>
          </>
        )}
      </button>
    </form>
  );
}
