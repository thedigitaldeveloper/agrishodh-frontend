'use client';

import Link from 'next/link';
import { useActionState, useEffect, useRef, useState } from 'react';
import { useFormStatus } from 'react-dom';
import {
  ArrowRight,
  CheckCircle2,
  MessageSquarePlus,
  Send,
  ShieldCheck,
  Sparkles,
} from 'lucide-react';

import { CONTROL, FormMessage, TextAreaField, TextField } from '@/components/forms/field';
import { Button } from '@/components/ui/button';
import { submitAnswer, submitQuestion } from '@/lib/actions';
import { cn } from '@/lib/cn';
import { IDLE, type FormState } from '@/lib/form-state';

function SubmitButton({ label, icon: Icon = Send }: { label: string; icon?: typeof Send }) {
  const { pending } = useFormStatus();
  return (
    <Button
      type="submit"
      variant="accent"
      size="md"
      disabled={pending}
      className="w-full rounded-xl px-6 py-3 font-bold shadow-md transition-all duration-200 sm:w-auto"
    >
      {pending ? (
        <span className="flex items-center gap-2">
          <svg className="size-4 animate-spin text-white" viewBox="0 0 24 24" fill="none" aria-hidden="true">
            <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
            <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8v8H4z" />
          </svg>
          Submitting for Review…
        </span>
      ) : (
        <span className="flex items-center gap-2">
          <span>{label}</span>
          <Icon className="size-4" />
        </span>
      )}
    </Button>
  );
}

function AskQuestionFormInner({
  streams,
  onAskAnother,
}: {
  streams: { name: string; slug: string }[];
  onAskAnother: () => void;
}) {
  const [state, formAction] = useActionState<FormState, FormData>(submitQuestion, IDLE);
  const [stream, setStream] = useState('');
  const [authorName, setAuthorName] = useState('');
  const [title, setTitle] = useState('');
  const [body, setBody] = useState('');
  const [authorEmail, setAuthorEmail] = useState('');
  const successRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (state.status === 'success') {
      successRef.current?.focus();
    }
  }, [state.status]);

  if (state.status === 'success') {
    return (
      <div
        ref={successRef}
        tabIndex={-1}
        role="status"
        className="rounded-2xl border border-success-500/30 bg-success-50/50 p-6 text-center sm:p-8"
      >
        <div className="mx-auto flex size-14 items-center justify-center rounded-2xl bg-success-50 text-success-700 shadow-inner">
          <CheckCircle2 className="size-7" />
        </div>
        <h3 className="mt-4 font-display text-lg font-bold text-ink-950">
          Question Submitted for Moderation
        </h3>
        <p className="mx-auto mt-2 max-w-lg text-xs leading-relaxed text-ink-700 sm:text-sm">
          {state.message}
        </p>

        <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
          <Button type="button" variant="outline" size="md" onClick={onAskAnother}>
            Ask another question
          </Button>
          <Link
            href="/qna"
            className="inline-flex min-h-11 items-center gap-1.5 rounded-xl bg-brand-800 px-5 py-2.5 text-xs font-bold text-white shadow transition-colors hover:bg-brand-900"
          >
            <span>Explore Community Questions</span>
            <ArrowRight className="size-3.5" />
          </Link>
        </div>
      </div>
    );
  }

  return (
    <form action={formAction} className="space-y-5" noValidate>
      <div className="sr-only" aria-hidden="true">
        <label htmlFor="ask-website">Website</label>
        <input
          id="ask-website"
          type="text"
          name="website"
          tabIndex={-1}
          autoComplete="off"
          defaultValue=""
        />
      </div>

      <FormMessage status={state.status} message={state.message} />

      <div className="grid gap-4 sm:grid-cols-2">
        {streams.length > 0 ? (
          <div>
            <label htmlFor="stream-select" className="block text-sm font-semibold text-ink-800">
              Discipline / Stream
            </label>
            <div className="mt-1.5">
              <select
                id="stream-select"
                name="stream"
                value={stream}
                onChange={(event) => setStream(event.target.value)}
                className={cn(CONTROL, 'text-xs sm:text-sm')}
              >
                <option value="">General Agriculture &amp; Allied Admissions</option>
                {streams.map((s) => (
                  <option key={s.slug} value={s.slug}>
                    {s.name}
                  </option>
                ))}
              </select>
            </div>
          </div>
        ) : null}

        <TextField
          name="author_name"
          label="Your Name / Nickname"
          value={authorName}
          onChange={(event) => setAuthorName(event.target.value)}
          maxLength={120}
          placeholder="e.g. Vikram Verma"
        />
      </div>

      <TextField
        name="title"
        label="Your Question Title"
        required
        value={title}
        onChange={(event) => setTitle(event.target.value)}
        maxLength={200}
        invalid={state.invalid?.includes('title')}
        placeholder="e.g. How do I verify ICAR NAEAB accreditation for a private B.Sc. Agriculture college?"
        hint="Be concise and specific so advisors and peers can respond clearly."
      />

      <TextAreaField
        name="body"
        label="Context & Specific Details (Optional)"
        value={body}
        onChange={(event) => setBody(event.target.value)}
        maxLength={4000}
        rows={4}
        placeholder="Mention your academic background, target universities, or career goals so our advisors can give a tailored response."
      />

      <div className="grid gap-4 sm:grid-cols-2">
        <TextField
          name="author_email"
          label="Email Address (Optional)"
          type="email"
          autoComplete="email"
          value={authorEmail}
          onChange={(event) => setAuthorEmail(event.target.value)}
          maxLength={160}
          invalid={state.invalid?.includes('author_email')}
          hint="Optional — kept confidential and never shown publicly."
        />
        <div className="flex items-center pt-2">
          <div className="rounded-xl border border-ink-200 bg-ink-50/70 p-3 text-2xs leading-relaxed text-ink-600">
            <span className="mb-1 flex items-center gap-1.5 font-bold text-ink-800">
              <ShieldCheck className="size-3.5 text-brand-700" />
              Privacy Protected
            </span>
            Your email is kept confidential and never displayed publicly on the forum.
          </div>
        </div>
      </div>

      {/* Moderation Transparency Notice */}
      <div className="flex items-start gap-2.5 rounded-xl border border-brand-200 bg-brand-50/70 p-3.5 text-2xs leading-relaxed text-brand-900">
        <Sparkles className="mt-0.5 size-4 shrink-0 text-brand-700" />
        <p>
          <strong>Moderation Review:</strong> Submitted questions are reviewed before publishing to prevent spam and keep discussions clear and helpful.
        </p>
      </div>

      <div className="flex items-center justify-between pt-2">
        <SubmitButton label="Submit Question for Review" icon={MessageSquarePlus} />
      </div>
    </form>
  );
}

