import Link from 'next/link';
import {
  ArrowRight,
  BookOpen,
  Briefcase,
  Check,
  ChevronDown,
  ClipboardCheck,
  Clock3,
  ExternalLink,
  FileText,
  FlaskConical,
  GraduationCap,
  IndianRupee,
  Landmark,
  Lightbulb,
  Route,
  ShieldCheck,
  Sparkles,
  UserCheck,
} from 'lucide-react';
import { SITE_NAME } from '@/lib/env';
import { AcademicArt } from './academic-art';
import { DetailAskButton, DetailExplorer } from './detail-client';
import { feeText, type ProgrammeModel } from './detail-models';

const heading = (eyebrow: string, title: string) => (
  <div className="ag-detail-section-heading">
    <p className="ag-eyebrow">{eyebrow}</p>
    <h2>{title}</h2>
  </div>
);

export const PROGRAMME_CONTENT_LINKS = [
  ['overview', 'Overview'],
  ['curriculum', 'Curriculum'],
  ['eligibility', 'Eligibility & admission'],
  ['fees', 'Fees'],
  ['universities', 'Universities'],
  ['careers', 'Careers'],
  ['faqs', 'FAQs'],
  ['sources', 'Sources'],
] as const;

function validFaqs(model: ProgrammeModel) {
  return (model.content?.faqs || []).filter((faq) => faq?.question?.trim() && faq?.answer?.trim());
}

function hasCurriculumContent(model: ProgrammeModel): boolean {
  const curriculum = model.content?.curriculum;
  return Boolean(
    curriculum?.intro ||
      curriculum?.structure?.length ||
      curriculum?.specialisations?.length ||
      curriculum?.practical_learning?.length
  );
}

function hasEligibilityContent(model: ProgrammeModel): boolean {
  const admission = model.content?.admission;
  return Boolean(
    model.eligibility.length ||
      admission?.documents?.length ||
      admission?.routes?.length ||
      admission?.exams?.length ||
      model.exams.length ||
      admission?.steps?.length
  );
}

function hasFeesContent(model: ProgrammeModel): boolean {
  const fees = model.content?.fees;
  return Boolean(fees?.summary || fees?.observed_examples?.length || fees?.verification);
}

function hasCareersContent(model: ProgrammeModel): boolean {
  const c = model.content;
  const careers = c?.careers;
  return Boolean(
    careers?.intro ||
      careers?.roles?.length ||
      careers?.sectors?.length ||
      careers?.public_sector_routes?.length ||
      careers?.higher_study?.length ||
      c?.skills?.length ||
      model.averagePackage
  );
}

export function programmeContentLinks(model: ProgrammeModel): Array<{ id: string; label: string; href: string }> {
  const visible = new Set<string>(['overview', 'universities']);
  if (hasCurriculumContent(model)) visible.add('curriculum');
  if (hasEligibilityContent(model)) visible.add('eligibility');
  if (hasFeesContent(model)) visible.add('fees');
  if (hasCareersContent(model)) visible.add('careers');
  if (validFaqs(model).length > 0) visible.add('faqs');
  if (model.content?.sources?.length) visible.add('sources');

  return PROGRAMME_CONTENT_LINKS.filter(([id]) => visible.has(id)).map(([id, label]) => ({
    id,
    label,
    href: `#${id}`,
  }));
}

