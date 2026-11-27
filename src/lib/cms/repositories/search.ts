import { cmsFetch, cmsFetchOptional } from '../client';
import { canonicalPostPath, listBlogs, type BlogType } from './blog';
import { listExams } from './exam';
import { listPrograms } from './program';
import { listUniversities } from './university';

/**
 * Site search, served 100% from Strapi (`strapi-plugin-fuzzy-search` plus
 * direct collection search reads across universities, programmes, blogs, and exams).
 */

interface SearchHit {
  documentId: string;
  name: string;
  slug: string;
  description?: string | null;
  full_name?: string | null;
  type?: BlogType | null;
}

export interface SearchResultItem {
  title: string;
  subtitle: string | null;
  href: string;
}

export interface SearchGroup {
  label: string;
  results: SearchResultItem[];
}

const GROUPS = [
  { key: 'universities', label: 'Universities', href: '/university' },
  { key: 'programs', label: 'Programs', href: '' },
  { key: 'examinations', label: 'Entrance exams', href: '/exams' },
  { key: 'schemes', label: 'Scholarships', href: '/scholarship' },
  { key: 'courses', label: 'Courses', href: '/programs?course=' },
  { key: 'blogs', label: 'Blogs & news', href: '/blogs' },
] as const;

function dedupeResults(items: SearchResultItem[]): SearchResultItem[] {
  const seen = new Set<string>();
  const out: SearchResultItem[] = [];
  for (const item of items) {
    if (seen.has(item.href)) continue;
    seen.add(item.href);
    out.push(item);
  }
  return out;
}

function dedupeBlogResults(items: SearchResultItem[]): SearchResultItem[] {
  const seen = new Set<string>();
  const out: SearchResultItem[] = [];
  for (const item of items) {
    const slug = item.href.split('/').pop() || item.href;
    if (seen.has(slug)) continue;
    seen.add(slug);
    out.push(item);
  }
  return out;
}

export async function search(query: string): Promise<{ groups: SearchGroup[]; total: number }> {
  const trimmed = query.trim();
  if (trimmed.length < 2) return { groups: [], total: 0 };

  const [fuzzyResponse, uniRes, progRes, examRes, blogRes] = await Promise.all([
    cmsFetchOptional(
      () =>
        cmsFetch<Record<string, SearchHit[]>>(
          '/fuzzy-search/search',
          { query: trimmed },
          { revalidate: 0 }
        ),
      {} as Record<string, SearchHit[]>
    ),
    cmsFetchOptional(() => listUniversities({ search: trimmed, pageSize: 10 }), null),
    cmsFetchOptional(() => listPrograms({ search: trimmed, pageSize: 10 }), null),
    cmsFetchOptional(() => listExams({ search: trimmed, pageSize: 10 }), null),
    cmsFetchOptional(() => listBlogs({ search: trimmed, pageSize: 10 }), null),
  ]);

  const directUniversities: SearchResultItem[] = (uniRes?.universities ?? []).map((u) => ({
    title: u.name,
    subtitle: [u.city, u.state, u.ownership_type?.name].filter(Boolean).join(' · ') || u.full_name,
    href: `/university/${u.slug}`,
  }));

  const directPrograms: SearchResultItem[] = (progRes?.programs ?? []).map((p) => ({
    title: p.full_name || p.name,
    subtitle:
      [p.course?.level?.name, p.duration_text ?? (p.duration ? `${p.duration} years` : null), p.stream?.name]
        .filter(Boolean)
        .join(' · ') || null,
    href: `/${p.slug}`,
  }));

  const directExams: SearchResultItem[] = (examRes?.exams ?? []).map((e) => ({
    title: e.name,
    subtitle: [e.exam_level, e.conducting_body, e.full_name].filter(Boolean).join(' · ') || null,
    href: `/exams/${e.slug}`,
  }));

  const directBlogs: SearchResultItem[] = (blogRes?.posts ?? []).map((post) => ({
    title: post.name,
    subtitle: post.description || null,
    href: canonicalPostPath(post),
  }));

  let total = 0;
  const groups: SearchGroup[] = [];

  for (const group of GROUPS) {
    const hits = fuzzyResponse[group.key] ?? [];
    const fuzzyItems: SearchResultItem[] = hits.map((hit) => {
      const href =
        group.key === 'blogs'
          ? canonicalPostPath({ slug: hit.slug, type: hit.type ?? null })
          : group.href.endsWith('=')
            ? `${group.href}${hit.slug}`
            : `${group.href}/${hit.slug}`;

      return {
        title: hit.name,
        subtitle:
          [hit.full_name, hit.description].find(
            (text) => text && text.trim() !== hit.name.trim()
          ) ?? null,
        href,
      };
    });

    let merged: SearchResultItem[];
    if (group.key === 'universities') {
      merged = dedupeResults([...fuzzyItems, ...directUniversities]);
    } else if (group.key === 'programs') {
      merged = dedupeResults([...fuzzyItems, ...directPrograms]);
    } else if (group.key === 'examinations') {
      merged = dedupeResults([...fuzzyItems, ...directExams]);
    } else if (group.key === 'blogs') {
      merged = dedupeBlogResults([...directBlogs, ...fuzzyItems]);
    } else {
      merged = dedupeResults(fuzzyItems);
    }

    if (merged.length === 0) continue;

    total += merged.length;
    groups.push({
      label: group.label,
      results: merged,
    });
  }

  return { groups, total };
}
