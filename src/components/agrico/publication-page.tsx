import Link from 'next/link';
import Image from 'next/image';
import { ArrowRight, ArrowRightLeft, Award, BookOpen, Building2, Calendar, ChevronRight, GraduationCap, MapPin, ShieldCheck, Star } from 'lucide-react';
import { DetailAdmissionPanel, DetailAskButton, DetailLeadForm, DetailNavigation, DetailProvider } from './detail-client';
import { mediaUrl, resolveImage } from '@/lib/cms/media';
import type { UniversityDetail } from '@/lib/cms/repositories/university';
import { SITE_URL } from '@/lib/env';
import { isPermittedSourceLink } from '@/lib/agrico/source-links';
import { JsonLdGraph } from '@/lib/seo/json-ld';
import { breadcrumbSchema, faqSchema } from '@/lib/seo/schemas';
import { AgricoPublicationContent, PublicationCards, type PublicationDocument } from './publication-body';
export { PublicationCards } from './publication-body';
import { HtmlSection, type HtmlSectionBlock } from '@/components/cms/html-section';
import './detail.css';
import './publication.css';

function safeAbsoluteUrl(src: string | undefined | null): string | undefined {
  if (!src) return undefined;
  try {
    return new URL(src, SITE_URL).toString();
  } catch {
    return undefined;
  }
}

