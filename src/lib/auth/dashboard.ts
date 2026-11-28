import 'server-only';

import { cmsFetchAsUser } from './session';

/**
 * Reads for the signed-in user's dashboard.
 *
 * All of these go through cmsFetchAsUser, which sends the user's own token and
 * never caches — the CMS decides what each user may see, and per-user data must
 * not land in a shared cache.
 */

export interface StudentProfile {
  documentId: string;
  full_name: string | null;
  city: string | null;
  state: string | null;
  education_level: string | null;
  /** Whether a number is stored. The number itself is private and never sent. */
  has_phone: boolean;
  target_year: number | null;
  interested_streams: { documentId: string; name: string; slug: string }[];
  shortlisted_universities: { documentId: string; name: string; slug: string }[];
}

function assertCmsOk<T>(
  result: { ok: boolean; status: number; data: T | null },
  resource: string
): T | null {
  if (!result.ok) {
    throw new Error(`Could not load ${resource} (status ${result.status}).`);
  }
  return result.data;
}

export async function getMyStudentProfile(): Promise<StudentProfile | null> {
  const payload = assertCmsOk(
    await cmsFetchAsUser<{ data: StudentProfile | null }>('/student-profiles/me'),
    'your student profile'
  );
  return payload?.data ?? null;
}
