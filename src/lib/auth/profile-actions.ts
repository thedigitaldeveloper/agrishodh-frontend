'use server';

import { revalidatePath, updateTag } from 'next/cache';

import { collectionTag } from '@/lib/cms/tags';
import type { FormState } from '@/lib/form-state';
import { cmsFetchAsUser } from './session';

/**
 * Profile updates.
 *
 * As with bookings, the CMS is the authority: `/student-profiles/me` and
 * `/mentor-profiles/me` pick the record from the token, so nothing here can
 * address someone else's profile even if the form were tampered with.
 */

const value = (form: FormData, key: string): string =>
  (form.get(key) as string | null)?.trim() ?? '';

const DAYS = ['monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday', 'sunday'];

function normalizeTime(raw: string): string | null {
  const match = /^(\d{1,2}):(\d{2})(?::\d{2})?$/.exec(raw.trim());
  if (!match) return null;
  const hours = Number(match[1]);
  const minutes = Number(match[2]);
  if (hours < 0 || hours > 23 || minutes < 0 || minutes > 59) return null;
  return `${String(hours).padStart(2, '0')}:${match[2]}`;
}

export async function saveStudentProfile(
  _previous: FormState,
  form: FormData
): Promise<FormState> {
  const targetYearRaw = value(form, 'target_year');
  let targetYear: number | undefined;
  if (targetYearRaw) {
    const parsed = Number(targetYearRaw);
    if (!Number.isInteger(parsed) || parsed < 2020 || parsed > 2100) {
      return { status: 'error', message: 'Enter a target admission year between 2020 and 2100.' };
    }
    targetYear = parsed;
  }

  const result = await cmsFetchAsUser('/student-profiles/me', {
    method: 'PUT',
    body: JSON.stringify({
      data: {
        full_name: value(form, 'full_name'),
        phone: value(form, 'phone'),
        city: value(form, 'city'),
        state: value(form, 'state'),
        education_level: value(form, 'education_level'),
        target_year: targetYear,
        interested_streams: form.getAll('interested_streams').filter(Boolean),
      },
    }),
  });

  if (!result.ok) {
    return { status: 'error', message: 'Could not save your profile. Please try again.' };
  }

  revalidatePath('/dashboard', 'layout');
  revalidatePath('/dashboard/profile');
  return { status: 'success', message: 'Profile saved.' };
}

export async function saveMentorProfile(
  _previous: FormState,
  form: FormData
): Promise<FormState> {
  /**
   * Availability arrives as parallel arrays — one entry per row in the form.
   * Validate every row explicitly so malformed or inverted windows are reported
   * back to the mentor instead of being silently dropped.
   */
  const days = form.getAll('day_of_week').map((entry) => String(entry).trim().toLowerCase());
  const starts = form.getAll('start_time').map(String);
  const ends = form.getAll('end_time').map(String);

  if (days.length !== starts.length || days.length !== ends.length) {
    return { status: 'error', message: 'Availability windows were incomplete. Please check each row.' };
  }

  const availability: { day_of_week: string; start_time: string; end_time: string }[] = [];
  for (let index = 0; index < days.length; index += 1) {
    const rowLabel = `Window ${index + 1}`;
    const day = days[index];
    const start = normalizeTime(starts[index] ?? '');
    const end = normalizeTime(ends[index] ?? '');

    if (!DAYS.includes(day)) {
      return { status: 'error', message: `${rowLabel}: select a valid day of the week.` };
    }
    if (!start || !end) {
      return { status: 'error', message: `${rowLabel}: enter both a valid start and end time.` };
    }
    if (start >= end) {
      return { status: 'error', message: `${rowLabel}: end time must be after start time.` };
    }

    availability.push({ day_of_week: day, start_time: start, end_time: end });
  }

  const experience = value(form, 'experience_years');
  const sessionMinutes = value(form, 'session_minutes');

  const result = await cmsFetchAsUser('/mentor-profiles/me', {
    method: 'PUT',
    body: JSON.stringify({
      data: {
        headline: value(form, 'headline'),
        bio: value(form, 'bio'),
        languages: value(form, 'languages'),
        experience_years: experience ? Number(experience) : undefined,
        session_minutes: sessionMinutes ? Number(sessionMinutes) : undefined,
        is_accepting_bookings: form.get('is_accepting_bookings') === 'on',
        availability,
      },
    }),
  });

  if (!result.ok) {
    return { status: 'error', message: 'Could not save your mentor profile.' };
  }

  revalidatePath('/dashboard', 'layout');
  revalidatePath('/dashboard/mentor');
  // The public directory and this mentor's page are cached, so expire them
  // immediately for read-your-own-writes.
  updateTag(collectionTag('mentor-profile'));

  return { status: 'success', message: 'Mentor profile saved.' };
}
