'use client';

import { useEffect } from 'react';
import { AlertTriangle, Home, RotateCcw } from 'lucide-react';

import { Button, ButtonLink } from '@/components/ui/button';

/**
 * The route boundary for everything below the root layout. Because it sits
 * inside that layout, a failed read loses the page body and keeps the header,
 * the footer and the skip link — the visitor is still somewhere they can
 * navigate from.
 */
export default function RouteError({
  error,
  retry,
}: {
  error: Error & { digest?: string };
  retry: () => void;
}) {
  useEffect(() => {
    console.error('[route-error]', error);
  }, [error]);

  return (
    <section className="bg-gradient-to-b from-brand-50 via-white to-brand-50 py-14 sm:py-20">
      <div className="container-page max-w-xl">
        <div className="rounded-3xl border border-brand-200 bg-white p-8 text-center shadow-card sm:p-10">
          <div className="mx-auto flex size-12 items-center justify-center rounded-2xl bg-brand-100 text-brand-800 ring-1 ring-brand-200">
            <AlertTriangle className="size-6" aria-hidden="true" />
          </div>

          <h1 className="mt-5 font-display text-2xl font-bold tracking-tight text-ink-950 sm:text-3xl">
            Something went wrong
          </h1>
          <p className="mt-3 text-sm leading-relaxed text-ink-600 sm:text-base">
            This page could not be loaded right now. It is usually temporary — trying again often
            resolves it.
          </p>

          {error.digest ? (
            <p className="mt-4 inline-flex items-center rounded-pill border border-ink-200 bg-ink-50 px-3 py-1 font-mono text-xs text-ink-600">
              Reference: {error.digest}
            </p>
          ) : null}

          <div className="mt-7 flex flex-wrap justify-center gap-3">
            <Button onClick={() => retry()}>
              <RotateCcw className="size-4" aria-hidden="true" />
              <span>Try again</span>
            </Button>
            <ButtonLink href="/" variant="outline">
              <Home className="size-4" aria-hidden="true" />
              <span>Go to homepage</span>
            </ButtonLink>
          </div>
        </div>
      </div>
    </section>
  );
}
