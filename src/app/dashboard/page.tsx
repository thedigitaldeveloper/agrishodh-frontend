import type { Metadata } from 'next';
import Link from 'next/link';
import {
  ArrowRight,
  Award,
  Building2,
  ClipboardList,
  FileText,
  GraduationCap,
  Scale,
} from 'lucide-react';

import { ButtonLink } from '@/components/ui/button';
import { getMyStudentProfile } from '@/lib/auth/dashboard';

export const metadata: Metadata = {
  title: 'Student Admission Hub',
  robots: { index: false, follow: false },
};

const QUICK_LINKS = [
  {
    href: '/programs',
    title: 'Agriculture Programmes',
    description: 'Explore B.Sc., M.Sc., Ph.D., and diploma courses across AgriTech and allied sciences.',
    icon: GraduationCap,
  },
  {
    href: '/agriculture-colleges',
    title: 'Agriculture Colleges',
    description: 'Browse ICAR-recognized state agricultural universities and private institutions.',
    icon: Building2,
  },
  {
    href: '/compare',
    title: 'Compare Universities',
    description: 'Evaluate fees, approvals, degree options, and admission criteria side by side.',
    icon: Scale,
  },
  {
    href: '/exams',
    title: 'Entrance Exams',
    description: 'Track ICAR AIEEA, state CET schedules, eligibility, and counselling timelines.',
    icon: FileText,
  },
  {
    href: '/scholarships',
    title: 'Scholarships',
    description: 'Check central, state, and university merit-cum-means financial aid schemes.',
    icon: Award,
  },
  {
    href: '/common-application-form',
    title: 'Common Application Form',
    description: 'Submit one guided application and request callback support from our admissions desk.',
    icon: ClipboardList,
  },
] as const;

export default async function DashboardPage() {
  const profile = await getMyStudentProfile();
  const hasProfileBasics = Boolean(profile?.full_name || profile?.education_level || profile?.target_year);

  return (
    <div className="space-y-8">
      <section className="rounded-card border border-ink-200 bg-white p-6">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="max-w-2xl">
            <p className="text-xs font-bold uppercase tracking-wider text-brand-800">
              Student Admission Hub
            </p>
            <h2 className="mt-1 font-display text-2xl font-bold text-ink-900">
              {profile?.full_name ? `Welcome back, ${profile.full_name}` : 'Plan your agriculture admission'}
            </h2>
            <p className="mt-2 text-sm leading-relaxed text-ink-600">
              {hasProfileBasics
                ? 'Keep your academic preferences up to date and explore verified programmes, universities, entrance exams, and scholarships from one place.'
                : 'Complete your student profile with your education level, target admission year, and interested streams so we can tailor your admission guidance.'}
            </p>
          </div>
          <div className="flex flex-wrap gap-3">
            <ButtonLink href="/dashboard/profile" variant="outline" size="sm">
              {hasProfileBasics ? 'Edit my profile' : 'Complete my profile'}
            </ButtonLink>
            <ButtonLink href="/common-application-form" size="sm">
              Start application
            </ButtonLink>
          </div>
        </div>

        {profile && (profile.interested_streams.length > 0 || profile.target_year || profile.city || profile.state) ? (
          <dl className="mt-6 grid gap-4 border-t border-ink-150 pt-5 sm:grid-cols-3">
            <div>
              <dt className="text-xs font-semibold text-ink-500">Target admission year</dt>
              <dd className="mt-1 text-sm font-semibold text-ink-900">
                {profile.target_year ?? 'Not set'}
              </dd>
            </div>
            <div>
              <dt className="text-xs font-semibold text-ink-500">Location</dt>
              <dd className="mt-1 text-sm font-semibold text-ink-900">
                {[profile.city, profile.state].filter(Boolean).join(', ') || 'Not set'}
              </dd>
            </div>
            <div>
              <dt className="text-xs font-semibold text-ink-500">Interested streams</dt>
              <dd className="mt-1 text-sm font-semibold text-ink-900">
                {profile.interested_streams.length > 0
                  ? profile.interested_streams.map((stream) => stream.name).join(', ')
                  : 'None selected'}
              </dd>
            </div>
          </dl>
        ) : null}
      </section>

      <section aria-labelledby="hub-explore-heading">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 id="hub-explore-heading" className="text-xl font-bold text-ink-900">
            Explore admissions &amp; resources
          </h2>
        </div>

        <div className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {QUICK_LINKS.map((item) => {
            const Icon = item.icon;
            return (
              <Link
                key={item.href}
                href={item.href}
                className="group flex flex-col justify-between rounded-card border border-ink-200 bg-white p-5 transition-colors hover:border-brand-300 hover:bg-brand-50/30"
              >
                <div>
                  <div className="inline-flex size-10 items-center justify-center rounded-xl bg-brand-50 text-brand-800">
                    <Icon className="size-5" aria-hidden="true" />
                  </div>
                  <h3 className="mt-3 font-display text-base font-bold text-ink-900 group-hover:text-brand-800">
                    {item.title}
                  </h3>
                  <p className="mt-1.5 text-sm leading-relaxed text-ink-600">{item.description}</p>
                </div>
                <span className="mt-4 inline-flex items-center gap-1.5 text-xs font-bold text-brand-800">
                  <span>Open</span>
                  <ArrowRight className="size-3.5 transition-transform group-hover:translate-x-0.5" aria-hidden="true" />
                </span>
              </Link>
            );
          })}
        </div>
      </section>

      <section className="surface-inverse rounded-card bg-brand-900 px-6 py-8 text-white">
        <h2 className="font-display text-xl font-bold text-white">
          Need personalised admission guidance?
        </h2>
        <p className="mt-2 max-w-2xl text-sm text-white/80">
          Submit the Common Application Form for university shortlisting and fee breakdowns, or browse community questions &amp; answers.
        </p>
        <div className="mt-5 flex flex-wrap gap-3">
          <ButtonLink href="/common-application-form" variant="accent" size="sm">
            Request counselling
          </ButtonLink>
          <ButtonLink href="/qna" variant="inverse" size="sm">
            Browse Q&amp;A
          </ButtonLink>
        </div>
      </section>
    </div>
  );
}
