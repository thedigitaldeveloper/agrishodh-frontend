'use client';

import { useActionState, useEffect, useMemo, useState } from 'react';
import { useFormStatus } from 'react-dom';
import {
  ArrowRight,
  Clock,
  ShieldCheck,
  Sparkles,
  Video,
} from 'lucide-react';

import { FormMessage, TextAreaField, TextField } from '@/components/forms/field';
import { FormSuccess } from '@/components/forms/form-success';
import { Button, ButtonLink } from '@/components/ui/button';
import { EmptyState } from '@/components/ui/empty-state';
import { bookSession } from '@/lib/auth/booking-actions';
import type { BookableSlot } from '@/lib/cms/repositories/mentor';
import { cn } from '@/lib/cn';
import { IDLE, type FormState } from '@/lib/form-state';

const MIN_LEAD_MS = 60 * 60_000;

function SubmitButton({ disabled }: { disabled: boolean }) {
  const { pending } = useFormStatus();
  return (
    <Button
      type="submit"
      variant="accent"
      size="lg"
      disabled={pending || disabled}
      className="w-full rounded-xl py-3.5 font-bold shadow-md transition-all duration-200"
    >
      {pending ? (
        <span className="flex items-center gap-2">
          <svg className="size-4 animate-spin text-white" viewBox="0 0 24 24" fill="none" aria-hidden="true">
            <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
            <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8v8H4z" />
          </svg>
          Requesting Session…
        </span>
      ) : (
        <span className="flex items-center justify-center gap-2">
          <span>Request Free 1-on-1 Session</span>
          <ArrowRight className="size-4" />
        </span>
      )}
    </Button>
  );
}

