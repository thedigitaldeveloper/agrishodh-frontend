import { CardSkeleton } from '@/components/ui/card-skeleton';

/**
 * Mirrors the mentor directory layout: hero, floating top search/filter card,
 * and 3-column mentor grid so the layout does not jump when results land.
 */
export default function Loading() {
  return (
    <div aria-hidden="true" className="bg-ink-50/50 pb-20">
      <section className="border-b border-ink-200 bg-brand-100 py-10 pb-16 sm:py-12">
        <div className="container-page animate-pulse">
          <div className="mb-4 h-4 w-44 max-w-full rounded-md bg-ink-200" />
          <div className="h-3.5 w-32 rounded-md bg-ink-200" />
          <div className="mt-3 h-10 w-80 max-w-full rounded-lg bg-ink-200" />
          <div className="mt-3 h-4 w-full max-w-xl rounded-md bg-ink-200" />
        </div>
      </section>

      <div className="container-page relative z-20 -mt-7">
        <div className="animate-pulse space-y-4 rounded-2xl border border-ink-200 bg-white p-4 shadow-xl sm:p-6">
          <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
            <div className="h-11 flex-1 rounded-xl bg-ink-100" />
            <div className="h-11 w-full rounded-xl bg-ink-200 md:w-48" />
          </div>
          <div className="flex gap-2 border-t border-ink-200 pt-2">
            {[0, 1, 2, 3, 4].map((pill) => (
              <div key={pill} className="h-8 w-24 shrink-0 rounded-full bg-ink-100" />
            ))}
          </div>
        </div>
      </div>

      <div className="container-page mt-8">
        <div className="mb-6 h-7 w-56 animate-pulse rounded-md bg-ink-200" />
        <CardSkeleton count={6} cols="wide" />
      </div>
    </div>
  );
}
