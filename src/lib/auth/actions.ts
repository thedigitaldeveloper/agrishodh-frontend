'use server';

import { headers } from 'next/headers';
import { redirect } from 'next/navigation';

import { clientIp, submitToCms } from '@/lib/cms/submit';
import { CMS_INTERNAL_URL } from '@/lib/env';
import type { FormState } from '@/lib/form-state';
import { safeRedirect } from './redirect';
import { clearSession, getRefreshToken, getToken, setSession } from './session';
import { AUTH_TIMEOUT_MS, extractRefreshToken, requestTokenRefresh, safeJson } from './tokens';

/**
 * Authentication actions.
 *
 * Credentials go straight from the form to a server action to Strapi — they
 * never touch client JavaScript, and the resulting tokens are written to
 * httpOnly cookies the browser cannot read.
 */

interface StrapiAuthResponse {
  jwt?: string;
  refreshToken?: string;
  error?: { message?: string };
}

/**
 * Deliberately vague on failure. "No account with that email" tells an attacker
 * which addresses are registered; a single message for both cases does not.
 */
const BAD_CREDENTIALS = 'Those details did not match an account.';

const QUALIFICATION_TO_EDUCATION_LEVEL: Record<string, string> = {
  '12th Pass (HSC / Intermediate)': 'class-12',
  '3-Year Polytechnic Diploma': 'class-12',
  'Graduation (Completed / Pursuing)': 'undergraduate',
  'Post Graduation (Master’s Degree)': 'postgraduate',
  "Post Graduation (Master's Degree)": 'postgraduate',
};

const value = (form: FormData, key: string): string =>
  (form.get(key) as string | null)?.trim() ?? '';

export async function login(_previous: FormState, form: FormData): Promise<FormState> {
  const identifier = value(form, 'identifier');
  const password = typeof form.get('password') === 'string' ? String(form.get('password')) : '';

  if (!identifier || !password) {
    return { status: 'error', message: 'Enter your email and password.' };
  }

  const forwardedFor = clientIp(await headers());
  let json: StrapiAuthResponse | null;
  let refreshToken: string | null = null;
  try {
    const response = await fetch(`${CMS_INTERNAL_URL}/api/auth/local`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        ...(forwardedFor ? { 'X-Forwarded-For': forwardedFor } : {}),
      },
      body: JSON.stringify({ identifier, password }),
      cache: 'no-store',
      signal: AbortSignal.timeout(AUTH_TIMEOUT_MS),
    });

    if (response.status === 429) {
      return {
        status: 'error',
        message: 'Too many sign-in attempts. Please wait a few minutes and try again.',
      };
    }
    if (response.status >= 500) {
      return { status: 'error', message: 'Sign-in is unavailable right now.' };
    }

    json = await safeJson<StrapiAuthResponse>(response);
    if (!response.ok || !json?.jwt) {
      return { status: 'error', message: BAD_CREDENTIALS };
    }

    refreshToken = extractRefreshToken(response, json);
  } catch {
    return { status: 'error', message: 'Sign-in is unavailable right now.' };
  }

  await setSession(json.jwt, refreshToken);
  redirect(safeRedirect(value(form, 'next'), '/dashboard'));
}

