import Image from 'next/image';
import Link from 'next/link';
import {
  ArrowRight,
  Clock3,
  FileText,
  GraduationCap,
  IndianRupee,
  Star,
} from 'lucide-react';

import { blocksToText } from '@/lib/cms/blocks';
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

const REDUNDANT_HIGHLIGHT_KEY_RE =
  /^(duration|fees?|tuition(?:\s*fee)?|indicative\s*fee|mode|study\s*mode|delivery\s*mode|course\s*mode|level|study\s*level)$/i;
const REDUNDANT_HIGHLIGHT_PREFIX_RE = /^(duration|fees?|mode)\b/i;

function normalizeFactValue(text: string): string {
  return text.toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim();
}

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
  const rawSummary = blocksToText(program.short_description);
  const summary =
    rawSummary ||
    (program.full_name && program.full_name.trim() !== title.trim()
      ? program.full_name
      : program.stream?.name || program.course?.name || null);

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

  const redundantValues = new Set(
    [duration, feeFormatted, mode].filter((v): v is string => Boolean(v)).map(normalizeFactValue)
  );
  const seenPreviews = new Set<string>();
  const highlightPreviews: string[] = [];

  for (const item of program.highlights ?? []) {
    const key = item.key?.trim();
    const value = item.value?.trim();
    if (!key || !value) continue;
    if (REDUNDANT_HIGHLIGHT_KEY_RE.test(key)) continue;

    const combined = `${key}: ${value}`;
    if (REDUNDANT_HIGHLIGHT_PREFIX_RE.test(combined)) continue;

    const normalizedValue = normalizeFactValue(value);
    if (redundantValues.has(normalizedValue)) continue;

    const dedupeKey = normalizeFactValue(combined);
    if (seenPreviews.has(dedupeKey)) continue;
    seenPreviews.add(dedupeKey);
    highlightPreviews.push(combined);
    if (highlightPreviews.length >= 2) break;
  }

  const eligibilityPreviews =
    highlightPreviews.length === 0
      ? (program.eligibilities ?? [])
          .map((item) => item.name?.trim())
          .filter((name): name is string => Boolean(name))
          .slice(0, 2)
      : [];
  const previews = highlightPreviews.length > 0 ? highlightPreviews : eligibilityPreviews;

  const examNames = Array.from(
    new Set(
      (program.exams ?? [])
        .map((exam) => exam.name?.trim())
        .filter((name): name is string => Boolean(name))
    )
  );

  const orgLabel = university
    ? null
    : universities.length > 0
      ? `${universities.length} ${universities.length === 1 ? 'Verified Campus' : 'Verified Campuses'}`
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
        {summary ? <p className="ag-prog-card__subtitle">{summary}</p> : null}
      </div>

      <dl className="ag-prog-card__facts">
        <div>
          <dt>
            <Clock3 size={14} aria-hidden="true" />
            Duration
          </dt>
          <dd>{duration ?? 'Varies'}</dd>
        </div>
        <div>
          <dt>
            <IndianRupee size={14} aria-hidden="true" />
            Indicative fee
          </dt>
          <dd>{feeFormatted ?? 'Varies by campus'}</dd>
        </div>
      </dl>

      {examNames.length > 0 ? (
        <div className="ag-prog-card__exams" aria-label="Accepted entrance exams">
          <span className="ag-prog-card__exams-label">Exams:</span>
          {examNames.slice(0, 3).map((examName) => (
            <span key={examName} className="ag-prog-card__exam-pill">
              {examName}
            </span>
          ))}
          {examNames.length > 3 ? (
            <span className="ag-prog-card__exam-more">+{examNames.length - 3}</span>
          ) : null}
        </div>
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
            {program.view_button_text?.trim() || 'View Programme'}
            <ArrowRight size={15} aria-hidden="true" />
          </Link>
          {program.show_apply_button !== false ? (
            <Link href={applyHref} className="ag-prog-card__secondary">
              {program.apply_button_text?.trim() || 'Get guidance'}
            </Link>
          ) : null}
        </div>
        {syllabusUrl ? (
          <a
            href={syllabusUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="ag-prog-card__syllabus"
          >
            <FileText size={14} aria-hidden="true" />
            Download syllabus
          </a>
        ) : null}
      </footer>
    </article>
  );
}
