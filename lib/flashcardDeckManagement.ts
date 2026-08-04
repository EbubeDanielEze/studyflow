import type { Flashcard, Subject } from '@/types/database';

export interface FlashcardDeck {
  id: string;
  name: string;
  description: string;
  subject: Subject;
  cardIds: string[];
  createdAt: string;
  updatedAt: string;
  isFavorite: boolean;
}

export interface DeckDraft {
  name: string;
  description: string;
  subject: Subject;
  cardIds: string[];
}

export interface DeckStudySession {
  deckId: string;
  startedAt: string;
  completedAt: string | null;
  totalCards: number;
  cardsReviewed: number;
  cardsMarked: number;
  cardPerformance: Record<string, 'new' | 'learning' | 'review' | 'mastered'>;
}

export interface CardStudyRecord {
  cardId: string;
  deckId: string;
  lastReviewedAt: string | null;
  reviewCount: number;
  status: 'new' | 'learning' | 'review' | 'mastered';
  nextReviewAt: string | null;
  interval: number; // days
  easeFactor: number; // SM-2 algorithm
}

/**
 * Calculate next review date using SM-2 (Spaced Repetition) algorithm
 */
export function calculateNextReviewDate(
  currentRecord: CardStudyRecord,
  quality: number, // 0-5, where 0=failed, 5=perfect
  today: Date = new Date()
): { interval: number; nextReviewAt: string; easeFactor: number; status: CardStudyRecord['status'] } {
  let { interval, easeFactor } = currentRecord;

  // SM-2 algorithm
  easeFactor = Math.max(1.3, easeFactor + (0.1 - (5 - quality) * (0.08 + (5 - quality) * 0.02)));

  if (quality < 3) {
    // Failed - reset
    interval = 1;
  } else if (currentRecord.status === 'new') {
    interval = 1;
  } else if (currentRecord.status === 'learning') {
    interval = 3;
  } else {
    interval = Math.round(interval * easeFactor);
  }

  const nextReviewDate = new Date(today);
  nextReviewDate.setDate(nextReviewDate.getDate() + interval);

  const status: CardStudyRecord['status'] =
    quality < 3 ? 'learning' : interval >= 21 ? 'mastered' : interval >= 7 ? 'review' : 'learning';

  return {
    interval,
    nextReviewAt: nextReviewDate.toISOString(),
    easeFactor,
    status,
  };
}

/**
 * Get cards due for review from a deck
 */
export function getCardsDueForReview(
  cardRecords: CardStudyRecord[],
  now: Date = new Date()
): CardStudyRecord[] {
  return cardRecords.filter((record) => {
    if (record.status === 'new') return true;
    if (!record.nextReviewAt) return true;
    return new Date(record.nextReviewAt) <= now;
  });
}

/**
 * Categorize study records by status
 */
export function categorizeCardsByStatus(records: CardStudyRecord[]) {
  return {
    new: records.filter((r) => r.status === 'new'),
    learning: records.filter((r) => r.status === 'learning'),
    review: records.filter((r) => r.status === 'review'),
    mastered: records.filter((r) => r.status === 'mastered'),
  };
}

/**
 * Calculate deck statistics
 */
export function calculateDeckStats(
  cards: Flashcard[],
  cardRecords: CardStudyRecord[],
  now: Date = new Date()
) {
  const recordMap = new Map(cardRecords.map((r) => [r.cardId, r]));
  const withoutRecords = cards.filter((c) => !recordMap.has(c.id));

  const stats = {
    totalCards: cards.length,
    newCards: withoutRecords.length,
    masteredCards: cardRecords.filter((r) => r.status === 'mastered').length,
    dueCards: getCardsDueForReview(cardRecords, now).length,
    reviewedCards: cardRecords.filter((r) => r.reviewCount > 0).length,
    averageEaseFactor: cardRecords.length > 0 ? cardRecords.reduce((sum, r) => sum + r.easeFactor, 0) / cardRecords.length : 1.3,
  };

  return stats;
}

/**
 * Recommend study action based on deck state
 */
export function recommendStudyAction(stats: ReturnType<typeof calculateDeckStats>, deckName: string): string {
  if (stats.totalCards === 0) {
    return `Add flashcards to ${deckName} to start studying.`;
  }

  const masteryPercent = Math.round((stats.masteredCards / stats.totalCards) * 100);

  if (stats.dueCards > 0) {
    return `${stats.dueCards} cards are ready to review in ${deckName}.`;
  }

  if (stats.newCards > 0) {
    return `You have ${stats.newCards} new cards in ${deckName}. Start with the new cards first.`;
  }

  if (masteryPercent >= 80) {
    return `You've mastered ${masteryPercent}% of ${deckName}! Keep it fresh by reviewing periodically.`;
  }

  if (masteryPercent >= 50) {
    return `Great progress on ${deckName} (${masteryPercent}% mastered). Continue practicing to reach full mastery.`;
  }

  return `You're making progress on ${deckName}. Keep studying consistently!`;
}
