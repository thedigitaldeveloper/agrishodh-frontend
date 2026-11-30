'use client';

import { useMemo, useState } from 'react';
import Link from 'next/link';
import {
  ArrowLeftRight,
  ArrowRight,
  Award,
  Building2,
  Calendar,
  CalendarClock,
  CheckCircle2,
  MapPin,
  MessageSquare,
  Quote,
  X,
} from 'lucide-react';
import type { ExamCard } from '@/lib/cms/repositories/exam';
import type { SectionHeaderConfig } from '@/lib/cms/repositories/home';
import type { Answer, QuestionCard } from '@/lib/cms/repositories/qna';
import type { ScholarshipCard } from '@/lib/cms/repositories/scholarship';
import type { TestimonialCard } from '@/lib/cms/repositories/testimonial';
import { resolveLink } from '@/lib/links';

function formatShortDate(value: string | null | undefined): string | null {
  if (!value) return null;
  const parsed = new Date(value);
  if (Number.isNaN(parsed.getTime())) {
    const trimmed = value.trim();
    return trimmed || null;
  }
  return parsed.toLocaleDateString('en-IN', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  });
}

function extractExamAcronym(name: string): string {
  const normalized = name.replace(/[()]/g, ' ').replace(/\s+/g, ' ').trim();
  if (!normalized) return 'EXAM';

  if (/\bMP\s*PAT\b/i.test(normalized)) return 'MP PAT';
  if (/\bCG\s*PAT\b/i.test(normalized)) return 'CG PAT';
  if (/\b(EAPCET|EAMCET)\b/i.test(normalized)) {
    const m = normalized.match(/\b(EAPCET|EAMCET)\b/i);
    return m ? m[1].toUpperCase() : 'EAPCET';
  }
  if (/\bUPCATET\b/i.test(normalized)) return 'UPCATET';
  if (/\bCUET\b/i.test(normalized)) return 'CUET';
  if (/\bICAR\b/i.test(normalized)) return 'ICAR';
  if (/\bNEET\b/i.test(normalized)) return 'NEET';
  if (/\bKCET\b/i.test(normalized)) return 'KCET';
  if (/\bJET\b/i.test(normalized)) return 'JET';

  const tokens = normalized.split(/\s+/).filter(Boolean);
  const acronymToken = tokens.find(token => {
    const clean = token.replace(/[^A-Za-z0-9]/g, '');
    return (
      clean.length >= 2 &&
      clean.length <= 7 &&
      clean === clean.toUpperCase() &&
      !/^(UG|PG|PHD|AP|TS|ALL)$/i.test(clean)
    );
  });
  if (acronymToken) {
    return acronymToken.replace(/[^A-Za-z0-9]/g, '');
  }

  const first = tokens[0].replace(/[^A-Za-z0-9]/g, '');
  if (first.length >= 3 && first.length <= 6 && /^[A-Za-z0-9]+$/.test(first) && tokens.length === 1) {
    return first.toUpperCase();
  }

  const initials = tokens
    .filter(w => !/^(of|and|the|for|in|to|at|agriculture|entrance|exam|test)$/i.test(w))
    .map(w => w[0]?.toUpperCase() || '')
    .join('')
    .slice(0, 5);

  if (initials.length >= 3) return initials;
  return first.slice(0, 5).toUpperCase() || 'EXAM';
}

function pickBestAnswer(answers?: Answer[]): Answer | null {
  if (!answers || answers.length === 0) return null;
  return (
    answers.find(a => a.is_accepted && a.body?.trim()) ??
    answers.find(a => a.is_expert && a.body?.trim()) ??
    answers.find(a => Boolean(a.body?.trim())) ??
    null
  );
}

/* -------------------------------------------------------------------------- */
/* 1. HomeExamsHub                                                            */
/* -------------------------------------------------------------------------- */

