import type { Subject } from '@/types/database';

export type LessonContentMode = 'numerical' | 'science' | 'theory' | 'language';

export type LessonBlockType =
  | 'definition'
  | 'explanation'
  | 'diagram'
  | 'notation'
  | 'graph'
  | 'chart'
  | 'simulation'
  | 'process'
  | 'worked-example'
  | 'case-study'
  | 'try-it-yourself'
  | 'key-points';

export interface LessonPalette {
  accent: string;
  accentSoft: string;
  section2: string;
  section3: string;
  section4: string;
  section5: string;
  heroTitle: string;
}

export interface LessonSectionLabels {
  definition: string;
  explanation: string;
  notation: string;
  process: string;
  example: string;
  practice: string;
  keyPoints: string;
}

export interface LessonModeBlueprint {
  mode: LessonContentMode;
  blocks: LessonBlockType[];
}

export function getLessonContentMode(subject: Subject): LessonContentMode {
  if (['mathematics', 'physics', 'chemistry', 'accounting', 'computer_science'].includes(subject)) {
    return 'numerical';
  }
  if (['biology', 'agricultural_science', 'geography'].includes(subject)) {
    return 'science';
  }
  if (['english', 'literature', 'igbo'].includes(subject)) {
    return 'language';
  }
  return 'theory';
}

export function getLessonPalette(mode: LessonContentMode): LessonPalette {
  switch (mode) {
    case 'science':
      return {
        accent: '#4ADE80',
        accentSoft: '#22C55E',
        section2: '#16A34A',
        section3: '#65A30D',
        section4: '#0EA5E9',
        section5: '#22C55E',
        heroTitle: '#4ADE80',
      };
    case 'language':
      return {
        accent: '#60A5FA',
        accentSoft: '#2563EB',
        section2: '#3B82F6',
        section3: '#8B5CF6',
        section4: '#F59E0B',
        section5: '#2563EB',
        heroTitle: '#60A5FA',
      };
    case 'theory':
      return {
        accent: '#F59E0B',
        accentSoft: '#D97706',
        section2: '#F59E0B',
        section3: '#FBBF24',
        section4: '#F59E0B',
        section5: '#F59E0B',
        heroTitle: '#F59E0B',
      };
    case 'numerical':
    default:
      return {
        accent: '#A855F7',
        accentSoft: '#7C3AED',
        section2: '#2563EB',
        section3: '#22C55E',
        section4: '#F59E0B',
        section5: '#8B5CF6',
        heroTitle: '#A855F7',
      };
  }
}

export function getLessonSectionLabels(mode: LessonContentMode): LessonSectionLabels {
  switch (mode) {
    case 'numerical':
      return {
        definition: 'Definition',
        explanation: 'Explanation',
        notation: 'Notation and Formula',
        process: 'Method',
        example: 'Worked Example',
        practice: 'Try It Yourself',
        keyPoints: 'Key Points',
      };
    case 'science':
      return {
        definition: 'Definition',
        explanation: 'Explanation',
        notation: 'Terms and Labels',
        process: 'Process',
        example: 'Process Example',
        practice: 'Check Your Understanding',
        keyPoints: 'Key Points',
      };
    case 'language':
      return {
        definition: 'Definition',
        explanation: 'Explanation',
        notation: 'Rules & Terms',
        process: 'How To Use It',
        example: 'Example',
        practice: 'Try It Yourself',
        keyPoints: 'Remember This',
      };
    case 'theory':
    default:
      return {
        definition: 'Meaning',
        explanation: 'Explanation',
        notation: 'Important Terms',
        process: 'Features',
        example: 'Case / Example',
        practice: 'Try It Yourself',
        keyPoints: 'Key Points',
      };
  }
}

export const LESSON_MODE_BLUEPRINTS: Record<LessonContentMode, LessonModeBlueprint> = {
  numerical: {
    mode: 'numerical',
    blocks: ['definition', 'notation', 'graph', 'worked-example', 'try-it-yourself', 'key-points'],
  },
  science: {
    mode: 'science',
    blocks: ['definition', 'diagram', 'simulation', 'process', 'try-it-yourself', 'key-points'],
  },
  language: {
    mode: 'language',
    blocks: ['definition', 'explanation', 'worked-example', 'try-it-yourself', 'key-points'],
  } as LessonModeBlueprint,
  theory: {
    mode: 'theory',
    blocks: ['definition', 'case-study', 'process', 'try-it-yourself', 'key-points'],
  },
};
