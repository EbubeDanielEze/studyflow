# StudyFlow Implementation Matrix

Updated: 2026-04-25

## Status Key

- `Implemented`: live in the product with real code paths
- `Partial`: present, but limited, incomplete, or not fully production-grade
- `Missing`: not built yet in a meaningful way

## Matrix

| Area | Capability | Status | Evidence | Notes / Gap |
| --- | --- | --- | --- | --- |
| Content power | Past questions bank | Implemented | `app/(tabs)/practice.tsx`, `app/practice/[subject].tsx`, repository question bank | Core question flow is live |
| Content power | Lesson management | Implemented | `app/(tabs)/learn.tsx`, `app/learn/[lessonId].tsx`, lesson repository APIs | Admin/user lesson flow exists |
| Content power | Flashcard/deck management | Partial | `app/flashcards.tsx`, flashcard repository APIs | Strong content support, but not a rich user-created deck system |
| Content power | Difficulty-aware content | Implemented | `types/database.ts`, `app/practice/[subject].tsx` | Difficulty model is live for practice and flashcards |
| Intelligence | Weak-topic detection | Implemented | `getAdaptiveOverview`, `TopicInsight`, `weak-notes` flow | Topic-level weakness is derived from answers |
| Intelligence | Adaptive practice | Implemented | `app/practice/[subject].tsx` | Weak-topic prioritization is live |
| Intelligence | Performance insights | Implemented | `app/(tabs)/progress.tsx`, home stats, results | Clear analytics surface exists |
| Intelligence | Revision mode | Implemented | `app/review.tsx`, results-to-review flow | Review hub is live |
| Daily habit layer | Study planner | Implemented | `app/planner.tsx` | Planner settings and guidance exist |
| Daily habit layer | Reminders | Implemented | `lib/notifications.ts`, `app/planner.tsx`, `app/settings.tsx`, `app/_layout.tsx` | Daily device reminder scheduling is now wired |
| Daily habit layer | Exam countdown | Implemented | `app/planner.tsx`, home/planner date logic | Countdown exists |
| Daily habit layer | Study sessions / Pomodoro | Implemented | planner session/break fields | Session rhythm is present |
| Retention and polish | Badges | Partial | achievement-style badges in adaptive overview | Current badge system is small |
| Retention and polish | Achievements | Implemented | home + progress + repository achievement builder | Live and data-backed |
| Retention and polish | Challenges | Implemented | `app/challenges.tsx`, `getChallengeOverview`, home challenge card | First data-backed version added |
| Retention and polish | Smart search | Implemented | `app/search.tsx` | Searches pages, lessons, flashcards, questions |
| Retention and polish | Bookmarks everywhere | Partial | question, lesson, flashcard bookmarks + review hub | Good coverage, not yet literally every surface |
| Advanced personalization | Custom study plan | Partial | `app/planner.tsx`, app preferences | Planner-level customization exists, but not a deeper planning engine |
| Advanced personalization | Learning map | Implemented | `app/learning-map.tsx`, `getLearningMapOverview` | First guided progression map is now live |
| Advanced personalization | Study vs practice tracking | Implemented | `app/study-balance.tsx`, `getStudyPracticeOverview`, `app/(tabs)/progress.tsx`, `app/(tabs)/more.tsx` | First production version now compares real study signals and answered practice |
| Advanced personalization | Linked notes to weak questions | Implemented | `app/weak-notes.tsx`, weak topic notes persistence | Live and connected to adaptive flow |

## Current Priority Order

1. `Challenges`
   Built first because it adds immediate engagement and visible product value without waiting on native notification plumbing.

2. `Fully wired reminders`
   Important, but more dependent on notification infrastructure and platform handling.

3. `True notification center / inbox expansion`
   Inbox is now live, but the next growth step is richer notification history and action depth.

## Notes

- Admin work is intentionally deferred for now.
- The long-term goal is still a zero-code admin control center for pages, content, and app behavior.
- This matrix should be updated as each missing or partial item is expanded.