export function HomeExamsHub({
  exams,
  totalExamCount,
  header,
}: {
  exams: ExamCard[];
  totalExamCount?: number;
  header?: SectionHeaderConfig | null;
}) {
  const [activeFilter, setActiveFilter] = useState<string>('All');

  const filterChips = useMemo(() => {
    const chips: Array<'All' | 'National' | 'State' | 'Online' | 'Offline'> = ['All'];
    if (exams.some(exam => /national/i.test(exam.exam_level || ''))) chips.push('National');
    if (exams.some(exam => /state/i.test(exam.exam_level || ''))) chips.push('State');
    if (exams.some(exam => /online/i.test(exam.exam_mode || ''))) chips.push('Online');
    if (exams.some(exam => /offline/i.test(exam.exam_mode || ''))) chips.push('Offline');
    return chips;
  }, [exams]);

  const effectiveFilter = filterChips.includes(activeFilter as (typeof filterChips)[number])
    ? activeFilter
    : 'All';

  const visibleExams = useMemo(() => {
    const filtered =
      effectiveFilter === 'All'
        ? exams
        : exams.filter(exam => {
            if (effectiveFilter === 'National') return /national/i.test(exam.exam_level || '');
            if (effectiveFilter === 'State') return /state/i.test(exam.exam_level || '');
            if (effectiveFilter === 'Online') return /online/i.test(exam.exam_mode || '');
            if (effectiveFilter === 'Offline') return /offline/i.test(exam.exam_mode || '');
            return true;
          });
    return filtered.slice(0, 8);
  }, [exams, effectiveFilter]);

  if (!exams.length) return null;

  const eyebrow = header?.eyebrow || 'Entrance Examinations';
  const heading = header?.heading || 'Agriculture & Allied Entrance Exams';
  const description =
    header?.description ||
    'Track national and state-level agricultural admission tests, conducting bodies and key schedules.';
  const ctaLabel = header?.ctaLabel || (totalExamCount ? `Explore all ${totalExamCount} exams` : 'Explore all exams');
  const resolvedCta = resolveLink(header?.ctaLink || '/exams');

  return (
    <section id="exams" className="ag-section ag-exams-hub" aria-labelledby="ag-exams-title">
      <div className="ag-container">
        <div className="ag-section-heading">
          <div>
            <p className="ag-eyebrow">{eyebrow}</p>
            <h2 id="ag-exams-title">{heading}</h2>
            {description && <p className="ag-platform-lead">{description}</p>}
          </div>
          {resolvedCta && (
            <Link href={resolvedCta.href} className="ag-text-link">
              {ctaLabel} <ArrowRight size={15} />
            </Link>
          )}
        </div>

        {filterChips.length > 1 && (
          <div className="ag-platform-filters" role="group" aria-label="Filter exams by level or mode">
            {filterChips.map(chip => (
              <button
                key={chip}
                type="button"
                className={'ag-state-pill' + (effectiveFilter === chip ? ' is-active' : '')}
                aria-pressed={effectiveFilter === chip}
                onClick={() => setActiveFilter(chip)}
              >
                {chip}
              </button>
            ))}
          </div>
        )}

        <div className="ag-exams-grid">
          {visibleExams.map(exam => {
            const examDate = formatShortDate(exam.examination_date);
            const closingDate = formatShortDate(exam.form_closing_date);
            const monogram = extractExamAcronym(exam.name);

            return (
              <article className="ag-exam-card" key={exam.documentId || exam.slug}>
                <div className="ag-exam-card__top">
                  <span className="ag-exam-crest" aria-hidden="true">
                    {monogram}
                  </span>
                  <div className="ag-exam-pills">
                    {exam.exam_level && (
                      <span className="ag-uni-pill ag-uni-pill--accent">{exam.exam_level}</span>
                    )}
                    {exam.exam_mode && (
                      <span className="ag-uni-pill ag-uni-pill--ownership">{exam.exam_mode}</span>
                    )}
                  </div>
                </div>

                <div className="ag-exam-card__body">
                  <h3>
                    <Link href={`/exams/${exam.slug}`}>{exam.name}</Link>
                  </h3>
                  {exam.full_name && exam.full_name !== exam.name && (
                    <p className="ag-exam-card__fullname">{exam.full_name}</p>
                  )}
                  {exam.conducting_body && (
                    <p className="ag-exam-card__conductor">
                      <Building2 size={13} aria-hidden="true" />
                      <span>{exam.conducting_body}</span>
                    </p>
                  )}
                </div>

                <div className="ag-exam-card__dates">
                  {closingDate ? (
                    <div className="ag-exam-date-row">
                      <span>
                        <CalendarClock size={13} aria-hidden="true" /> Form closes
                      </span>
                      <strong>{closingDate}</strong>
                    </div>
                  ) : null}
                  {examDate ? (
                    <div className="ag-exam-date-row">
                      <span>
                        <Calendar size={13} aria-hidden="true" /> Exam date
                      </span>
                      <strong>{examDate}</strong>
                    </div>
                  ) : null}
                  {!closingDate && !examDate && (
                    <div className="ag-exam-date-row ag-exam-date-row--muted">
                      <span>
                        <Calendar size={13} aria-hidden="true" /> Schedule
                      </span>
                      <strong>View exam calendar</strong>
                    </div>
                  )}
                </div>

                <Link href={`/exams/${exam.slug}`} className="ag-exam-card__link">
                  Exam dates &amp; syllabus <ArrowRight size={14} />
                </Link>
              </article>
            );
          })}
        </div>
      </div>
    </section>
  );
}

