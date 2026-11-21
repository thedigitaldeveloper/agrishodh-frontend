/**
 * Listing routes whose unfiltered first page is served prerendered from
 * /static-listing/[name]. Shared by next.config.ts (which rewrites) and the
 * static route (which renders), so adding a listing is one edit here plus one
 * entry in that route's table.
 *
 * No imports: next.config.ts loads this file before any path alias exists.
 */
export const LISTING_PATHS = [
  'universities',
  'programs',
  'exams',
  'scholarships',
  'mentors',
  'articles',
  'blogs',
  'news',
  'qna',
  'agriculture-colleges',
] as const;

export type ListingName = (typeof LISTING_PATHS)[number];

/**
 * Every query param any listing reads. A request carrying any of them goes to
 * the real, per-request route; one carrying none is the unfiltered page. Add a
 * key here when a listing gains a filter, or that filter's links will show the
 * unfiltered static copy.
 */
export const LISTING_QUERY_KEYS = [
  'page',
  'q',
  'sort',
  'stream',
  'ownership',
  'approval',
  'course',
  'program',
  'level',
  'mode',
  'state',
] as const;
