# StudyFlow Delivery Roadmap

Updated: 2026-04-27

## Goal

Finish the learner product completely and honestly before admin and before any production release.

This roadmap is meant to stop patch-by-patch drifting and give the project a strict order of execution.

## Phase 1: Learner Functional Audit

Purpose:

- find every dead button
- find every misleading CTA
- find every partial or fake state
- find every screen mismatch across mobile, tablet, laptop, and desktop

Targets:

- Home
- Practice
- Learn
- Mock Exam
- Progress
- More
- Planner
- Inbox
- Review
- Weak Notes
- Flashcards
- Search
- Feedback
- Settings
- Account
- CMS learner pages
- Results
- Study Balance
- Learning Map
- Challenges

Output:

- screen-by-screen checklist of fixes
- severity order for trust-breaking issues

## Phase 2: Product Truth Pass

Purpose:

- remove all remaining static/demo-like behavior
- ensure new users and active users see different, honest states

Rules:

- no fake weak topics
- no fake continue flow
- no fake percentages
- no fake planner completion
- no fake challenge progress
- no fake inbox messages
- no fake premium behavior

Key areas:

- Home hero
- Study calendar
- Today's plan
- Continue learning
- Focus guidance
- Momentum
- Achievements
- Planner and reminders
- Inbox
- Progress summaries

## Phase 3: Learner Feature Completion

Purpose:

- finish the important learner systems before admin

Priority items:

1. richer notification center / inbox depth
2. flashcard and deck flow improvements
3. bookmark coverage audit
4. deeper study vs practice analytics
5. stronger review loop from mistakes to recovery
6. stronger planner-to-action loop

## Phase 4: Responsive and Device QA

Purpose:

- prevent “looks fine here, breaks there” behavior

Required tiers:

- very small phone
- small phone
- medium phone
- large phone
- tablet
- short laptop
- medium laptop
- wide desktop
- short-height desktop

Checks:

- navigation visibility
- bottom safe area
- sidebar overflow
- card overflow
- long text behavior
- section order
- CTA reachability

## Phase 5: Design and Styling Upgrade

Purpose:

- upgrade any surfaces that still feel generic, weak, or inconsistent

Priority screens:

1. Home mobile fidelity
2. Practice
3. Learn
4. Mock Exam
5. More
6. shared navigation shell

Design rule:

- keep the same product energy, but use the app’s own identity

## Phase 6: Trust and Utility Pass

Purpose:

- make every visible action functional or visibly unavailable for a truthful reason

Key flows:

- feedback
- account
- cloud backup
- reminders
- sync
- premium / upgrade
- CMS CTA routing
- onboarding prompts

## Phase 7: Admin Buildout

Purpose:

- create the zero-code control center after learner stability

Target admin capability:

- edit existing pages
- create new pages
- control feature visibility
- control learner-facing copy
- control release information
- control content banks
- manage CMS placements and navigation

## Phase 8: Production Hardening

Purpose:

- make the app safe and reliable under real usage

Checklist:

- loading states
- empty states
- error states
- route fallbacks
- malformed CMS action handling
- safe destructive flows
- stable persistence
- app reopen behavior

## Phase 9: Release Readiness

Purpose:

- only compile for public users after real verification

Required before release:

- critical learner flows verified manually
- responsive QA completed
- trust audit completed
- partial features either finished or clearly hidden
- admin not required for learners to have a complete experience

## Immediate Next Steps

1. continue learner audit checklist
2. finish the remaining product-truth pass
3. deepen inbox / notification center
4. continue learner flow trust fixes
