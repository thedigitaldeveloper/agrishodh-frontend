import Image from 'next/image';
import Link from 'next/link';
import { ArrowRight, Building2, Calendar, CalendarClock, Monitor, FileText, IndianRupee } from 'lucide-react';

import { resolveThumbnail } from '@/lib/cms/media';
import type { ExamCard as Exam } from '@/lib/cms/repositories/exam';
import { cn } from '@/lib/cn';

/** Formats an ISO date as "12 Mar 2026", or null when unset. */
export function formatDate(iso: string | null | undefined): string | null {
  if (!iso) return null;
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return null;
  return date.toLocaleDateString('en-IN', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  });
}

/** Extracts a short uppercase acronym crest (e.g. CUET, ICAR, MP PAT, UPCATET, JET). */
function extractExamAcronym(name: string): string {
  const cleaned = name.replace(/\b20\d{2}\b/g, '').trim();
  const words = cleaned.split(/[\s\-–—/]+/).filter(Boolean);

  // Collect leading uppercase tokens first (e.g. "CUET (UG)" -> "CUET", "MP PAT" -> "MP PAT").
  const caps: string[] = [];
  for (const word of words) {
    const alpha = word.replace(/[^A-Za-z0-9]/g, '');
    if (alpha && alpha === alpha.toUpperCase() && /[A-Z]/.test(alpha)) {
      caps.push(alpha);
      if (caps.join(' ').length >= 7) break;
    } else {
      break;
    }
  }
  if (caps.length > 0) {
    const combined = caps.join(' ');
    return combined.length <= 8 ? combined : caps[0].slice(0, 8);
  }

  // Otherwise check for a parenthetical acronym such as "Joint Entrance Test (JET)".
  const paren = cleaned.match(/\(([A-Za-z0-9\s-]{2,10})\)/);
  if (paren) {
    const code = paren[1].trim().toUpperCase();
    return code.length <= 8 ? code : code.split(/\s+/)[0].slice(0, 8);
  }

  // Fallback: initials of significant words.
  const initials = words
    .filter((w) => !/^(?:of|for|and|the|in|to|at|entrance|exam|test)$/i.test(w))
    .map((w) => w[0]?.toUpperCase() ?? '')
    .join('')
    .slice(0, 5);

  return initials.length >= 2 ? initials : cleaned.slice(0, 4).toUpperCase();
}

function deriveDateStatus(exam: Exam): { label: string; tone: 'open' | 'upcoming' | 'neutral' } | null {
  const now = Date.now();
  const start = exam.form_start_date ? new Date(exam.form_start_date).getTime() : NaN;
  const close = exam.form_closing_date ? new Date(exam.form_closing_date).getTime() : NaN;
  const examDt = exam.examination_date ? new Date(exam.examination_date).getTime() : NaN;

  if (!Number.isNaN(close) && close >= now && (Number.isNaN(start) || start <= now)) {
    return { label: 'Applications Open', tone: 'open' };
  }
  if (!Number.isNaN(start) && start > now) {
    return { label: 'Upcoming Window', tone: 'upcoming' };
  }
  if (!Number.isNaN(examDt) && examDt >= now) {
    return { label: 'Exam Scheduled', tone: 'upcoming' };
  }
  if (!Number.isNaN(close) || !Number.isNaN(examDt) || !Number.isNaN(start)) {
    return { label: 'Schedule Listed', tone: 'neutral' };
  }
  return null;
}

