import type { CustomPage, Flashcard, Lesson, Question } from '@/types/database';

export type SearchResultKind = 'page' | 'lesson' | 'flashcard' | 'question';

export type SearchResult = {
  id: string;
  kind: SearchResultKind;
  title: string;
  subtitle: string;
  body: string;
  route: string;
  score: number;
};

function normalizeText(input: string): string {
  return input.trim().toLowerCase();
}

function scoreText(query: string, haystack: string): number {
  const normalizedQuery = normalizeText(query);
  const normalizedHaystack = normalizeText(haystack);
  if (!normalizedQuery || !normalizedHaystack) {
    return 0;
  }
  if (normalizedHaystack === normalizedQuery) {
    return 120;
  }
  if (normalizedHaystack.startsWith(normalizedQuery)) {
    return 90;
  }
  if (normalizedHaystack.includes(normalizedQuery)) {
    return 70;
  }

  const tokens = normalizedQuery.split(/\s+/).filter(Boolean);
  const matchedTokens = tokens.filter((token) => normalizedHaystack.includes(token)).length;
  return matchedTokens > 0 ? matchedTokens * 18 : 0;
}

function makeResult(
  kind: SearchResultKind,
  id: string,
  title: string,
  subtitle: string,
  body: string,
  route: string,
  score: number
): SearchResult {
  return {
    id,
    kind,
    title,
    subtitle,
    body,
    route,
    score,
  };
}

export function searchStudyContent(input: {
  query: string;
  pages: CustomPage[];
  lessons: Lesson[];
  flashcards: Flashcard[];
  questions: Question[];
}): SearchResult[] {
  const query = normalizeText(input.query);
  if (!query) {
    return [];
  }

  const results: SearchResult[] = [];

  for (const page of input.pages) {
    const blockText = page.blocks.map((block) => [block.title, block.body, ...(block.items ?? [])].join(' ')).join(' ');
    const score =
      scoreText(query, page.title) * 1.2 +
      scoreText(query, page.summary) +
      scoreText(query, blockText) * 0.6;
    if (score > 0) {
      results.push(makeResult('page', page.id, page.title, `CMS page • ${page.placement}`, page.summary, `/pages/${page.slug}`, score));
    }
  }

  for (const lesson of input.lessons) {
    const score =
      scoreText(query, lesson.title) * 1.2 +
      scoreText(query, lesson.topic) +
      scoreText(query, lesson.summary) +
      scoreText(query, lesson.content) * 0.45;
    if (score > 0) {
      results.push(makeResult('lesson', lesson.id, lesson.title, `Lesson • ${lesson.topic}`, lesson.summary, `/learn/${lesson.id}`, score));
    }
  }

  for (const card of input.flashcards) {
    const score =
      scoreText(query, card.prompt) * 1.1 +
      scoreText(query, card.topic) +
      scoreText(query, card.answer) * 0.6 +
      scoreText(query, card.hint ?? '') * 0.5;
    if (score > 0) {
      results.push(makeResult('flashcard', card.id, card.prompt, `Flashcard • ${card.topic}`, card.answer, '/flashcards', score));
    }
  }

  for (const question of input.questions) {
    const score =
      scoreText(query, question.question_text) * 1.15 +
      scoreText(query, question.topic ?? '') +
      scoreText(query, question.explanation) * 0.45;
    if (score > 0) {
      results.push(
        makeResult(
          'question',
          question.id,
          question.question_text,
          `${question.subject} • ${question.exam_type}${question.topic ? ` • ${question.topic}` : ''}`,
          question.explanation,
          `/practice/${question.subject}`,
          score
        )
      );
    }
  }

  return results.sort((a, b) => b.score - a.score).slice(0, 30);
}
