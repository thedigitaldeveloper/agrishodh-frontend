import Image from 'next/image';
import Link from 'next/link';
import { ArrowRight, Award, BookOpen, Building2, Calendar, Check, ChevronDown, ChevronRight, Clock3, ExternalLink, FileText, FlaskConical, GraduationCap, Leaf, MapPin, ShieldCheck, Sprout, UsersRound } from 'lucide-react';
import { SectionBody } from '@/components/cms/section-body';
import { RichText } from '@/components/cms/rich-text';
import { mediaUrl } from '@/lib/cms/media';
import { AcademicArt } from './academic-art';
import { GuideArt } from './guide-art';
import {
  DetailAdmissionPanel,
  DetailAskButton,
  DetailExplorer,
  DetailLeadForm,
  DetailNavigation,
  DetailProgrammeHeroImage,
  DetailProvider,
} from './detail-client';
import { cleanSectionSuffixFor, feeText, stripOwnerPrefix, type ProgrammeModel, type UniversityModel } from './detail-models';
import { programmeContentLinks, ProgrammeContentSections } from './programme-content-sections';
import './detail.css';
import './publication.css';
import './agrico-programme-content.css';

export type DetailFaqEntry = [string, string] | { question: string; answer: string };

export interface DetailPageDefaults {
  admissionSteps?: Array<{ title: string; description: string }>;
  programmeFaqs?: DetailFaqEntry[];
  universityFaqs?: DetailFaqEntry[];
}

const heading = (eyebrow: string, title: string) => (
  <div className="ag-detail-section-heading">
    <p className="ag-eyebrow">{eyebrow}</p>
    <h2>{title}</h2>
  </div>
);

function normalizeFaqPairs(items?: DetailFaqEntry[]): Array<[string, string]> {
  return (items ?? []).flatMap((item) => {
    if (Array.isArray(item)) {
      return item[0]?.trim() && item[1]?.trim() ? [[item[0], item[1]]] : [];
    }
    return item?.question?.trim() && item?.answer?.trim() ? [[item.question, item.answer]] : [];
  });
}

function Crumbs({
  name,
  university = false,
  tabLabel,
  parentPath,
}: {
  name: string;
  university?: boolean;
  tabLabel?: string;
  parentPath?: string;
}) {
  return (
    <nav className="ag-detail-crumbs" aria-label="Breadcrumb">
      <Link href="/">Home</Link>
      <ChevronRight size={12} />
      <Link href={university ? '/agriculture-colleges' : '/programs'}>
        {university ? 'Universities' : 'Programmes'}
      </Link>
      <ChevronRight size={12} />
      {tabLabel && parentPath ? (
        <>
          <Link href={parentPath}>{name}</Link>
          <ChevronRight size={12} />
          <span aria-current="page">{tabLabel}</span>
        </>
      ) : (
        <span aria-current="page">{name}</span>
      )}
    </nav>
  );
}

function Journey({ steps }: { steps: Array<{ title: string; description: string }> }) {
  if (!steps.length) return null;
  return (
    <ol className="ag-detail-journey">
      {steps.map((step, index) => (
        <li key={step.title}>
          <span>{index + 1}</span>
          <div>
            <h3>{step.title}</h3>
            <p>{step.description}</p>
          </div>
        </li>
      ))}
    </ol>
  );
}

function Faqs({ items }: { items: Array<[string, string]> }) {
  if (!items.length) return null;
  return (
    <div className="ag-detail-faqs">
      {items.map(([question, answer], index) => (
        <details key={question} open={index === 0}>
          <summary>
            <span>{question}</span>
            <ChevronDown size={17} />
          </summary>
          <p>{answer}</p>
        </details>
      ))}
    </div>
  );
}