export function ExamCard({ exam }: { exam: Exam }) {
  const href = `/exams/${exam.slug}`;
  const logo = resolveThumbnail(exam.logo, 96, exam.name);
  const acronym = extractExamAcronym(exam.name);

  const closing = formatDate(exam.form_closing_date);
  const startDate = formatDate(exam.form_start_date);
  const examDate = formatDate(exam.examination_date);
  const fee = exam.registration_fee?.trim() || null;
  const status = deriveDateStatus(exam);

  return (
    <article className="group relative flex h-full w-full flex-col justify-between overflow-hidden rounded-2xl border border-[#D6E2DB] bg-white p-5 shadow-xs transition-all duration-200 hover:-translate-y-1 hover:border-[#124B3B] hover:shadow-card-hover">
      <div>
        {/* Top Header: Typographic Acronym Crest / Logo + Level & Mode Pills */}
        <div className="flex items-start justify-between gap-3">
          {logo ? (
            <div className="flex size-12 shrink-0 items-center justify-center overflow-hidden rounded-xl border border-[#D6E2DB] bg-white p-1.5 shadow-2xs">
              <Image
                src={logo.src}
                alt=""
                width={logo.width ?? 64}
                height={logo.height ?? 64}
                className="size-full object-contain"
              />
            </div>
          ) : (
            <div
              aria-hidden="true"
              className="inline-flex h-12 min-w-[3.25rem] max-w-[6.25rem] shrink-0 items-center justify-center rounded-xl border border-[#D6E2DB] bg-[#E9F2EC] px-2.5 text-center font-sans text-xs font-extrabold tracking-tight text-[#124B3B] shadow-2xs transition-colors group-hover:bg-[#124B3B] group-hover:text-white"
            >
              <span className="truncate">{acronym}</span>
            </div>
          )}

          <div className="flex flex-wrap items-center justify-end gap-1.5">
            {exam.exam_level ? (
              <span className="inline-flex items-center rounded-full border border-[#c5d996] bg-[#DCE9BB] px-2.5 py-0.5 text-[11px] font-bold text-[#183A31]">
                {exam.exam_level}
              </span>
            ) : null}

            {exam.exam_mode ? (
              <span className="inline-flex items-center gap-1 rounded-full border border-[#D6E2DB] bg-[#E9F2EC] px-2.5 py-0.5 text-[11px] font-bold text-[#124B3B]">
                {exam.exam_mode === 'Online' ? (
                  <Monitor className="size-3 text-[#124B3B]" aria-hidden="true" />
                ) : (
                  <FileText className="size-3 text-[#124B3B]" aria-hidden="true" />
                )}
                <span>{exam.exam_mode}</span>
              </span>
            ) : null}
          </div>
        </div>

        {/* Exam Title, Full Name & Conducting Body */}
        <div className="mt-4">
          <h3 className="line-clamp-2 font-sans text-base font-bold leading-snug text-[#183A31] transition-colors group-hover:text-[#124B3B]">
            <Link href={href} className="before:absolute before:inset-0">
              {exam.name}
            </Link>
          </h3>

          {exam.full_name && exam.full_name !== exam.name ? (
            <p className="mt-1 line-clamp-2 text-xs leading-relaxed text-[#4F655E]">
              {exam.full_name}
            </p>
          ) : null}

          {exam.conducting_body ? (
            <p className="mt-2 flex items-center gap-1.5 text-xs font-medium text-[#4F655E]">
              <Building2 className="size-3.5 shrink-0 text-[#124B3B]" aria-hidden="true" />
              <span className="line-clamp-1">{exam.conducting_body}</span>
            </p>
          ) : null}
        </div>

        {/* Stream Pills */}
        {exam.streams.length > 0 ? (
          <div className="mt-3 flex flex-wrap gap-1.5">
            {exam.streams.slice(0, 3).map((stream) => (
              <span
                key={stream.documentId}
                className="rounded-md border border-[#D6E2DB]/80 bg-[#f6faf7] px-2 py-0.5 text-[11px] font-medium text-[#183A31]"
              >
                {stream.name}
              </span>
            ))}
            {exam.streams.length > 3 ? (
              <span className="rounded-md bg-[#E9F2EC] px-1.5 py-0.5 text-[11px] font-semibold text-[#124B3B]">
                +{exam.streams.length - 3}
              </span>
            ) : null}
          </div>
        ) : null}

        {/* Key Dates & Registration Fee 2-Column Strip */}
        <div className="mt-4 rounded-xl border border-[#D6E2DB] bg-[#f6faf7] p-3">
          <div className="mb-2 flex items-center justify-between gap-2">
            <span className="text-[11px] font-bold uppercase tracking-wider text-[#4F655E]">
              Key Dates &amp; Fee
            </span>
            {status ? (
              <span
                className={cn(
                  'inline-flex items-center rounded-full px-2 py-0.5 text-[10px] font-bold',
                  status.tone === 'open'
                    ? 'bg-[#DCE9BB] text-[#183A31]'
                    : status.tone === 'upcoming'
                      ? 'bg-[#E9F2EC] text-[#124B3B]'
                      : 'bg-white text-[#4F655E] border border-[#D6E2DB]'
                )}
              >
                {status.label}
              </span>
            ) : null}
          </div>

          <dl className="grid grid-cols-2 gap-x-3 gap-y-2 text-xs">
            <div className="min-w-0">
              <dt className="flex items-center gap-1 text-[11px] font-medium text-[#4F655E]">
                <Calendar className="size-3 shrink-0 text-[#124B3B]" aria-hidden="true" />
                <span className="truncate">Examination Date</span>
              </dt>
              <dd className="mt-0.5 truncate font-semibold text-[#183A31]">
                {examDate ?? 'To be notified'}
              </dd>
            </div>

            <div className="min-w-0">
              <dt className="flex items-center gap-1 text-[11px] font-medium text-[#4F655E]">
                <CalendarClock className="size-3 shrink-0 text-[#124B3B]" aria-hidden="true" />
                <span className="truncate">
                  {closing ? 'Application Closes' : startDate ? 'Application Opens' : 'Application Closes'}
                </span>
              </dt>
              <dd className="mt-0.5 truncate font-semibold text-[#183A31]">
                {closing ?? startDate ?? 'To be notified'}
              </dd>
            </div>

            <div className="col-span-2 flex items-center justify-between gap-2 border-t border-[#D6E2DB]/80 pt-2">
              <dt className="flex items-center gap-1 text-[11px] font-medium text-[#4F655E]">
                <IndianRupee className="size-3 shrink-0 text-[#124B3B]" aria-hidden="true" />
                <span>Registration Fee</span>
              </dt>
              <dd className="truncate text-right font-semibold text-[#183A31]">
                {fee ?? 'See official notice'}
              </dd>
            </div>
          </dl>
        </div>
      </div>

      {/* Action Bar Footer */}
      <div className="mt-4 border-t border-[#D6E2DB]/80 pt-3">
        <div className="flex items-center justify-between text-xs font-semibold text-[#124B3B] transition-colors group-hover:text-[#0E3C2F]">
          <span>View Syllabus, Dates &amp; Pattern</span>
          <span className="flex size-6 items-center justify-center rounded-full bg-[#E9F2EC] text-[#124B3B] transition-all duration-200 group-hover:translate-x-0.5 group-hover:bg-[#124B3B] group-hover:text-white">
            <ArrowRight className="size-3" aria-hidden="true" />
          </span>
        </div>
      </div>
    </article>
  );
}