export function AskQuestionForm({
  streams = [],
}: {
  streams?: { name: string; slug: string }[];
}) {
  const [formKey, setFormKey] = useState(0);

  return (
    <AskQuestionFormInner
      key={formKey}
      streams={streams}
      onAskAnother={() => setFormKey((prev) => prev + 1)}
    />
  );
}

export function AnswerForm({ questionSlug }: { questionSlug: string }) {
  const [state, formAction] = useActionState<FormState, FormData>(submitAnswer, IDLE);
  const [body, setBody] = useState('');
  const [authorName, setAuthorName] = useState('');
  const [authorEmail, setAuthorEmail] = useState('');
  const successRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (state.status === 'success') {
      successRef.current?.focus();
    }
  }, [state.status]);

  if (state.status === 'success') {
    return (
      <div
        ref={successRef}
        tabIndex={-1}
        role="status"
        className="rounded-2xl border border-success-500/30 bg-success-50/50 p-6 text-center"
      >
        <div className="mx-auto flex size-12 items-center justify-center rounded-2xl bg-success-50 text-success-700 shadow-inner">
          <CheckCircle2 className="size-6" />
        </div>
        <h3 className="mt-3 font-display text-base font-bold text-ink-950">
          Thank you! Answer Submitted for Moderation.
        </h3>
        <p className="mt-1.5 text-xs text-ink-700">
          {state.message} Once reviewed by our editorial panel, it will be published to this thread.
        </p>
      </div>
    );
  }

  return (
    <form action={formAction} className="space-y-4" noValidate>
      <input type="hidden" name="question" value={questionSlug} />
      <div className="sr-only" aria-hidden="true">
        <label htmlFor="answer-website">Website</label>
        <input
          id="answer-website"
          type="text"
          name="website"
          tabIndex={-1}
          autoComplete="off"
          defaultValue=""
        />
      </div>

      <FormMessage status={state.status} message={state.message} />

      <TextAreaField
        name="body"
        label="Your Answer / Insight"
        required
        value={body}
        onChange={(event) => setBody(event.target.value)}
        maxLength={4000}
        rows={5}
        invalid={state.invalid?.includes('body')}
        placeholder="Share your experience, statutory regulations, or facts to help this student..."
        hint="Answers with clear formatting, official references, and real student experiences are prioritized."
      />

      <div className="grid gap-4 sm:grid-cols-2">
        <TextField
          name="author_name"
          label="Your Name / Designation"
          value={authorName}
          onChange={(event) => setAuthorName(event.target.value)}
          maxLength={120}
          placeholder="e.g. Ankit (B.Sc. Agriculture Alum)"
        />
        <TextField
          name="author_email"
          label="Your Email (Optional)"
          type="email"
          autoComplete="email"
          value={authorEmail}
          onChange={(event) => setAuthorEmail(event.target.value)}
          maxLength={160}
          invalid={state.invalid?.includes('author_email')}
          placeholder="you@example.com (optional)"
        />
      </div>

      <div className="pt-2">
        <SubmitButton label="Post Answer for Review" />
      </div>
    </form>
  );
}
