import type { LessonProgressRecord } from './lessonProgress';

const STORAGE_KEY = 'studyflow.lesson_progress.v1';

function isStorageAvailable() {
  try {
    return typeof window !== 'undefined' && typeof window.localStorage !== 'undefined';
  } catch {
    return false;
  }
}

function readStore(): Record<string, LessonProgressRecord> {
  if (!isStorageAvailable()) return {};
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw);
    return parsed && typeof parsed === 'object' ? (parsed as Record<string, LessonProgressRecord>) : {};
  } catch {
    return {};
  }
}

function writeStore(store: Record<string, LessonProgressRecord>) {
  if (!isStorageAvailable()) return;
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(store));
  } catch {
    // storage full or unavailable — progress is best-effort by design
  }
}

function upsert(lessonId: string, patch: Partial<LessonProgressRecord>): LessonProgressRecord {
  const store = readStore();
  const existing = store[lessonId] ?? {
    lesson_id: lessonId,
    read_percent: 0,
    completed: false,
    updated_at: new Date().toISOString(),
    completed_at: null,
  };
  const next: LessonProgressRecord = {
    ...existing,
    ...patch,
    lesson_id: lessonId,
    updated_at: new Date().toISOString(),
  };
  store[lessonId] = next;
  writeStore(store);
  return next;
}

export async function getLessonProgress(lessonId: string): Promise<LessonProgressRecord | null> {
  return readStore()[lessonId] ?? null;
}

export async function getLessonProgressMap(): Promise<Record<string, LessonProgressRecord>> {
  return readStore();
}

export async function recordLessonRead(lessonId: string, percent: number): Promise<LessonProgressRecord> {
  const clamped = Math.max(0, Math.min(100, Math.round(percent)));
  return upsert(lessonId, { read_percent: Math.max(clamped, readStore()[lessonId]?.read_percent ?? 0) });
}

export async function markLessonComplete(lessonId: string): Promise<LessonProgressRecord> {
  return upsert(lessonId, {
    read_percent: 100,
    completed: true,
    completed_at: new Date().toISOString(),
  });
}

export async function resetLessonProgress(lessonId: string): Promise<void> {
  const store = readStore();
  delete store[lessonId];
  writeStore(store);
}