const isSvgOrIco = (src: string) => /\.(?:svg|ico)(?:[?#]|$)/i.test(src);

const MONOGRAM_STOP_WORDS = new Set(['of', 'and', 'for', 'the', 'in', 'at', 'on', '&']);

function institutionMonogram(name: string, shortMark?: string | null): string {
  const mark = shortMark?.trim();
  if (mark) return mark.slice(0, 5).toUpperCase();
  const words = name
    .replace(/[(),.]/g, ' ')
    .split(/\s+/)
    .map((word) => word.trim())
    .filter((word) => word.length > 0 && !MONOGRAM_STOP_WORDS.has(word.toLowerCase()));
  if (words.length === 0) return name.slice(0, 2).toUpperCase();
  if (words.length === 1) return words[0].slice(0, 3).toUpperCase();
  return words
    .slice(0, 4)
    .map((word) => word[0])
    .join('')
    .toUpperCase();
}

function cleanOwnershipBadge(ownership?: string | null, kind?: string | null) {
  if (!ownership) return kind === 'private_university' ? 'Private University' : 'Private College';
  if (/private university/i.test(ownership)) return 'Private University';
  if (/deemed/i.test(ownership)) return 'Deemed University';
  if (/state agricultural|government/i.test(ownership)) return 'State / Public University';
  if (/private.*college|college/i.test(ownership)) return 'Private College';
  return ownership.length > 36 ? (kind === 'private_university' ? 'Private University' : 'Private College') : ownership;
}

export function AgricoPublicationPage({
  doc,
  htmlBlock,
  university,
}: {
  doc: PublicationDocument;
  htmlBlock?: HtmlSectionBlock | null;
  university?: UniversityDetail | null;
}) {
  const isUniversity = doc.kind === 'University' || doc.kind === 'UniversityTab';
  const institutionName = doc.name || doc.parent_title || doc.title;

  const docLogo =
    doc.hero_media?.find(image => image.role === 'card_logo') ||
    doc.hero_media?.find(image => image.role === 'logo');
  const cmsLogo = resolveImage(university?.card_logo || university?.logo, institutionName + ' logo');
  const logo = docLogo
    ? { src: mediaUrl(docLogo.src) || docLogo.src, alt: docLogo.alt, background: docLogo.background }
    : cmsLogo
      ? { src: cmsLogo.src, alt: cmsLogo.alt, background: undefined }
      : undefined;

  const docPhoto = doc.hero_media?.find(image => image.role === 'campus_primary');
  const cmsPhoto = resolveImage(university?.image, institutionName + ' campus');
  const photo = docPhoto
    ? {
        src: mediaUrl(docPhoto.src) || docPhoto.src,
        alt: docPhoto.alt,
        width: docPhoto.width,
        height: docPhoto.height,
        caption: docPhoto.caption,
      }
    : cmsPhoto
      ? { src: cmsPhoto.src, alt: cmsPhoto.alt, width: cmsPhoto.width, height: cmsPhoto.height, caption: undefined }
      : undefined;

  const tocItems = doc.toc.filter(item => item.id && item.id !== 'sources-review');
  const nav = doc.tabs || tocItems.map(item => ({ id: item.id, label: item.title, href: '#' + item.id }));
  const parent = isUniversity || doc.kind === 'State'
    ? { title: 'Universities & colleges', path: '/agriculture-colleges' }
    : {
        title: doc.kind === 'Articles' ? 'Agriculture guides' : doc.kind === 'News' ? 'Agriculture news' : 'Student planning',
        path: doc.kind === 'Articles' ? '/articles' : doc.kind === 'News' ? '/news' : '/blogs',
      };
  const canonical = SITE_URL + doc.path;
  const extraReading = htmlBlock ? doc.related_posts.filter(post => !htmlBlock.code?.html?.includes(post.path || post.href || '')) : [];
  const entityPath = doc.parent_path || doc.path;
  const entityUrl = SITE_URL + entityPath;

  const city = doc.identity?.city || university?.city;
  const state = doc.identity?.state || university?.state;
  const locationLabel = [city, state].filter(Boolean).join(', ');
  const establishedRaw = doc.identity?.established || university?.established_year || university?.establish || null;
  const establishedYear = establishedRaw ? String(establishedRaw).slice(0, 4) : null;
  const rawOwnership = university?.ownership_type?.name || doc.identity?.ownership;
  const ownershipLabel = cleanOwnershipBadge(rawOwnership, doc.identity?.kind);
  const hasRealOwnership = Boolean(rawOwnership?.trim());
  const monogram = institutionMonogram(institutionName, university?.short_mark || doc.identity?.short_name);
  const parentUni = doc.identity?.parent_university
    ? doc.identity.parent_university.split(',')[0].trim()
    : university?.affiliations?.[0]?.name || null;

  const approvalBadges = [...new Set((university?.approvals || []).map(a => a.name).filter(Boolean))].slice(0, 4);
  const cmsRankings = (university?.rankings || []).map(r => r.name).filter(Boolean);
  const ratingValue = university?.rating && Number.isFinite(Number(university.rating)) && Number(university.rating) > 0
    ? Number(university.rating).toFixed(1)
    : null;

  const programOfferings = (university?.program_fees ?? [])
    .filter(row => row.program?.name)
    .map(row => ({ name: row.program!.name, slug: row.program!.slug }));
  const admissionCourses =
    programOfferings.length > 0
      ? programOfferings
      : (university?.courses ?? []).map(course => ({ name: course.name }));
  const degreeCount = university?.programs?.length || admissionCourses.length || 0;
  const approvalsOrDegreesValue =
    approvalBadges.length > 0 && degreeCount > 0
      ? `${approvalBadges.slice(0, 3).join(', ')} · ${degreeCount} ${degreeCount === 1 ? 'Programme' : 'Programmes'}`
      : approvalBadges.length > 0
        ? approvalBadges.slice(0, 3).join(', ')
        : degreeCount > 0
          ? `${degreeCount} ${degreeCount === 1 ? 'Programme' : 'Programmes'}`
          : null;

  const quickFacts = isUniversity
    ? [
        locationLabel ? { label: 'Location', value: locationLabel, icon: 'map' as const } : null,
        hasRealOwnership ? { label: 'Ownership', value: ownershipLabel, icon: 'building' as const } : null,
        establishedYear ? { label: 'Established', value: establishedYear, icon: 'calendar' as const } : null,
        approvalsOrDegreesValue
          ? {
              label: approvalBadges.length > 0 && degreeCount > 0 ? 'Approvals & Degrees' : approvalBadges.length > 0 ? 'Approvals' : 'Degrees',
              value: approvalsOrDegreesValue,
              icon: 'graduation' as const,
            }
          : null,
      ].filter((item): item is NonNullable<typeof item> => Boolean(item))
    : [];

  const visibleSectionsCount = doc.sections.filter((section) => section.id !== 'sources-review').length;
  const hideInlineToc = nav.length > 0 && visibleSectionsCount <= 3;

  const courseTab = doc.tabs?.find(tab => ['course-fee', 'courses', 'fees'].includes(tab.id));
  const hasCoursesSection = tocItems.some(item => item.id === 'courses');
  const courseCtaHref = courseTab
    ? doc.tab_slug === courseTab.id
      ? tocItems.some(item => item.id === 'programme-fee-table')
        ? '#programme-fee-table'
        : hasCoursesSection
          ? '#courses'
          : courseTab.href
      : courseTab.href
    : hasCoursesSection
      ? '#courses'
      : null;

  const photoAbsUrl = photo ? safeAbsoluteUrl(photo.src) : undefined;
  const logoAbsUrl = logo ? safeAbsoluteUrl(logo.src) : undefined;

  const crumbs = [
    { name: 'Home', path: '/' },
    { name: parent.title, path: parent.path },
    ...(doc.parent_path
      ? [
          { name: institutionName, path: doc.parent_path },
          { name: doc.tab_label || doc.title, path: doc.path },
        ]
      : [{ name: doc.title, path: doc.path }]),
  ];

  const schemaItems: (Record<string, unknown> | null)[] = [
    breadcrumbSchema(crumbs),
    {
      '@type': doc.kind === 'State' ? 'CollectionPage' : 'WebPage',
      '@id': canonical + '#webpage',
      url: canonical,
      name: doc.title,
      description: doc.description,
      inLanguage: 'en-IN',
      isPartOf: { '@id': SITE_URL + '/#website' },
      ...(isUniversity ? { about: { '@id': entityUrl + '#institution' } } : {}),
      ...(photoAbsUrl
        ? {
            primaryImageOfPage: {
              '@type': 'ImageObject',
              url: photoAbsUrl,
              width: photo?.width,
              height: photo?.height,
              caption: photo?.caption,
            },
          }
        : {}),
    },
    isUniversity
      ? {
          '@type': 'CollegeOrUniversity',
          '@id': entityUrl + '#institution',
          name: institutionName,
          url: entityUrl,
          sameAs: doc.identity?.website && isPermittedSourceLink(doc.identity.website) ? doc.identity.website : undefined,
          logo: logoAbsUrl,
          ...(city || state
            ? {
                address: {
                  '@type': 'PostalAddress',
                  ...(city ? { addressLocality: city } : {}),
                  ...(state ? { addressRegion: state } : {}),
                  addressCountry: 'IN',
                },
              }
            : {}),
        }
      : doc.kind !== 'State'
        ? {
            '@type': doc.kind === 'News' ? 'NewsArticle' : 'Article',
            headline: doc.title,
            description: doc.description,
            mainEntityOfPage: canonical + '#webpage',
            ...(photoAbsUrl ? { image: [photoAbsUrl] } : {}),
            ...(doc.published_on ? { datePublished: doc.published_on } : {}),
            dateModified: doc.reviewed_on,
            author: { '@type': 'Organization', name: doc.byline, url: SITE_URL + '/editorial-policy' },
            publisher: { '@id': SITE_URL + '/#organization' },
          }
        : null,
    faqSchema(doc.faqs || []),
  ];

  return (
    <DetailProvider
      context={isUniversity ? { universityName: institutionName, universitySlug: university?.slug || doc.slug } : {}}
      kind={isUniversity ? 'university' : 'editorial'}
    >
      <JsonLdGraph items={schemaItems} />
      <section className={'ag-detail-hero ag-publication-hero ' + (isUniversity ? 'ag-detail-hero--university' : '')}>
        <div className="ag-container min-w-0">
          <nav className="ag-detail-crumbs" aria-label="Breadcrumb">
            <Link href="/">Home</Link>
            <ChevronRight size={12} />
            <Link href={parent.path}>{parent.title}</Link>
            <ChevronRight size={12} />
            {doc.parent_path && (
              <>
                <Link href={doc.parent_path}>{institutionName}</Link>
                <ChevronRight size={12} />
              </>
            )}
            <span aria-current="page">{doc.tab_label && doc.parent_path ? doc.tab_label : doc.title}</span>
          </nav>

          <div className={photo ? 'ag-detail-university-hero-grid' : 'ag-publication-editorial-intro'}>
            <div className="min-w-0">
              <p className="ag-eyebrow">
                {isUniversity
                  ? doc.tab_label && doc.tab_slug !== 'overview'
                    ? `${doc.tab_label} · ${ownershipLabel}`
                    : ownershipLabel
                  : doc.eyebrow ||
                    (doc.kind === 'Articles'
                      ? 'Agriculture study guide'
                      : doc.kind === 'News'
                        ? 'Verified agriculture update'
                        : doc.kind === 'State'
                          ? 'Explore your state options'
                          : 'Plan your education')}
              </p>

              <div className="ag-detail-university-identity">
                {logo ? (
                  <span className={logo.background === 'dark' ? 'ag-publication-logo-dark' : ''}>
                    <Image src={logo.src} width={68} height={68} alt={logo.alt} unoptimized={isSvgOrIco(logo.src)} />
                  </span>
                ) : isUniversity ? (
                  <span className="ag-publication-logo-monogram" aria-hidden="true">
                    {monogram}
                  </span>
                ) : null}
                <h1 className="min-w-0">{isUniversity ? institutionName : doc.title}</h1>
              </div>

              {isUniversity ? (
                <div className="ag-uni-hero-meta">
                  <div className="ag-uni-hero-facts">
                    {locationLabel && (
                      <span className="ag-uni-hero-fact">
                        <MapPin size={14} /> {locationLabel}
                      </span>
                    )}
                    {establishedYear && (
                      <span className="ag-uni-hero-fact">
                        <Calendar size={14} /> Est. {establishedYear}
                      </span>
                    )}
                    {ownershipLabel && (
                      <span className="ag-uni-hero-fact">
                        <Building2 size={14} /> {ownershipLabel}
                      </span>
                    )}
                    {ratingValue && (
                      <span className="ag-uni-hero-fact ag-uni-hero-fact--rating">
                        <Star size={14} /> {ratingValue} / 5
                      </span>
                    )}
                  </div>

                  {(approvalBadges.length > 0 || parentUni || cmsRankings.length > 0) && (
                    <div className="ag-uni-hero-badges" aria-label="Accreditations, affiliations and rankings">
                      {approvalBadges.map(badge => (
                        <span key={badge} className="ag-uni-badge ag-uni-badge--accreditation">
                          <ShieldCheck size={13} /> {badge}
                        </span>
                      ))}
                      {parentUni && (
                        <span className="ag-uni-badge ag-uni-badge--affiliation">
                          <Award size={13} /> Affiliated to {parentUni}
                        </span>
                      )}
                      {cmsRankings.map(rank => (
                        <span key={rank} className="ag-uni-badge ag-uni-badge--ranking">
                          <Award size={13} /> {rank}
                        </span>
                      ))}
                    </div>
                  )}
                </div>
              ) : (
                <>
                  {doc.identity && (
                    <div className="ag-detail-location">
                      <span>
                        <MapPin size={16} />
                        {[doc.identity.city, doc.identity.state].filter(Boolean).join(', ')}
                      </span>
                      <span>{doc.identity.ownership}</span>
                    </div>
                  )}
                  <p className="ag-detail-hero__description">{doc.summary}</p>
                </>
              )}

              <div className="ag-detail-hero__actions">
                <DetailAskButton>{isUniversity ? 'Get admission guidance' : 'Discuss your study options'}</DetailAskButton>
                {isUniversity ? (
                  <>
                    <Link
                      className="ag-button ag-button--outline"
                      href={`/compare?u=${encodeURIComponent(university?.slug || doc.slug)}`}
                    >
                      <ArrowRightLeft size={15} aria-hidden="true" />
                      Compare university
                    </Link>
                    {courseCtaHref ? (
                      <Link className="ag-text-link" href={courseCtaHref}>
                        Explore courses &amp; fees
                        <ArrowRight size={16} />
                      </Link>
                    ) : null}
                  </>
                ) : tocItems.length > 0 ? (
                  <a className="ag-text-link" href={'#' + tocItems[0].id}>
                    Start reading
                    <ArrowRight size={16} />
                  </a>
                ) : null}
              </div>
            </div>

            {photo && (
              <div className="ag-detail-university-visual">
                <Image
                  src={photo.src}
                  alt={photo.alt}
                  fill
                  preload
                  sizes="(max-width:760px) 100vw, 38vw"
                  unoptimized={isSvgOrIco(photo.src)}
                />
              </div>
            )}
          </div>
          {!isUniversity && photo?.caption && <p className="ag-publication-image-caption">{photo.caption}</p>}
        </div>
      </section>

      {quickFacts.length > 0 && (
        <section className="ag-detail-fact-strip ag-detail-fact-strip--university" aria-label="Campus quick facts">
          <div className="ag-container min-w-0">
            {quickFacts.map((fact) => (
              <div key={fact.label}>
                {fact.icon === 'map' && <MapPin size={20} aria-hidden="true" />}
                {fact.icon === 'building' && <Building2 size={20} aria-hidden="true" />}
                {fact.icon === 'calendar' && <Calendar size={20} aria-hidden="true" />}
                {fact.icon === 'graduation' && <GraduationCap size={20} aria-hidden="true" />}
                <div className="min-w-0">
                  <small>{fact.label}</small>
                  <strong>{fact.value}</strong>
                </div>
              </div>
            ))}
          </div>
        </section>
      )}

      {nav.length > 0 && (
        <DetailNavigation links={nav} current={doc.tab_slug} label={isUniversity ? 'University pages' : 'Article sections'} />
      )}

      <div className="ag-container ag-publication-layout min-w-0">
        {htmlBlock ? (
          <div className="ag-publication-body min-w-0 max-w-full">
            <HtmlSection block={htmlBlock} />
            {!!extraReading.length && (
              <section className="ag-publication-section">
                <h2>More related guides and updates</h2>
                <PublicationCards cards={extraReading} />
              </section>
            )}
          </div>
        ) : (
          <AgricoPublicationContent doc={doc} hideToc={hideInlineToc} />
        )}
        <aside className="ag-publication-sidebar min-w-0 max-w-full">
          {isUniversity && university ? (
            <>
              <DetailAdmissionPanel
                name={university.name}
                universitySlug={university.slug}
                universityName={university.name}
                courses={admissionCourses}
                showApply={university.show_apply_button}
                applyLabel={university.apply_button_text || `Apply to ${university.name}`}
                brochure={university.brochure}
                whatsapp={university.whatsapp_number || undefined}
                phone={university.toll_free_number}
              />
              <details className="rs-pd-inline-callback">
                <summary>Request a quick callback instead</summary>
                <div className="rs-pd-inline-callback-body">
                  <DetailLeadForm />
                </div>
              </details>
            </>
          ) : (
            <div className="ag-detail-enquiry-card">
              <p className="ag-eyebrow">Personal guidance</p>
              <h2>Plan your next step.</h2>
              <p>{isUniversity ? institutionName : 'Discuss programmes, eligibility and your university shortlist.'}</p>
              <DetailLeadForm />
            </div>
          )}
          <div className="ag-detail-shortlist-tip">
            <BookOpen size={28} />
            <h3>Choose with clear information.</h3>
            <p>Compare the programme, current admission route and full costs before applying.</p>
            <Link className="ag-text-link" href="/agriculture-colleges">
              Explore institutions
              <ArrowRight size={15} />
            </Link>
          </div>
        </aside>
      </div>
      <div className="ag-detail-mobile-bar">
        <span className="min-w-0 truncate">{isUniversity ? institutionName : 'Plan your agriculture studies'}</span>
        <DetailAskButton className="shrink-0">Get guidance</DetailAskButton>
      </div>
    </DetailProvider>
  );
}
