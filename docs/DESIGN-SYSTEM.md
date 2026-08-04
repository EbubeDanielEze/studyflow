# StudyFlow Design System

The design system lives in `components/ds/` and is the foundation for the
incremental redesign of StudyFlow. New surfaces should be built from it;
existing surfaces migrate to it over time, without breaking changes.

## Layers

| Layer | Files | Purpose |
|---|---|---|
| Tokens | `tokens.ts` | spacing, radii, type scale, elevation, motion durations, touch targets, layout widths |
| Theme | `theme.ts` | `DSTheme` (dark/light, subject-accent aware) + `useDSTheme` hook that resolves the learner's theme preference |
| Motion | `motion.tsx` | `FadeInView` entrances (stock Animated API — no reanimated dependency, works on web + native) |
| Primitives | `primitives.tsx` | `DSButton`, `DSIconButton`, `DSCard`, `DSChip`, `DSBadge`, `DSSegmentedControl`, `DSProgressBar`, `DSStatTile`, `DSSectionHeader`, `DSEmptyState`, `DSSheet` |

`components/ds/index.ts` is the barrel — import everything from `@/components/ds`.

```tsx
import { DSButton, DSCard, getDSTheme } from '@/components/ds';

const theme = getDSTheme(subject, isDark);

<DSCard theme={theme} elevated>
  <DSButton theme={theme} label="Practice" icon={PlayCircle} onPress={...} fullWidth />
</DSCard>
```

## Contract

1. **Theme prop**: every component takes `theme: DSTheme`. `DSTheme` extends
   the lesson surface theme, so one object drives DS primitives *and* the
   lesson block renderers.
2. **Accessibility**: interactive elements expose `accessibilityRole` and
   `accessibilityLabel` (required for icon-only buttons), minimum 40px touch
   targets, pressed states, and progress/selection state where relevant.
3. **Responsiveness**: breakpoints come from `lib/responsiveDesign.ts`
   (`BREAKPOINTS`), layout widths from `ds/tokens.ts` (`layout`).
4. **No hardcoded look**: don't fork local color/spacing scales in new
   screens — extend the tokens instead.

## Learning-layer modules (used by the flagship lesson page)

| Module | Purpose |
|---|---|
| `lib/aiTutor.ts` | On-device tutor engine (intent parsing -> answers built from structured lesson blocks) |
| `components/lesson/AiTutorPanel.tsx` | Tutor chat UI: quick prompts, self-check quizzes, honesty footer |
| `lib/physicsSims.ts` + `components/lesson/simulations.tsx` | 8 interactive physics labs with sliders, play/pause, live readouts |
| `lib/omniCalc.ts` | Safe expression evaluator (no eval) + WAEC/JAMB formula solver registry |
| `components/lesson/OmniCalcSheet.tsx` | Formula solver (auto-matched to lesson topic) + quick calculator |
| `lib/lessonProgress.ts` (+ `.web.ts` / `.native.ts`) | Per-lesson read % + completion, offline-first (localStorage / expo-sqlite) |
| `components/lesson/AdaptivePracticeCard.tsx` | Weak-topic-aware next-practice recommendation from real session data |

## Flagship surface

`app/learn/[lessonId].tsx` is the reference implementation (AI Tutor,
interactive labs, OmniCalc, adaptive practice, progress tracking,
staggered entrance animation, mobile+desktop layouts). Treat it as the
standard when rebuilding other screens.

### Canonical patterns it establishes

Every future screen should copy these patterns as-is:

1. **Loading**: render `DSSkeleton` placeholders that mirror the final
   layout; show an empty/error state only after loading settles
   (`loading` state + cancelled-flag effect cleanup).
2. **Honest empty state**: `DSEmptyState` with an action, never a bare
   "not found" line.
3. **Scroll-linked progress**: drive high-frequency visual updates
   (progress bars) through a shared `Animated.Value` with `setValue`,
   not React state; re-render only on meaningful boundary flips
   (e.g. near-top boolean, active-section id).
4. **Entrances**: wrap major blocks in `FadeInView` with
   `delay = index * motion.stagger` (capped ~440ms).
5. **Tools**: secondary actions (OmniCalc, Tutor) live in a tools row on
   mobile and in the sidebar on tablet/desktop; sheets use `DSSheet`.
6. **Learner-state reads**: adaptive surfaces read real repository data
   and render honest empty states for new learners — never fabricated
   history (see `AdaptivePracticeCard`).
7. **Persistence**: per-feature storage via platform-split modules
   (`lib/lessonProgress.ts` + `.web.ts` / `.native.ts`), mirroring the
   repository convention.

## Migration roadmap

Do this incrementally — one surface per change, always behind the
existing component APIs:

1. **Shared atoms first** (no API changes): `ProgressBar`, `StatCard` — done
   (now consume tokens internally).
2. **Question flow atoms**: `QuestionCard`, `ExplanationPanel`, `Timer` — done
   (option state colors consolidated into `ds/questionStates`,
   structure on tokens, radio/timer accessibility; public props and
   visuals unchanged). Remaining: the practice/exam screens that host
   them, one screen per pass.
3. Browsing surfaces: `SubjectCard`, practice chips/cards, learn tab lists.
4. Shell surfaces: home, progress, more — replace bespoke cards with
   `DSCard`/`DSStatTile`, bespoke bars with `DSProgressBar`.
5. Sheets/modals: standardize on `DSSheet` (see `OnlinePromptModal`).

Rules while migrating:

- Never change a shared component's public props in the same pass that
  converts its internals.
- Keep the legacy look unless the surface is being intentionally restyled.
- Prefer adding DS components over editing five screens at once.
