# StudyFlow Improvements Guide

This guide documents the new systems and utilities added to complete and upgrade StudyFlow.

## New Library Modules

### 1. flashcardDeckManagement.ts

**Purpose**: Enhanced flashcard system with spaced repetition and deck management

**Key Features**:
- `FlashcardDeck` interface for organizing cards into named collections
- Spaced Repetition Algorithm (SM-2) for optimal review scheduling
- Card status tracking: new, learning, review, mastered
- Deck statistics and study recommendations
- Card performance tracking with ease factor calculation

**Functions**:
- `calculateNextReviewDate()` - SM-2 algorithm for spacing reviews
- `getCardsDueForReview()` - Get cards ready to study
- `calculateDeckStats()` - Deck overview metrics
- `recommendStudyAction()` - Smart study suggestions

**Integration Points**:
```
app/flashcards.tsx → Use getCardsDueForReview() to show due cards first
app/flashcards.tsx → Display calculateDeckStats() for progress visualization
```

**Usage Example**:
```typescript
import { calculateNextReviewDate, getCardsDueForReview } from '@/lib/flashcardDeckManagement';

// After user reviews a card with quality 4/5
const updated = calculateNextReviewDate(cardRecord, 4);
// Returns: { interval: 3, nextReviewAt: '2026-05-28...', easeFactor: 2.5, status: 'learning' }

// Get cards due for study session
const dueCards = getCardsDueForReview(allCardRecords, new Date());
```

---

### 2. badgesAndAchievements.ts

**Purpose**: Comprehensive badge and achievement system with rarity tiers and prerequisites

**Key Features**:
- 17 pre-defined badges across 5 categories: milestone, streak, mastery, challenge, special
- Rarity system: common → rare → epic → legendary
- Badge prerequisites to unlock sequential achievements
- Point system for each badge
- Visual utilities for badge display

**Badge Categories**:
- **Milestone**: First step, Getting started, Dedicated learner, Study master
- **Streak**: 3-day, 7-day, 30-day, 100-day streaks
- **Mastery**: Perfect score, Subject experts, Polymath
- **Challenge**: Speed learner, Early bird, Night owl
- **Special**: Debt free (clear weak topics), Comeback kid

**Functions**:
- `getBadgeIcon()` / `getBadgeColor()` / `getBadgeBackgroundColor()` - Visual rendering
- `getRecommendedBadges()` - Next badges to work toward
- `calculateTotalBadgePoints()` - Score calculation
- `getBadgesByCategory()` - Filter and organize

**Integration Points**:
```
app/(tabs)/progress.tsx → Show BADGE_CATALOG and recommended badges
app/(tabs)/index.tsx → Display earned badges and next milestone
```

**Usage Example**:
```typescript
import { getRecommendedBadges, getBadgeColor, BADGE_CATALOG } from '@/lib/badgesAndAchievements';

// Show next 3 badges to earn
const nextBadges = getRecommendedBadges(earnedBadges, 3);

// Get visual properties
const badge = BADGE_CATALOG['seven-day-streak'];
const color = getBadgeColor(badge.rarity); // Returns color hex
```

---

### 3. notificationSystem.ts

**Purpose**: Rich notification center with intelligent categorization and history tracking

**Key Features**:
- 9 notification types: milestone, streak, weak_topic, achievement, challenge, planner, reminder, system, content
- Priority levels: low, normal, high
- Read/action tracking and history
- Tagging system for grouping and filtering
- Smart notification generation functions

**Notification Types**:
- **Weak topic alerts**: Triggered when topic accuracy drops
- **Streak milestones**: 3, 7, 30, 100 day streaks
- **Achievement unlocks**: Badge earned notifications
- **Challenge updates**: Progress on active challenges
- **Planner reminders**: Exam dates, daily goals, weekly completions
- **System alerts**: Cloud sync status, feature announcements

**Functions**:
- `generateWeakTopicNotification()` - Create weak topic alerts
- `generateStreakNotification()` - Streak milestone alerts
- `generateAchievementNotification()` - Badge unlock alerts
- `calculateNotificationSummary()` - Inbox overview stats
- `groupNotificationsByDate()` - Organize for display
- `getHighPriorityNotifications()` - Urgent alerts first

**Integration Points**:
```
app/inbox.tsx → Display notifications using groupNotificationsByDate()
app/(tabs)/index.tsx → Show high-priority notifications summary
lib/repository.ts → Track readAt and actionTakenAt for analytics
```

**Usage Example**:
```typescript
import { generateWeakTopicNotification, calculateNotificationSummary } from '@/lib/notificationSystem';

// Create notification when weak topic detected
const notification = generateWeakTopicNotification('Quadratic Equations', 'mathematics', 3, 0.52);

// Get summary for inbox badge
const summary = calculateNotificationSummary(allNotifications);
console.log(`${summary.unreadCount} unread, ${summary.highPriorityCount} urgent`);
```

---

### 4. dataHonesty.ts

**Purpose**: Validate and ensure no fake/invented data is shown to users

**Key Features**:
- Validation functions for weak topics, readiness, achievements, streaks
- Honest data factory functions for new users
- Metric sanitization to prevent misleading displays
- Comprehensive audit functions for app screens

