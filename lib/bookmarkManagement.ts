import type { Question, Lesson, Flashcard, WeakTopicNote, Subject } from '@/types/database';

export type BookmarkableType = 'question' | 'lesson' | 'flashcard' | 'weak-note';

export interface BookmarkEntry {
  id: string;
  type: BookmarkableType;
  content: Question | Lesson | Flashcard | WeakTopicNote;
  bookmarkedAt: string;
  subject?: Subject;
  context?: string; // e.g., which session or page it was bookmarked from
}

export interface BookmarkStats {
  totalBookmarks: number;
  questionBookmarks: number;
  lessonBookmarks: number;
  flashcardBookmarks: number;
  weakNoteBookmarks: number;
  bookmarksBySubject: Record<Subject, number>;
}

/**
 * Check if an item is bookmarked
 */
export function isBookmarked(
  itemId: string,
  bookmarkedIds: string[] | undefined
): boolean {
  return (bookmarkedIds ?? []).includes(itemId);
}

/**
 * Toggle bookmark for an item
 */
export function toggleBookmark(
  itemId: string,
  currentBookmarks: string[] = []
): string[] {
  if (currentBookmarks.includes(itemId)) {
    return currentBookmarks.filter((id) => id !== itemId);
  }
  return [...currentBookmarks, itemId];
}

/**
 * Add multiple bookmarks
 */
export function addBookmarks(
  itemIds: string[],
  currentBookmarks: string[] = []
): string[] {
  const newBookmarks = new Set([...currentBookmarks, ...itemIds]);
  return Array.from(newBookmarks);
}

/**
 * Remove multiple bookmarks
 */
export function removeBookmarks(
  itemIds: string[],
  currentBookmarks: string[] = []
): string[] {
  const idsToRemove = new Set(itemIds);
  return currentBookmarks.filter((id) => !idsToRemove.has(id));
}

/**
 * Calculate bookmark statistics
 */
export function calculateBookmarkStats(
  questions: Question[],
  lessons: Lesson[],
  flashcards: Flashcard[],
  weakNotes: WeakTopicNote[],
  bookmarkedQuestionIds: string[] = [],
  bookmarkedLessonIds: string[] = [],
  bookmarkedFlashcardIds: string[] = [],
  bookmarkedWeakNoteIds: string[] = []
): BookmarkStats {
  const questionBookmarks = bookmarkedQuestionIds.length;
  const lessonBookmarks = bookmarkedLessonIds.length;
  const flashcardBookmarks = bookmarkedFlashcardIds.length;
  const weakNoteBookmarks = bookmarkedWeakNoteIds.length;

  const bookmarksBySubject: Record<Subject, number> = {
    mathematics: 0,
    english: 0,
    igbo: 0,
    computer_science: 0,
    physics: 0,
    chemistry: 0,
    biology: 0,
    agricultural_science: 0,
    economics: 0,
    geography: 0,
    government: 0,
    civic_education: 0,
    literature: 0,
    commerce: 0,
    accounting: 0,
    christian_religious_studies: 0,
  };

  // Count questions by subject
  for (const questionId of bookmarkedQuestionIds) {
    const question = questions.find((q) => q.id === questionId);
    if (question) {
      bookmarksBySubject[question.subject]++;
    }
  }

  // Count lessons by subject
  for (const lessonId of bookmarkedLessonIds) {
    const lesson = lessons.find((l) => l.id === lessonId);
    if (lesson) {
      bookmarksBySubject[lesson.subject]++;
    }
  }

  // Count flashcards by subject
  for (const flashcardId of bookmarkedFlashcardIds) {
    const flashcard = flashcards.find((f) => f.id === flashcardId);
    if (flashcard) {
      bookmarksBySubject[flashcard.subject]++;
    }
  }

  // Count weak notes by subject
  for (const noteId of bookmarkedWeakNoteIds) {
    const note = weakNotes.find((n) => n.id === noteId);
    if (note) {
      bookmarksBySubject[note.subject]++;
    }
  }

  return {
    totalBookmarks: questionBookmarks + lessonBookmarks + flashcardBookmarks + weakNoteBookmarks,
    questionBookmarks,
    lessonBookmarks,
    flashcardBookmarks,
    weakNoteBookmarks,
    bookmarksBySubject,
  };
}

/**
 * Audit coverage - identify surfaces that should have bookmarks but don't
 */
