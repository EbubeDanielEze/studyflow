/**
 * StudyFlow Design System — design tokens
 *
 * Single source of truth for spacing, radii, type scale, elevation and
 * motion. Every reusable component in `components/ds/` consumes these
 * tokens so screens stay visually consistent while each keeps its own
 * subject accent.
 */

export const space = {
  xxs: 2,
  xs: 4,
  sm: 8,
  md: 12,
  lg: 16,
  xl: 20,
  xxl: 24,
  xxxl: 32,
} as const;

export const radius = {
  sm: 10,
  md: 14,
  lg: 18,
  xl: 22,
  xxl: 26,
  pill: 999,
} as const;

/** Type scale (size + line height pairs) aligned with the reading surface. */
export const type = {
  display: { fontSize: 26, lineHeight: 32, fontWeight: '800' as const },
  h1: { fontSize: 20, lineHeight: 26, fontWeight: '800' as const },
  h2: { fontSize: 17, lineHeight: 23, fontWeight: '800' as const },
  h3: { fontSize: 15, lineHeight: 21, fontWeight: '800' as const },
  body: { fontSize: 14, lineHeight: 21, fontWeight: '500' as const },
  bodyStrong: { fontSize: 14, lineHeight: 21, fontWeight: '700' as const },
  caption: { fontSize: 12.5, lineHeight: 18, fontWeight: '600' as const },
  tiny: { fontSize: 10.5, lineHeight: 15, fontWeight: '700' as const },
} as const;

/** Eyebrow / overline labels. */
export const eyebrow = {
  fontSize: 10.5,
  fontWeight: '800' as const,
  textTransform: 'uppercase' as const,
  letterSpacing: 0.6,
} as const;

export const elevation = {
  card: {
    shadowOpacity: 0.1,
    shadowRadius: 22,
    shadowOffset: { width: 0, height: 10 },
    elevation: 2,
  },
  raised: {
    shadowOpacity: 0.18,
    shadowRadius: 16,
    shadowOffset: { width: 0, height: 8 },
    elevation: 5,
  },
  floating: {
    shadowOpacity: 0.32,
    shadowRadius: 18,
    shadowOffset: { width: 0, height: 10 },
    elevation: 9,
  },
} as const;

export const motion = {
  fast: 140,
  base: 220,
  slow: 340,
  stagger: 55,
} as const;

/** Minimum comfortable touch target (WCAG 2.5.5 / platform HIG). */
export const MIN_TOUCH_TARGET = 40;

/** Reading column widths so long-form text stays legible on wide screens. */
export const layout = {
  readingMaxWidth: 780,
  contentMaxWidth: 860,
  pageMaxWidth: 1440,
  sidebarTablet: 336,
  sidebarDesktop: 392,
} as const;
