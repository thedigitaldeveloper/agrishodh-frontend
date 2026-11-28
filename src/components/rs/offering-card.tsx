import type { ReactNode } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { ArrowRight, Clock3, FileText, IndianRupee, Monitor } from 'lucide-react';
import { formatFee } from '@/lib/format';
import '@/components/program/program-card.css';
import type { Offering } from './home-types';

type OfferingCardItem = Offering & {
  show_apply_button?: boolean | null;
  apply_button_text?: string | null;
  view_button_text?: string | null;
};

/** Compact square institution mark beside a readable university name. */
export function UniversityIdentity({ offering, preview = false, className = '' }: {
  offering: OfferingCardItem;
  preview?: boolean;
  className?: string;
}) {
  return <div className={`rs-offering-identity ${className}`}>
    <div className="rs-offering-logo" data-university={offering.universitySlug} data-logo-kind={offering.cardLogo ? 'mark' : 'wordmark'}>
      {(offering.cardLogo || offering.logo) ? <Image src={offering.cardLogo || offering.logo!} fill sizes="56px" alt="" /> : (
        <span className="rs-offering-initial" aria-hidden="true">{offering.university.split(' ').map(word => word[0]).slice(0, 2).join('')}</span>
      )}
    </div>
    <p className="rs-offering-university-name">{preview ? offering.university : (
      <Link href={'/university/' + encodeURIComponent(offering.universitySlug)}>{offering.university}</Link>
    )}</p>
  </div>;
}

/** A product is a published university/programme pair; styled in the Agrishodh AgriTech Campus card system. */
export function OfferingCard({ offering, preview = false, action, comparison }: {
  offering: OfferingCardItem;
  preview?: boolean;
  action?: ReactNode;
  comparison?: { selected: boolean; disabled: boolean; onChange: () => void; label?: string };
}) {
  const logoSrc = offering.cardLogo || offering.logo;
  const initials = offering.university
    .split(' ')
    .filter(Boolean)
    .map((word) => word[0])
    .slice(0, 2)
    .join('');

  const feeLabel =
    offering.fee !== null && offering.fee !== undefined && Number.isFinite(offering.fee) && offering.fee >= 0
      ? formatFee(offering.fee)
      : null;

  const subtitle =
    offering.fullName && offering.fullName.trim() !== offering.degree.trim()
      ? offering.fullName
      : offering.summary || null;

  const applyHref =
    '/common-application-form?program=' +
    encodeURIComponent(offering.programSlug) +
    '&university=' +
    encodeURIComponent(offering.universitySlug);

  const highlights = (offering.eligibility ?? []).slice(0, 2);

  return (
    <article className="ag-prog-card" data-offering-id={offering.id}>
      <header className="ag-prog-card__header">
        <div
          className="ag-prog-card__mark"
          data-university={offering.universitySlug}
          data-logo-kind={offering.cardLogo ? 'mark' : 'wordmark'}
        >
          {logoSrc ? (
            <Image src={logoSrc} alt="" fill sizes="56px" />
          ) : (
            <span aria-hidden="true">{initials}</span>
          )}
        </div>
        <p className="ag-prog-card__org">
          {preview ? (
            offering.university
          ) : (
            <Link href={'/university/' + encodeURIComponent(offering.universitySlug)}>
              {offering.university}
            </Link>
          )}
        </p>
      </header>

      {offering.level || offering.mode ? (
        <div className="ag-prog-card__badges">
          {offering.level ? (
            <span className="ag-prog-card__badge ag-prog-card__badge--level">{offering.level}</span>
          ) : null}
          {offering.mode ? (
            <span className="ag-prog-card__badge ag-prog-card__badge--mode">{offering.mode}</span>
          ) : null}
        </div>
      ) : null}

      <div className="ag-prog-card__heading">
        <h3>
          {preview ? (
            offering.degree
          ) : (
            <Link
              href={offering.href}
              aria-label={offering.degree + ' at ' + offering.university}
            >
              {offering.degree}
            </Link>
          )}
        </h3>
        {subtitle ? <p className="ag-prog-card__subtitle">{subtitle}</p> : null}
      </div>

      <dl className="ag-prog-card__facts">
        <div>
          <dt>
            <Clock3 size={14} aria-hidden="true" />
            Duration
          </dt>
          <dd>{offering.duration || 'To be confirmed'}</dd>
        </div>
        <div>
          <dt>
            <IndianRupee size={14} aria-hidden="true" />
            Tuition fee
          </dt>
          <dd>{feeLabel ?? 'Check university fees'}</dd>
        </div>
        <div className="ag-prog-card__fact--wide">
          <dt>
            <Monitor size={14} aria-hidden="true" />
            Study mode
          </dt>
          <dd>{offering.mode || 'On-Campus'}</dd>
        </div>
      </dl>

      {highlights.length > 0 ? (
        <ul className="ag-prog-card__highlights" aria-label="Eligibility highlights">
          {highlights.map((item) => (
            <li key={item}>{item}</li>
          ))}
        </ul>
      ) : null}

      <footer className="ag-prog-card__footer">
        <div className="ag-prog-card__actions">
          {action ? (
            <div className="ag-prog-card__custom-action">{action}</div>
          ) : preview ? (
            <a className="ag-prog-card__primary" href="#guidance">
              {offering.view_button_text || 'View fees & eligibility'}
              <ArrowRight size={16} aria-hidden="true" />
            </a>
          ) : (
            <Link className="ag-prog-card__primary" href={offering.href}>
              {offering.view_button_text || 'View fees & eligibility'}
              <ArrowRight size={16} aria-hidden="true" />
            </Link>
          )}

          {!preview && offering.show_apply_button !== false ? (
            <Link className="ag-prog-card__secondary" href={applyHref}>
              {offering.apply_button_text || 'Apply / Enquire'}
            </Link>
          ) : null}

          {offering.syllabus ? (
            <a
              className="ag-prog-card__secondary"
              href={offering.syllabus}
              target="_blank"
              rel="noopener noreferrer"
            >
              <FileText size={14} aria-hidden="true" />
              Syllabus
            </a>
          ) : null}
        </div>

        {comparison ? (
          <label className="ag-prog-card__compare">
            <input
              type="checkbox"
              checked={comparison.selected}
              disabled={comparison.disabled}
              onChange={comparison.onChange}
            />
            {comparison.label || 'Compare this programme'}
          </label>
        ) : null}
      </footer>
    </article>
  );
}