/** Programme page sections rendered from CMS programme_content JSON; layout is specific to programme pages. */
export function ProgrammeContentSections({ model }: { model: ProgrammeModel }) {
  const c = model.content!;
  const overview = c.overview;
  const curriculum = c.curriculum;
  const admission = c.admission;
  const careers = c.careers;
  const regulator = model.regulator || c.regulator;
  const durationNote = model.durationNote || c.duration_note;
  const faqs = validFaqs(model);
  const sources = (c.sources || []).filter((s) => s?.url && s?.title);
  const observedExamples = c.fees?.observed_examples || [];
  const overviewParagraphs = (overview?.paragraphs?.length ? overview.paragraphs : model.description ? [model.description] : []).filter(Boolean);

  const admissionExamNames = new Set(
    (admission?.exams || []).map((e) => e.name.trim().toLowerCase()).filter(Boolean)
  );
  const modelExamsToShow = model.exams.filter(
    (exam) => !admissionExamNames.has(exam.name.trim().toLowerCase())
  );

  return (
    <>
      <section id="overview" className="ag-detail-section">
        {heading('Know your programme', overview?.heading || 'What this degree is about.')}
        {overviewParagraphs.map(text => (
          <p className="ag-pc-paragraph" key={text.slice(0, 40)}>{text}</p>
        ))}
        {!!model.highlights?.length && (
          <dl className="ag-pc-highlights">
            {model.highlights.map(item => (
              <div key={item.key}><dt>{item.key}</dt><dd>{item.value}</dd></div>
            ))}
          </dl>
        )}
        {durationNote && (
          <p className="ag-pc-note">
            <Clock3 size={15} />
            <span>{durationNote}</span>
          </p>
        )}
        {regulator && (
          <p className="ag-pc-note">
            <ShieldCheck size={15} />
            <span>Academic regulator / framework: <strong>{regulator}</strong></span>
          </p>
        )}
        {!!c.who_should_apply?.length && (
          <div className="ag-pc-fit">
            <div className="ag-pc-fit__head">
              <UserCheck size={22} />
              <h3>Is this programme a good fit for you?</h3>
            </div>
            <ul className="ag-detail-checklist">
              {c.who_should_apply.map(text => (
                <li key={text}><Check size={17} /><span>{text}</span></li>
              ))}
            </ul>
          </div>
        )}
      </section>

      {hasCurriculumContent(model) && (
        <section id="curriculum" className="ag-detail-section">
          {heading('Subjects & practical learning', curriculum?.heading || 'How the curriculum is built.')}
          {curriculum?.intro && <p className="ag-pc-paragraph">{curriculum.intro}</p>}
          {!!curriculum?.structure?.length && (
            <ol className="ag-pc-timeline">
              {curriculum.structure.map((stage, index) => (
                <li key={stage.stage}>
                  <span className="ag-pc-timeline__dot">{index + 1}</span>
                  <div className="min-w-0">
                    <h3>{stage.stage}</h3>
                    {stage.focus && <p>{stage.focus}</p>}
                    {!!stage.courses?.length && (
                      <div className="ag-pc-chips">
                        {stage.courses.map(course => <span key={course}>{course}</span>)}
                      </div>
                    )}
                  </div>
                </li>
              ))}
            </ol>
          )}
          {!!curriculum?.specialisations?.length && (
            <div className="ag-pc-block">
              <h3><Sparkles size={18} />Electives &amp; specialisations</h3>
              <div className="ag-pc-chips ag-pc-chips--soft">
                {curriculum.specialisations.map(item => <span key={item}>{item}</span>)}
              </div>
            </div>
          )}
          {!!curriculum?.practical_learning?.length && (
            <div className="ag-pc-practical">
              {curriculum.practical_learning.map((item, index) => (
                <article key={item.name} className="min-w-0">
                  <AcademicArt cell={[3, 4, 6, 7][index % 4]} />
                  <div className="min-w-0">
                    <h3><FlaskConical size={16} />{item.name}</h3>
                    <p>{item.description}</p>
                  </div>
                </article>
              ))}
            </div>
          )}
          <p className="ag-pc-note"><BookOpen size={15} />Course names, credits and electives differ between universities — read the syllabus of the university you choose.</p>
        </section>
      )}

      {hasEligibilityContent(model) && (
        <section id="eligibility" className="ag-detail-section ag-detail-admission-section">
          {heading('Before you apply', 'Eligibility and admission routes.')}
          <div className="ag-pc-admission">
            {(model.eligibility.length > 0 || Boolean(admission?.documents?.length)) && (
              <div className="min-w-0">
                {model.eligibility.length > 0 && (
                  <>
                    <h3><ClipboardCheck size={18} />Who can apply</h3>
                    <ul className="ag-detail-checklist">
                      {model.eligibility.map(text => (
                        <li key={text}><Check size={17} /><span>{text}</span></li>
                      ))}
                    </ul>
                  </>
                )}
                {!!admission?.documents?.length && (
                  <>
                    <h3 className="ag-pc-subhead"><FileText size={18} />Documents usually requested</h3>
                    <ul className="ag-pc-docs">{admission.documents.map(doc => <li key={doc}>{doc}</li>)}</ul>
                  </>
                )}
              </div>
            )}
            {(Boolean(admission?.routes?.length) || Boolean(admission?.exams?.length) || modelExamsToShow.length > 0) && (
              <div className="min-w-0">
                {!!admission?.routes?.length && (
                  <>
                    <h3><Route size={18} />Admission routes</h3>
                    <div className="ag-pc-routes">
                      {admission.routes.map(route => (
                        <article key={route.name}><h4>{route.name}</h4><p>{route.description}</p></article>
                      ))}
                    </div>
                  </>
                )}
                {(Boolean(admission?.exams?.length) || modelExamsToShow.length > 0) && (
                  <div className="ag-pc-exams">
                    {model.exams.map(exam => (
                      <Link key={exam.href} href={exam.href}>
                        {exam.name}
                        <ArrowRight size={13} />
                      </Link>
                    ))}
                    {(admission?.exams || []).map(exam => {
                      const linkedExam = model.exams.find(
                        m => m.name.trim().toLowerCase() === exam.name.trim().toLowerCase()
                      );
                      if (linkedExam) return null;
                      return exam.url ? (
                        <a key={exam.name} href={exam.url} target="_blank" rel="noopener noreferrer" title={exam.note || undefined}>
                          {exam.name}{exam.conducting_body && <small>{exam.conducting_body}</small>}<ExternalLink size={13} />
                        </a>
                      ) : (
                        <span key={exam.name} title={exam.note || undefined}>
                          {exam.name}{exam.conducting_body && <small>{exam.conducting_body}</small>}
                        </span>
                      );
                    })}
                  </div>
                )}
              </div>
            )}
          </div>
          {!!admission?.steps?.length && (
            <ol className="ag-detail-journey ag-pc-steps">
              {admission.steps.map((step, index) => (
                <li key={step.title}>
                  <span>{index + 1}</span>
                  <div><h3>{step.title}</h3><p>{step.text}</p></div>
                </li>
              ))}
            </ol>
          )}
        </section>
      )}

      {hasFeesContent(model) && (
        <section id="fees" className="ag-detail-section">
          {heading('Fees & costs', 'What you can expect to pay.')}
          <div className="ag-pc-fees">
            <IndianRupee size={28} />
            <div className="min-w-0">
              {c.fees?.summary && <p>{c.fees.summary}</p>}
              <p className="ag-pc-fees__hint">Ask for the fee per semester or year, what it includes (tuition, hostel, examination, practical charges) and the academic year it applies to.</p>
            </div>
            <DetailAskButton variant="ag-button--outline">Get current fee guidance</DetailAskButton>
          </div>
          {observedExamples.length > 0 && (
            <div className="ag-publication-table">
              <table>
                <thead>
                  <tr>
                    <th scope="col">Institution</th>
                    <th scope="col">Observed fee</th>
                    <th scope="col">Period</th>
                    <th scope="col">Academic year</th>
                  </tr>
                </thead>
                <tbody>
                  {observedExamples.map((example, idx) => (
                    <tr key={`${example.institution}-${idx}`}>
                      <th scope="row"><span>{example.institution}</span></th>
                      <td>{feeText(example.amount_inr)}</td>
                      <td>{example.period || '—'}</td>
                      <td>{example.academic_year || '—'}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
          {c.fees?.verification && (
            <p className="ag-pc-fee-alert">
              <strong>Fee verification:</strong> {c.fees.verification}
            </p>
          )}
        </section>
      )}

      <section id="universities" className="ag-detail-section">
        {heading('Where you can study', 'Universities and colleges offering this programme.')}
        <p>
          {model.universities.length
            ? `${SITE_NAME} has researched ${model.universities.length} institution${model.universities.length === 1 ? '' : 's'} that list this programme. Confirm the current intake, eligibility and fees with each institution.`
            : 'Talk to a counsellor to find institutions that offer this programme in your preferred states.'}
        </p>
        {model.universities.length ? (
          <DetailExplorer items={model.universities} kind="universities" />
        ) : (
          <div className="ag-detail-question-box">
            <GraduationCap size={27} />
            <div>
              <h3>Build your shortlist.</h3>
              <p>Share your preferred locations and academic background to discuss suitable options.</p>
            </div>
            <DetailAskButton>Explore your options</DetailAskButton>
          </div>
        )}
      </section>

      {hasCareersContent(model) && (
        <section id="careers" className="ag-detail-section ag-pc-careers">
          {heading('From degree to career', careers?.heading || 'Where this programme can lead.')}
          {careers?.intro && <p className="ag-pc-paragraph">{careers.intro}</p>}
          {model.averagePackage && (
            <p className="ag-detail-published-package">
              <strong>Published average package: {model.averagePackage}</strong>
            </p>
          )}
          {!!careers?.roles?.length && (
            <div className="ag-pc-roles">
              {careers.roles.map(role => (
                <article key={role.title} className="min-w-0">
                  <Briefcase size={18} />
                  <h3>{role.title}</h3>
                  <p>{role.description}</p>
                </article>
              ))}
            </div>
          )}
          <div className="ag-pc-career-grid">
            {!!careers?.sectors?.length && (
              <div className="min-w-0">
                <h3><Landmark size={17} />Sectors</h3>
                <div className="ag-pc-chips ag-pc-chips--soft">
                  {careers.sectors.map(s => <span key={s}>{s}</span>)}
                </div>
              </div>
            )}
            {!!careers?.public_sector_routes?.length && (
              <div className="min-w-0">
                <h3><ClipboardCheck size={17} />Public-sector routes</h3>
                <ul className="ag-pc-docs">{careers.public_sector_routes.map(r => <li key={r}>{r}</li>)}</ul>
              </div>
            )}
            {!!careers?.higher_study?.length && (
              <div className="min-w-0">
                <h3><GraduationCap size={17} />Higher study</h3>
                <ul className="ag-pc-docs">{careers.higher_study.map(h => <li key={h}>{h}</li>)}</ul>
              </div>
            )}
            {!!c.skills?.length && (
              <div className="min-w-0">
                <h3><Lightbulb size={17} />Skills you build</h3>
                <ul className="ag-pc-docs">{c.skills.map(s => <li key={s}>{s}</li>)}</ul>
              </div>
            )}
          </div>
          <div className="ag-pc-career-cta">
            <p>Career outcomes depend on the institution, your specialisation and further study. Discuss a realistic pathway with a counsellor.</p>
            <DetailAskButton>Discuss your study pathway</DetailAskButton>
          </div>
        </section>
      )}

      {faqs.length > 0 && (
        <section id="faqs" className="ag-detail-section">
          {heading('Common questions', 'What students usually ask.')}
          <div className="ag-detail-faqs">
            {faqs.map((faq, index) => (
              <details key={faq.question} open={index === 0}>
                <summary><span>{faq.question}</span><ChevronDown size={17} /></summary>
                <p>{faq.answer}</p>
              </details>
            ))}
          </div>
        </section>
      )}

      {sources.length > 0 && (
        <section id="sources" className="ag-detail-section">
          {heading('Official references', 'Sources consulted for this guide.')}
          <ol className="ag-publication-sources">
            {sources.map((src) => (
              <li key={src.id || src.url}>
                <a href={src.url} target="_blank" rel="noopener noreferrer">
                  {src.title}
                  <ExternalLink size={13} />
                </a>
                {(src.kind || src.checked_on || src.notes) && (
                  <p>
                    {[src.kind, src.checked_on ? `Checked ${src.checked_on}` : null, src.notes]
                      .filter(Boolean)
                      .join(' · ')}
                  </p>
                )}
              </li>
            ))}
          </ol>
        </section>
      )}
    </>
  );
}
