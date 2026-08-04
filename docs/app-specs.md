# StudyFlow App Specs

Updated: 2026-04-27

## Product Summary

StudyFlow is an offline-first exam preparation app for WAEC and JAMB learners. It combines question practice, mock exams, lessons, flashcards, weak-topic recovery, planning, and learner-facing CMS pages in one product.

The product direction is:

- smart study companion, not just a question bank
- mobile-first learner experience with desktop support
- real user-state-driven home surfaces instead of static demo content
- future zero-code admin control center for app-wide content and behavior

## Current Platform Behavior

- mobile and smaller layouts use bottom navigation
- larger desktop layouts use a sidebar workspace shell
- dark and light themes are both supported
- home, planner, inbox, learning map, challenges, review, weak notes, flashcards, progress, and study balance are all real learner-facing surfaces

## Feature Status

### Implemented

- past questions bank
- subject practice flow
- timed mock exams
- lesson browsing and lesson detail
- flashcards browsing
- weak-topic detection
- adaptive practice guidance
- review hub
- progress analytics
- achievements
- challenges
- learning map
- study planner
- exam countdown
- daily reminders
- inbox driven by real state
- study vs practice tracking
- feedback capture
- custom learner-facing CMS pages
- profile image persistence
- bookmarks for questions, lessons, and flashcards
- linked weak-topic notes
- calculator
- search across multiple content types

### Partial

- flashcard/deck management
  - flashcards exist and can be reviewed, but rich learner-created deck tooling is not complete
- badges depth
  - achievement system exists, but the badge ecosystem is still small
- bookmarks everywhere
  - strong coverage exists, but not every possible surface is confirmed
- custom study plan depth
  - planner customization exists, but not a fully advanced planning engine
- notification center depth
  - inbox exists, but it is not yet a full historical notification center with deeper action trails
- premium / upgrade system
  - upgrade is now a real screen and flow, but billing and premium entitlements are not live yet

### Not Implemented Yet

- full cloud backup / auth production rollout
  - the UI now tells the truth when cloud backup is unavailable
- fully operational owner-delivery feedback pipeline for every build
  - local saving works, but remote delivery depends on configuration/reachability
- billing-backed premium subscription system
- full zero-code admin control over every app behavior

## Intelligence Layer

The app already uses real data for:

- weak topics
- strongest topics
- readiness messaging
- continue learning
- challenges
- learning map progress
- study vs practice balance
- inbox messages
- calendar week dates
- planner completion progress

The app should continue following one rule:

- new users should never see invented history, fake weak topics, fake scores, or fake guidance

## Home Page Rules

The home page should be dynamic and production-safe.

Implemented rules:

- continue learning only reacts to real session history
- weak-topic actions depend on actual answered questions
- readiness score depends on real signals
- study calendar uses live week dates
- daily plan uses real planner, reminder, focus-topic, exam-date, and recent-session signals
- new users can see empty or setup states instead of fake progress

## Trust and Honesty Rules

Recent product fixes have moved the app toward a stronger trust model:

- dead upgrade buttons now open a real screen
- cloud backup UI tells the truth when unavailable
- feedback UI tells the truth when delivery is local-only
- study balance has real back navigation
- CMS action buttons now fail safely when routes are malformed

## Future Direction Before Admin

High-value learner-side work still worth doing:

1. deepen inbox into a stronger notification center
2. keep auditing dead or misleading buttons and flows
3. finish making every major surface feel equally intentional across phone widths
4. keep replacing template-like states with real learner-state-driven logic

## Admin Direction

Admin is intentionally deferred for now, but the intended end state is:

- create new pages with zero code
- edit existing pages with zero code
- control app copy, structure, visibility, content, and release state from admin
- eventually control most learner-facing behavior from one place
