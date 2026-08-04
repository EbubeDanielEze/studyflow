import { getLessonContentMode, getLessonPalette } from '@/lib/lessonEngine';
import { SUBJECTS } from '@/types/database';
import type { Lesson, Subject } from '@/types/database';

export interface LessonTheme {
  isDark: boolean;
  accent: string;
  accentStrong: string;
  accentSoft: string;
  accentMuted: string;
  screen: string;
  shell: string;
  shellRaised: string;
  card: string;
  cardAlt: string;
  text: string;
  muted: string;
  border: string;
  divider: string;
  shadow: string;
  success: string;
  warning: string;
  info: string;
  heroGlow: string;
  subjectLabel: string;
}

function withAlpha(hex: string, alpha: string) {
  return `${hex}${alpha}`;
}

export function getSubjectAccent(subject: Subject) {
  return SUBJECTS.find((item) => item.key === subject)?.color ?? '#A855F7';
}

export function buildLessonTheme(subject: Subject, isDark: boolean): LessonTheme {
  const mode = getLessonContentMode(subject);
  const palette = getLessonPalette(mode);
  const accent = getSubjectAccent(subject);
  const subjectLabel = SUBJECTS.find((item) => item.key === subject)?.label ?? subject;

  if (isDark) {
    return {
      isDark,
      accent,
      accentStrong: palette.accentSoft,
      accentSoft: withAlpha(accent, '18'),
      accentMuted: withAlpha(accent, '30'),
      screen: '#050B16',
      shell: '#08111F',
      shellRaised: '#0C1627',
      card: '#0E182A',
      cardAlt: '#122037',
      text: '#F6F7FB',
      muted: '#99A8BF',
      border: '#1C2B43',
      divider: 'rgba(148, 163, 184, 0.18)',
      shadow: 'rgba(2, 6, 23, 0.42)',
      success: '#4ADE80',
      warning: '#F59E0B',
      info: '#38BDF8',
      heroGlow: withAlpha(accent, '22'),
      subjectLabel,
    };
  }

  return {
    isDark,
    accent,
    accentStrong: palette.accentSoft,
    accentSoft: withAlpha(accent, '12'),
    accentMuted: withAlpha(accent, '22'),
    screen: '#F3F6FB',
    shell: '#FFFFFF',
    shellRaised: '#FBFDFF',
    card: '#FFFFFF',
    cardAlt: '#F7FAFE',
    text: '#0F172A',
    muted: '#5B6B83',
    border: '#D9E3F0',
    divider: 'rgba(71, 85, 105, 0.16)',
    shadow: 'rgba(15, 23, 42, 0.08)',
    success: '#16A34A',
    warning: '#D97706',
    info: '#0284C7',
    heroGlow: withAlpha(accent, '16'),
    subjectLabel,
  };
}

export function getLessonTheme(lesson: Lesson | null, isDark: boolean): LessonTheme {
  return buildLessonTheme(lesson?.subject ?? 'mathematics', isDark);
}
