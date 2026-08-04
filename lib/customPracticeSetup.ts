import { SUBJECT_KEYS, type Subject } from '@/types/database';

export type PracticeBuilderFilter = 'ALL' | 'WAEC' | 'JAMB';

export type CustomPracticeSetup = {
  subjects: Subject[];
  topics: string[];
  filter: PracticeBuilderFilter;
  count: number;
  updated_at: string;
};

const VALID_COUNTS = new Set([10, 20, 30]);
const VALID_FILTERS = new Set<PracticeBuilderFilter>(['ALL', 'WAEC', 'JAMB']);

function normalizeSubjects(subjects: Subject[] | undefined): Subject[] {
  const seen = new Set<Subject>();
  return (subjects ?? []).filter((subject): subject is Subject => {
    if (!SUBJECT_KEYS.includes(subject) || seen.has(subject)) {
      return false;
    }
    seen.add(subject);
    return true;
  });
}

function normalizeTopics(topics: string[] | undefined): string[] {
  const seen = new Set<string>();
  return (topics ?? [])
    .filter((topic): topic is string => typeof topic === 'string' && topic.trim().length > 0)
    .map((topic) => topic.trim())
    .filter((topic) => {
      if (seen.has(topic)) {
        return false;
      }
      seen.add(topic);
      return true;
    });
}

export function normalizeCustomPracticeSetup(
  value: Partial<CustomPracticeSetup> | null | undefined
): CustomPracticeSetup | null {
  if (!value || typeof value !== 'object') {
    return null;
  }

  return {
    subjects: normalizeSubjects(value.subjects),
    topics: normalizeTopics(value.topics),
    filter: VALID_FILTERS.has(value.filter as PracticeBuilderFilter) ? (value.filter as PracticeBuilderFilter) : 'ALL',
    count: VALID_COUNTS.has(Number(value.count)) ? Number(value.count) : 10,
    updated_at: typeof value.updated_at === 'string' && value.updated_at.trim().length > 0 ? value.updated_at : new Date().toISOString(),
  };
}

export function getCustomPracticeSetupSignature(value: CustomPracticeSetup | null): string {
  if (!value) {
    return 'null';
  }

  return JSON.stringify({
    subjects: value.subjects,
    topics: value.topics,
    filter: value.filter,
    count: value.count,
  });
}
