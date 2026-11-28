import Image from 'next/image';
import Link from 'next/link';
import { ArrowRight, ArrowRightLeft, BookOpen, MapPin } from 'lucide-react';
import { isUnoptimizableAsset, resolveImage, resolveThumbnail } from '@/lib/cms/media';
import type { UniversityCard as University } from '@/lib/cms/repositories/university';
import './university-card.css';

const STOP_WORDS = new Set(['of', 'and', 'for', 'the', 'in', 'at', 'on', '&']);

function institutionInitials(name: string, shortMark?: string | null): string {
  const mark = shortMark?.trim();
  if (mark) return mark.slice(0, 5).toUpperCase();

  const words = name
    .replace(/[(),.]/g, ' ')
    .split(/\s+/)
    .map((word) => word.trim())
    .filter((word) => word.length > 0 && !STOP_WORDS.has(word.toLowerCase()));

  if (words.length === 0) return name.slice(0, 2).toUpperCase();
  if (words.length === 1) return words[0].slice(0, 3).toUpperCase();
  return words
    .slice(0, 4)
    .map((word) => word[0])
    .join('')
    .toUpperCase();
}

function formatOwnershipPill(ownership?: string | null): string | null {
  const raw = ownership?.trim();
  if (!raw) return null;
  if (/central/i.test(raw)) return 'Central';
  if (/deemed/i.test(raw)) return 'Deemed';
  if (/state agricultural|public|government/i.test(raw)) return 'Public';
  if (/private/i.test(raw)) return 'Private';
  return raw;
}

/** Concept B campus card with banner, floating logo crest, factual pills, and balanced actions. */
export function UniversityCard({ university }: { university: University }) {
  const href = '/university/' + encodeURIComponent(university.slug);
  const compareHref = '/compare?u=' + encodeURIComponent(university.slug);
  const banner = resolveImage(university.image, `${university.name} campus`);
  const logo = resolveThumbnail(university.card_logo || university.logo, 96, university.name);
  const initials = institutionInitials(university.name, university.short_mark);
  const location = [university.city, university.state].filter(Boolean).join(', ');
  const established = university.established_year
    ? String(university.established_year)
    : university.establish?.slice(0, 4) || null;
  const ownershipLabel = formatOwnershipPill(university.ownership_type?.name);
  const approvals = [
    ...new Set((university.approvals ?? []).map((item) => item.name?.trim()).filter(Boolean)),
  ] as string[];
  const programCount = university.programs?.length ?? 0;
  const topStreams = [
    ...new Set((university.streams ?? []).map((item) => item.name?.trim()).filter(Boolean)),
  ].slice(0, 2) as string[];

  return (
    <article className="ag-campus-card" data-university-card={university.slug}>
      <div className="ag-campus-card__banner">
        {banner ? (
          <Image
            src={banner.src}
            alt={banner.alt}
            fill
            sizes="(max-width: 768px) 100vw, (max-width: 1200px) 50vw, 33vw"
            className="ag-campus-card__banner-img"
            unoptimized={isUnoptimizableAsset(banner.src)}
          />
        ) : (
          <div className="ag-campus-card__banner-fallback" aria-hidden="true">
            <span className="ag-campus-card__banner-pattern" />
            <span className="ag-campus-card__banner-monogram">{initials}</span>
          </div>
        )}

        {(ownershipLabel || established) && (
          <div className="ag-campus-card__banner-badges">
            {ownershipLabel ? (
              <span className="ag-campus-card__banner-pill">{ownershipLabel}</span>
            ) : null}
            {established ? (
              <span className="ag-campus-card__banner-pill ag-campus-card__banner-pill--muted">
                Est. {established}
              </span>
            ) : null}
          </div>
        )}
      </div>

      <div className="ag-campus-card__body">
        <div
          className="ag-campus-card__crest"
          data-university={university.slug}
          data-logo-kind={logo ? (university.card_logo ? 'mark' : 'wordmark') : 'monogram'}
        >
          {logo ? (
            <Image
              src={logo.src}
              alt=""
              width={48}
              height={48}
              unoptimized={isUnoptimizableAsset(logo.src)}
            />
          ) : (
            <span aria-hidden="true">{initials}</span>
          )}
        </div>

        <h3 className="ag-campus-card__title">
          <Link href={href}>{university.name}</Link>
        </h3>

        {location ? (
          <p className="ag-campus-card__location">
            <MapPin size={14} aria-hidden="true" />
            <span>{location}</span>
          </p>
        ) : null}

        {(approvals.length > 0 || programCount > 0 || topStreams.length > 0) && (
          <ul className="ag-campus-card__pills" aria-label="Approvals and academic focus">
            {approvals.slice(0, 3).map((name) => (
              <li key={`approval-${name}`} className="ag-campus-card__pill ag-campus-card__pill--approval">
                {name}
              </li>
            ))}
            {approvals.length > 3 ? (
              <li className="ag-campus-card__pill ag-campus-card__pill--more">
                +{approvals.length - 3}
              </li>
            ) : null}
            {programCount > 0 ? (
              <li className="ag-campus-card__pill ag-campus-card__pill--programmes">
                <BookOpen size={12} aria-hidden="true" />
                <span>
                  {programCount} {programCount === 1 ? 'Programme' : 'Programmes'}
                </span>
              </li>
            ) : (
              topStreams.map((streamName) => (
                <li key={`stream-${streamName}`} className="ag-campus-card__pill ag-campus-card__pill--stream">
                  {streamName}
                </li>
              ))
            )}
          </ul>
        )}

        <footer className="ag-campus-card__actions">
          <Link href={href} className="ag-campus-card__btn-primary">
            <span>View Campus</span>
            <ArrowRight size={15} aria-hidden="true" />
          </Link>
          <Link href={compareHref} className="ag-campus-card__btn-compare">
            <ArrowRightLeft size={14} aria-hidden="true" />
            <span>Compare</span>
          </Link>
        </footer>
      </div>
    </article>
  );
}
