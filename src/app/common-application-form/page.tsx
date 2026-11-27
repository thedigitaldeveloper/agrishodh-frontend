import type { Metadata } from 'next';

import {
  CommonApplicationForm,
  type AvailableProgram,
  type AvailableUniversity,
} from '@/components/forms/common-application-form';
import { durationLabel } from '@/components/program/program-facts';
import { getProgramBySlug, listAllPrograms } from '@/lib/cms/repositories/program';
import { getUniversityBySlug, listUniversities } from '@/lib/cms/repositories/university';
import { SITE_NAME } from '@/lib/env';
import { buildMetadata } from '@/lib/metadata';

export const metadata: Metadata = buildMetadata({
  title: 'Common Application Form — Agriculture & Allied Degrees',
  description: `Send a unified admission enquiry through ${SITE_NAME} for agriculture and allied degree programmes across universities.`,
  path: '/common-application-form',
});

export default async function ApplicationFormPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const params = await searchParams;
  const universitySlug = typeof params.university === 'string' ? params.university : undefined;
  const programSlug = typeof params.program === 'string' ? params.program : undefined;

  const [university, program, universityResult, programs] = await Promise.all([
    universitySlug ? getUniversityBySlug(universitySlug) : null,
    programSlug ? getProgramBySlug(programSlug) : null,
    listUniversities({ pageSize: 100 }),
    listAllPrograms(),
  ]);

  const availableUniversities: AvailableUniversity[] = universityResult.universities.map((item) => ({
    id: item.documentId,
    name: item.name,
    shortName: item.name,
    slug: item.slug,
    naac: item.approvals.find((approval) => /naac|icar|ugc/i.test(approval.name))?.name ?? 'ICAR / UGC',
    nirf: item.rankings[0]?.name,
    ugcApproved: true,
  }));

  const availablePrograms: AvailableProgram[] = programs.map((item) => ({
    id: item.documentId,
    name: item.full_name || item.name,
    shortName: item.name,
    slug: item.slug,
    stream: item.stream?.name || 'Agriculture & Allied Sciences',
    level: item.course?.level?.name || 'Undergraduate',
    duration: durationLabel(item) || item.duration_text || '4 Years',
    specializations: [],
    popular: item.tag?.slug === 'popular',
  }));

  const context = university?.name ?? program?.full_name ?? program?.name;

  return (
    <div className="bg-ink-50/40 py-10 lg:py-16">
      <div className="container-page max-w-5xl">
        <h1 className="mb-4 font-display text-2xl font-bold sm:text-3xl">
          {context ? `Apply for ${context}` : 'Common Application Form'}
        </h1>
        <p className="mb-8 text-sm text-ink-600 sm:text-base">
          Select your agriculture or allied science programme and preferred university on {SITE_NAME}, then share your contact details for personalised admission guidance.
        </p>
        <CommonApplicationForm
          initialUniversitySlug={university?.slug ?? universitySlug}
          initialProgramSlug={program?.slug ?? programSlug}
          universitiesList={availableUniversities}
          programsList={availablePrograms}
        />
      </div>
    </div>
  );
}
