import type { Metadata } from 'next';

import {
  CommonApplicationForm,
  type AvailableProgram,
  type AvailableUniversity,
} from '@/components/forms/common-application-form';
import { durationLabel } from '@/components/program/program-facts';
import { getProgramBySlug, listAllPrograms } from '@/lib/cms/repositories/program';
import { getUniversityBySlug, listUniversities, type UniversityCard } from '@/lib/cms/repositories/university';
import { SITE_NAME } from '@/lib/env';
import { buildMetadata } from '@/lib/metadata';

export const metadata: Metadata = buildMetadata({
  title: 'Common Application Form — Agriculture & Allied Degrees',
  description: `Send a unified admission enquiry through ${SITE_NAME} for agriculture and allied degree programmes across universities.`,
  path: '/common-application-form',
});

async function listAllUniversities(): Promise<UniversityCard[]> {
  const all: UniversityCard[] = [];
  let page = 1;

  while (true) {
    const { universities, pagination } = await listUniversities({ page, pageSize: 100 });
    if (!universities || universities.length === 0) break;
    all.push(...universities);
    if (page >= (pagination?.pageCount ?? 1) || page >= 100) break;
    page++;
  }

  return all;
}

export default async function ApplicationFormPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const params = await searchParams;
  const universitySlug = typeof params.university === 'string' ? params.university : undefined;
  const programSlug = typeof params.program === 'string' ? params.program : undefined;

  const [university, program, allUniversities, programs] = await Promise.all([
    universitySlug ? getUniversityBySlug(universitySlug) : null,
    programSlug ? getProgramBySlug(programSlug) : null,
    listAllUniversities(),
    listAllPrograms(),
  ]);

  const availableUniversities: AvailableUniversity[] = allUniversities.map((item) => {
    const approvalNames = item.approvals.map((approval) => approval.name).filter(Boolean);
    return {
      id: item.documentId,
      name: item.name,
      shortName: item.name,
      slug: item.slug,
      naac: item.approvals.find((approval) => /naac|icar|ugc/i.test(approval.name))?.name ?? '',
      nirf: item.rankings[0]?.name,
      ugcApproved: item.approvals.some((approval) => /\bugc\b/i.test(approval.name)),
      approvals: approvalNames,
    };
  });

  const availablePrograms: AvailableProgram[] = programs.map((item) => ({
    id: item.documentId,
    name: item.full_name || item.name,
    shortName: item.name,
    slug: item.slug,
    stream: item.stream?.name || '',
    level: item.course?.level?.name || '',
    duration: durationLabel(item) || item.duration_text || '',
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
