import { cmsCollection, cmsFetch, cmsFetchOptional, searchTerm } from '../client';
import { collectionTag, entryTag } from '../tags';
import type { Pagination, StrapiEntry } from '../types';
import type { Taxonomy } from './university';

/**
 * Q&A reads served from Strapi `/questions`, `/questions/slug/:slug`, and `/answers`.
 */

export interface Answer {
  id: number;
  documentId: string;
  body: string;
  author_name: string | null;
  is_expert: boolean;
  is_accepted: boolean;
  createdAt: string;
}

export interface QuestionCard extends StrapiEntry {
  title: string;
  slug: string;
  body: string | null;
  author_name: string | null;
  views: number;
  streams: Taxonomy[];
  courses: Taxonomy[];
  answers?: Answer[];
}

export interface QuestionDetail extends QuestionCard {
  answers: Answer[];
  universities: { documentId: string; name: string; slug: string }[];
}

interface AnswerRow extends Answer {
  question?: { documentId?: string } | null;
}

async function fetchAnswersByQuestionIds(
  questionDocumentIds: string[],
  revalidate?: number | false
): Promise<Map<string, Answer[]>> {
  const byQuestion = new Map<string, Answer[]>();
  if (questionDocumentIds.length === 0) return byQuestion;

  const rows = await cmsFetchOptional(async () => {
    const all: AnswerRow[] = [];
    let page = 1;
    let pageCount = 1;

    do {
      const { data, meta } = await cmsCollection<AnswerRow>(
        '/answers',
        {
          filters: { question: { documentId: { $in: questionDocumentIds } } },
          fields: ['body', 'author_name', 'is_expert', 'is_accepted', 'createdAt'],
          populate: { question: { fields: ['documentId'] } },
          sort: ['is_accepted:desc', 'createdAt:asc'],
          pagination: { page, pageSize: 100 },
        },
        {
          tags: [collectionTag('answer'), collectionTag('question')],
          revalidate,
        }
      );
      const batch = data ?? [];
      all.push(...batch);
      pageCount = meta?.pagination?.pageCount ?? 1;
      page += 1;
      if (batch.length === 0) break;
    } while (page <= pageCount && page <= 10);

    return all;
  }, []);

  for (const row of rows) {
    const qDocId = row.question?.documentId;
    if (!qDocId) continue;
    const answer: Answer = {
      id: row.id,
      documentId: row.documentId,
      body: row.body,
      author_name: row.author_name,
      is_expert: Boolean(row.is_expert),
      is_accepted: Boolean(row.is_accepted),
      createdAt: row.createdAt,
    };
    const existing = byQuestion.get(qDocId);
    if (existing) {
      existing.push(answer);
    } else {
      byQuestion.set(qDocId, [answer]);
    }
  }

  return byQuestion;
}

export async function listQuestions({
  page = 1,
  pageSize = 15,
  stream,
  search,
}: {
  page?: number;
  pageSize?: number;
  stream?: string;
  search?: string;
} = {}): Promise<{
  questions: QuestionCard[];
  pagination: Pagination;
}> {
  const term = searchTerm(search);
  const safePage = Math.max(1, page);
  const safePageSize = Math.min(pageSize, 50);

  const filters: Record<string, unknown> = {};
  if (stream) filters.streams = { slug: { $eq: stream } };
  if (term) {
    filters.$or = [{ title: { $containsi: term } }, { body: { $containsi: term } }];
  }

  return cmsFetchOptional(
    async () => {
      const { data, meta } = await cmsCollection<QuestionCard>(
        '/questions',
        {
          filters,
          sort: 'createdAt:desc',
          pagination: { page: safePage, pageSize: safePageSize },
        },
        {
          tags: [collectionTag('question'), collectionTag('answer')],
          revalidate: term ? 0 : undefined,
        }
      );

      const questions = data ?? [];
      const missingAnswersIds = questions
        .filter((q) => !q.answers || q.answers.length === 0)
        .map((q) => q.documentId)
        .filter(Boolean);

      const answersMap = await fetchAnswersByQuestionIds(
        missingAnswersIds,
        term ? 0 : undefined
      );

      const enriched = questions.map((q) => ({
        ...q,
        streams: q.streams ?? [],
        courses: q.courses ?? [],
        answers:
          q.answers && q.answers.length > 0
            ? q.answers
            : (answersMap.get(q.documentId) ?? []),
      }));

      return {
        questions: enriched,
        pagination: meta?.pagination ?? {
          page: safePage,
          pageSize: safePageSize,
          pageCount: 1,
          total: enriched.length,
        },
      };
    },
    {
      questions: [],
      pagination: { page: safePage, pageSize: safePageSize, pageCount: 1, total: 0 },
    }
  );
}

export async function getQuestionBySlug(slug: string): Promise<QuestionDetail | null> {
  return cmsFetchOptional(async () => {
    try {
      const json = await cmsFetch<{ data: QuestionDetail }>(
        `/questions/slug/${encodeURIComponent(slug)}`,
        undefined,
        { tags: [collectionTag('question'), collectionTag('answer'), entryTag('question', slug)] }
      );
      const question = json.data;
      if (!question) return null;

      let answers = question.answers ?? [];
      if (answers.length === 0 && question.documentId) {
        const answersMap = await fetchAnswersByQuestionIds([question.documentId]);
        answers = answersMap.get(question.documentId) ?? [];
      }

      return {
        ...question,
        streams: question.streams ?? [],
        courses: question.courses ?? [],
        universities: question.universities ?? [],
        answers,
      };
    } catch (error) {
      if (error instanceof Error && 'status' in error && error.status === 404) {
        return null;
      }
      throw error;
    }
  }, null);
}

export async function getQuestionSlugs(limit = 100): Promise<string[]> {
  return cmsFetchOptional(async () => {
    const { data } = await cmsCollection<{ slug: string }>(
      '/questions',
      { fields: ['slug'], sort: 'createdAt:desc', pagination: { pageSize: limit } },
      { tags: [collectionTag('question')] }
    );
    return (data ?? []).map((entry) => entry.slug).filter(Boolean);
  }, []);
}