/* -------------------------------------------------------------------------- */
/* 2. HomeScholarshipsSpotlight                                               */
/* -------------------------------------------------------------------------- */

export function HomeScholarshipsSpotlight({
  scholarships,
  totalScholarshipCount,
  header,
}: {
  scholarships: ScholarshipCard[];
  totalScholarshipCount?: number;
  header?: SectionHeaderConfig | null;
}) {
  if (!scholarships.length) return null;

  const eyebrow = header?.eyebrow || 'Scholarships & Financial Aid';
  const heading = header?.heading || 'Agriculture Fellowships & Fee Support';
  const description =
    header?.description ||
    'National and state-level merit fellowships, ICAR grants and tuition support schemes for agriculture students.';
  const ctaLabel =
    header?.ctaLabel ||
    (totalScholarshipCount ? `View all ${totalScholarshipCount} scholarships` : 'View all scholarships');
  const resolvedCta = resolveLink(header?.ctaLink || '/scholarships');

  return (
    <section
      id="scholarships"
      className="ag-section ag-scholarships-section"
      aria-labelledby="ag-scholarships-title"
    >
      <div className="ag-container">
        <div className="ag-section-heading">
          <div>
            <p className="ag-eyebrow">{eyebrow}</p>
            <h2 id="ag-scholarships-title">{heading}</h2>
            {description && <p className="ag-platform-lead">{description}</p>}
          </div>
          {resolvedCta && (
            <Link href={resolvedCta.href} className="ag-text-link">
              {ctaLabel} <ArrowRight size={15} />
            </Link>
          )}
        </div>

        <div className="ag-scholarships-grid">
          {scholarships.slice(0, 6).map(item => (
            <article className="ag-scholarship-card" key={item.documentId || item.slug}>
              <div className="ag-scholarship-card__badges">
                {item.benefit_amount && (
                  <span className="ag-scholarship-benefit">
                    <Award size={13} aria-hidden="true" />
                    <span>{item.benefit_amount}</span>
                  </span>
                )}
                <span className="ag-scholarship-scope">
                  <MapPin size={12} aria-hidden="true" />
                  <span>{item.state || 'All India'}</span>
                </span>
              </div>

              <div className="ag-scholarship-card__body">
                <h3>
                  <Link href={`/scholarship/${item.slug}`}>{item.name}</Link>
                </h3>
                {item.provider && <p className="ag-scholarship-provider">{item.provider}</p>}
                {item.summary && <p className="ag-scholarship-summary">{item.summary}</p>}
              </div>

              <div className="ag-scholarship-card__footer">
                <Link href={`/scholarship/${item.slug}`} className="ag-text-link">
                  Eligibility &amp; how to apply <ArrowRight size={14} />
                </Link>
              </div>
            </article>
          ))}
        </div>
      </div>
    </section>
  );
}

/* -------------------------------------------------------------------------- */
/* 3. HomeCommunitySplit                                                      */
/* -------------------------------------------------------------------------- */