function LeadSidebar({
  name,
  programSlug,
  universitySlug,
  universityName,
  fee,
  feeNote,
  feeLabel,
  feeEyebrow,
  eligibility = [],
  resources,
}: {
  name: string;
  programSlug?: string;
  universitySlug?: string;
  universityName?: string;
  fee?: number | null;
  feeNote?: string | null;
  feeLabel?: string;
  feeEyebrow?: string;
  eligibility?: string[];
  resources: { name: string; href: string }[];
}) {
  const computedFee = feeLabel || (fee !== undefined ? feeText(fee) : 'Request current fees');
  return (
    <aside className="ag-detail-sidebar min-w-0 max-w-full" aria-label="Admission guidance">
      <DetailAdmissionPanel
        name={name}
        universitySlug={universitySlug || ''}
        universityName={universityName || 'Verified Indian Campuses'}
        programSlug={programSlug}
        programTitle={name}
        feeEyebrow={feeEyebrow || (universitySlug ? 'Verified tuition fee' : 'Indicative annual fee')}
        feeLabel={computedFee}
        feeSubtext={feeNote || null}
        showApply
        applyLabel={`Apply for ${name}`}
        eligibility={eligibility}
      />
      <details id="detail-enquiry" className="rs-pd-inline-callback">
        <summary>Request a quick callback instead</summary>
        <div className="rs-pd-inline-callback-body">
          <DetailLeadForm compact />
        </div>
      </details>
      {resources.length > 0 && (
        <div className="ag-detail-resource-card">
          <h3>Useful resources</h3>
          {resources.map(resource => (
            <a key={resource.href + resource.name} href={resource.href} target="_blank" rel="noopener noreferrer">
              <FileText size={18} />
              <span>{resource.name}</span>
              <ExternalLink size={15} />
            </a>
          ))}
        </div>
      )}
      <div className="ag-detail-shortlist-tip">
        <GuideArt variant="degree-choice" />
        <h3>Choose with a clearer picture.</h3>
        <p>Look at what you’ll study, how you’ll learn and where you want to go.</p>
        <Link href="/#compare">
          Compare study pathways
          <ArrowRight size={15} />
        </Link>
      </div>
    </aside>
  );
}

function Closing() {
  return (
    <section className="ag-detail-closing">
      <div className="ag-container">
        <div>
          <p className="ag-eyebrow ag-eyebrow--light">Your next step</p>
          <h2>A clearer choice starts<br />with a conversation.</h2>
          <p>Talk through your interests, university options and admission questions.</p>
        </div>
        <DetailAskButton variant="ag-button--lime">Talk to a counsellor</DetailAskButton>
      </div>
    </section>
  );
}

