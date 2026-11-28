'use client';

import { useRouter } from 'next/navigation';
import { useMemo, useRef, useState } from 'react';
import {
  ArrowRightLeft,
  MapPin,
  Plus,
  Search,
  Sparkles,
  Trash2,
  X,
} from 'lucide-react';

import { Button } from '@/components/ui/button';
import { cn } from '@/lib/cn';

export interface PickerOption {
  slug: string;
  name: string;
  location: string;
}

/** Long enough to browse, short enough that the card never becomes the page. */
const VISIBLE = 8;

/**
 * Adds and removes universities from the comparison with rich search,
 * quick-add chips, and interactive slot management.
 */
export function ComparePicker({
  options,
  selected,
  chosen,
  max,
}: {
  options: PickerOption[];
  selected: string[];
  /** Resolved names for the current selection — the page has them already. */
  chosen: { slug: string; name: string }[];
  max: number;
}) {
  const router = useRouter();
  const [query, setQuery] = useState('');
  const search = useRef<HTMLInputElement>(null);

  const matches = useMemo(() => {
    const picked = new Set(selected);
    const needle = query.trim().toLowerCase();
    return options
      .filter((option) => !picked.has(option.slug))
      .filter(
        (option) =>
          !needle ||
          option.name.toLowerCase().includes(needle) ||
          option.location.toLowerCase().includes(needle)
      );
  }, [options, selected, query]);

  const quickPicks = useMemo(() => {
    const picked = new Set(selected);
    return options.filter((opt) => !picked.has(opt.slug)).slice(0, 4);
  }, [options, selected]);

  const visible = matches.slice(0, VISIBLE);
  const isFull = selected.length >= max;

  const add = (slug: string) => {
    if (isFull || selected.includes(slug)) return;
    const next = new URLSearchParams();
    for (const existing of selected) next.append('u', existing);
    next.append('u', slug);
    setQuery('');
    router.push(`/compare?${next.toString()}`, { scroll: false });
    search.current?.focus();
  };

  const removeAll = () => {
    router.push('/compare', { scroll: false });
  };

  return (
    <div className="rounded-2xl border border-[#d4e2d9] bg-white p-4 shadow-sm transition-shadow hover:shadow-md sm:p-5">
      {/* Header */}
      <div className="flex items-center justify-between gap-2 border-b border-[#e4eee7] pb-3.5">
        <div className="flex min-w-0 items-center gap-2">
          <div className="flex size-8 shrink-0 items-center justify-center rounded-xl bg-[#e9f2ec] text-[#124b3b] ring-1 ring-[#cfe2d5]">
            <ArrowRightLeft className="size-4" />
          </div>
          <div className="min-w-0">
            <h2 className="font-display text-sm font-extrabold uppercase tracking-tight text-[#183a31]">
              Compare List
            </h2>
            <p className="text-2xs font-medium text-[#435c53]">Side-by-side evaluation</p>
          </div>
        </div>

        <span
          className={cn(
            'inline-flex shrink-0 items-center gap-1 rounded-full px-2.5 py-0.5 text-2xs font-extrabold',
            isFull
              ? 'bg-[#dce9bb] text-[#124b3b] ring-1 ring-[#b8cf85]'
              : 'bg-[#e9f2ec] text-[#124b3b] ring-1 ring-[#cfe2d5]'
          )}
        >
          {selected.length} / {max} Picked
        </span>
      </div>

      {/* Selected Slots List */}
      <div className="mt-3.5 space-y-2">
        {Array.from({ length: max }).map((_, index) => {
          const item = chosen[index];
          if (item) {
            return (
              <div
                key={item.slug}
                className="group relative flex items-center justify-between gap-2 rounded-xl border border-[#cfe2d5] bg-[#e9f2ec]/60 p-2.5 transition-colors hover:border-[#124b3b]"
              >
                <div className="flex min-w-0 items-center gap-2.5">
                  <span className="flex size-6 shrink-0 items-center justify-center rounded-lg bg-[#124b3b] text-2xs font-black text-white">
                    #{index + 1}
                  </span>
                  <span className="truncate text-xs font-bold text-[#183a31]">
                    {item.name}
                  </span>
                </div>
                <RemoveButton slug={item.slug} label={item.name} selected={selected} />
              </div>
            );
          }

          return (
            <button
              key={`empty-${index}`}
              type="button"
              onClick={() => search.current?.focus()}
              className="flex min-h-11 w-full items-center justify-between rounded-xl border border-dashed border-[#d4e2d9] bg-[#f6faf7] px-3 py-2.5 text-left text-xs font-medium text-[#435c53] transition-colors hover:border-[#124b3b] hover:bg-[#e9f2ec] hover:text-[#124b3b]"
            >
              <span className="flex items-center gap-2">
                <span className="flex size-6 items-center justify-center rounded-lg border border-dashed border-[#d4e2d9] bg-white text-2xs font-bold text-[#435c53]">
                  {index + 1}
                </span>
                <span>+ Add University {index + 1}</span>
              </span>
              <Plus className="size-3.5 text-[#435c53]" />
            </button>
          );
        })}
      </div>

      {chosen.length > 0 ? (
        <div className="mt-2.5 flex items-center justify-between px-1 text-2xs">
          <span className="text-[#435c53]">
            {isFull ? `Limit reached (${max} max)` : `${max - selected.length} slots remaining`}
          </span>
          <button
            type="button"
            onClick={removeAll}
            className="inline-flex min-h-9 items-center gap-1 font-bold text-danger-700 transition-colors hover:text-danger-500"
          >
            <Trash2 className="size-3" />
            <span>Clear All</span>
          </button>
        </div>
      ) : null}

      {/* Search Input Box */}
      <div className="mt-4 border-t border-[#e4eee7] pt-3.5">
        <label
          htmlFor="compare-search"
          className="mb-1.5 flex items-center justify-between text-2xs font-bold uppercase tracking-wide text-[#183a31]"
        >
          <span>Find University</span>
          {query ? (
            <button
              type="button"
              onClick={() => setQuery('')}
              className="text-2xs font-semibold text-[#435c53] hover:text-[#124b3b]"
            >
              Clear search
            </button>
          ) : null}
        </label>

        <div className="relative">
          <input
            id="compare-search"
            ref={search}
            type="search"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            aria-describedby={isFull ? 'compare-limit' : undefined}
            placeholder="Type university name or city…"
            disabled={isFull}
            className="min-h-11 w-full rounded-xl border border-[#d4e2d9] bg-white py-2 pr-9 pl-8 text-xs font-medium text-[#183a31] transition-colors placeholder:text-[#435c53]/65 focus:border-[#124b3b] focus:ring-1 focus:ring-[#124b3b] disabled:cursor-not-allowed disabled:bg-[#f6faf7] disabled:opacity-60"
          />
          <Search className="pointer-events-none absolute top-1/2 left-2.5 size-3.5 -translate-y-1/2 text-[#435c53]" />
          {query ? (
            <button
              type="button"
              onClick={() => setQuery('')}
              aria-label="Clear university search"
              className="absolute top-1/2 right-2.5 -translate-y-1/2 text-[#435c53] hover:text-[#124b3b]"
            >
              <X className="size-3.5" />
            </button>
          ) : null}
        </div>

        {isFull ? (
          <p id="compare-limit" className="mt-1.5 text-2xs font-semibold text-[#124b3b]">
            {max} universities chosen. Remove one above to select another.
          </p>
        ) : null}

        {/* Quick Picks / Suggestions */}
        {!query && quickPicks.length > 0 && !isFull ? (
          <div className="mt-3">
            <div className="flex items-center gap-1 text-2xs font-bold uppercase tracking-wider text-[#435c53]">
              <Sparkles className="size-2.5 text-[#124b3b]" />
              <span>Quick Add:</span>
            </div>
            <div className="mt-1.5 flex flex-wrap gap-1.5">
              {quickPicks.map((pick) => (
                <button
                  key={pick.slug}
                  type="button"
                  onClick={() => add(pick.slug)}
                  className="inline-flex min-h-9 items-center gap-1 rounded-full border border-[#d4e2d9] bg-[#f6faf7] px-2.5 py-1 text-2xs font-semibold text-[#183a31] transition-colors hover:border-[#124b3b] hover:bg-[#e9f2ec] hover:text-[#124b3b]"
                >
                  <Plus className="size-2.5 text-[#124b3b]" />
                  <span className="max-w-[140px] truncate">{pick.name}</span>
                </button>
              ))}
            </div>
          </div>
        ) : null}

        {/* Search Results List */}
        <div aria-live="polite">
          <p className="sr-only">
            {matches.length === 1 ? '1 university matches' : `${matches.length} universities match`}
          </p>

          {query && visible.length > 0 ? (
            <ul className="scrollbar-none mt-2.5 max-h-56 space-y-1 overflow-y-auto rounded-xl border border-[#e4eee7] bg-[#f6faf7] p-1.5">
              {visible.map((option) => (
                <li key={option.slug}>
                  <button
                    type="button"
                    onClick={() => add(option.slug)}
                    disabled={isFull}
                    className="flex min-h-11 w-full items-center justify-between gap-2 rounded-lg bg-white px-2.5 py-2 text-left text-xs font-semibold text-[#183a31] shadow-2xs transition-colors hover:bg-[#e9f2ec] hover:text-[#124b3b] disabled:pointer-events-none disabled:opacity-50"
                  >
                    <div className="min-w-0 flex-1">
                      <p className="truncate">{option.name}</p>
                      {option.location ? (
                        <p className="flex items-center gap-1 text-2xs font-normal text-[#435c53]">
                          <MapPin className="size-2.5 shrink-0 text-[#124b3b]" />
                          <span className="truncate">{option.location}</span>
                        </p>
                      ) : null}
                    </div>
                    <span className="inline-flex shrink-0 items-center gap-0.5 rounded-md bg-[#e9f2ec] px-2 py-1 text-2xs font-extrabold text-[#124b3b] ring-1 ring-[#cfe2d5]">
                      <Plus className="size-2.5" />
                      Add
                    </span>
                  </button>
                </li>
              ))}
            </ul>
          ) : null}

          {query && matches.length > visible.length ? (
            <p className="mt-1.5 px-1 text-2xs text-[#435c53]">
              Showing {visible.length} of {matches.length} matches — keep typing to narrow.
            </p>
          ) : null}

          {query && matches.length === 0 ? (
            <p className="mt-2.5 rounded-lg bg-[#f6faf7] p-2.5 text-center text-xs text-[#435c53]">
              No matching universities found for “{query}”.
            </p>
          ) : null}
        </div>
      </div>
    </div>
  );
}

/** Removes one university from the resolved comparison selection. */
export function RemoveButton({
  slug,
  label,
  selected,
}: {
  slug: string;
  label: string;
  selected: string[];
}) {
  const router = useRouter();

  const remove = () => {
    const kept = selected.filter((value) => value !== slug);
    const next = new URLSearchParams();
    for (const value of kept) next.append('u', value);
    const query = next.toString();
    router.push(query ? `/compare?${query}` : '/compare', { scroll: false });
  };

  return (
    <Button
      variant="ghost"
      size="icon"
      onClick={remove}
      aria-label={`Remove ${label} from comparison`}
      className="size-9 shrink-0 rounded-full text-[#435c53] transition-colors hover:bg-danger-50 hover:text-danger-700"
    >
      <X className="size-4" />
    </Button>
  );
}
