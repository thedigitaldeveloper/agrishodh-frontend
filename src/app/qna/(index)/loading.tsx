import { CardSkeleton } from '@/components/ui/card-skeleton';

/**
 * Mirrors the Q&A directory layout: hero, floating search/filter card, and
 * 8/4 content + Ask a Question sidebar grid.
 */
export default function QnaLoading() {
  return (
    <div aria-hidden="true" className="bg-ink-50/50 pb-20">
      <section className="border-b border-ink-200 bg-brand-100 py-10 pb-16 sm:py-12">
        <div className="container-page animate-pulse">
          <div className="mb-4 h-4 w-44 max-w-full rounded-md bg-ink-200" />
          <div className="h-3.5 w-36 rounded-md bg-ink-200" />
          <div className="mt-3 h-10 w-80 max-w-full rounded-lg bg-ink-200" />
          <div className="mt-3 h-4 w-full max-w-xl rounded-md bg-ink-200" />
        </div>
      </section>

      <div className="container-page relative z-20 -mt-7">
        <div className="animate-pulse space-y-4 rounded-2xl border border-ink-200 bg-white p-4 shadow-xl sm:p-6">
          <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
            <div className="h-11 flex-1 rounded-xl bg-ink-100" />
            <div className="h-11 w-full rounded-xl bg-ink-200 md:w-44" />
          </div>
          <div className="flex gap-2 border-t border-ink-200 pt-2">
            {[0, 1, 2, 3, 4].map((pill) => (
              <div key={pill} className="h-8 w-24 shrink-0 rounded-full bg-ink-100" />
            ))}
          </div>
        </div>
      </div>

      <div className="container-page mt-8">
        <div className="grid gap-8 lg:grid-cols-12">
          <div className="space-y-5 lg:col-span-8">
            <div className="h-7 w-48 animate-pulse rounded-md bg-ink-200" />
            <CardSkeleton
              count={6}
              cols="wide"
              variant="row"
              className="sm:grid-cols-1 lg:grid-cols-1"
            />
          </div>

          <div className="space-y-6 lg:col-span-4">
            <div className="h-128 animate-pulse rounded-2xl border border-ink-200 bg-white" />
            <div className="h-40 animate-pulse rounded-2xl border border-ink-200 bg-white" />
          </div>
        </div>
      </div>
    </div>
  );
}