export async function register(_previous: FormState, form: FormData): Promise<FormState> {
  const email = value(form, 'email');
  const name = value(form, 'username') || value(form, 'name');
  const username = email;
  const phone = value(form, 'phone');
  const city = value(form, 'city');
  const stateVal = value(form, 'state');
  const course = value(form, 'course');
  const qualification = value(form, 'qualification');
  const password = typeof form.get('password') === 'string' ? String(form.get('password')) : '';

  const invalid: string[] = [];
  if (name.length < 2) invalid.push('name');
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email)) invalid.push('email');
  if (!/^[+]?\d[\d\s-]{7,18}$/.test(phone)) invalid.push('phone');
  if (password.length < 10 || password.length > 128) invalid.push('password');
  if (form.get('consent') !== 'on') invalid.push('consent');

  if (invalid.length > 0) {
    return {
      status: 'error',
      message: 'Please fill in all required fields accurately.',
      invalid,
    };
  }

  const forwardedFor = clientIp(await headers());
  let json: StrapiAuthResponse | null;
  let refreshToken: string | null = null;
  try {
    const response = await fetch(`${CMS_INTERNAL_URL}/api/auth/local/register`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        ...(forwardedFor ? { 'X-Forwarded-For': forwardedFor } : {}),
      },
      body: JSON.stringify({ email, username, password }),
      cache: 'no-store',
      signal: AbortSignal.timeout(AUTH_TIMEOUT_MS),
    });

    if (response.status === 429) {
      return {
        status: 'error',
        message: 'Too many registration attempts. Please wait a few minutes and try again.',
      };
    }
    if (response.status >= 500) {
      return { status: 'error', message: 'Registration is unavailable right now.' };
    }

    json = await safeJson<StrapiAuthResponse>(response);

    if (!response.ok || !json?.jwt) {
      const message = json?.error?.message ?? '';
      return {
        status: 'error',
        message: /taken|already/i.test(message)
          ? 'An account with that email already exists. Please sign in.'
          : 'Could not create the account. Please try again.',
      };
    }

    refreshToken = extractRefreshToken(response, json);

    // Save the student profile fields on the authenticated student's own profile.
    const educationLevel = QUALIFICATION_TO_EDUCATION_LEVEL[qualification];
    try {
      await fetch(`${CMS_INTERNAL_URL}/api/student-profiles/me`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${json.jwt}`,
        },
        body: JSON.stringify({
          data: {
            full_name: name,
            phone,
            city: city || undefined,
            state: stateVal || undefined,
            education_level: educationLevel,
          },
        }),
        cache: 'no-store',
        signal: AbortSignal.timeout(AUTH_TIMEOUT_MS),
      });
    } catch {
      /* The signed-in student can complete the profile later. */
    }

    // Contact consent is optional and separate from account registration.
    if (form.get('counselling_consent') === 'on') {
      await submitToCms(
        '/enquiries',
        {
          name,
          email,
          phone,
          city: city || undefined,
          state: stateVal || undefined,
          source: 'counselling',
          message: `[STUDENT REGISTRATION] Interested Program: ${course || 'General Guidance'} | Highest Qualification: ${qualification || 'Not Specified'} | Location: ${city || 'India'}`,
          consent: true,
        },
        forwardedFor
      );
    }
  } catch {
    return { status: 'error', message: 'Registration is unavailable right now.' };
  }

  await setSession(json.jwt, refreshToken);
  redirect(safeRedirect(value(form, 'next'), '/dashboard'));
}

async function revokeStrapiSession(accessToken: string, refreshToken: string | null): Promise<number> {
  const response = await fetch(`${CMS_INTERNAL_URL}/api/auth/logout`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${accessToken}`,
      ...(refreshToken ? { Cookie: `strapi_up_refresh=${refreshToken}` } : {}),
    },
    body: JSON.stringify(refreshToken ? { refreshToken } : {}),
    cache: 'no-store',
    signal: AbortSignal.timeout(AUTH_TIMEOUT_MS),
  });
  return response.status;
}

export async function logout(): Promise<void> {
  const token = await getToken();
  const refreshToken = await getRefreshToken();

  try {
    if (token) {
      const status = await revokeStrapiSession(token, refreshToken);
      if (status === 401 && refreshToken) {
        const outcome = await requestTokenRefresh(refreshToken);
        if (outcome.ok) {
          await revokeStrapiSession(outcome.jwt, outcome.refreshToken);
        }
      }
    } else if (refreshToken) {
      const outcome = await requestTokenRefresh(refreshToken);
      if (outcome.ok) {
        await revokeStrapiSession(outcome.jwt, outcome.refreshToken);
      }
    }
  } catch {
    // Clear local session cookies even if the CMS revocation call fails.
  }

  await clearSession();
  redirect('/');
}
