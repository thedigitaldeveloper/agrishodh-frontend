'use server';

import { revalidatePath, updateTag } from 'next/cache';
import { redirect } from 'next/navigation';

import { entryTag } from '@/lib/cms/tags';
import type { FormState } from '@/lib/form-state';
import { cmsFetchAsUser } from './session';

/**
 * Booking actions.
 *
 * Each forwards to the CMS as the signed-in user, so the ownership and slot
 * rules in the CMS controller apply. Nothing here is a security boundary — it
 * is the presentation layer for the checks that live in
 * src/api/session-booking on the CMS side.
 */

interface CmsError {
  error?: { message?: string };
}

const value = (form: FormData, key: string): string =>
  (form.get(key) as string | null)?.trim() ?? '';

function messageFrom(data: unknown, fallback: string): string {
  const message = (data as CmsError | null)?.error?.message;
  return message && message.length < 200 ? message : fallback;
}

export async function bookSession(
  _previous: FormState,
  form: FormData
): Promise<FormState> {
  const mentor = value(form, 'mentor');
  const scheduledAt = value(form, 'scheduled_at');
  const topic = value(form, 'topic');
  const notes = value(form, 'notes');

  if (!mentor || !scheduledAt) {
    return { status: 'error', message: 'Pick a time slot to continue.' };
  }
  if (topic.length < 2 || topic.length > 160) {
    return {
      status: 'error',
      message: 'Enter a session topic between 2 and 160 characters.',
      invalid: ['topic'],
    };
  }
  if (notes.length > 2000) {
    return {
      status: 'error',
      message: 'Notes must be 2000 characters or fewer.',
      invalid: ['notes'],
    };
  }

  const result = await cmsFetchAsUser('/session-bookings', {
    method: 'POST',
    body: JSON.stringify({
      data: {
        mentor,
        scheduled_at: scheduledAt,
        topic,
        notes: notes || undefined,
      },
    }),
  });

  if (result.status === 401) {
    // The mentor page is static and does not know who is looking at it, so an
    // unauthenticated booking is resolved here — sending the visitor to sign in
    // and straight back to the mentor they were about to book.
    redirect(`/login?next=${encodeURIComponent(`/mentors/${mentor}`)}`);
  }
  if (!result.ok) {
    return {
      status: 'error',
      message: messageFrom(result.data, 'Could not book that slot. Please try another.'),
    };
  }

  revalidatePath('/dashboard');
  // The slot this booking just took has to disappear from the mentor's picker
  // immediately for read-your-own-writes.
  updateTag(entryTag('mentor-profile', mentor));

  return {
    status: 'success',
    message: 'Requested. The mentor will confirm shortly and you will see it on your dashboard.',
  };
}

export async function changeBookingStatus(
  _previous: FormState,
  form: FormData
): Promise<FormState> {
  const documentId = value(form, 'documentId');
  const status = value(form, 'status');
  const cancellationReason = value(form, 'cancellation_reason');

  if (!documentId || !status) {
    return { status: 'error', message: 'Missing session details.' };
  }
  if (cancellationReason.length > 300) {
    return {
      status: 'error',
      message: 'Cancellation reason must be 300 characters or fewer.',
    };
  }

  const result = await cmsFetchAsUser(`/session-bookings/${documentId}`, {
    method: 'PUT',
    body: JSON.stringify({
      data: {
        status,
        cancellation_reason: cancellationReason || undefined,
      },
    }),
  });

  if (!result.ok) {
    return {
      status: 'error',
      message: messageFrom(result.data, 'Could not update that session.'),
    };
  }

  revalidatePath('/dashboard');
  // A cancellation frees the slot again, so the picker has to be re-read too.
  const mentorSlug = value(form, 'mentorSlug');
  if (mentorSlug) updateTag(entryTag('mentor-profile', mentorSlug));

  const past = { confirmed: 'confirmed', cancelled: 'cancelled', completed: 'marked complete' };
  return {
    status: 'success',
    message: `Session ${past[status as keyof typeof past] ?? 'updated'}.`,
  };
}
