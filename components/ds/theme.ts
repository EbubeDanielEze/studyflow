import { useColorScheme } from 'react-native';
import { buildLessonTheme, type LessonTheme } from '@/components/lesson/design';
import type { AppPreferences, Subject } from '@/types/database';

/**
 * StudyFlow Design System — theme
 *
 * DSTheme extends the lesson surface theme (which every block renderer
 * already understands) with design-system tokens, so a single theme object
 * can drive both DS primitives and existing lesson components without
 * breaking changes.
 */

export interface DSTheme extends LessonTheme {
  /** High-contrast accent used for primary actions */
  onAccent: string;
  /** Semantic surfaces */
  danger: string;
  dangerSoft: string;
  successSoft: string;
  warningSoft: string;
  infoSoft: string;
}

export function getDSTheme(subject: Subject | null | undefined, isDark: boolean): DSTheme {
  const base = buildLessonTheme(subject ?? 'mathematics', isDark);
  return {
    ...base,
    onAccent: '#FFFFFF',
    danger: isDark ? '#F87171' : '#DC2626',
    dangerSoft: isDark ? '#F8717118' : '#DC262612',
    successSoft: isDark ? '#4ADE8018' : '#16A34A12',
    warningSoft: isDark ? '#F59E0B18' : '#D9770612',
    infoSoft: isDark ? '#38BDF818' : '#0284C712',
  };
}

export type ThemePreference = AppPreferences['theme_preference'] | null | undefined;

export function resolveIsDark(preference: ThemePreference, systemScheme: 'light' | 'dark' | null | undefined): boolean {
  if (preference === 'system') {
    return systemScheme === 'dark';
  }
  return (preference ?? 'dark') === 'dark';
}

/**
 * Hook: resolve the DS theme from the learner's theme preference, matching
 * the resolution rules the lesson page already used.
 */
export function useDSTheme(
  preference: ThemePreference,
  subject: Subject | null | undefined = null,
  isDarkOverride?: boolean,
): DSTheme {
  const systemScheme = useColorScheme();
  const isDark = typeof isDarkOverride === 'boolean' ? isDarkOverride : resolveIsDark(preference, systemScheme);
  return getDSTheme(subject, isDark);
}