export function BookingForm({
  mentorSlug,
  mentorName,
  sessionMinutes,
  slots,
  isAcceptingBookings = true,
}: {
  mentorSlug: string;
  mentorName: string;
  sessionMinutes: number;
  slots: BookableSlot[];
  isAcceptingBookings?: boolean;
}) {
  const [state, formAction] = useActionState<FormState, FormData>(bookSession, IDLE);
  const [selected, setSelected] = useState<string | null>(null);
  const [topic, setTopic] = useState('');
  const [notes, setNotes] = useState('');
  const [activeDayIndex, setActiveDayIndex] = useState(0);
  const [now, setNow] = useState<number | null>(null);

  useEffect(() => {
    const updateNow = () => setNow(Date.now());
    updateNow();
    const timer = window.setInterval(updateNow, 60_000);
    return () => window.clearInterval(timer);
  }, []);

  const availableSlots = useMemo(() => {
    if (now === null) return slots;
    const earliest = now + MIN_LEAD_MS;
    return slots.filter((slot) => {
      const slotMs = Date.parse(slot.iso);
      return Number.isFinite(slotMs) && slotMs >= earliest;
    });
  }, [slots, now]);

  const byDay = useMemo(() => {
    const groups = new Map<string, BookableSlot[]>();
    for (const slot of availableSlots) {
      const existing = groups.get(slot.dayLabel);
      if (existing) existing.push(slot);
      else groups.set(slot.dayLabel, [slot]);
    }
    return [...groups.entries()].slice(0, 7);
  }, [availableSlots]);

  const selectedSlot = useMemo(
    () => availableSlots.find((slot) => slot.iso === selected) ?? null,
    [availableSlots, selected]
  );

  if (state.status === 'success') {
    return (
      <FormSuccess
        title="Counselling Session Requested"
        message={`${state.message} Session details are shared upon mentor confirmation on /dashboard.`}
        action={{ href: '/dashboard', label: 'View My Booked Sessions' }}
        secondaryAction={{ href: '/compare', label: 'Compare Universities Meanwhile' }}
        className="rounded-3xl bg-white shadow-lg"
      />
    );
  }

  if (!isAcceptingBookings) {
    return (
      <div className="rounded-3xl border border-ink-200 bg-white p-6 shadow-card">
        <EmptyState
          tone="dashed"
          title="Bookings currently paused"
          description={`${mentorName} is not accepting new session requests right now. Browse other mentors or submit the application form.`}
          action={
            <ButtonLink href="/mentors" variant="outline">
              Browse Other Advisors
            </ButtonLink>
          }
          secondaryAction={
            <ButtonLink href="/common-application-form">
              Direct Application Form
            </ButtonLink>
          }
        />
      </div>
    );
  }

  if (availableSlots.length === 0) {
    return (
      <div className="rounded-3xl border border-ink-200 bg-white p-6 shadow-card">
        <EmptyState
          tone="dashed"
          title={`${mentorName} has no open slots this week`}
          description="All slots are currently booked or have passed the minimum booking notice. Browse other certified mentors or fill the application form."
          action={
            <ButtonLink href="/mentors" variant="outline">
              Browse Other Advisors
            </ButtonLink>
          }
          secondaryAction={
            <ButtonLink href="/common-application-form">
              Direct Application Form
            </ButtonLink>
          }
        />
      </div>
    );
  }

  const activeDay = byDay[activeDayIndex] || byDay[0];

  return (
    <div className="rounded-3xl border border-brand-200 bg-white p-5 shadow-xl sm:p-6">
      {/* Header */}
      <div className="mb-4 flex items-center justify-between border-b border-ink-100 pb-4">
        <div>
          <span className="inline-flex items-center gap-1 rounded-md border border-brand-200 bg-brand-50 px-2 py-0.5 text-2xs font-extrabold uppercase tracking-wider text-brand-800">
            <Sparkles className="size-3" />
            100% Free · 0 University Bias
          </span>
          <h2 className="mt-1.5 font-display text-base font-bold text-ink-950 sm:text-lg">
            Book 1-on-1 Consultation
          </h2>
        </div>
        <div className="flex items-center gap-1 rounded-xl bg-brand-50 px-2.5 py-1 text-xs font-bold text-brand-800">
          <Clock className="size-3.5 text-brand-700" />
          <span>{sessionMinutes} Mins</span>
        </div>
      </div>

      <form action={formAction} className="space-y-5" noValidate>
        <input type="hidden" name="mentor" value={mentorSlug} />
        <input type="hidden" name="scheduled_at" value={selectedSlot?.iso ?? ''} />

        {/* Mode Indicator */}
        <div className="flex items-center gap-2 rounded-xl border border-ink-200/80 bg-ink-50 p-2.5 text-2xs text-ink-700">
          <Video className="size-3.5 shrink-0 text-brand-700" />
          <span>
            Format: <strong>1-on-1 Counselling Session</strong> (details shared on /dashboard after confirmation)
          </span>
        </div>

        {/* Day Selector Tabs */}
        <fieldset>
          <legend className="mb-2 block text-xs font-bold text-ink-900">
            1. Select Preferred Day (IST)
          </legend>
          <div className="scrollbar-none flex items-center gap-1.5 overflow-x-auto pb-1">
            {byDay.map(([day], idx) => {
              const isActive = (byDay[activeDayIndex] ? activeDayIndex : 0) === idx;
              return (
                <button
                  key={day}
                  type="button"
                  aria-pressed={isActive}
                  onClick={() => setActiveDayIndex(idx)}
                  className={cn(
                    'min-h-11 shrink-0 rounded-xl px-3 py-1.5 text-xs font-semibold transition-all duration-150',
                    isActive
                      ? 'bg-brand-800 font-bold text-white shadow-sm'
                      : 'bg-ink-100 text-ink-700 hover:bg-ink-200'
                  )}
                >
                  {day}
                </button>
              );
            })}
          </div>
        </fieldset>

        {/* Time Slots for Selected Day */}
        {activeDay ? (
          <fieldset>
            <legend className="mb-2 block text-xs font-bold text-ink-900">
              2. Select Available Time Slot
            </legend>
            <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
              {activeDay[1].map((slot) => {
                const isSelected = selectedSlot?.iso === slot.iso;
                return (
                  <button
                    key={slot.iso}
                    type="button"
                    onClick={() => setSelected(slot.iso)}
                    aria-pressed={isSelected}
                    className={cn(
                      'flex min-h-11 items-center justify-center gap-1.5 rounded-xl border px-3 py-2 text-center text-xs font-semibold transition-all duration-150',
                      isSelected
                        ? 'border-brand-700 bg-brand-700 font-bold text-white shadow-sm ring-2 ring-brand-700/20'
                        : 'border-ink-200 bg-white text-ink-800 hover:border-brand-300 hover:bg-brand-50/50'
                    )}
                  >
                    <Clock className={cn('size-3', isSelected ? 'text-white' : 'text-brand-700')} />
                    <span>{slot.label}</span>
                  </button>
                );
              })}
            </div>
          </fieldset>
        ) : null}

        {/* Form Inputs */}
        <div className="space-y-4 border-t border-ink-200 pt-4">
          <FormMessage status={state.status} message={state.message} />

          <TextField
            name="topic"
            label="What would you like guidance on?"
            value={topic}
            onChange={(event) => setTopic(event.target.value)}
            maxLength={160}
            placeholder="e.g. Comparing TNAU vs PAU B.Sc. Agriculture or ICAR Accreditation"
            required
          />

          <TextAreaField
            name="notes"
            label="Your Academic Background / Goals (Optional)"
            value={notes}
            onChange={(event) => setNotes(event.target.value)}
            maxLength={2000}
            rows={3}
            placeholder="Mention your graduation marks, current work profile, budget, or preferred universities..."
          />

          {selectedSlot ? (
            <div className="flex items-center justify-between gap-2 rounded-xl border border-brand-200 bg-brand-50 px-3 py-2 text-xs font-semibold text-brand-900">
              <span className="flex min-w-0 items-center gap-1.5">
                <Clock className="size-3.5 shrink-0 text-brand-700" />
                <span className="truncate">
                  {selectedSlot.dayLabel} · {selectedSlot.label} IST
                </span>
              </span>
              <button
                type="button"
                onClick={() => setSelected(null)}
                className="shrink-0 text-2xs font-bold text-brand-700 underline underline-offset-2 hover:text-brand-900"
              >
                Clear
              </button>
            </div>
          ) : null}

          <SubmitButton disabled={!selectedSlot} />

          {!selectedSlot ? (
            <p className="text-center text-2xs font-medium text-ink-600">
              Please select an available date and time slot above to proceed.
            </p>
          ) : (
            <div className="flex items-center justify-center gap-1.5 rounded-lg border border-brand-200 bg-brand-50 px-3 py-1.5 text-2xs font-semibold text-brand-800">
              <ShieldCheck className="size-3.5 text-brand-700" />
              <span>Free Consultation · No hidden admission fees</span>
            </div>
          )}
        </div>
      </form>
    </div>
  );
}