export function AgricoProgrammeDetail({
  model,
  defaults,
}: {
  model: ProgrammeModel;
  defaults?: DetailPageDefaults;
}) {
  const hasAuthored = Boolean(model.section?.content?.length);
  const activeSection = model.sections.find(s => (s.secondary_slug || s.slug) === model.activeSlug);
  const activeCleanSuffix = model.activeSlug ? cleanSectionSuffixFor(model.activeSlug, model.slug) : null;
  const isSubTab = Boolean(activeCleanSuffix && activeCleanSuffix !== 'overview');
  const activeTabLabel = isSubTab ? (activeSection?.display_name || activeSection?.name || model.section?.display_name || model.section?.name) : undefined;
  const heroTitle = isSubTab && model.section?.heading ? model.section.heading : model.name;
  const heroDescription = isSubTab && model.section?.seo?.metaDescription ? model.section.seo.metaDescription : model.description;
  const heroEyebrow = isSubTab && activeTabLabel ? `Agriculture education · ${activeTabLabel}` : (model.content?.hero?.eyebrow || 'Agriculture education · Programme guide');

  const curriculumSection = model.sections.find(s =>
    cleanSectionSuffixFor(s.secondary_slug || s.slug || '', model.slug) === 'curriculum'
  );
  const curriculumHref = curriculumSection
    ? `${model.path}-${cleanSectionSuffixFor(curriculumSection.secondary_slug || curriculumSection.slug, model.slug)}`
    : null;

  const syllabusResource = model.resources.find(r => /syllabus/i.test(r.name));
  const admissionSteps = defaults?.admissionSteps ?? [];
  const programmeFaqs = normalizeFaqPairs(defaults?.programmeFaqs);

  const hasFallbackOverview = Boolean(
    model.richDescription?.length ||
      model.description ||
      model.subjects ||
      model.practical ||
      model.careers ||
      model.highlights?.length
  );
  const hasFallbackCurriculum = Boolean(model.topics.length || syllabusResource);
  const hasFallbackEligibility = Boolean(
    model.eligibility.length || model.exams.length || admissionSteps.length
  );
  const hasFallbackCareers = Boolean(model.careers || model.averagePackage);
  const hasFallbackFaqs = programmeFaqs.length > 0;

  const links = model.sections.length > 1
    ? model.sections.map((s, index) => {
        const cleanSuffix = cleanSectionSuffixFor(s.secondary_slug || s.slug, model.slug);
        return {
          id: s.secondary_slug || s.slug,
          label: s.display_name || s.name || s.slug,
          href: index === 0 || cleanSuffix === 'overview'
            ? model.path
            : `${model.path}-${cleanSuffix}`,
        };
      })
    : model.content
      ? programmeContentLinks(model)
      : ([
          ...(hasFallbackOverview ? [['overview', 'Overview'] as const] : []),
          ...(hasFallbackCurriculum ? [['curriculum', 'Curriculum'] as const] : []),
          ...(hasFallbackEligibility ? [['eligibility', 'Eligibility'] as const] : []),
          ['universities', 'Universities'] as const,
          ...(hasFallbackCareers ? [['careers', 'Career pathways'] as const] : []),
          ...(hasFallbackFaqs ? [['faqs', 'FAQs'] as const] : []),
        ]).map(([id, label]) => ({ id, label, href: '#' + id }));

  const facts = [
    { icon: GraduationCap, label: 'Study level', value: model.level },
    { icon: Clock3, label: 'Duration', value: model.duration },
    { icon: Building2, label: 'Learning format', value: model.mode },
    { icon: Sprout, label: 'Study focus', value: model.focus },
  ].filter(item => item.value);

  return (
    <DetailProvider context={model.context} kind="programme">
      <section className="ag-detail-hero">
        <div className="ag-container min-w-0">
          <Crumbs name={model.name} tabLabel={activeTabLabel ?? undefined} parentPath={model.path} />
          <div className="ag-detail-hero__grid">
            <div className="min-w-0">
              <p className="ag-eyebrow">{heroEyebrow}</p>
              <h1>{heroTitle}</h1>
              {model.offeredAt && model.universityPath && (
                <Link className="ag-detail-offered-at" href={model.universityPath}>
                  <Building2 size={17} />At {model.offeredAt}<ArrowRight size={15} />
                </Link>
              )}
              {heroDescription && <p className="ag-detail-hero__description">{heroDescription}</p>}
              <div className="ag-detail-hero__actions">
                <DetailAskButton>Get programme guidance</DetailAskButton>
                {model.sections.length > 1 ? (
                  isSubTab ? (
                    <Link href={model.path} className="ag-text-link">
                      Back to full overview
                      <ArrowRight size={16} />
                    </Link>
                  ) : curriculumHref ? (
                    <Link href={curriculumHref} className="ag-text-link">
                      Explore the curriculum
                      <ArrowRight size={16} />
                    </Link>
                  ) : null
                ) : (model.content || hasFallbackCurriculum) ? (
                  <a href="#curriculum" className="ag-text-link">
                    Explore the curriculum
                    <ArrowRight size={16} />
                  </a>
                ) : null}
              </div>
              <p className="ag-detail-hero__note"><BookOpen size={15} />Understand your degree. Plan your next step.</p>
            </div>
            <div className="ag-detail-hero__visual">
              <DetailProgrammeHeroImage
                heroImage={model.heroImage}
                fallbackAlt="Illustrative agriculture technology learning scene with students examining a teaching drone"
              />
              <span><FlaskConical size={18} />{model.heroCaption || model.focus || model.name}</span>
            </div>
          </div>
        </div>
      </section>

      {facts.length > 0 && (
        <div className="ag-detail-fact-strip">
          <div className="ag-container min-w-0">
            {facts.map(fact => (
              <div key={fact.label}>
                <fact.icon size={25} strokeWidth={1.5} />
                <span className="min-w-0">
                  <small>{fact.label}</small>
                  <strong>{fact.value}</strong>
                </span>
              </div>
            ))}
          </div>
        </div>
      )}

      {links.length > 0 && <DetailNavigation links={links} current={model.activeSlug} label="Programme sections" />}

      <div className="ag-container ag-detail-layout min-w-0">
        <article className="ag-detail-main min-w-0 max-w-full">
          {hasAuthored ? (
            <div className="ag-detail-authored ag-publication-body min-w-0 max-w-full">
              <SectionBody section={model.section} />
            </div>
          ) : model.content ? (
            <ProgrammeContentSections model={model} />
          ) : (
            <>
              {hasFallbackOverview && (
                <section id="overview" className="ag-detail-section">
                  {heading('Know your programme', 'A degree built around your interests.')}
                  {model.richDescription?.length ? (
                    <div className="ag-detail-lead"><RichText content={model.richDescription} /></div>
                  ) : model.description ? (
                    <p className="ag-detail-lead">{model.description}</p>
                  ) : null}
                  {(model.subjects || model.practical || model.careers) && (
                    <div className="ag-detail-overview-grid">
                      {model.subjects && (
                        <div>
                          <BookOpen size={24} />
                          <h3>What you’ll study</h3>
                          <p>{model.subjects}</p>
                        </div>
                      )}
                      {model.practical && (
                        <div>
                          <FlaskConical size={24} />
                          <h3>How you’ll learn</h3>
                          <p>{model.practical}</p>
                        </div>
                      )}
                      {model.careers && (
                        <div>
                          <Leaf size={24} />
                          <h3>Where it could lead</h3>
                          <p>{model.careers}</p>
                        </div>
                      )}
                    </div>
                  )}
                  {!!model.highlights?.length && (
                    <dl className="ag-detail-university-facts">
                      {model.highlights.map(item => (
                        <div key={item.key}><dt>{item.key}</dt><dd>{item.value}</dd></div>
                      ))}
                    </dl>
                  )}
                </section>
              )}

              {hasFallbackCurriculum && (
                <section id="curriculum" className="ag-detail-section">
                  {heading('Subjects & practical learning', 'Explore what’s behind the degree.')}
                  <p>Use these study areas as a starting point, then read the curriculum from your chosen university.</p>
                  {model.topics.length > 0 && (
                    <div className="ag-detail-topic-grid">
                      {model.topics.map(topic => (
                        <article key={topic.title}>
                          <AcademicArt cell={topic.art} />
                          <h3>{topic.title}</h3>
                          <p>{topic.description}</p>
                        </article>
                      ))}
                    </div>
                  )}
                  {syllabusResource && (
                    <a className="ag-text-link" href={syllabusResource.href} target="_blank" rel="noopener noreferrer">
                      View programme syllabus<ArrowRight size={15} />
                    </a>
                  )}
                </section>
              )}

              {hasFallbackEligibility && (
                <section id="eligibility" className="ag-detail-section ag-detail-admission-section">
                  {heading('Before you apply', 'Find your route into the programme.')}
                  <div className="ag-detail-admission-grid">
                    {(model.eligibility.length > 0 || model.exams.length > 0) && (
                      <div>
                        <h3>Eligibility &amp; entry requirements</h3>
                        {model.eligibility.length > 0 && (
                          <ul className="ag-detail-checklist">
                            {model.eligibility.map(text => (
                              <li key={text}><Check size={17} /><span>{text}</span></li>
                            ))}
                          </ul>
                        )}
                        {model.exams.length > 0 && (
                          <div className="ag-detail-exam-tags">
                            {model.exams.map(exam => (
                              <Link key={exam.href} href={exam.href}>{exam.name}<ArrowRight size={14} /></Link>
                            ))}
                          </div>
                        )}
                      </div>
                    )}
                    {admissionSteps.length > 0 && (
                      <div>
                        <h3>Your application, step by step</h3>
                        <Journey steps={admissionSteps} />
                      </div>
                    )}
                  </div>
                </section>
              )}

              <section id="universities" className="ag-detail-section">
                {heading('Explore university options', model.offeredAt ? 'Explore the university behind your programme.' : 'Find a campus that fits your course.')}
                <p>Compare the exact programme, curriculum, campus and current admission requirements.</p>
                {model.universities.length ? (
                  <DetailExplorer items={model.universities} kind="universities" />
                ) : (
                  <div className="ag-detail-question-box">
                    <Building2 size={27} />
                    <div>
                      <h3>Build your university shortlist.</h3>
                      <p>Talk through your preferred locations, study interests and programme requirements.</p>
                    </div>
                    <DetailAskButton>Explore your options</DetailAskButton>
                  </div>
                )}
              </section>

              {hasFallbackCareers && (
                <section id="careers" className="ag-detail-section ag-detail-careers">
                  {heading('From degree to next step', 'Connect your studies with your ambitions.')}
                  <div>
                    <AcademicArt cell={8} />
                    <div>
                      {model.careers && <h3>{model.careers}</h3>}
                      {model.averagePackage && (
                        <p className="ag-detail-published-package"><strong>Published average package: {model.averagePackage}</strong></p>
                      )}
                      <p>Explore roles that match your subjects and practical skills. Career requirements and further study options depend on the role, qualification and institution.</p>
                      <DetailAskButton variant="ag-button--outline">Discuss your study pathway</DetailAskButton>
                    </div>
                  </div>
                </section>
              )}

              {hasFallbackFaqs && (
                <section id="faqs" className="ag-detail-section">
                  {heading('Common questions', 'A few things you might be wondering.')}
                  <Faqs items={programmeFaqs} />
                </section>
              )}
            </>
          )}
        </article>

        <LeadSidebar
          name={model.name}
          programSlug={model.context.programSlug}
          universitySlug={model.context.universitySlug}
          universityName={
            model.offeredAt ||
            model.context.universityName ||
            (model.universities.length > 0
              ? `${model.universities.length} ${model.universities.length === 1 ? 'Verified Campus' : 'Verified Campuses'}`
              : 'Verified Indian Campuses')
          }
          fee={model.fee}
          feeNote={model.feeNote}
          feeLabel={model.feeLabel}
          feeEyebrow={model.offeredAt ? 'Verified tuition fee' : model.feeEyebrow}
          eligibility={model.eligibility}
          resources={model.resources}
        />
      </div>

      {model.related.length > 0 && (
        <section className="ag-detail-related">
          <div className="ag-container min-w-0">
            {heading('Keep exploring', 'More ways to study agriculture.')}
            <div>
              {model.related.map(item => (
                <Link key={item.href} href={item.href} className="min-w-0">
                  <span><GraduationCap size={25} /></span>
                  <h3>{item.name}</h3>
                  <p>{[item.level, item.duration].filter(Boolean).join(' · ')}</p>
                  <strong>Explore programme<ArrowRight size={16} /></strong>
                </Link>
              ))}
            </div>
          </div>
        </section>
      )}

      <Closing />
      <div className="ag-detail-mobile-bar">
        <span className="min-w-0 truncate">{model.name}</span>
        <DetailAskButton className="shrink-0">Get guidance</DetailAskButton>
      </div>
    </DetailProvider>
  );
}