**Validation Functions**:
- `validateWeakTopics()` - Ensure weak topics based on real attempts
- `calculateHonestReadinessScore()` - Real readiness from actual data
- `validateStreakFromSessions()` - Authentic streak calculation
- `createHonestAdaptiveOverview()` - Safe data for new users
- `validateHomePageHonesty()` - Full home page audit

**Integration Points**:
```
app/(tabs)/index.tsx → Use createHonestAdaptiveOverview() before rendering
lib/repository.native.ts → Use validateWeakTopics() in getAdaptiveOverview()
app/(tabs)/progress.tsx → Use sanitizeMetricsForDisplay() for all metrics
```

**Usage Example**:
```typescript
import { createHonestAdaptiveOverview, validateHomePageHonesty } from '@/lib/dataHonesty';

// For new users (0 sessions)
const safeData = createHonestAdaptiveOverview(original Adaptive, recentSessions);
// Returns: { weakTopics: [], strongestTopics: [], achievements: [earned only], improvementPercentage: 0, ... }

// Audit home page before rendering
const audit = validateHomePageHonesty({
  sessions: recentSessions,
  weakTopics: adaptive.weakTopics,
  strongestTopic: adaptive.strongestTopics[0],
  achievements: adaptive.achievements,
  studyInsights,
});

if (!audit.isHonest) {
  console.error('Data honesty issues:', audit.issues);
}
```

---

### 5. bookmarkManagement.ts

**Purpose**: Comprehensive bookmark system across all content types with collections and recommendations

**Key Features**:
- Support for 4 content types: questions, lessons, flashcards, weak notes
- Bookmark statistics by subject and type
- Smart collection system (exam-prep, weak-topic, revision, custom)
- Coverage audit to identify gaps
- Recommendation engine based on missed questions and weak topics

**Functions**:
- `toggleBookmark()` - Add/remove bookmarks
- `calculateBookmarkStats()` - Bookmark overview
- `auditBookmarkCoverage()` - Identify missing bookmark surfaces
- `getRecommendedBookmarks()` - Smart bookmark suggestions
- `suggestBookmarkCollections()` - Auto-generated bookmark collections

**Coverage Audit Results**:
```
HIGH PRIORITY (Missing):
- Mock exam questions (should bookmark during exams)
- Weak topic notes (should be accessible from review)

MEDIUM PRIORITY (Missing):
- Lesson blocks (individual content within lessons)
- Search results (bookmark from search page)
```

**Integration Points**:
```
app/(tabs)/practice.tsx → Add bookmark toggle to questions
app/exam/[sessionId].tsx → Allow bookmarking during mock exams
app/search.tsx → Add bookmarks to search results
app/review.tsx → Show bookmark collections
```

**Usage Example**:
```typescript
import { toggleBookmark, suggestBookmarkCollections } from '@/lib/bookmarkManagement';

// Toggle bookmark
const updated = toggleBookmark(questionId, currentBookmarks);

// Get suggested collections for UI
const collections = suggestBookmarkCollections(
  missedQuestions,
  bookmarkedQuestions,
  weakTopics
);
```

---

## Implementation Priority

### Phase 1 (High Impact, Lower Effort)
1. Integrate `badgesAndAchievements.ts` into progress screen
2. Integrate `dataHonesty.ts` into home and progress screens
3. Add `notificationSystem.ts` base to inbox

### Phase 2 (Medium Impact, Medium Effort)
1. Implement `flashcardDeckManagement.ts` for deck-based studying
2. Add bookmark collections to review screen
3. Expand notification types in inbox

### Phase 3 (Polish, Higher Effort)
1. Add mock exam bookmarking
2. Create bookmark collections UI
3. Implement SM-2 spaced repetition visualization

---

## Data Model Updates Needed

To fully support these systems, consider adding to SQLite schema:

```typescript
// For deck management
CREATE TABLE flashcard_decks (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  subject TEXT NOT NULL,
  created_at TEXT NOT NULL,
  ...
);

CREATE TABLE card_study_records (
  cardId TEXT PRIMARY KEY,
  deckId TEXT NOT NULL,
  status TEXT, // new|learning|review|mastered
  easeFactor REAL,
  nextReviewAt TEXT,
  ...
);

// For notifications
CREATE TABLE notifications (
  id TEXT PRIMARY KEY,
  type TEXT NOT NULL,
  title TEXT,
  body TEXT,
  createdAt TEXT NOT NULL,
  readAt TEXT,
  actionTakenAt TEXT,
  ...
);

// For bookmark collections
CREATE TABLE bookmark_collections (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  type TEXT, // exam-prep|weak-topic|revision|custom
  itemIds TEXT, // JSON array
  ...
);
```

---

## Testing Checklist

- [ ] New users see empty/honest states (no fake weak topics)
- [ ] Badges show prerequisites correctly
- [ ] Notifications group by date and priority
- [ ] Bookmarks persist across app sessions
- [ ] Data honesty validation catches invented metrics
- [ ] Flashcard SM-2 calculations produce realistic review dates
- [ ] All new libraries export correctly
- [ ] TypeScript compilation passes

---

## Future Enhancements

1. **Notification delivery**: Push notifications for reminders and achievements
2. **Spaced repetition UI**: Visual timeline of review dates
3. **Badge social sharing**: Share achievements with peers
4. **Bookmark sync**: Cloud sync for bookmarks and collections
5. **Notification preferences**: User control over notification types
6. **Analytics dashboard**: Track achievement and badge progress over time

