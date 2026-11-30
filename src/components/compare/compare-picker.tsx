'use client';

import { useRouter } from 'next/navigation';
import { useMemo, useRef, useState } from 'react';
import {
  ArrowRightLeft,
  ChevronDown,
  ChevronUp,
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
  state?: string | null;
}

/** Long enough to browse, short enough that the card never becomes the page. */
const VISIBLE = 8;

/**
 * Adds and removes universities from the comparison with rich search,
 * full-width quick-add rows, and interactive slot management.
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
  const [mobileExpanded, setMobileExpanded] = useState(chosen.length < 2);
  const [listCollapsed, setListCollapsed] = useState(false);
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
          option.location.toLowerCase().includes(needle) ||
          (option.state?.toLowerCase().includes(needle) ?? false)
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
    setListCollapsed(false);
    router.push(`/compare?${next.toString()}`, { scroll: false });
    search.current?.focus();
  };

  const removeAll = () => {
    router.push('/compare', { scroll: false });
  };

  return (
    <div className="rounded-2xl border border-[#D6E2DB] bg-white p-4 shadow-sm transition-shadow hover:shadow-md sm:p-5">
      {/* Header */}
      <div
        className={cn(
          'flex items-center justify-between gap-2',
          mobileExpanded
            ? 'border-b border-[#D6E2DB]/80 pb-3.5'
            : 'lg:border-b lg:border-[#D6E2DB]/80 lg:pb-3.5'
        )}
      >
        <div className="flex min-w-0 items-center gap-2">
          <div className="flex size-8 shrink-0 items-center justify-center rounded-xl border border-[#D6E2DB] bg-[#E9F2EC] text-[#124B3B]">
            <ArrowRightLeft className="size-4" aria-hidden="true" />
          </div>
          <div className="min-w-0">
            <h2 className="font-sans text-sm font-extrabold uppercase tracking-tight text-[#183A31]">
              Compare List
            </h2>
            <p className="text-[11px] font-medium text-[#4F655E]">Side-by-side evaluation</p>
          </div>
        </div>

        <div className="flex shrink-0 items-center gap-1.5">
          <span
            className={cn(
              'inline-flex shrink-0 items-center gap-1 rounded-full px-2.5 py-0.5 text-[11px] font-extrabold',
              isFull
                ? 'bg-[#DCE9BB] text-[#124B3B] ring-1 ring-[#b8cf85]'
                : 'border border-[#D6E2DB] bg-[#E9F2EC] text-[#124B3B]'
            )}
          >
            {selected.length} / {max} Picked
          </span>
          <button
            type="button"
            onClick={() => setMobileExpanded((prev) => !prev)}
            aria-expanded={mobileExpanded}
            aria-label={mobileExpanded ? 'Collapse university picker' : 'Expand university picker'}
            className="inline-flex min-h-9 items-center gap-1 rounded-lg border border-[#D6E2DB] bg-[#f6faf7] px-2.5 py-1 text-[11px] font-bold text-[#124B3B] transition-colors hover:bg-[#E9F2EC] lg:hidden"
          >
            <span>{mobileExpanded ? 'Hide' : 'Edit'}</span>
            {mobileExpanded ? (
              <ChevronUp className="size-3.5" aria-hidden="true" />
            ) : (
              <ChevronDown className="size-3.5" aria-hidden="true" />
            )}
          </button>
        </div>
      </div>

      <div className={cn(mobileExpanded ? 'block' : 'hidden lg:block')}>
        {/* Selected Slots List */}
        <div className="mt-3.5 space-y-2">
          {Array.from({ length: max }).map((_, index) => {
            const item = chosen[index];
            if (item) {
              return (
                <div
                  key={item.slug}
                  className="group relative flex items-center justify-between gap-2 rounded-xl border border-[#D6E2DB] bg-[#E9F2EC]/70 p-2.5 transition-colors hover:border-[#124B3B]"
                >
                  <div className="flex min-w-0 items-center gap-2.5">
                    <span className="flex size-6 shrink-0 items-center justify-center rounded-lg bg-[#124B3B] text-[11px] font-black text-white">
                      #{index + 1}
                    </span>
                    <span className="line-clamp-2 text-xs font-bold leading-snug text-[#183A31]">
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
                className="flex min-h-11 w-full items-center justify-between rounded-xl border border-dashed border-[#D6E2DB] bg-[#f6faf7] px-3 py-2.5 text-left text-xs font-medium text-[#4F655E] transition-colors hover:border-[#124B3B] hover:bg-[#E9F2EC] hover:text-[#124B3B]"
              >
                <span className="flex items-center gap-2">
                  <span className="flex size-6 items-center justify-center rounded-lg border border-dashed border-[#D6E2DB] bg-white text-[11px] font-bold text-[#4F655E]">
                    {index + 1}
                  </span>
                  <span>Add University {index + 1}</span>
                </span>
                <Plus className="size-3.5 text-[#4F655E]" aria-hidden="true" />
              </button>
            );
          })}
        </div>

        {chosen.length > 0 ? (
          <div className="mt-2.5 flex items-center justify-between px-1 text-[11px]">
            <span className="text-[#4F655E]">
              {isFull ? `Limit reached (${max} max)` : `${max - selected.length} slots remaining`}
            </span>
            <button
              type="button"
              onClick={removeAll}
              className="inline-flex min-h-9 items-center gap-1 font-bold text-danger-700 transition-colors hover:text-danger-500"
            >
              <Trash2 className="size-3" aria-hidden="true" />
              <span>Clear All</span>
            </button>
          </div>
        ) : null}

        {/* Search Input Box */}
        <div className="mt-4 border-t border-[#D6E2DB]/80 pt-3.5">
          <label
            htmlFor="compare-search"
            className="mb-1.5 flex items-center justify-between text-[11px] font-bold uppercase tracking-wide text-[#183A31]"
          >
            <span>Find University</span>
            {query ? (
              <button
                type="button"
                onClick={() => setQuery('')}
                className="text-[11px] font-semibold text-[#4F655E] hover:text-[#124B3B]"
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
              onChange={(event) => {
                setQuery(event.target.value);
                setListCollapsed(false);
              }}
              aria-describedby={isFull ? 'compare-limit' : undefined}
              placeholder="Type university name or state…"
              disabled={isFull}
              className="min-h-11 w-full rounded-xl border border-[#D6E2DB] bg-white py-2 pr-9 pl-8 text-xs font-medium text-[#183A31] transition-colors placeholder:text-[#4F655E]/70 focus:border-[#124B3B] focus:ring-1 focus:ring-[#124B3B] disabled:cursor-not-allowed disabled:bg-[#f6faf7] disabled:opacity-60"
            />
            <Search className="pointer-events-none absolute top-1/2 left-2.5 size-3.5 -translate-y-1/2 text-[#4F655E]" aria-hidden="true" />
            {query ? (
              <button
                type="button"
                onClick={() => setQuery('')}
                aria-label="Clear university search"
                className="absolute top-1/2 right-2.5 -translate-y-1/2 text-[#4F655E] hover:text-[#124B3B]"
              >
                <X className="size-3.5" />
              </button>
            ) : null}
          </div>

          {isFull ? (
            <p id="compare-limit" className="mt-1.5 text-[11px] font-semibold text-[#124B3B]">
              {max} universities chosen. Remove one above to select another.
            </p>
          ) : null}

          {/* Full-Width Readable Quick Add List */}
          {!query && quickPicks.length > 0 && !isFull ? (
            <div className="mt-3.5">
              <div className="mb-2 flex items-center justify-between gap-2">
                <div className="flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-[#4F655E]">
                  <Sparkles className="size-3 text-[#124B3B]" aria-hidden="true" />
                  <span>Quick Add Flagship</span>
                </div>
                <button
                  type="button"
                  onClick={() => setListCollapsed((prev) => !prev)}
                  className="inline-flex items-center gap-1 rounded-md px-2 py-1 text-[11px] font-semibold text-[#124B3B] hover:bg-[#E9F2EC] lg:hidden"
                >
                  <span>{listCollapsed ? 'Show' : 'Collapse'}</span>
                  {listCollapsed ? (
                    <ChevronDown className="size-3" aria-hidden="true" />
                  ) : (
                    <ChevronUp className="size-3" aria-hidden="true" />
                  )}
                </button>
              </div>
              <ul
                className={cn(
                  'max-h-[240px] space-y-1.5 overflow-y-auto pr-0.5 lg:max-h-[340px]',
                  listCollapsed ? 'hidden lg:block' : 'block'
                )}
              >
                {quickPicks.map((pick) => {
                  const subtitle = pick.state?.trim() || pick.location;
                  return (
                    <li key={pick.slug}>
                      <button
                        type="button"
                        onClick={() => add(pick.slug)}
                        className="group flex min-h-11 w-full items-center justify-between gap-2 rounded-lg border border-[#D6E2DB] bg-[#f6faf7] px-3 py-2 text-left transition-colors hover:border-[#124B3B] hover:bg-[#E9F2EC]"
                      >
                        <div className="min-w-0 flex-1">
                          <p className="text-xs font-semibold leading-snug text-[#183A31] group-hover:text-[#124B3B]">
                            {pick.name}
                          </p>
                          {subtitle ? (
                            <p className="mt-0.5 flex items-center gap-1 text-[11px] text-[#4F655E]">
                              <MapPin className="size-2.5 shrink-0 text-[#124B3B]" aria-hidden="true" />
                              <span className="truncate">{subtitle}</span>
                            </p>
                          ) : null}
                        </div>
                        <span
                          aria-hidden="true"
                          className="inline-flex size-7 shrink-0 items-center justify-center rounded-md border border-[#D6E2DB] bg-white text-[#124B3B] transition-colors group-hover:border-[#124B3B] group-hover:bg-[#124B3B] group-hover:text-white"
                        >
                          <Plus className="size-3.5" />
                        </span>
                      </button>
                    </li>
                  );
                })}
              </ul>
            </div>
          ) : null}

          {/* Search Results List */}
          <div aria-live="polite">
            <p className="sr-only">
              {matches.length === 1 ? '1 university matches' : `${matches.length} universities match`}
            </p>

            {query && visible.length > 0 ? (
              <div className="mt-2.5">
                <div className="mb-1.5 flex items-center justify-between px-0.5 lg:hidden">
                  <span className="text-[11px] font-semibold text-[#4F655E]">
                    {matches.length} {matches.length === 1 ? 'match' : 'matches'}
                  </span>
                  <button
                    type="button"
                    onClick={() => setListCollapsed((prev) => !prev)}
                    className="inline-flex items-center gap-1 rounded-md px-2 py-1 text-[11px] font-semibold text-[#124B3B] hover:bg-[#E9F2EC]"
                  >
                    <span>{listCollapsed ? 'Show results' : 'Collapse results'}</span>
                    {listCollapsed ? (
                      <ChevronDown className="size-3" aria-hidden="true" />
                    ) : (
                      <ChevronUp className="size-3" aria-hidden="true" />
                    )}
                  </button>
                </div>
                <ul
                  className={cn(
                    'scrollbar-none max-h-[240px] space-y-1.5 overflow-y-auto rounded-xl border border-[#D6E2DB] bg-[#f6faf7] p-1.5 lg:max-h-[340px]',
                    listCollapsed ? 'hidden lg:block' : 'block'
                  )}
                >
                  {visible.map((option) => (
                    <li key={option.slug}>
                      <button
                        type="button"
                        onClick={() => add(option.slug)}
                        disabled={isFull}
                        className="group flex min-h-11 w-full items-center justify-between gap-2 rounded-lg border border-[#D6E2DB]/70 bg-white px-3 py-2 text-left text-xs font-semibold text-[#183A31] transition-colors hover:border-[#124B3B] hover:bg-[#E9F2EC] hover:text-[#124B3B] disabled:pointer-events-none disabled:opacity-50"
                      >
                        <div className="min-w-0 flex-1">
                          <p className="leading-snug">{option.name}</p>
                          {option.location ? (
                            <p className="mt-0.5 flex items-center gap-1 text-[11px] font-normal text-[#4F655E]">
                              <MapPin className="size-2.5 shrink-0 text-[#124B3B]" aria-hidden="true" />
                              <span className="truncate">{option.location}</span>
                            </p>
                          ) : null}
                        </div>
                        <span className="inline-flex shrink-0 items-center gap-0.5 rounded-md border border-[#D6E2DB] bg-[#E9F2EC] px-2 py-1 text-[11px] font-bold text-[#124B3B] group-hover:bg-[#124B3B] group-hover:text-white">
                          <Plus className="size-3" aria-hidden="true" />
                          Add
                        </span>
                      </button>
                    </li>
                  ))}
                </ul>
              </div>
            ) : null}

            {query && matches.length > visible.length && !listCollapsed ? (
              <p className="mt-1.5 px-1 text-[11px] text-[#4F655E]">
                Showing {visible.length} of {matches.length} matches — keep typing to narrow.
              </p>
            ) : null}

            {query && matches.length === 0 ? (
              <p className="mt-2.5 rounded-lg border border-[#D6E2DB] bg-[#f6faf7] p-2.5 text-center text-xs text-[#4F655E]">
                No matching universities found for “{query}”.
              </p>
            ) : null}
          </div>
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
      className="size-9 shrink-0 rounded-full text-[#4F655E] transition-colors hover:bg-danger-50 hover:text-danger-700"
    >
      <X className="size-4" />
    </Button>
  );
}
