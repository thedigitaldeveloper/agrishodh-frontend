'use client';

import { useActionState } from 'react';
import { useFormStatus } from 'react-dom';

import {
  FormMessage,
  SelectField,
  TextField,
} from '@/components/forms/field';
import { Button } from '@/components/ui/button';
import type { StudentProfile } from '@/lib/auth/dashboard';
import { saveStudentProfile } from '@/lib/auth/profile-actions';
import type { TaxonomyTerm } from '@/lib/cms/repositories/taxonomy';
import { IDLE, type FormState } from '@/lib/form-state';

const EDUCATION_LEVELS = [
  { value: 'class-10', label: 'In class 10' },
  { value: 'class-12', label: 'In class 12' },
  { value: 'undergraduate', label: 'Undergraduate' },
  { value: 'postgraduate', label: 'Postgraduate' },
  { value: 'working', label: 'Working professional' },
];

function SaveButton() {
  const { pending } = useFormStatus();
  return (
    <Button type="submit" disabled={pending}>
      {pending ? 'Saving…' : 'Save changes'}
    </Button>
  );
}

export function StudentProfileForm({
  profile,
  streams,
}: {
  profile: StudentProfile | null;
  streams: TaxonomyTerm[];
}) {
  const [state, formAction] = useActionState<FormState, FormData>(saveStudentProfile, IDLE);
  const selected = new Set(profile?.interested_streams.map((stream) => stream.slug) ?? []);

  return (
    <form action={formAction} className="space-y-5">
      <FormMessage status={state.status} message={state.message} />

      <div className="grid gap-5 sm:grid-cols-2">
        <TextField
          name="full_name"
          label="Full name"
          defaultValue={profile?.full_name ?? ''}
          autoComplete="name"
        />

        <TextField
          name="phone"
          label="Phone"
          type="tel"
          defaultValue=""
          autoComplete="tel"
          hint={
            profile?.has_phone
              ? 'A number is saved. Leave blank to keep it, or type a new one.'
              : 'Kept private for admission counselling updates.'
          }
        />
      </div>

      <div className="grid gap-5 sm:grid-cols-2">
        <TextField
          name="city"
          label="City"
          defaultValue={profile?.city ?? ''}
          autoComplete="address-level2"
        />

        <TextField
          name="state"
          label="State"
          defaultValue={profile?.state ?? ''}
          autoComplete="address-level1"
        />
      </div>

      <div className="grid gap-5 sm:grid-cols-2">
        <SelectField
          name="education_level"
          label="Where are you now?"
          options={EDUCATION_LEVELS}
          defaultValue={profile?.education_level ?? 'class-12'}
        />

        <TextField
          name="target_year"
          label="Target admission year"
          type="number"
          min={2020}
          max={2100}
          defaultValue={profile?.target_year ?? ''}
        />
      </div>

      {streams.length > 0 ? (
        <fieldset>
          <legend className="text-sm font-semibold text-ink-800">Interested streams</legend>
          <div className="mt-2 flex flex-wrap gap-2">
            {streams.map((stream) => (
              <label
                key={stream.documentId}
                className="inline-flex cursor-pointer items-center gap-2 rounded-pill border border-ink-300 px-3 py-1.5 text-sm text-ink-700 has-checked:border-brand-600 has-checked:bg-brand-50 has-checked:text-brand-800"
              >
                <input
                  type="checkbox"
                  name="interested_streams"
                  value={stream.slug}
                  defaultChecked={selected.has(stream.slug)}
                  className="size-3.5 accent-brand-800"
                />
                {stream.name}
              </label>
            ))}
          </div>
        </fieldset>
      ) : null}

      <SaveButton />
    </form>
  );
}
