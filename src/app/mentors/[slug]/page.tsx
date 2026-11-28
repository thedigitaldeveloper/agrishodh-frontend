import Image from 'next/image';
import Link from 'next/link';
import {
  ArrowRight,
  Briefcase,
  Clock,
  GraduationCap,
  Languages,
  ShieldCheck,
  UserCheck,
} from 'lucide-react';

import { BookingForm } from '@/components/mentor/booking-form';
import { Breadcrumbs } from '@/components/ui/breadcrumbs';
import { ButtonLink } from '@/components/ui/button';
import { EmptyState } from '@/components/ui/empty-state';
import { cmsNotFound } from '@/lib/cms/health';
import { resolveImage } from '@/lib/cms/media';
import {
  generateSlots,
  getMentorBusySlots,
  getMentorBySlug,
  getMentorSlugs,
  listMentors,
} from '@/lib/cms/repositories/mentor';
import { SITE_NAME } from '@/lib/env';
import { buildMetadata } from '@/lib/metadata';
import { JsonLdGraph } from '@/lib/seo/json-ld';
import { breadcrumbSchema, customSchema, type Crumb } from '@/lib/seo/schemas';

export async function generateStaticParams() {
  const slugs = await getMentorSlugs(100);
  return slugs.map((slug) => ({ slug }));
}

export async function generateMetadata({ params }: PageProps<'/mentors/[slug]'>) {
  const { slug } = await params;
  const mentor = await getMentorBySlug(slug);
  const path = `/mentors/${slug}`;
  if (!mentor) return buildMetadata({ title: 'Mentor Not Found', path });

  return buildMetadata({
    seo: mentor.seo,
    title: `${mentor.display_name} — ${SITE_NAME} Academic Mentor`,
    description:
      mentor.headline ??
      `Book a 1-on-1 agriculture admission guidance session with ${mentor.display_name} on ${SITE_NAME}.`,
    path,
    image: mentor.photo?.url ?? null,
  });
}

