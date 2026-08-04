# Learner Audit Checklist

Updated: 2026-04-27

## Purpose

This checklist tracks the learner-side work required before the app can be considered complete and trustworthy for public release.

Status labels:

- `Done`
- `In progress`
- `Pending`

## Core Trust Rules

- no fake history for new users
- no dead buttons
- no misleading CTAs
- no static recommendation blocks pretending to be smart
- no mobile/desktop content mismatch
- no overflow or clipped UI on real device widths

## Screen Audit

### Home

- `In progress` dynamic hero, continue flow, calendar, planner state, challenges, and inbox signals
- `Done` time-of-day greeting
- `Done` no fake weak-topic continue state for new users
- `Done` study calendar dates are live
- `In progress` study calendar plan is now more state-driven, but still should evolve into a true daily task system
- `Pending` deeper notification-center integration from home
- `Pending` final mobile fidelity against reference

### Practice

- `In progress` stronger guided practice shell is live
- `Done` recent phone overflow fix for header/card content
- `Pending` verify all custom-builder combinations behave well on very narrow phones
- `Pending` deepen adaptive guidance beyond “ready pool” logic

### Learn

- `Pending` stronger production polish on mobile
- `Pending` verify lesson filtering, featured lessons, and empty states across small widths
- `Pending` evaluate whether study paths need deeper intelligence, not just presentation

### Mock Exam

- `In progress` subject selection, JAMB structure, and readiness counts are functional
- `Pending` clean up mojibake text in descriptions
- `Pending` verify all start-state constraints and messaging feel fully production-safe
- `Pending` audit session exit / interruption behavior

### Exam Session

- `Pending` audit back behavior, timer integrity, question navigation, and submit safeguards
- `Pending` verify real-device usability for timed flow

### Results

- `In progress` review actions and retry routing are functional
- `Pending` verify question bookmark/save behavior and retry behavior across all session types
- `Pending` audit result-state empty/failure handling

### Review

- `Pending` audit bookmark actions and weak-question recovery flow end to end
- `Pending` verify empty states and removal behavior

### Weak Notes

- `Pending` audit create/edit/recovery-note loop from weak topics and review
- `Pending` verify deep links from adaptive surfaces

### Flashcards

- `Pending` richer deck/deck-management roadmap
- `Pending` verify bookmark and progression behavior feels complete

### Progress

- `In progress` analytics surface is strong and now includes study-vs-practice entry
- `Pending` remove remaining rough text/data polish issues
- `Pending` deepen analytics beyond current overview level

### Study Balance

- `Done` real screen exists
- `Done` back navigation fixed
- `Done` repository-backed real signal model exists
- `Pending` expand analytics depth and actionability

### Challenges

- `Done` first live version exists
- `Pending` deepen variety and cadence logic

### Learning Map

- `Done` first live version exists
- `Pending` richer progression depth and clearer stage transitions

### Planner

- `In progress` reminders and exam date work
- `Pending` evolve inferred plan items into true explicit task tracking
- `Pending` verify planner-state consistency with home calendar

### Inbox

- `In progress` real state-driven inbox exists
- `Pending` expand into richer notification center/history
- `Pending` add stronger action depth and categorization

### More

- `In progress` desktop-sidebar parity improved on mobile
- `Done` upgrade card and workspace controls exposed on mobile
- `In progress` narrow-phone overflow hardening
- `Pending` confirm every desktop workspace utility has an equivalent learner route on mobile

### Search

- `Pending` verify search quality, empty states, and routing consistency

### Feedback

- `In progress` flow now tells the truth about local-only vs owner delivery
- `Pending` complete real owner-delivery path for production builds

### Account / Cloud Backup

- `In progress` flow now tells the truth when cloud backup is unavailable
- `Pending` finish real production cloud auth/sync path

### Settings

- `In progress` profile image persistence improved
- `Pending` audit every toggle for real downstream effect

### Custom CMS Pages

- `In progress` learner rendering works and CTA safety improved
- `Pending` verify all admin-entered learner routes and block types against real user flows

### Upgrade / Premium

- `In progress` upgrade is now a real route, not a dead button
- `Pending` billing/entitlement system
- `Pending` define premium boundaries clearly

## Cross-Cutting Audit Items

### Dynamic Truth

- `In progress` remove remaining template-like static content
- `Pending` audit every percentage, score, streak, and recommendation for new-user honesty

### Responsive Behavior

- `In progress` width/height-aware shell is much stronger
- `Pending` formal breakpoint QA across phone/tablet/laptop/desktop tiers

### Visual Fidelity

- `Pending` final mobile polish on Home
- `Pending` stronger parity on Learn and Mock Exam
- `Pending` shared shell refinement across desktop and phone

### Sync / Delivery / Backend Truth

- `In progress` misleading flows are being converted into truthful UI
- `Pending` finish remote delivery and sync-backed production behavior

## Immediate Execution Order

1. continue learner-side trust audit on results, exam session, search, review, and planner
2. deepen home/planner/calendar from inferred tasks toward explicit daily task tracking
3. expand inbox into a stronger notification center
4. continue responsive QA on the highest-traffic screens