export function HomeCommunitySplit({
  questions,
  totalQuestionCount,
  testimonials,
  qnaHeader,
  testimonialsHeader,
  showQna = true,
  showTestimonials = true,
}: {
  questions: QuestionCard[];
  totalQuestionCount?: number;
  testimonials: TestimonialCard[];
  qnaHeader?: SectionHeaderConfig | null;
  testimonialsHeader?: SectionHeaderConfig | null;
  showQna?: boolean;
  showTestimonials?: boolean;
}) {
  const hasQna = showQna && questions.length > 0;
  const hasTestimonials = showTestimonials && testimonials.length > 0;

  if (!hasQna && !hasTestimonials) return null;

  const qnaEyebrow = qnaHeader?.eyebrow || 'Peer & Advisor Q&A';
  const qnaHeading = qnaHeader?.heading || 'Questions from Agriculture Aspirants';
  const voicesEyebrow = testimonialsHeader?.eyebrow || 'Student Voices';
  const voicesHeading = testimonialsHeader?.heading || 'What Students Say';

  return (
    <section
      id="community"
      className="ag-section ag-community-section"
      aria-labelledby={hasQna ? 'ag-qna-title' : 'ag-voices-title'}
    >
      <div className="ag-container">
        <div
          className={
            'ag-community-split' +
            (!hasQna || !hasTestimonials ? ' ag-community-split--single' : '')
          }
        >
          {hasQna && (
            <div className="ag-community-qna">
              <div className="ag-community-head">
                <div>
                  <p className="ag-eyebrow">{qnaEyebrow}</p>
                  <h2 id="ag-qna-title">{qnaHeading}</h2>
                </div>
                <div className="ag-community-actions">
                  <Link href="/qna" className="ag-text-link">
                    Browse Q&amp;A{totalQuestionCount ? ` (${totalQuestionCount})` : ''}{' '}
                    <ArrowRight size={14} />
                  </Link>
                  <Link href="/qna#ask-advisor" className="ag-button ag-button--sage ag-community-ask-btn">
                    <MessageSquare size={14} /> Ask a question
                  </Link>
                </div>
              </div>

              <div className="ag-qna-grid">
                {questions.slice(0, 4).map(q => {
                  const topicTag = q.streams?.[0]?.name || q.courses?.[0]?.name || null;
                  const answerCount = q.answers?.length ?? 0;
                  const previewAnswer = pickBestAnswer(q.answers);

                  return (
                    <article className="ag-qna-card" key={q.documentId || q.slug}>
                      <div className="ag-qna-card__meta">
                        {topicTag ? (
                          <span className="ag-uni-pill ag-uni-pill--accent">{topicTag}</span>
                        ) : (
                          <span className="ag-uni-pill">Admissions</span>
                        )}
                        <span className="ag-qna-answers-badge">
                          {previewAnswer?.is_accepted && <CheckCircle2 size={12} aria-hidden="true" />}
                          {answerCount} {answerCount === 1 ? 'answer' : 'answers'}
                        </span>
                      </div>

                      <h3>
                        <Link href={`/qna/${q.slug}`}>{q.title}</Link>
                      </h3>

                      {previewAnswer?.body && (
                        <p className="ag-qna-card__answer">{previewAnswer.body}</p>
                      )}

                      <Link href={`/qna/${q.slug}`} className="ag-qna-card__link">
                        Read thread <ArrowRight size={13} />
                      </Link>
                    </article>
                  );
                })}
              </div>
            </div>
          )}

          {hasTestimonials && (
            <div className="ag-community-voices">
              <div className="ag-community-head">
                <div>
                  <p className="ag-eyebrow">{voicesEyebrow}</p>
                  <h2 id="ag-voices-title">{voicesHeading}</h2>
                </div>
              </div>

              <div className="ag-voices-stack">
                {testimonials.slice(0, 4).map(t => (
                  <article className="ag-voice-card" key={t.documentId || t.slug || t.name}>
                    <Quote size={16} className="ag-voice-quote-icon" aria-hidden="true" />
                    <blockquote className="ag-voice-quote">{t.quote}</blockquote>
                    <footer className="ag-voice-meta">
                      <strong>{t.name}</strong>
                      {(t.university?.name || t.role) && (
                        <span>{[t.role, t.university?.name].filter(Boolean).join(' · ')}</span>
                      )}
                    </footer>
                  </article>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>
    </section>
  );
}

/* -------------------------------------------------------------------------- */
/* 4. HomeCompareTray                                                         */
/* -------------------------------------------------------------------------- */

export function HomeCompareTray({
  selected,
  onRemove,
  onClear,
}: {
  selected: Array<{ id: string; name: string; mark: string }>;
  onRemove: (id: string) => void;
  onClear: () => void;
}) {
  if (selected.length === 0) return null;

  const compareHref = `/compare?${selected.map(u => `u=${encodeURIComponent(u.id)}`).join('&')}`;
  const canCompare = selected.length >= 2;

  return (
    <aside className="ag-compare-tray" aria-label="University comparison tray">
      <div className="ag-compare-tray__inner">
        <div className="ag-compare-tray__info">
          <span className="ag-compare-tray__label">
            <ArrowLeftRight size={15} aria-hidden="true" />
            Compare ({selected.length}/3)
          </span>
          <div className="ag-compare-tray__chips">
            {selected.map(u => (
              <span className="ag-compare-chip" key={u.id}>
                <span className="ag-compare-chip__name">{u.name}</span>
                <button
                  type="button"
                  onClick={() => onRemove(u.id)}
                  aria-label={`Remove ${u.name} from comparison`}
                  className="ag-compare-chip__remove"
                >
                  <X size={13} />
                </button>
              </span>
            ))}
          </div>
        </div>

        <div className="ag-compare-tray__actions">
          <button type="button" className="ag-compare-tray__clear" onClick={onClear}>
            Clear
          </button>
          {canCompare ? (
            <Link href={compareHref} className="ag-button ag-button--lime ag-compare-tray__cta">
              Compare ({selected.length}) <ArrowRight size={15} />
            </Link>
          ) : (
            <span className="ag-compare-tray__hint" aria-live="polite">
              Add 1 more to compare
            </span>
          )}
        </div>
      </div>
    </aside>
  );
}
