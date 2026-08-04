import * as SQLite from 'expo-sqlite';
import type { LessonProgressRecord } from './lessonProgress';

const DATABASE_NAME = 'waec-jamb-offline.db';

let databasePromise: Promise<SQLite.SQLiteDatabase> | null = null;

async function getDatabase(): Promise<SQLite.SQLiteDatabase> {
  if (!databasePromise) {
    databasePromise = SQLite.openDatabaseAsync(DATABASE_NAME).then(async (db) => {
      await db.execAsync(`
        CREATE TABLE IF NOT EXISTS lesson_progress (
          lesson_id TEXT PRIMARY KEY NOT NULL,
          read_percent INTEGER NOT NULL DEFAULT 0,
          completed INTEGER NOT NULL DEFAULT 0,
          completed_at TEXT,
          updated_at TEXT NOT NULL
        );
      `);
      return db;
    });
  }
  return databasePromise;
}

interface LessonProgressRow {
  lesson_id: string;
  read_percent: number;
  completed: number;
  completed_at: string | null;
  updated_at: string;
}

function toRecord(row: LessonProgressRow): LessonProgressRecord {
  return {
    lesson_id: row.lesson_id,
    read_percent: row.read_percent,
    completed: row.completed === 1,
    completed_at: row.completed_at,
    updated_at: row.updated_at,
  };
}

async function upsert(record: LessonProgressRecord): Promise<LessonProgressRecord> {
  const db = await getDatabase();
  await db.runAsync(
    `INSERT INTO lesson_progress (lesson_id, read_percent, completed, completed_at, updated_at)
     VALUES (?, ?, ?, ?, ?)
     ON CONFLICT(lesson_id) DO UPDATE SET
       read_percent = excluded.read_percent,
       completed = excluded.completed,
       completed_at = excluded.completed_at,
       updated_at = excluded.updated_at;`,
    record.lesson_id,
    Math.round(record.read_percent),
    record.completed ? 1 : 0,
    record.completed_at,
    record.updated_at,
  );
  return record;
}

export async function getLessonProgress(lessonId: string): Promise<LessonProgressRecord | null> {
  const db = await getDatabase();
  const row = await db.getFirstAsync<LessonProgressRow>('SELECT * FROM lesson_progress WHERE lesson_id = ?;', lessonId);
  return row ? toRecord(row) : null;
}

export async function getLessonProgressMap(): Promise<Record<string, LessonProgressRecord>> {
  const db = await getDatabase();
  const rows = await db.getAllAsync<LessonProgressRow>('SELECT * FROM lesson_progress;');
  return Object.fromEntries(rows.map((row) => [row.lesson_id, toRecord(row)]));
}

export async function recordLessonRead(lessonId: string, percent: number): Promise<LessonProgressRecord> {
  const clamped = Math.max(0, Math.min(100, Math.round(percent)));
  const existing = await getLessonProgress(lessonId);
  return upsert({
    lesson_id: lessonId,
    read_percent: Math.max(clamped, existing?.read_percent ?? 0),
    completed: existing?.completed ?? false,
    completed_at: existing?.completed_at ?? null,
    updated_at: new Date().toISOString(),
  });
}

export async function markLessonComplete(lessonId: string): Promise<LessonProgressRecord> {
  const now = new Date().toISOString();
  return upsert({
    lesson_id: lessonId,
    read_percent: 100,
    completed: true,
    completed_at: now,
    updated_at: now,
  });
}

export async function resetLessonProgress(lessonId: string): Promise<void> {
  const db = await getDatabase();
  await db.runAsync('DELETE FROM lesson_progress WHERE lesson_id = ?;', lessonId);
}
