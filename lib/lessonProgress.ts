/**
 * Learner progress on individual lessons (read % + completion).
 *
 * Platform implementations live in `lessonProgress.web.ts` (localStorage)
 * and `lessonProgress.native.ts` (expo-sqlite); Metro picks the right one,
 * mirroring the repository convention. The store is per-device and
 * offline-first, consistent with StudyFlow's data-honesty rules.
 */

export interface LessonProgressRecord {
  lesson_id: string;
  read_percent: number;
  completed: boolean;
  updated_at: string;
  completed_at: string | null;
}

export * from './lessonProgress.native';