export default async function MentorPage({ params }: PageProps<'/mentors/[slug]'>) {
  const { slug } = await params;

  const [mentor, { mentors: otherMentors }] = await Promise.all([
    getMentorBySlug(slug),
    listMentors({ pageSize: 4 }),
  ]);

  if (!mentor) cmsNotFound();

  const busy = mentor.is_accepting_bookings ? await getMentorBusySlots(slug) : [];
  const slots = mentor.is_accepting_bookings ? generateSlots(mentor, busy) : [];
  const photo = resolveImage(mentor.photo, mentor.display_name);

  const trail: Crumb[] = [
    { name: 'Home', path: '/' },
    { name: 'Mentors', path: '/mentors' },
    { name: mentor.display_name, path: `/mentors/${mentor.slug}` },
  ];

  const otherRecommendations = otherMentors.filter((m) => m.slug !== mentor.slug).slice(0, 3);

  return (
    <div className="bg-ink-50/50 pb-20">
      <JsonLdGraph
        items={[
          {
            '@type': 'Person',
            name: mentor.display_name,
            jobTitle: mentor.headline ?? 'Academic Advisor',
            description: mentor.bio ?? undefined,
          },
          breadcrumbSchema(trail),
          customSchema(mentor.seo),
        ]}
      />

      <section className="surface-inverse relative overflow-hidden bg-gradient-to-br from-brand-950 via-brand-900 to-brand-800 pt-8 pb-14 text-white sm:pt-12 sm:pb-16">
        <div className="container-page relative z-10">
          <Breadcrumbs items={trail} tone="hero" className="mb-6 text-white/70" />

          <div className="flex flex-col gap-6 sm:flex-row sm:items-start">
            <div className="relative size-24 shrink-0 sm:size-28">
              <div className="flex size-full items-center justify-center overflow-hidden rounded-3xl border-2 border-white/20 bg-brand-900 shadow-xl">
                {photo ? (
                  <Image
                    src={photo.src}
                    alt={photo.alt}
                    width={photo.width ?? 112}
                    height={photo.height ?? 112}
                    loading="eager"
                    fetchPriority="high"
                    className="size-full object-cover"
                  />
                ) : (
                  <span className="font-display text-4xl font-extrabold text-white">
                    {mentor.display_name.charAt(0)}
                  </span>
                )}
              </div>
              {mentor.is_accepting_bookings ? (
                <div className="absolute -right-1.5 -bottom-1.5 flex items-center gap-1 rounded-full bg-brand-600 px-2.5 py-0.5 text-2xs font-bold text-white shadow ring-2 ring-brand-950">
                  <span className="size-1.5 animate-pulse rounded-full bg-white" />
                  <span>Available</span>
                </div>
              ) : null}
            </div>

            <div className="min-w-0 flex-1">
              <div className="mb-2 flex flex-wrap items-center gap-2">
                <span className="inline-flex items-center gap-1.5 rounded-full border border-brand-300/30 bg-brand-500/20 px-3 py-0.5 text-2xs font-semibold text-brand-100 backdrop-blur-sm">
                  <UserCheck className="size-3 text-brand-300" />
                  <span>{SITE_NAME} Academic Mentor</span>
                </span>
              </div>

              <h1 className="font-display text-2xl font-extrabold tracking-tight text-white sm:text-3xl lg:text-4xl">
                {mentor.display_name}
              </h1>

              {mentor.headline ? (
                <p className="mt-2 max-w-3xl text-sm leading-relaxed text-white/80 sm:text-base">
                  {mentor.headline}
                </p>
              ) : null}

              {mentor.streams.length > 0 ? (
                <div className="mt-4 flex flex-wrap gap-1.5">
                  {mentor.streams.map((stream) => (
                    <span
                      key={stream.documentId}
                      className="inline-flex items-center rounded-lg border border-white/15 bg-white/10 px-3 py-1 text-xs font-semibold text-white/90 backdrop-blur-sm"
                    >
                      {stream.name}
                    </span>
                  ))}
                </div>
              ) : null}
            </div>
          </div>

          <div className="mt-8 grid max-w-4xl grid-cols-1 gap-3 sm:grid-cols-2 md:grid-cols-4 sm:gap-4">
            {mentor.experience_years !== null ? (
              <div className="rounded-2xl border border-white/10 bg-white/5 p-4 backdrop-blur-md">
                <div className="mb-1 flex items-center gap-2 text-brand-300">
                  <Briefcase className="size-4" />
                  <span className="text-xs font-bold uppercase tracking-wider text-white/70">Experience</span>
                </div>
                <p className="font-display text-base font-bold text-white sm:text-lg">
                  {mentor.experience_years}+ Years
                </p>
              </div>
            ) : null}

            <div className="rounded-2xl border border-white/10 bg-white/5 p-4 backdrop-blur-md">
              <div className="mb-1 flex items-center gap-2 text-brand-300">
                <Clock className="size-4" />
                <span className="text-xs font-bold uppercase tracking-wider text-white/70">Session</span>
              </div>
              <p className="font-display text-base font-bold text-white sm:text-lg">
                {mentor.session_minutes} Minutes
              </p>
            </div>

            {mentor.languages ? (
              <div className="rounded-2xl border border-white/10 bg-white/5 p-4 backdrop-blur-md">
                <div className="mb-1 flex items-center gap-2 text-brand-300">
                  <Languages className="size-4" />
                  <span className="text-xs font-bold uppercase tracking-wider text-white/70">Languages</span>
                </div>
                <p className="font-display text-base font-bold break-words text-white sm:text-lg">
                  {mentor.languages}
                </p>
              </div>
            ) : null}

            <div className="rounded-2xl border border-white/10 bg-white/5 p-4 backdrop-blur-md">
              <div className="mb-1 flex items-center gap-2 text-brand-300">
                <ShieldCheck className="size-4" />
                <span className="text-xs font-bold uppercase tracking-wider text-white/70">Bookings</span>
              </div>
              <p className="font-display text-base font-bold text-brand-100 sm:text-lg">
                {mentor.is_accepting_bookings ? 'Open' : 'Paused'}
              </p>
            </div>
          </div>
        </div>
      </section>

      <div className="container-page mt-8">
        <div className="grid grid-cols-1 gap-8 lg:grid-cols-12">
          <div className="min-w-0 space-y-8 lg:col-span-8">
            {mentor.bio ? (
              <section className="rounded-3xl border border-ink-200 bg-white p-6 shadow-card sm:p-8">
                <h2 className="mb-4 font-display text-lg font-bold text-ink-950">
                  About {mentor.display_name}
                </h2>
                <div className="prose prose-sm max-w-none space-y-4 whitespace-pre-line text-sm leading-relaxed text-ink-700">
                  {mentor.bio}
                </div>
              </section>
            ) : null}

            {mentor.courses.length > 0 ? (
              <section className="rounded-3xl border border-ink-200 bg-white p-6 shadow-card sm:p-8">
                <h2 className="mb-3 font-display text-xs font-extrabold uppercase tracking-wider text-ink-500">
                  Programmes Advised On
                </h2>
                <ul className="flex flex-wrap gap-2">
                  {mentor.courses.map((course) => (
                    <li key={course.documentId}>
                      <Link
                        href={`/${course.slug}`}
                        className="inline-flex min-h-11 items-center gap-1.5 rounded-xl border border-ink-200 bg-ink-50 px-3.5 py-1.5 text-xs font-semibold text-ink-800 transition-colors hover:border-brand-600 hover:bg-brand-50 hover:text-brand-800"
                      >
                        <GraduationCap className="size-3.5 text-brand-700" />
                        <span>{course.name}</span>
                      </Link>
                    </li>
                  ))}
                </ul>
              </section>
            ) : null}

            {!mentor.bio && mentor.courses.length === 0 ? (
              <EmptyState
                title="Detailed mentor profile is being updated"
                description="Use the booking panel to request an available session slot."
                action={
                  <ButtonLink href="/mentors" variant="outline">
                    Browse all mentors
                  </ButtonLink>
                }
              />
            ) : null}
          </div>

          <div className="min-w-0 space-y-6 lg:col-span-4">
            <aside aria-label="Book counselling session" className="lg:sticky lg:top-24 lg:self-start">
              <BookingForm
                mentorSlug={mentor.slug}
                mentorName={mentor.display_name}
                sessionMinutes={mentor.session_minutes}
                slots={slots}
                isAcceptingBookings={mentor.is_accepting_bookings}
              />

              {otherRecommendations.length > 0 ? (
                <div className="mt-6 rounded-3xl border border-ink-200 bg-white p-5 shadow-card">
                  <h2 className="mb-3 font-display text-xs font-extrabold uppercase tracking-wider text-ink-900">
                    Other Academic Advisors
                  </h2>
                  <div className="space-y-2">
                    {otherRecommendations.map((m) => (
                      <Link
                        key={m.documentId}
                        href={`/mentors/${m.slug}`}
                        className="group flex min-h-11 items-center gap-3 rounded-2xl p-2 transition-colors hover:bg-ink-50"
                      >
                        <div className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-brand-100 text-xs font-bold text-brand-800">
                          {m.display_name.charAt(0)}
                        </div>
                        <div className="min-w-0 flex-1">
                          <p className="truncate text-xs font-bold text-ink-900 group-hover:text-brand-800">
                            {m.display_name}
                          </p>
                          {m.headline ? (
                            <p className="truncate text-2xs text-ink-500">{m.headline}</p>
                          ) : null}
                        </div>
                        <ArrowRight className="size-3 shrink-0 text-ink-400 group-hover:text-brand-800" />
                      </Link>
                    ))}
                  </div>
                </div>
              ) : null}
            </aside>
          </div>
        </div>
      </div>
    </div>
  );
}