export function auditBookmarkCoverage(): {
  surfaces: Array<{
    name: string;
    hasBookmarks: boolean;
    priority: 'high' | 'medium' | 'low';
    description: string;
  }>;
  gaps: string[];
} {
  const surfaces = [
    {
      name: 'Practice questions',
      hasBookmarks: true,
      priority: 'high' as const,
      description: 'Individual questions in practice mode',
    },
    {
      name: 'Mock exam questions',
      hasBookmarks: false, // Needs implementation
      priority: 'high' as const,
      description: 'Questions during timed mock exams',
    },
    {
      name: 'Lessons',
      hasBookmarks: true,
      priority: 'high' as const,
      description: 'Full lessons from learn section',
    },
    {
      name: 'Lesson blocks',
      hasBookmarks: false, // Needs implementation
      priority: 'medium' as const,
      description: 'Individual content blocks within lessons',
    },
    {
      name: 'Flashcards',
      hasBookmarks: true,
      priority: 'high' as const,
      description: 'Individual flashcards',
    },
    {
      name: 'Weak topic notes',
      hasBookmarks: false, // Needs implementation - currently integrated but not separate bookmarks
      priority: 'medium' as const,
      description: 'User-created notes for weak topics',
    },
    {
      name: 'Search results',
      hasBookmarks: false, // Needs implementation
      priority: 'medium' as const,
      description: 'Items bookmarked directly from search',
    },
    {
      name: 'Review hub',
      hasBookmarks: true,
      priority: 'high' as const,
      description: 'Missed questions and bookmarked items',
    },
    {
      name: 'CMS pages',
      hasBookmarks: false, // Needs implementation
      priority: 'low' as const,
      description: 'Custom learner-facing content pages',
    },
  ];

  const gaps = surfaces
    .filter((s) => !s.hasBookmarks && s.priority === 'high')
    .map((s) => `${s.name} - ${s.description}`);

  return { surfaces, gaps };
}

/**
 * Get recommended bookmarks for a user based on activity
 */
export function getRecommendedBookmarks(
  missedQuestions: Question[],
  weakTopics: string[],
  questions: Question[]
): string[] {
  const recommended: Set<string> = new Set();

  // Bookmark missed questions
  for (const question of missedQuestions.slice(0, 5)) {
    recommended.add(question.id);
  }

  // Bookmark questions related to weak topics
  const weakTopicQuestions = questions
    .filter((q) => weakTopics.includes(q.topic ?? ''))
    .slice(0, 3);

  for (const question of weakTopicQuestions) {
    recommended.add(question.id);
  }

  return Array.from(recommended);
}

/**
 * Create a bookmark collection for a specific purpose
 */
export interface BookmarkCollection {
  id: string;
  name: string;
  description: string;
  itemIds: string[];
  createdAt: string;
  updatedAt: string;
  type: 'exam-prep' | 'weak-topic' | 'revision' | 'custom';
}

export function createBookmarkCollection(
  name: string,
  description: string,
  itemIds: string[],
  type: BookmarkCollection['type'] = 'custom'
): BookmarkCollection {
  return {
    id: `collection-${Date.now()}`,
    name,
    description,
    itemIds,
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
    type,
  };
}

/**
 * Suggest auto-generated bookmark collections based on user data
 */
export function suggestBookmarkCollections(
  missedQuestions: Question[],
  bookmarkedQuestions: Question[],
  weakTopics: Array<{ topic: string; subject: Subject }>
): BookmarkCollection[] {
  const suggestions: BookmarkCollection[] = [];

  // Exam prep collection
  if (bookmarkedQuestions.length > 5) {
    suggestions.push(
      createBookmarkCollection(
        'Exam Prep',
        'Your bookmarked questions for final review',
        bookmarkedQuestions.map((q) => q.id),
        'exam-prep'
      )
    );
  }

  // Weak topic collections
  for (const weakTopic of weakTopics.slice(0, 3)) {
    const topicQuestions = bookmarkedQuestions.filter((q) => q.topic === weakTopic.topic);
    if (topicQuestions.length > 0) {
      suggestions.push(
        createBookmarkCollection(
          `${weakTopic.topic} Recovery`,
          `Bookmarked questions for studying ${weakTopic.topic}`,
          topicQuestions.map((q) => q.id),
          'weak-topic'
        )
      );
    }
  }

  // Revision collection
  if (missedQuestions.length > 3) {
    suggestions.push(
      createBookmarkCollection(
        'Quick Revision',
        'Recently missed questions to review',
        missedQuestions.slice(0, 10).map((q) => q.id),
        'revision'
      )
    );
  }

  return suggestions;
}
