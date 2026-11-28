'use server';

import { revalidatePath } from 'next/cache';

import type { FormState } from '@/lib/form-state';
import { cmsFetchAsUser } from './session';

/**
 * Profile updates.
 *
 * The CMS is the authority: `/student-profiles/me` picks the record from the
 * token, so nothing here can address someone else's profile even if the form
 * were tampered with.
 */

const value = (form: FormData, key: string): string =>
  (form.get(key) as string | null)?.trim() ?? '';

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