export function AgricoUniversityDetail({
  model,
  defaults,
}: {
  model: UniversityModel;
  defaults?: DetailPageDefaults;
}) {
  const path = '/university/' + model.slug;
  const activeSection = model.sections.find(s => (s.secondary_slug || s.slug) === model.activeSlug) ?? model.section;
  const activeCleanSuffix = model.activeSlug ? cleanSectionSuffixFor(model.activeSlug, model.slug) : null;
  const isSubTab = Boolean(activeCleanSuffix && activeCleanSuffix !== 'overview');
  const activeTabLabel = isSubTab
    ? (activeSection?.display_name || activeSection?.name || model.section?.display_name || model.section?.name)
    : undefined;

  const admissionSteps = defaults?.admissionSteps ?? [];
  const universityFaqs = normalizeFaqPairs(defaults?.universityFaqs);

  const links = model.sections.length > 1
    ? model.sections.map((s, i) => {
        const rawSuffix = stripOwnerPrefix(s.secondary_slug || s.slug, model.slug);
        const cleanSuffix = cleanSectionSuffixFor(s.secondary_slug || s.slug, model.slug);
        return {
          id: s.secondary_slug || s.slug,
          label: s.display_name || s.name || s.slug,
          href: i === 0 || cleanSuffix === 'overview' ? path : `${path}/${rawSuffix}`,
        };
      })
    : ([
        ['overview', 'Overview'] as const,
        ['programmes', 'Programmes & fees'] as const,
        ['admissions', 'Admissions'] as const,
        ['campus', 'Campus learning'] as const,
        ['recognition', 'Recognition'] as const,
        ...(universityFaqs.length > 0 ? [['faqs', 'FAQs'] as const] : []),
      ]).map(([id, label]) => ({ id, label, href: '#' + id }));

  const hasHeroBadges = Boolean(
    model.approvals.length || model.affiliations?.length || model.rankings?.length
  );

  return (
    <DetailProvider context={model.context} kind="university">
      <section className="ag-detail-hero ag-detail-hero--university">
        <div className="ag-container min-w-0">
          <Crumbs name={model.name} university tabLabel={activeTabLabel ?? undefined} parentPath={path} />
          <div className="ag-detail-university-hero-grid">
            <div className="min-w-0">
              <p className="ag-eyebrow">
                {model.ownership
                  ? `${model.ownership}${model.approvals[0] ? ` · ${model.approvals[0]}` : ''}`
                  : 'Explore your university'}
              </p>
              <div className="ag-detail-university-identity">
                <span>{model.logo ? <Image src={model.logo} width={84} height={84} alt={model.name + ' logo'} /> : model.mark}</span>
                <h1 className="min-w-0">{model.name}</h1>
              </div>
              <div className="ag-uni-hero-meta">
                <div className="ag-uni-hero-facts">
                  <span className="ag-uni-hero-fact"><MapPin size={14} /> {[model.city, model.state].filter(Boolean).join(', ') || 'India'}</span>
                  {model.established && <span className="ag-uni-hero-fact"><Calendar size={14} /> Est. {model.established}</span>}
                  {model.ownership && <span className="ag-uni-hero-fact"><Building2 size={14} /> {model.ownership}</span>}
                </div>
                {hasHeroBadges && (
                  <div className="ag-uni-hero-badges" aria-label="Accreditations, affiliations and rankings">
                    {model.approvals.map(badge => (
                      <span key={badge} className="ag-uni-badge ag-uni-badge--accreditation"><ShieldCheck size={13} /> {badge}</span>
                    ))}
                    {model.affiliations?.map(aff => (
                      <span key={aff} className="ag-uni-badge ag-uni-badge--affiliation"><Award size={13} /> {aff}</span>
                    ))}
                    {model.rankings?.map(rank => (
                      <span key={rank} className="ag-uni-badge ag-uni-badge--ranking"><Award size={13} /> {rank}</span>
                    ))}
                  </div>
                )}
              </div>
              <div className="ag-detail-hero__actions">
                <DetailAskButton>Get admission guidance</DetailAskButton>
                <a className="ag-text-link" href="#programmes">Explore programmes<ArrowRight size={16} /></a>
              </div>
            </div>
            <div className="ag-detail-university-visual">
              {model.image ? (
                <Image src={model.image.src} alt={model.image.alt} fill preload sizes="(max-width: 760px) 100vw, 38vw" />
              ) : (
                <>
                  <AcademicArt cell={4} eager />
                  <div><span>Curriculum</span><span>Campus learning</span><span>Your next step</span></div>
                </>
              )}
            </div>
          </div>
        </div>
      </section>

      <DetailNavigation links={links} current={model.activeSlug} label="University sections" />

      <div className="ag-container ag-detail-university-main min-w-0">
        <section id="overview" className="ag-detail-section ag-detail-university-intro">
          <div className="min-w-0">
            {heading('Look beyond the name', 'Get to know your university.')}
            {model.section?.content?.length ? (
              <div className="ag-detail-authored ag-publication-body min-w-0 max-w-full">
                <SectionBody section={model.section} heading={model.section.heading || model.section.display_name || model.section.name} />
              </div>
            ) : (
              <>
                {model.description && <p className="ag-detail-lead">{model.description}</p>}
                <div className="ag-detail-overview-grid">
                  <div><BookOpen size={24} /><h3>Academic pathways</h3><p>Explore subjects, degrees and specialisations that match your interests.</p></div>
                  <div><FlaskConical size={24} /><h3>Learning experience</h3><p>Look at practical study, projects and the facilities used in your programme.</p></div>
                  <div><UsersRound size={24} /><h3>Your university fit</h3><p>Consider location, campus life and the support you need while studying.</p></div>
                </div>
                <aside className="ag-detail-university-summary ag-detail-university-summary--inline">
                  <h3>University at a glance</h3>
                  <dl>
                    {[
                      { key: 'Location', value: [model.city, model.state].filter(Boolean).join(', ') },
                      { key: 'Institution', value: model.ownership },
                      { key: 'Established', value: model.established },
                      { key: model.editorial ? 'Explore study areas' : 'Published programmes', value: String(model.programmes.length) },
                      { key: 'Address', value: model.address },
                    ].filter(item => item.value).map(item => (
                      <div key={item.key}><dt>{item.key}</dt><dd>{item.value}</dd></div>
                    ))}
                  </dl>
                  {model.resources.map(resource => (
                    <a href={resource.href} target="_blank" rel="noopener noreferrer" key={resource.name}>
                      <FileText size={17} />{resource.name}<ExternalLink size={14} />
                    </a>
                  ))}
                </aside>
              </>
            )}
            {model.highlights.length > 0 && (
              <dl className="ag-detail-university-facts">
                {model.highlights.map(f => (
                  <div key={f.key}><dt>{f.key}</dt><dd>{f.value}</dd></div>
                ))}
              </dl>
            )}
          </div>
          <div className="rs-ud-sidebar-stack min-w-0 max-w-full">
            <DetailAdmissionPanel
              name={model.name}
              universitySlug={model.slug}
              universityName={model.name}
              courses={model.programmes.map(p => p.name)}
              showApply
              applyLabel={`Apply to ${model.name}`}
              whatsapp={model.whatsapp || undefined}
              phone={model.phone}
            />
            <details className="rs-pd-inline-callback">
              <summary>Request a quick callback instead</summary>
              <div className="rs-pd-inline-callback-body">
                <DetailLeadForm compact />
              </div>
            </details>
            {Boolean(model.section?.content?.length) && (
              <aside className="ag-detail-university-summary">
                <h3>University at a glance</h3>
                <dl>
                  {[
                    { key: 'Location', value: [model.city, model.state].filter(Boolean).join(', ') },
                    { key: 'Institution', value: model.ownership },
                    { key: 'Established', value: model.established },
                    { key: model.editorial ? 'Explore study areas' : 'Published programmes', value: String(model.programmes.length) },
                    { key: 'Address', value: model.address },
                  ].filter(item => item.value).map(item => (
                    <div key={item.key}><dt>{item.key}</dt><dd>{item.value}</dd></div>
                  ))}
                </dl>
                {model.resources.map(resource => (
                  <a href={resource.href} target="_blank" rel="noopener noreferrer" key={resource.name}>
                    <FileText size={17} />{resource.name}<ExternalLink size={14} />
                  </a>
                ))}
              </aside>
            )}
          </div>
        </section>

        <section id="programmes" className="ag-detail-section">
          {heading('Find your academic pathway', model.editorial ? 'Explore the programme areas.' : 'Programmes & fees, in one place.')}
          <p>{model.editorial ? 'Explore these degree guides, then confirm the exact programme and current requirements on the university’s official website.' : 'Explore the university’s published programmes and programme-specific fees.'}</p>
          {model.programmes.length ? (
            <DetailExplorer items={model.programmes} kind="programmes" />
          ) : (
            <div className="ag-detail-question-box">
              <BookOpen size={28} />
              <div>
                <h3>Find your programme options.</h3>
                <p>Ask about the current courses, curriculum and entry requirements.</p>
              </div>
              <DetailAskButton>Get programme guidance</DetailAskButton>
            </div>
          )}
        </section>

        <section id="admissions" className="ag-detail-section ag-detail-university-admissions">
          <div>
            {heading('Your admission journey', 'Plan your application, step by step.')}
            <Journey steps={admissionSteps} />
            <div className="ag-detail-admission-note">
              <ShieldCheck size={23} />
              <p>Confirm the current requirements and dates for your chosen programme and campus.</p>
            </div>
          </div>
          <aside>
            <h3>Prepare your questions.</h3>
            <p>A few useful things to ask before making your choice.</p>
            <ul>
              {[
                ['Curriculum', 'What subjects are covered? How much practical learning is included?'],
                ['Eligibility & fees', 'What are the academic requirements, admission route and total charges?'],
                ['Campus experience', 'What learning facilities, accommodation and student support are available?'],
              ].map(([title, text]) => (
                <li key={title}><strong>{title}</strong><p>{text}</p></li>
              ))}
            </ul>
            {model.admissions ? (
              <a className="ag-button" href={model.admissions} target="_blank" rel="noopener noreferrer">
                Official admission information<ExternalLink size={15} />
              </a>
            ) : (
              <DetailAskButton>Discuss your questions</DetailAskButton>
            )}
          </aside>
        </section>

        <section id="campus" className="ag-detail-section ag-detail-campus">
          {heading('Campus & practical learning', 'Look at how you’ll learn.')}
          <div>
            <ul className="ag-detail-checklist">
              {[
                'What laboratories and practical facilities are used by your programme?',
                'Are field visits, design projects or research opportunities part of the curriculum?',
                'What accommodation and student support options are available?',
              ].map(text => (
                <li key={text}><Check size={17} /><span>{text}</span></li>
              ))}
            </ul>
            <AcademicArt cell={7} />
          </div>
        </section>

        {!!model.faculties?.length && (
          <section className="ag-detail-section">
            {heading('People behind your learning', 'Meet the academic community.')}
            <div className="ag-detail-people">
              {model.faculties.map(person => {
                const photoSrc = mediaUrl(person.photo?.url);
                return (
                  <article key={person.documentId}>
                    {photoSrc && <Image src={photoSrc} alt={person.name} width={64} height={64} />}
                    <h3>{person.name}</h3>
                    <p>{person.designation}</p>
                    {person.qualification && <small>{person.qualification}</small>}
                  </article>
                );
              })}
            </div>
          </section>
        )}

        {!!model.recruiters?.length && (
          <section className="ag-detail-section">
            {heading('University-published connections', 'Recruiter information.')}
            <div className="ag-detail-recruiters">
              {model.recruiters.map(recruiter => {
                const logoSrc = mediaUrl(recruiter.logo?.url);
                return (
                  <div key={recruiter.documentId}>
                    {logoSrc ? <Image src={logoSrc} alt={recruiter.name} width={100} height={48} /> : recruiter.name}
                  </div>
                );
              })}
            </div>
          </section>
        )}

        <div className="ag-detail-university-bottom-grid">
          <section id="recognition" className="ag-detail-section">
            {heading('Recognition & accreditation', 'Check the details that matter.')}
            <div className="ag-detail-recognition">
              <ShieldCheck size={31} />
              <div className="min-w-0">
                {[
                  ['Approvals', model.approvals],
                  ['Affiliations', model.affiliations],
                  ['Rankings', model.rankings],
                ].map(([label, values]) =>
                  Array.isArray(values) && values.length > 0 ? (
                    <div className="ag-detail-recognition-group" key={String(label)}>
                      <h4>{String(label)}</h4>
                      <div className="ag-detail-approval-tags">
                        {values.map(name => <span key={name}>{name}</span>)}
                      </div>
                    </div>
                  ) : null
                )}
                <h3>Check your exact course and campus.</h3>
                <p>Read the scope and validity of the relevant recognition or accreditation. Check the programme you plan to join.</p>
                {model.source && (
                  <a className="ag-text-link" href={model.source} target="_blank" rel="noopener noreferrer">
                    Official university information<ExternalLink size={15} />
                  </a>
                )}
              </div>
            </div>
          </section>
          {universityFaqs.length > 0 && (
            <section id="faqs" className="ag-detail-section">
              {heading('Common questions', 'Before you choose.')}
              <Faqs items={universityFaqs} />
            </section>
          )}
        </div>
      </div>

      <section className="ag-detail-university-guidance">
        <div className="ag-container min-w-0">
          <div>
            <p className="ag-eyebrow">Personal admission guidance</p>
            <h2>Let’s talk through<br />your next step.</h2>
            <p>Share your interests and get help preparing your university shortlist.</p>
          </div>
          <DetailLeadForm />
          <AcademicArt cell={5} />
        </div>
      </section>

      {model.related.length > 0 && (
        <section className="ag-detail-related">
          <div className="ag-container min-w-0">
            {heading('Build a thoughtful shortlist', 'Explore other universities.')}
            <div>
              {model.related.map(item => (
                <Link href={item.href} key={item.href} className="min-w-0">
                  <span>{item.mark || <Building2 size={24} />}</span>
                  <h3>{item.name}</h3>
                  <p>{item.description}</p>
                  <strong>Explore university<ArrowRight size={16} /></strong>
                </Link>
              ))}
            </div>
          </div>
        </section>
      )}

      <div className="ag-detail-mobile-bar">
        <span className="min-w-0 truncate">{model.name}</span>
        <DetailAskButton className="shrink-0">Get guidance</DetailAskButton>
      </div>
    </DetailProvider>
  );
}
