import Image from 'next/image';
import Link from 'next/link';
import {
  ArrowRight,
  Building2,
  Clock3,
  FileText,
  GraduationCap,
  IndianRupee,
  Monitor,
  Star,
} from 'lucide-react';

import { mediaUrl, resolveThumbnail } from '@/lib/cms/media';
import { offeringHref } from '@/lib/cms/paths';
import type { ProgramCard as Program } from '@/lib/cms/repositories/program';
import type { Highlight, Taxonomy } from '@/lib/cms/repositories/university';
import type { Media } from '@/lib/cms/types';
import { formatFee } from '@/lib/format';
import { durationLabel } from './program-facts';
import './program-card.css';

type ProgramCardInput = Program & {
  highlights?: Highlight[];
  eligibilities?: Taxonomy[];
  syllabus?: Media | null;
};

/** University-led or stream-led programme card aligned with the Agrishodh AgriTech Campus theme. */
export function ProgramCard({ program }: { program: ProgramCardInput }) {
  const universities = program.universities ?? [];
  const university = universities.length === 1 ? universities[0] : null;
  const href = university
    ? offeringHref(university, program.slug)
    : '/' + encodeURIComponent(program.slug);

  const uniLogo = university
    ? resolveThumbnail(university.card_logo || university.logo, 96, university.name)
    : null;
  const programIcon = !uniLogo
    ? resolveThumbnail(program.program_icon || program.course?.icon, 96, program.name)
    : null;
  const mark = uniLogo || programIcon;

  const title = program.name || program.course?.name || 'Agriculture Programme';
  const subtitle =
    program.full_name && program.full_name.trim() !== title.trim()
      ? program.full_name
      : program.stream?.name || program.course?.name || null;

  const level = program.course?.level?.name ?? null;
  const mode = program.course_mode?.name ?? null;
  const accentTag = program.tag?.name || program.course_type?.name || null;

  const ratingRaw = program.rating == null ? null : Number(program.rating);
  const rating =
    ratingRaw !== null && Number.isFinite(ratingRaw) && ratingRaw > 0 && ratingRaw <= 5
      ? ratingRaw
      : null;

  const feeFormatted = formatFee(program.fee);
  const duration = durationLabel(program) || null;
  const syllabusUrl = mediaUrl(program.syllabus?.url);
  const applyHref =
    '/common-application-form?program=' +
    encodeURIComponent(program.slug) +
    (university ? '&university=' + encodeURIComponent(university.slug) : '');

  const highlightPreviews = (program.highlights ?? [])
    .filter((item) => item.key && item.value)
    .slice(0, 2)
    .map((item) => `${item.key}: ${item.value}`);
  const eligibilityPreviews =
    highlightPreviews.length === 0
      ? (program.eligibilities ?? []).slice(0, 2).map((item) => item.name).filter(Boolean)
      : [];
  const previews = highlightPreviews.length > 0 ? highlightPreviews : eligibilityPreviews;
  const orgLabel = university
    ? null
    : universities.length > 1
      ? `${universities.length} Partner Universities`
      : program.stream?.name || program.course?.name || null;

  return (
    <article className="ag-prog-card" data-program-card={program.slug}>
      <header className="ag-prog-card__header">
        <div
          className="ag-prog-card__mark"
          data-logo-kind={university?.card_logo ? 'mark' : 'wordmark'}
        >
          {mark ? (
            <Image src={mark.src} alt="" width={48} height={48} />
          ) : (
            <GraduationCap size={24} strokeWidth={1.6} aria-hidden="true" />
          )}
        </div>
        {university || orgLabel ? (
          <p className="ag-prog-card__org">
            {university ? (
              <Link href={'/university/' + encodeURIComponent(university.slug)}>
                {university.name}
              </Link>
            ) : (
              orgLabel
            )}
          </p>
        ) : null}
        {rating !== null ? (
          <span className="ag-prog-card__rating" aria-label={`Rated ${rating.toFixed(1)} out of 5`}>
            <Star size={12} fill="currentColor" aria-hidden="true" />
            {rating.toFixed(1)}
          </span>
        ) : null}
      </header>

      {level || mode || accentTag ? (
        <div className="ag-prog-card__badges">
          {level ? <span className="ag-prog-card__badge ag-prog-card__badge--level">{level}</span> : null}
          {mode ? <span className="ag-prog-card__badge ag-prog-card__badge--mode">{mode}</span> : null}
          {accentTag ? <span className="ag-prog-card__badge ag-prog-card__badge--accent">{accentTag}</span> : null}
        </div>
      ) : null}

      <div className="ag-prog-card__heading">
        <h3>
          <Link href={href}>{title}</Link>
        </h3>
        {subtitle ? <p className="ag-prog-card__subtitle">{subtitle}</p> : null}
      </div>

      {duration || feeFormatted || universities.length > 0 || mode ? (
        <dl className="ag-prog-card__facts">
          {duration ? (
            <div>
              <dt>
                <Clock3 size={14} aria-hidden="true" />
                Duration
              </dt>
              <dd>{duration}</dd>
            </div>
          ) : null}
          <div>
            <dt>
              <IndianRupee size={14} aria-hidden="true" />
              Tuition fee
            </dt>
            <dd>{feeFormatted ?? 'Check university fees'}</dd>
          </div>
          {universities.length > 0 ? (
            <div className="ag-prog-card__fact--wide">
              <dt>
                <Building2 size={14} aria-hidden="true" />
                Partner universities
              </dt>
              <dd>
                {universities.length === 1
                  ? universities[0].name
                  : `${universities.length} verified campuses`}
              </dd>
            </div>
          ) : mode ? (
            <div className="ag-prog-card__fact--wide">
              <dt>
                <Monitor size={14} aria-hidden="true" />
                Study mode
              </dt>
              <dd>{mode}</dd>
            </div>
          ) : null}
        </dl>
      ) : null}

      {previews.length > 0 ? (
        <ul className="ag-prog-card__highlights" aria-label="Programme highlights">
          {previews.map((text) => (
            <li key={text}>{text}</li>
          ))}
        </ul>
      ) : null}

      <footer className="ag-prog-card__footer">
        <div className="ag-prog-card__actions">
          <Link href={href} className="ag-prog-card__primary">
            {program.view_button_text || 'View programme'}
            <ArrowRight size={16} aria-hidden="true" />
          </Link>
          {program.show_apply_button !== false ? (
            <Link href={applyHref} className="ag-prog-card__secondary">
              {program.apply_button_text || 'Apply / Enquire'}
            </Link>
          ) : null}
          {syllabusUrl ? (
            <a
              href={syllabusUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="ag-prog-card__secondary"
            >
              <FileText size={14} aria-hidden="true" />
              Syllabus
            </a>
          ) : null}
        </div>
      </footer>
    </article>
  );
}
