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

import { FormMessage, SelectField, TextAreaField, TextField } from '@/components/forms/field';
import { Button } from '@/components/ui/button';
import { submitAnswer, submitQuestion } from '@/lib/actions';
import { cn } from '@/lib/cn';
import { IDLE, type FormState } from '@/lib/form-state';

function SubmitButton({
  label,
  icon: Icon = Send,
  fullWidth = false,
}: {
  label: string;
  icon?: typeof Send;
  fullWidth?: boolean;
}) {
  const { pending } = useFormStatus();
  return (
    <Button
      type="submit"
      variant="primary"
      size="md"
      disabled={pending}
      className={cn(
        'rounded-xl bg-[#124B3B] px-5 py-3 font-bold text-white shadow-sm transition-all duration-200 hover:bg-[#0E3C2F]',
        fullWidth ? 'w-full' : 'w-full sm:w-auto'
      )}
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
          <Icon className="size-4" aria-hidden="true" />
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
        className="rounded-2xl border border-[#D6E2DB] bg-[#E9F2EC]/60 p-6 text-center"
      >
        <div className="mx-auto flex size-12 items-center justify-center rounded-2xl bg-[#DCE9BB] text-[#124B3B] shadow-2xs">
          <CheckCircle2 className="size-6" />
        </div>
        <h3 className="mt-3.5 font-sans text-base font-bold text-[#183A31]">
          Question Submitted for Moderation
        </h3>
        <p className="mx-auto mt-1.5 text-xs leading-relaxed text-[#4F655E]">
          {state.message}
        </p>

        <div className="mt-5 flex flex-col gap-2">
          <Button type="button" variant="outline" size="md" onClick={onAskAnother} className="w-full">
            Ask another question
          </Button>
          <Link
            href="/qna"
            className="inline-flex min-h-11 w-full items-center justify-center gap-1.5 rounded-xl bg-[#124B3B] px-4 py-2.5 text-xs font-bold text-white transition-colors hover:bg-[#0E3C2F]"
          >
            <span>Explore Community Questions</span>
            <ArrowRight className="size-3.5" aria-hidden="true" />
          </Link>
        </div>
      </div>
    );
  }

  const streamOptions = [
    { value: '', label: 'General Agriculture & Allied' },
    ...streams.map((item) => ({ value: item.slug, label: item.name })),
  ];

  return (
    <form action={formAction} className="space-y-4" noValidate>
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

      {streams.length > 0 ? (
        <SelectField
          name="stream"
          label="Discipline / Stream"
          value={stream}
          onChange={(event) => setStream(event.target.value)}
          options={streamOptions}
        />
      ) : null}

      <TextField
        name="author_name"
        label="Your Name / Nickname"
        value={authorName}
        onChange={(event) => setAuthorName(event.target.value)}
        maxLength={120}
        placeholder="e.g. Vikram Verma"
      />

      <TextField
        name="title"
        label="Your Question Title"
        required
        value={title}
        onChange={(event) => setTitle(event.target.value)}
        maxLength={200}
        invalid={state.invalid?.includes('title')}
        placeholder="e.g. How do I verify ICAR accreditation for B.Sc. Agriculture?"
        hint="Be concise and specific so advisors and peers can respond clearly."
      />

      <TextAreaField
        name="body"
        label="Context & Specific Details (Optional)"
        value={body}
        onChange={(event) => setBody(event.target.value)}
        maxLength={4000}
        rows={3}
        placeholder="Mention your academic background, target universities, or entrance exam details."
      />

      <TextField
        name="author_email"
        label="Email Address (Optional)"
        type="email"
        autoComplete="email"
        value={authorEmail}
        onChange={(event) => setAuthorEmail(event.target.value)}
        maxLength={160}
        invalid={state.invalid?.includes('author_email')}
        placeholder="you@example.com"
        hint="Kept confidential and never displayed publicly."
      />

      <div className="space-y-2 rounded-xl border border-[#D6E2DB] bg-[#E9F2EC]/65 p-3 text-[11px] leading-relaxed text-[#4F655E]">
        <p className="flex items-start gap-2">
          <ShieldCheck className="mt-0.5 size-3.5 shrink-0 text-[#124B3B]" aria-hidden="true" />
          <span>
            <strong className="text-[#183A31]">Privacy Protected:</strong> Your email stays private and is only used if an advisor needs to follow up.
          </span>
        </p>
        <p className="flex items-start gap-2">
          <Sparkles className="mt-0.5 size-3.5 shrink-0 text-[#124B3B]" aria-hidden="true" />
          <span>
            <strong className="text-[#183A31]">Moderation Review:</strong> Questions are verified before publishing to keep discussions accurate.
          </span>
        </p>
      </div>

      <div className="pt-1">
        <SubmitButton label="Submit Question for Review" icon={MessageSquarePlus} fullWidth />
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
        className="rounded-2xl border border-[#D6E2DB] bg-[#E9F2EC]/60 p-6 text-center"
      >
        <div className="mx-auto flex size-12 items-center justify-center rounded-2xl bg-[#DCE9BB] text-[#124B3B] shadow-2xs">
          <CheckCircle2 className="size-6" />
        </div>
        <h3 className="mt-3 font-sans text-base font-bold text-[#183A31]">
          Thank you! Answer Submitted for Moderation.
        </h3>
        <p className="mt-1.5 text-xs text-[#4F655E]">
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
