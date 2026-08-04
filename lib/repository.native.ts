import * as SQLite from 'expo-sqlite';
import { mergeCatalogLessons, sortLessonsByCurriculum } from '@/lib/catalogLessons';
import { createDefaultEducationConfig, normalizeEducationConfig } from '@/lib/educationConfig';
import { normalizeCustomPage, normalizeCustomPageDraft } from '@/lib/cms';
import { normalizeLessonDraft, normalizeLessonRecord } from '@/lib/lessonContent';
import { normalizeMojibake } from '@/lib/mathText';
import { generateFallbackTopicQuestions } from '@/lib/topicQuestionFallback';
import { normalizeCustomPracticeSetup } from '@/lib/customPracticeSetup';
import { getSupabaseAccessToken, getSupabaseUserId, isCurrentUserAdmin } from '@/lib/supabase';
import { SUBJECT_KEYS, SUBJECT_TOPIC_CATALOG, createSubjectRecord } from '@/types/database';
import type { ActiveExamSession, AdaptiveOverview, AdminOverview, AdminUsageOverview, AchievementBadge, AppPreferences, ChallengeOverview, CustomPage, CustomPageDraft, Difficulty, ExamType, FeedbackEntry, Flashcard, FlashcardDraft, FlashcardOverview, LearningMapOverview, LearningMapStage, LearningOverview, Lesson, LessonDraft, MistakeBankOverview, PracticeSession, Question, QuestionDraft, QuestionOption, ReviewOverview, StudyInsights, StudyChallenge, StudyPracticeOverview, Subject, SyncOverview, TopicInsight, UserAnswer, UserPresenceRecord, WeakTopicNote, WeeklyReportOverview } from '@/types/database';

type PracticeFilter = 'ALL' | 'WAEC' | 'JAMB';
type SyncStatus = 'pending' | 'synced';
type GlobalPreferenceKey =
  | 'app_name'
  | 'app_title'
  | 'app_slug'
  | 'weekly_goal_sessions'
  | 'theme_preference'
  | 'haptics_enabled'
  | 'auto_sync_enabled'
  | 'show_study_tips'
  | 'adaptive_focus_enabled'
  | 'enabled_subjects'
  | 'exam_duration_minutes'
  | 'exam_question_count'
  | 'home_show_continue_learning'
  | 'home_show_weekly_focus'
  | 'home_show_study_planner'
  | 'home_show_learning_hub'
  | 'home_show_mock_exam_banner'
  | 'home_show_recent_activity'
  | 'feature_show_progress'
  | 'feature_show_planner'
  | 'feature_show_calculator'
  | 'feature_show_flashcards'
  | 'feature_show_about'
  | 'feature_show_review'
  | 'feature_show_feedback'
  | 'content_release_version'
  | 'content_release_notes'
  | 'content_release_published_at'
  | 'last_custom_practice_setup'
  | 'cms_pages'
  | 'education_config'
  | 'admin_default_tab';

type QuestionSeedRow = Omit<Question, 'id' | 'created_at'>;

type PracticeSessionRow = Omit<PracticeSession, 'is_timed_exam'> & {
  is_timed_exam: number;
  sync_status: SyncStatus;
  updated_at: string;
};

type UserAnswerRow = Omit<UserAnswer, 'is_correct'> & {
  is_correct: number;
  sync_status: SyncStatus;
  updated_at: string;
};

type QuestionRow = Omit<Question, 'options'> & {
  options: string;
  sync_status?: SyncStatus;
  updated_at?: string;
};

type LessonSeedRow = Omit<Lesson, 'id' | 'created_at'>;

type LessonRow = Omit<Lesson, 'is_featured' | 'structured_content'> & {
  is_featured: number;
  structured_content?: string | null;
};

type FlashcardSeedRow = Omit<Flashcard, 'id' | 'created_at'>;
type FlashcardRow = Flashcard;
type AppPreferenceRow = {
  key: string;
  value: string;
  sync_status?: SyncStatus;
  updated_at?: string;
};
type FeedbackRow = FeedbackEntry & {
  sync_status?: SyncStatus;
  updated_at?: string;
};

function normalizeQuestionIdentity(question: Pick<Question, 'question_text' | 'subject' | 'exam_type' | 'topic'>): string {
  return [question.subject, question.exam_type, question.topic ?? '', question.question_text.trim().toLowerCase()].join('::');
}

function uniqueQuestions(questions: Question[]): Question[] {
  const seen = new Set<string>();
  const unique: Question[] = [];
  for (const question of questions) {
    const key = normalizeQuestionIdentity(question);
    if (seen.has(key)) {
      continue;
    }
    seen.add(key);
    unique.push(question);
  }
  return unique;
}

function normalizeBookmarkIds(value: string[] | undefined): string[] {
  const seen = new Set<string>();
  return (value ?? [])
    .filter((item): item is string => typeof item === 'string' && item.trim().length > 0)
    .filter((item) => {
      if (seen.has(item)) {
        return false;
      }
      seen.add(item);
      return true;
    });
}

function normalizeWeakTopicNotes(value: WeakTopicNote[] | undefined): WeakTopicNote[] {
  return (value ?? [])
    .filter((note): note is WeakTopicNote => Boolean(note?.id && note?.subject && note?.topic))
    .map((note) => ({
      ...note,
      topic: normalizeMojibake(note.topic),
      title: normalizeMojibake(note.title),
      body: normalizeMojibake(note.body),
      created_at: note.created_at || nowIso(),
      updated_at: note.updated_at || note.created_at || nowIso(),
    }))
    .sort((a, b) => b.updated_at.localeCompare(a.updated_at));
}

const GLOBAL_PREFERENCE_KEYS: GlobalPreferenceKey[] = [
  'app_name',
  'app_title',
  'app_slug',
  'weekly_goal_sessions',
  'theme_preference',
  'haptics_enabled',
  'auto_sync_enabled',
  'show_study_tips',
  'adaptive_focus_enabled',
  'enabled_subjects',
  'exam_duration_minutes',
  'exam_question_count',
  'home_show_continue_learning',
  'home_show_weekly_focus',
  'home_show_study_planner',
  'home_show_learning_hub',
  'home_show_mock_exam_banner',
  'home_show_recent_activity',
  'feature_show_progress',
  'feature_show_planner',
  'feature_show_calculator',
  'feature_show_flashcards',
  'feature_show_about',
  'feature_show_review',
  'feature_show_feedback',
  'content_release_version',
  'content_release_notes',
  'content_release_published_at',
  'last_custom_practice_setup',
  'education_config',
  'admin_default_tab',
];

const bundledQuestionSeed = [
  ...(require('../local-seed.json') as QuestionSeedRow[]),
  ...(require('../local-seed-life.json') as QuestionSeedRow[]),
  ...(require('../local-seed-social.json') as QuestionSeedRow[]),
  ...(require('../local-seed-commercial.json') as QuestionSeedRow[]),
];
const bundledLessonSeed = require('../lessons-seed.json') as LessonSeedRow[];
const bundledFlashcardSeed = require('../flashcards-seed.json') as FlashcardSeedRow[];
const DEFAULT_PREFERENCES: AppPreferences = {
  onboarding_completed: false,
  weekly_goal_sessions: 5,
  display_name: 'Scholar',
  profile_image_uri: null,
  app_name: 'StudyFlow by ZeeFlow',
  app_title: 'StudyFlow by ZeeFlow',
  app_slug: 'studyflow-by-zeeflow',
  theme_preference: 'system',
  haptics_enabled: true,
  auto_sync_enabled: true,
  show_study_tips: true,
  adaptive_focus_enabled: true,
  enabled_subjects: [...SUBJECT_KEYS],
  exam_duration_minutes: 40,
  exam_question_count: 10,
  home_show_continue_learning: true,
  home_show_weekly_focus: true,
  home_show_study_planner: true,
  home_show_learning_hub: true,
  home_show_mock_exam_banner: true,
  home_show_recent_activity: true,
  feature_show_progress: true,
  feature_show_planner: true,
  feature_show_calculator: true,
  feature_show_flashcards: true,
  feature_show_about: true,
  feature_show_review: true,
  feature_show_feedback: true,
  content_release_version: '1.0.0',
  content_release_notes: '',
  content_release_published_at: null,
  bookmarked_lesson_ids: [],
  bookmarked_flashcard_ids: [],
  recovered_question_ids: [],
  weak_topic_notes: [],
  cms_pages: [],
  education_config: createDefaultEducationConfig(),
  exam_target_date: null,
  study_session_minutes: 25,
  short_break_minutes: 5,
  reminder_enabled: false,
  reminder_time: '18:00',
  study_days: ['Mon', 'Tue', 'Wed', 'Thu', 'Fri'],
  focus_topics: '',
  admin_default_tab: 'overview',
  local_user_id: '',
  cloud_user_id: null,
  cloud_user_email: null,
  cloud_access_token: null,
  cloud_refresh_token: null,
  cloud_auth_prompt_last_shown_at: null,
  cloud_auth_prompt_dismissed_at: null,
  feedback_prompt_last_shown_at: null,
  feedback_prompt_dismissed_at: null,
  feedback_prompt_completed_at: null,
  last_custom_practice_setup: null,
};

let databasePromise: Promise<SQLite.SQLiteDatabase> | null = null;
let initializationPromise: Promise<void> | null = null;
let syncInFlight: Promise<void> | null = null;

function getRecommendedDifficulty(accuracy: number): Difficulty {
  if (accuracy >= 75) {
    return 'hard';
  }
  if (accuracy >= 45) {
    return 'medium';
  }
  return 'easy';
}

function buildTopicInsights(questions: Question[], answers: UserAnswer[]): TopicInsight[] {
  const questionMap = new Map(questions.map((question) => [question.id, question]));
  const stats = new Map<string, TopicInsight>();

  for (const answer of answers) {
    const question = questionMap.get(answer.question_id);
    if (!question || !question.topic) {
      continue;
    }

    const key = `${question.subject}:${question.topic}`;
    const existing = stats.get(key) ?? {
      topic: question.topic,
      subject: question.subject,
      attempts: 0,
      accuracy: 0,
      missedCount: 0,
      recommendedDifficulty: 'easy',
    };

    existing.attempts += 1;
    if (!answer.is_correct) {
      existing.missedCount += 1;
    }
    stats.set(key, existing);
  }

  return Array.from(stats.values())
    .map((item) => {
      const accuracy = item.attempts > 0 ? Math.round(((item.attempts - item.missedCount) / item.attempts) * 100) : 0;
      return {
        ...item,
        accuracy,
        recommendedDifficulty: getRecommendedDifficulty(accuracy),
      };
    })
    .sort((a, b) => a.accuracy - b.accuracy || b.attempts - a.attempts);
}

function buildAchievements(completedSessions: PracticeSession[], answers: UserAnswer[], streakDays: number): AchievementBadge[] {
  const totalQuestions = answers.length;
  return [
    {
      id: 'first-session',
      title: 'First Session',
      description: 'Complete your first study session.',
      progress: Math.min(completedSessions.length, 1),
      target: 1,
      earned: completedSessions.length >= 1,
    },
    {
      id: 'century-questions',
      title: '100 Questions',
      description: 'Answer one hundred questions in total.',
      progress: Math.min(totalQuestions, 100),
      target: 100,
      earned: totalQuestions >= 100,
    },
    {
      id: 'streak-7',
      title: '7-Day Streak',
      description: 'Study for seven days in a row.',
      progress: Math.min(streakDays, 7),
      target: 7,
      earned: streakDays >= 7,
    },
  ];
}

function toIsoDateKey(value: string | Date | null | undefined): string | null {
  if (!value) return null;
  const resolved = typeof value === 'string' ? new Date(value) : value;
  if (Number.isNaN(resolved.getTime())) return null;
  return resolved.toISOString().slice(0, 10);
}

function getWeekStart(date: Date): Date {
  const weekStart = new Date(date.getFullYear(), date.getMonth(), date.getDate());
  const jsDay = weekStart.getDay();
  const offset = jsDay === 0 ? 6 : jsDay - 1;
  weekStart.setDate(weekStart.getDate() - offset);
  return weekStart;
}

function buildChallengeOverviewData(input: {
  preferences: AppPreferences;
  studyInsights: StudyInsights;
  adaptiveOverview: AdaptiveOverview;
  completedSessions: PracticeSession[];
  weakTopicNotes: WeakTopicNote[];
}): ChallengeOverview {
  const { preferences, studyInsights, adaptiveOverview, completedSessions, weakTopicNotes } = input;
  const todayKey = toIsoDateKey(new Date());
  const weekStart = getWeekStart(new Date());
  const weakestTopic = adaptiveOverview.weakTopics[0] ?? null;
  const weeklyGoal = Math.max(1, preferences.weekly_goal_sessions || 1);
  const recentScores = completedSessions.slice(0, 4).map((item) => item.score_percentage);
  const averageRecentScore = recentScores.length ? Math.round(recentScores.reduce((sum, item) => sum + item, 0) / recentScores.length) : 0;
  const sessionsToday = completedSessions.filter((item) => toIsoDateKey(item.completed_at) === todayKey).length;
  const questionsThisWeek = completedSessions.reduce((sum, item) => {
    const completedAt = item.completed_at ? new Date(item.completed_at) : null;
    return completedAt && completedAt >= weekStart ? sum + item.total_questions : sum;
  }, 0);
  const hasWeakTopicNote = weakestTopic
    ? weakTopicNotes.some((note) => note.subject === weakestTopic.subject && note.topic === weakestTopic.topic)
    : weakTopicNotes.length > 0;

  const active: StudyChallenge[] = [
    {
      id: 'daily-session',
      title: 'Daily Spark',
      description: 'Complete 1 study session today.',
      cadence: 'daily',
      progress: Math.min(sessionsToday, 1),
      target: 1,
      unit: 'session',
      earned: sessionsToday >= 1,
      accent: 'blue',
      route: '/(tabs)/practice',
    },
    {
      id: 'weekly-goal',
      title: 'Weekly Rhythm',
      description: `Hit ${weeklyGoal} sessions this week.`,
      cadence: 'weekly',
      progress: Math.min(studyInsights.sessionsThisWeek, weeklyGoal),
      target: weeklyGoal,
      unit: 'sessions',
      earned: studyInsights.sessionsThisWeek >= weeklyGoal,
      accent: 'green',
      route: '/planner',
    },
    {
      id: 'score-target',
      title: 'Accuracy Boost',
      description: 'Push your recent average to 70% or higher.',
      cadence: 'weekly',
      progress: Math.min(averageRecentScore, 70),
      target: 70,
      unit: '%',
      earned: averageRecentScore >= 70,
      accent: 'amber',
      route: '/progress',
    },
    {
      id: 'weak-topic-note',
      title: 'Recovery Note',
      description: weakestTopic ? `Save a note for ${weakestTopic.topic}.` : 'Save one weak-topic recovery note.',
      cadence: 'daily',
      progress: hasWeakTopicNote ? 1 : 0,
      target: 1,
      unit: 'note',
      earned: hasWeakTopicNote,
      accent: 'violet',
      route: '/weak-notes',
    },
  ];

  const nextChallenge = active.find((item) => !item.earned);
  const focusMessage = nextChallenge ? `${nextChallenge.title}: ${nextChallenge.description}` : 'You completed all active challenges. Keep the momentum going.';

  return {
    active,
    completedCount: active.filter((item) => item.earned).length,
    focusMessage,
  };
}

function buildLearningMapOverviewData(input: {
  adaptiveOverview: AdaptiveOverview;
  completedSessions: PracticeSession[];
  reviewOverview: ReviewOverview;
  weakTopicNotes: WeakTopicNote[];
}): LearningMapOverview {
  const { adaptiveOverview, completedSessions, reviewOverview, weakTopicNotes } = input;
  const timedExamCount = completedSessions.filter((session) => session.is_timed_exam).length;
  const averageScore = completedSessions.length
    ? Math.round(completedSessions.reduce((sum, session) => sum + session.score_percentage, 0) / completedSessions.length)
    : 0;

  const stages: Omit<LearningMapStage, 'status'>[] = [
    {
      id: 'foundation',
      title: 'Foundation Loop',
      description: 'Build consistency with your first 3 completed sessions.',
      progress: Math.min(completedSessions.length, 3),
      target: 3,
      unit: 'sessions',
      route: '/(tabs)/practice',
    },
    {
      id: 'review',
      title: 'Revision Loop',
      description: 'Save 5 revision assets across questions, lessons, or flashcards.',
      progress: Math.min(reviewOverview.totalBookmarks, 5),
      target: 5,
      unit: 'saves',
      route: '/review',
    },
    {
      id: 'recovery',
      title: 'Weak Topic Recovery',
      description: 'Create 2 weak-topic notes to turn mistakes into recovery plans.',
      progress: Math.min(weakTopicNotes.length, 2),
      target: 2,
      unit: 'notes',
      route: '/weak-notes',
    },
    {
      id: 'exam',
      title: 'Mock Readiness',
      description: 'Finish 2 timed mock exams and lift your average toward 60%.',
      progress: Math.min(timedExamCount, 2),
      target: 2,
      unit: 'mocks',
      route: '/(tabs)/exam',
    },
  ];

  const firstIncomplete = stages.findIndex((stage) => stage.progress < stage.target);
  const enrichedStages: LearningMapStage[] = stages.map((stage, index) => ({
    ...stage,
    status:
      stage.progress >= stage.target
        ? 'completed'
        : firstIncomplete === -1
          ? 'completed'
          : index === firstIncomplete
            ? 'current'
            : index === firstIncomplete + 1
              ? 'next'
              : 'locked',
  }));

  const completedCount = enrichedStages.filter((stage) => stage.status === 'completed').length;
  const completionPercentage = Math.round((completedCount / Math.max(enrichedStages.length, 1)) * 100);
  const currentStage = enrichedStages.find((stage) => stage.status === 'current') ?? enrichedStages[enrichedStages.length - 1];
  const headline = currentStage
    ? `${currentStage.title}: ${currentStage.progress}/${currentStage.target} ${currentStage.unit}`
    : adaptiveOverview.focusMessage || `Average score ${averageScore}%`;

  return {
    headline,
    completionPercentage,
    stages: enrichedStages,
  };
}

function buildStudyPracticeOverviewData(input: {
  preferences: AppPreferences;
  completedSessions: PracticeSession[];
}): StudyPracticeOverview {
  const { preferences, completedSessions } = input;
  const practiceSessions = completedSessions.filter((session) => !session.is_timed_exam).length;
  const mockExamSessions = completedSessions.filter((session) => session.is_timed_exam).length;
  const questionsAnswered = completedSessions.reduce((sum, session) => sum + session.total_questions, 0);
  const lessonBookmarks = preferences.bookmarked_lesson_ids?.length ?? 0;
  const flashcardBookmarks = preferences.bookmarked_flashcard_ids?.length ?? 0;
  const weakTopicNotes = preferences.weak_topic_notes?.length ?? 0;
  const focusTopics = preferences.focus_topics
    .split(',')
    .map((item) => item.trim())
    .filter(Boolean).length;
  const studyActions = lessonBookmarks + flashcardBookmarks + weakTopicNotes + focusTopics;
  const totalSignals = practiceSessions + mockExamSessions + studyActions;

  if (totalSignals === 0) {
    return {
      headline: 'No study pattern yet',
      message: 'Start with one lesson, flashcard review, or practice session and this balance view will adapt automatically.',
      mode: 'new',
      practiceSessions,
      mockExamSessions,
      questionsAnswered,
      studyActions,
      lessonBookmarks,
      flashcardBookmarks,
      weakTopicNotes,
      focusTopics,
      practiceShare: 0,
      studyShare: 0,
    };
  }

  const practiceShare = Math.round(((practiceSessions + mockExamSessions) / totalSignals) * 100);
  const studyShare = Math.max(0, 100 - practiceShare);
  const delta = practiceShare - studyShare;
  const mode = Math.abs(delta) <= 12 ? 'balanced' : delta > 0 ? 'practice' : 'study';
  const headline =
    mode === 'balanced'
      ? 'Your study and practice are balanced'
      : mode === 'practice'
        ? 'You are leaning toward question practice'
        : 'You are leaning toward study preparation';
  const message =
    mode === 'balanced'
      ? 'You are mixing preparation and exam attempts well. Keep the rhythm going with one focused weak-topic session.'
      : mode === 'practice'
        ? 'You are answering more than you are preparing. Add lesson review, flashcards, or weak-topic notes before the next mock exam.'
        : 'You are setting up well. Turn that preparation into results with a focused subject practice or timed exam next.';

  return {
    headline,
    message,
    mode,
    practiceSessions,
    mockExamSessions,
    questionsAnswered,
    studyActions,
    lessonBookmarks,
    flashcardBookmarks,
    weakTopicNotes,
    focusTopics,
    practiceShare,
    studyShare,
  };
}

function createId(prefix: string): string {
  if (typeof crypto !== 'undefined' && crypto.randomUUID) {
    return crypto.randomUUID();
  }

  return `${prefix}_${Date.now()}_${Math.random().toString(36).slice(2, 10)}`;
}

function nowIso(): string {
  return new Date().toISOString();
}

function createLocalUserId(): string {
  return `local_${createId('user')}`;
}

async function ensureLocalUserId(db: SQLite.SQLiteDatabase): Promise<string> {
  const existing = await db.getFirstAsync<AppPreferenceRow>('SELECT key, value FROM app_preferences WHERE key = ?', 'local_user_id');
  if (existing?.value) {
    return JSON.parse(existing.value) as string;
  }

  const localUserId = createLocalUserId();
  await db.runAsync(
    'INSERT OR REPLACE INTO app_preferences (key, value, sync_status, updated_at) VALUES (?, ?, ?, ?)',
    'local_user_id',
    JSON.stringify(localUserId),
    'synced',
    nowIso()
  );
  return localUserId;
}

async function getActiveUserId(db: SQLite.SQLiteDatabase): Promise<string> {
  const cloudRow = await db.getFirstAsync<AppPreferenceRow>('SELECT key, value FROM app_preferences WHERE key = ?', 'cloud_user_id');
  if (cloudRow?.value) {
    const cloudUserId = JSON.parse(cloudRow.value) as string | null;
    if (cloudUserId?.trim()) {
      return cloudUserId;
    }
  }

  return ensureLocalUserId(db);
}

function isGlobalPreferenceKey(key: string): key is GlobalPreferenceKey {
  return GLOBAL_PREFERENCE_KEYS.includes(key as GlobalPreferenceKey);
}

function mergeEnabledSubjects(subjects: Subject[] | undefined): Subject[] {
  const current = (subjects ?? []).filter((subject): subject is Subject => SUBJECT_KEYS.includes(subject));
  const missing = SUBJECT_KEYS.filter((subject) => !current.includes(subject));
  return [...current, ...missing];
}

function normalizeCustomPages(pages: CustomPage[] | undefined): CustomPage[] {
  return (pages ?? []).map(normalizeCustomPage);
}

function normalizeQuestion(row: QuestionRow): Question {
  const options = JSON.parse(row.options) as QuestionOption[];
  return {
    ...row,
    question_text: normalizeMojibake(row.question_text),
    explanation: normalizeMojibake(row.explanation),
    topic: row.topic ? normalizeMojibake(row.topic) : row.topic,
    options: options.map((option) => ({
      ...option,
      text: normalizeMojibake(option.text),
    })),
  };
}

function normalizeLesson(row: LessonRow): Lesson {
  return normalizeLessonRecord({
    ...row,
    is_featured: !!row.is_featured,
    structured_content: row.structured_content ? (JSON.parse(row.structured_content) as Lesson['structured_content']) : null,
  });
}

async function getDatabase(): Promise<SQLite.SQLiteDatabase> {
  if (!databasePromise) {
    databasePromise = SQLite.openDatabaseAsync('waec-jamb-offline.db');
  }

  return databasePromise;
}

async function seedQuestionsIfNeeded(db: SQLite.SQLiteDatabase): Promise<void> {
  for (const [index, question] of bundledQuestionSeed.entries()) {
    const id = `seed-${index + 1}`;
    await db.runAsync(
      `INSERT OR REPLACE INTO questions (
        id, subject, exam_type, year, question_text, options, correct_answer, explanation, difficulty, topic, created_at, sync_status, updated_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      id,
      question.subject,
      question.exam_type,
      question.year,
      question.question_text,
      JSON.stringify(question.options),
      question.correct_answer,
      question.explanation,
      question.difficulty,
      question.topic,
      (await db.getFirstAsync<{ created_at: string }>('SELECT created_at FROM questions WHERE id = ?', id))?.created_at ?? nowIso(),
      'synced',
      nowIso()
    );
  }
}

async function seedLessonsIfNeeded(db: SQLite.SQLiteDatabase): Promise<void> {
  for (const [index, lesson] of bundledLessonSeed.entries()) {
    const id = `lesson-${index + 1}`;
    const existing = await db.getFirstAsync<{ id: string }>('SELECT id FROM lessons WHERE id = ?', id);
    if (existing) {
      continue;
    }
    const normalized = normalizeLessonDraft({
      ...lesson,
      estimated_minutes: lesson.estimated_minutes,
      level: lesson.level,
      is_featured: lesson.is_featured,
    });
    await db.runAsync(
      `INSERT INTO lessons (
        id, subject, title, summary, topic, content, content_mode, structured_content, estimated_minutes, level, is_featured, created_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      id,
      normalized.subject,
      normalized.title,
      normalized.summary,
      normalized.topic,
      normalized.content,
      normalized.content_mode ?? null,
      JSON.stringify(normalized.structured_content ?? null),
      normalized.estimated_minutes,
      normalized.level,
      normalized.is_featured ? 1 : 0,
      nowIso()
    );
  }
}

async function seedFlashcardsIfNeeded(db: SQLite.SQLiteDatabase): Promise<void> {
  for (const [index, flashcard] of bundledFlashcardSeed.entries()) {
    const id = `flashcard-${index + 1}`;
    const existing = await db.getFirstAsync<{ id: string }>('SELECT id FROM flashcards WHERE id = ?', id);
    if (existing) {
      continue;
    }
    await db.runAsync(
      `INSERT INTO flashcards (
        id, subject, topic, prompt, answer, hint, difficulty, created_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
      id,
      flashcard.subject,
      flashcard.topic,
      flashcard.prompt,
      flashcard.answer,
      flashcard.hint,
      flashcard.difficulty,
      nowIso()
    );
  }
}

async function backfillStructuredLessons(db: SQLite.SQLiteDatabase): Promise<void> {
  const rows = await db.getAllAsync<LessonRow>(
    'SELECT * FROM lessons WHERE structured_content IS NULL OR structured_content = "" OR content_mode IS NULL OR content_mode = ""'
  );

  for (const row of rows) {
    const normalized = normalizeLesson(row);
    await db.runAsync(
      `UPDATE lessons
       SET content = ?, content_mode = ?, structured_content = ?, estimated_minutes = ?, level = ?, is_featured = ?
       WHERE id = ?`,
      normalized.content,
      normalized.content_mode ?? null,
      JSON.stringify(normalized.structured_content ?? null),
      normalized.estimated_minutes,
      normalized.level,
      normalized.is_featured ? 1 : 0,
      normalized.id
    );
  }
}

async function upsertRemoteQuestions(db: SQLite.SQLiteDatabase, questions: Question[]): Promise<void> {
  for (const question of questions) {
    await db.runAsync(
      `INSERT OR REPLACE INTO questions (
        id, subject, exam_type, year, question_text, options, correct_answer, explanation, difficulty, topic, created_at, sync_status, updated_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      question.id,
      question.subject,
      question.exam_type,
      question.year,
      question.question_text,
      JSON.stringify(question.options),
      question.correct_answer,
      question.explanation,
      question.difficulty,
      question.topic,
      question.created_at,
      'synced',
      nowIso()
    );
  }
}

async function requestSupabase<T>(path: string, init?: RequestInit): Promise<T> {
  const supabaseUrl = process.env.EXPO_PUBLIC_SUPABASE_URL;
  const supabaseAnonKey = process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY;

  if (!supabaseUrl || !supabaseAnonKey) {
    throw new Error('Sync not configured');
  }

  const accessToken = await getSupabaseAccessToken();

  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 12000);

  let response: Response;
  try {
    response = await fetch(`${supabaseUrl.replace(/\/$/, '')}/rest/v1/${path}`, {
      ...init,
      signal: init?.signal ?? controller.signal,
      headers: {
        apikey: supabaseAnonKey,
        Authorization: `Bearer ${accessToken ?? supabaseAnonKey}`,
        'Content-Type': 'application/json',
        ...(init?.headers ?? {}),
      },
    });
  } catch (error) {
    if (error instanceof Error && error.name === 'AbortError') {
      throw new Error('Sync request timed out');
    }
    throw error;
  } finally {
    clearTimeout(timeout);
  }

  if (!response.ok) {
    throw new Error(`Sync request failed: ${response.status}`);
  }

  if (response.status === 204) {
    return undefined as T;
  }

  return response.json() as Promise<T>;
}

async function pullQuestionsFromServer(db: SQLite.SQLiteDatabase): Promise<void> {
  const remoteQuestions = await requestSupabase<Question[]>('questions?select=*&order=created_at.asc');
  if (remoteQuestions.length > 0) {
    await upsertRemoteQuestions(db, remoteQuestions);
  }
}

async function pullGlobalPreferencesFromServer(db: SQLite.SQLiteDatabase): Promise<void> {
  const remoteRows = await requestSupabase<Array<{ key: string; value: unknown; updated_at: string }>>(
    'app_config?select=key,value,updated_at'
  );

  for (const row of remoteRows) {
    if (!isGlobalPreferenceKey(row.key)) {
      continue;
    }

    const localRow = await db.getFirstAsync<AppPreferenceRow>(
      'SELECT key, value, sync_status, updated_at FROM app_preferences WHERE key = ?',
      row.key
    );

    if (localRow?.sync_status === 'pending' && (localRow.updated_at ?? '') >= row.updated_at) {
      continue;
    }

    await db.runAsync(
      `INSERT OR REPLACE INTO app_preferences (key, value, sync_status, updated_at)
       VALUES (?, ?, ?, ?)`,
      row.key,
      JSON.stringify(row.value),
      'synced',
      row.updated_at
    );
  }
}

async function pullFeedbackFromServer(db: SQLite.SQLiteDatabase): Promise<void> {
  if (!(await isCurrentUserAdmin())) {
    return;
  }

  const remoteRows = await requestSupabase<Array<FeedbackEntry & { updated_at?: string }>>(
    'feedback_entries?select=id,message,category,rating,created_at,updated_at&order=created_at.desc'
  );

  for (const row of remoteRows) {
    const updatedAt = row.updated_at ?? row.created_at;
    const localRow = await db.getFirstAsync<FeedbackRow>(
      'SELECT id, message, category, rating, created_at, sync_status, updated_at FROM feedback_entries WHERE id = ?',
      row.id
    );

    if (localRow?.sync_status === 'pending' && (localRow.updated_at ?? '') >= updatedAt) {
      continue;
    }

    await db.runAsync(
      `INSERT OR REPLACE INTO feedback_entries (id, message, category, rating, created_at, sync_status, updated_at)
       VALUES (?, ?, ?, ?, ?, ?, ?)`,
      row.id,
      row.message,
      row.category,
      row.rating,
      row.created_at,
      'synced',
      updatedAt
    );
  }
}

async function pullPracticeDataFromServer(db: SQLite.SQLiteDatabase): Promise<void> {
  const activeUserId = await getActiveUserId(db);
  const remoteSessions = await requestSupabase<Array<PracticeSession & { updated_at?: string }>>(
    `practice_sessions?select=*&user_id=eq.${encodeURIComponent(activeUserId)}&order=updated_at.desc`
  );

  for (const session of remoteSessions) {
    await db.runAsync(
      `INSERT OR REPLACE INTO practice_sessions (
        id, user_id, subject, exam_type, is_timed_exam, started_at, completed_at, total_questions, correct_answers, score_percentage, sync_status, updated_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      session.id,
      session.user_id,
      session.subject,
      session.exam_type,
      session.is_timed_exam ? 1 : 0,
      session.started_at,
      session.completed_at,
      session.total_questions,
      session.correct_answers,
      session.score_percentage,
      'synced',
      session.updated_at ?? nowIso()
    );
  }

  if (remoteSessions.length === 0) {
    return;
  }

  const sessionIds = remoteSessions.map((session) => session.id).join(',');
  const remoteAnswers = await requestSupabase<Array<UserAnswer & { updated_at?: string }>>(
    `user_answers?select=*&session_id=in.(${sessionIds})&order=updated_at.desc`
  );

  for (const answer of remoteAnswers) {
    await db.runAsync(
      `INSERT OR REPLACE INTO user_answers (
        id, session_id, question_id, selected_answer, is_correct, time_taken, answered_at, sync_status, updated_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      answer.id,
      answer.session_id,
      answer.question_id,
      answer.selected_answer,
      answer.is_correct ? 1 : 0,
      answer.time_taken,
      answer.answered_at,
      'synced',
      answer.updated_at ?? nowIso()
    );
  }
}

async function touchUserPresence(db: SQLite.SQLiteDatabase): Promise<void> {
  const activeUserId = await getActiveUserId(db);
  const prefs = await getAppPreferences();
  const completedRow = await db.getFirstAsync<{ count: number }>(
    'SELECT COUNT(*) as count FROM practice_sessions WHERE user_id = ? AND completed_at IS NOT NULL',
    activeUserId
  );

  await requestSupabase('user_presence', {
    method: 'POST',
    headers: {
      Prefer: 'resolution=merge-duplicates,return=minimal',
    },
    body: JSON.stringify([
      {
        user_id: activeUserId,
        email: prefs.cloud_user_email ?? null,
        display_name: prefs.display_name ?? null,
        last_seen_at: nowIso(),
        last_sync_at: nowIso(),
        total_completed_sessions: completedRow?.count ?? 0,
      },
    ]),
  });
}

async function pushPendingRows<T extends PracticeSessionRow | UserAnswerRow | (QuestionRow & { sync_status: SyncStatus; updated_at: string })>(
  db: SQLite.SQLiteDatabase,
  tableName: 'practice_sessions' | 'user_answers' | 'questions',
  rows: T[],
  columns: string[]
): Promise<void> {
  if (rows.length === 0) {
    return;
  }

  const payload = rows.map((row) => {
    const cleanRow: Record<string, unknown> = {};
    for (const column of columns) {
      const value = (row as Record<string, unknown>)[column];
      cleanRow[column] = tableName === 'questions' && column === 'options' && typeof value === 'string'
        ? JSON.parse(value)
        : value;
    }
    return cleanRow;
  });

  await requestSupabase(`${tableName}`, {
    method: 'POST',
    headers: {
      Prefer: 'resolution=merge-duplicates,return=minimal',
    },
    body: JSON.stringify(payload),
  });

  const ids = rows.map((row) => `'${row.id.replace(/'/g, "''")}'`).join(', ');
  await db.execAsync(`UPDATE ${tableName} SET sync_status = 'synced' WHERE id IN (${ids})`);
}

export async function initializeRepository(): Promise<void> {
  if (!initializationPromise) {
    initializationPromise = (async () => {
      const db = await getDatabase();

      await db.execAsync(`
        PRAGMA journal_mode = WAL;
        PRAGMA foreign_keys = ON;

        CREATE TABLE IF NOT EXISTS questions (
          id TEXT PRIMARY KEY NOT NULL,
          subject TEXT NOT NULL,
          exam_type TEXT NOT NULL,
          year INTEGER,
          question_text TEXT NOT NULL,
          options TEXT NOT NULL,
          correct_answer TEXT NOT NULL,
          explanation TEXT NOT NULL,
          difficulty TEXT NOT NULL DEFAULT 'medium',
          topic TEXT,
          created_at TEXT NOT NULL,
          sync_status TEXT NOT NULL DEFAULT 'synced',
          updated_at TEXT NOT NULL DEFAULT ''
        );

        CREATE TABLE IF NOT EXISTS practice_sessions (
          id TEXT PRIMARY KEY NOT NULL,
          user_id TEXT NOT NULL,
          subject TEXT,
          exam_type TEXT,
          is_timed_exam INTEGER NOT NULL DEFAULT 0,
          started_at TEXT NOT NULL,
          completed_at TEXT,
          total_questions INTEGER NOT NULL DEFAULT 0,
          correct_answers INTEGER NOT NULL DEFAULT 0,
          score_percentage REAL NOT NULL DEFAULT 0,
          sync_status TEXT NOT NULL DEFAULT 'pending',
          updated_at TEXT NOT NULL
        );

        CREATE TABLE IF NOT EXISTS user_answers (
          id TEXT PRIMARY KEY NOT NULL,
          session_id TEXT NOT NULL,
          question_id TEXT NOT NULL,
          selected_answer TEXT,
          is_correct INTEGER NOT NULL DEFAULT 0,
          time_taken INTEGER NOT NULL DEFAULT 0,
          answered_at TEXT NOT NULL,
          sync_status TEXT NOT NULL DEFAULT 'pending',
          updated_at TEXT NOT NULL,
          FOREIGN KEY (session_id) REFERENCES practice_sessions(id) ON DELETE CASCADE
        );

        CREATE TABLE IF NOT EXISTS bookmarks (
          question_id TEXT PRIMARY KEY NOT NULL,
          created_at TEXT NOT NULL,
          FOREIGN KEY (question_id) REFERENCES questions(id) ON DELETE CASCADE
        );

        CREATE TABLE IF NOT EXISTS feedback_entries (
          id TEXT PRIMARY KEY NOT NULL,
          message TEXT NOT NULL,
          category TEXT NOT NULL,
          rating INTEGER NOT NULL DEFAULT 5,
          created_at TEXT NOT NULL,
          sync_status TEXT NOT NULL DEFAULT 'pending',
          updated_at TEXT NOT NULL
        );

        CREATE TABLE IF NOT EXISTS lessons (
          id TEXT PRIMARY KEY NOT NULL,
          subject TEXT NOT NULL,
          title TEXT NOT NULL,
          summary TEXT NOT NULL,
          topic TEXT NOT NULL,
          content TEXT NOT NULL,
          content_mode TEXT,
          structured_content TEXT,
          estimated_minutes INTEGER NOT NULL DEFAULT 5,
          level TEXT NOT NULL DEFAULT 'foundation',
          is_featured INTEGER NOT NULL DEFAULT 0,
          created_at TEXT NOT NULL
        );

        CREATE TABLE IF NOT EXISTS flashcards (
          id TEXT PRIMARY KEY NOT NULL,
          subject TEXT NOT NULL,
          topic TEXT NOT NULL,
          prompt TEXT NOT NULL,
          answer TEXT NOT NULL,
          hint TEXT,
          difficulty TEXT NOT NULL DEFAULT 'easy',
          created_at TEXT NOT NULL
        );

        CREATE TABLE IF NOT EXISTS app_preferences (
          key TEXT PRIMARY KEY NOT NULL,
          value TEXT NOT NULL,
          sync_status TEXT NOT NULL DEFAULT 'synced',
          updated_at TEXT NOT NULL DEFAULT ''
        );

        CREATE INDEX IF NOT EXISTS idx_questions_subject ON questions(subject);
        CREATE INDEX IF NOT EXISTS idx_questions_exam_type ON questions(exam_type);
        CREATE INDEX IF NOT EXISTS idx_sessions_user ON practice_sessions(user_id);
        CREATE INDEX IF NOT EXISTS idx_answers_session ON user_answers(session_id);
        CREATE INDEX IF NOT EXISTS idx_bookmarks_created_at ON bookmarks(created_at);
      `);

      try {
        await db.runAsync('ALTER TABLE lessons ADD COLUMN content_mode TEXT');
      } catch {}

      try {
        await db.runAsync('ALTER TABLE lessons ADD COLUMN structured_content TEXT');
      } catch {}

      await db.execAsync(`
        ALTER TABLE questions ADD COLUMN sync_status TEXT NOT NULL DEFAULT 'synced';
      `).catch(() => {});
      await db.execAsync(`
        ALTER TABLE questions ADD COLUMN updated_at TEXT NOT NULL DEFAULT '';
      `).catch(() => {});
      await db.execAsync(`
        ALTER TABLE app_preferences ADD COLUMN sync_status TEXT NOT NULL DEFAULT 'synced';
      `).catch(() => {});
      await db.execAsync(`
        ALTER TABLE app_preferences ADD COLUMN updated_at TEXT NOT NULL DEFAULT '';
      `).catch(() => {});
      await db.execAsync(`
        ALTER TABLE feedback_entries ADD COLUMN sync_status TEXT NOT NULL DEFAULT 'pending';
      `).catch(() => {});
      await db.execAsync(`
        ALTER TABLE feedback_entries ADD COLUMN updated_at TEXT NOT NULL DEFAULT '';
      `).catch(() => {});

      for (const [key, value] of Object.entries(DEFAULT_PREFERENCES)) {
        await db.runAsync(
          'INSERT OR IGNORE INTO app_preferences (key, value, sync_status, updated_at) VALUES (?, ?, ?, ?)',
          key,
          JSON.stringify(value),
          isGlobalPreferenceKey(key) ? 'pending' : 'synced',
          nowIso()
        );
      }

      const localUserId = await ensureLocalUserId(db);
      await db.runAsync(
        `UPDATE practice_sessions
          SET user_id = ?, sync_status = 'pending', updated_at = ?
          WHERE user_id = 'local-device-user'`,
        localUserId,
        nowIso()
      );

      await seedQuestionsIfNeeded(db);
      await seedLessonsIfNeeded(db);
      await backfillStructuredLessons(db);
      await seedFlashcardsIfNeeded(db);
      await syncWithServer();
    })();
  }

  return initializationPromise;
}

export async function syncWithServer(): Promise<void> {
  if (!syncInFlight) {
    syncInFlight = (async () => {
      const supabaseUrl = process.env.EXPO_PUBLIC_SUPABASE_URL;
      const supabaseAnonKey = process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY;

      if (!supabaseUrl || !supabaseAnonKey) {
        return;
      }

      const db = await getDatabase();
      const pendingSessions = await db.getAllAsync<PracticeSessionRow>(
        `SELECT * FROM practice_sessions WHERE sync_status = 'pending' ORDER BY updated_at ASC`
      );
      const pendingAnswers = await db.getAllAsync<UserAnswerRow>(
        `SELECT * FROM user_answers WHERE sync_status = 'pending' ORDER BY updated_at ASC`
      );
      const pendingQuestions = await db.getAllAsync<QuestionRow & { sync_status: SyncStatus; updated_at: string }>(
        `SELECT * FROM questions WHERE sync_status = 'pending' ORDER BY updated_at ASC`
      );
      const pendingFeedback = await db.getAllAsync<FeedbackRow>(
        `SELECT id, message, category, rating, created_at, sync_status, updated_at
         FROM feedback_entries
         WHERE sync_status = 'pending'
         ORDER BY updated_at ASC`
      );
      const pendingGlobalPreferences = await db.getAllAsync<AppPreferenceRow>(
        `SELECT key, value, sync_status, updated_at
         FROM app_preferences
         WHERE sync_status = 'pending' AND key IN (${GLOBAL_PREFERENCE_KEYS.map(() => '?').join(', ')})
         ORDER BY updated_at ASC`,
        ...GLOBAL_PREFERENCE_KEYS
      );

      await pullQuestionsFromServer(db);
      await pullPracticeDataFromServer(db);
      await pullGlobalPreferencesFromServer(db);
      await pullFeedbackFromServer(db);

      await pushPendingRows(db, 'questions', pendingQuestions, [
        'id',
        'subject',
        'exam_type',
        'year',
        'question_text',
        'options',
        'correct_answer',
        'explanation',
        'difficulty',
        'topic',
        'created_at',
      ]);

      await pushPendingRows(db, 'practice_sessions', pendingSessions, [
        'id',
        'user_id',
        'subject',
        'exam_type',
        'is_timed_exam',
        'started_at',
        'completed_at',
        'total_questions',
        'correct_answers',
        'score_percentage',
      ]);

      await pushPendingRows(db, 'user_answers', pendingAnswers, [
        'id',
        'session_id',
        'question_id',
        'selected_answer',
        'is_correct',
        'time_taken',
        'answered_at',
      ]);

      if (pendingGlobalPreferences.length > 0) {
        await requestSupabase('app_config', {
          method: 'POST',
          headers: {
            Prefer: 'resolution=merge-duplicates,return=minimal',
          },
          body: JSON.stringify(
            pendingGlobalPreferences
              .filter((row) => isGlobalPreferenceKey(row.key))
              .map((row) => ({
                key: row.key,
                value: JSON.parse(row.value),
                updated_at: row.updated_at || nowIso(),
              }))
          ),
        });

        await db.runAsync(
          `UPDATE app_preferences
           SET sync_status = 'synced'
           WHERE sync_status = 'pending' AND key IN (${GLOBAL_PREFERENCE_KEYS.map(() => '?').join(', ')})`,
          ...GLOBAL_PREFERENCE_KEYS
        );
      }

      if (pendingFeedback.length > 0) {
        const cloudUserId = await getSupabaseUserId();
        if (cloudUserId) {
          await requestSupabase('feedback_entries', {
            method: 'POST',
            headers: {
              Prefer: 'resolution=merge-duplicates,return=minimal',
            },
            body: JSON.stringify(
              pendingFeedback.map(({ sync_status, ...row }) => ({ ...row, user_id: cloudUserId }))
            ),
          });

          await db.runAsync(
            `UPDATE feedback_entries
             SET sync_status = 'synced'
             WHERE sync_status = 'pending'`
          );
        }
      }

      try {
        await touchUserPresence(db);
      } catch {
        // Presence analytics should never block progress/content sync.
      }
    })()
      .catch(() => {
        // Offline mode is expected, so sync failures should never block the app.
      })
      .finally(() => {
        syncInFlight = null;
      });
  }

  return syncInFlight;
}

export async function getQuestionCounts(filter: PracticeFilter): Promise<Record<string, number>> {
  await initializeRepository();
  const db = await getDatabase();
  const counts: Record<string, number> = {};

  const subjects: Subject[] = [...SUBJECT_KEYS];
  for (const subject of subjects) {
    const params: (string | number)[] = [subject];
    let query = 'SELECT COUNT(*) as count FROM questions WHERE subject = ?';

    if (filter !== 'ALL') {
      query += ' AND exam_type IN (?, ?)';
      params.push(filter, 'BOTH');
    }

    const row = await db.getFirstAsync<{ count: number }>(query, ...params);
    counts[subject] = row?.count ?? 0;
  }

  return counts;
}

export async function getPracticeQuestions(subject: Subject, filter: PracticeFilter): Promise<Question[]> {
  await initializeRepository();
  const db = await getDatabase();
  const params: (string | number)[] = [subject];
  let query = 'SELECT * FROM questions WHERE subject = ?';

  if (filter !== 'ALL') {
    query += ' AND exam_type IN (?, ?)';
    params.push(filter, 'BOTH');
  }

  query += ' ORDER BY created_at ASC, question_text ASC';

  const rows = await db.getAllAsync<QuestionRow>(query, ...params);
  const recentRows = await db.getAllAsync<{ question_id: string }>(
    `SELECT ua.question_id
     FROM user_answers ua
     INNER JOIN practice_sessions ps ON ps.id = ua.session_id
     WHERE ps.subject = ?
     ORDER BY ua.answered_at DESC
     LIMIT 12`,
    subject
  );
  const recentSet = new Set(recentRows.map((item) => item.question_id));
  const normalizedQuestions = uniqueQuestions(rows.map(normalizeQuestion));
  const lessons = await getLessons(subject);
  const supplemented =
    normalizedQuestions.length < 20
      ? uniqueQuestions([
          ...normalizedQuestions,
          ...generateFallbackTopicQuestions(lessons, [subject], [], 20 - normalizedQuestions.length),
        ])
      : normalizedQuestions;

  return supplemented
    .sort((a, b) => {
      const aSeen = recentSet.has(a.id) ? 1 : 0;
      const bSeen = recentSet.has(b.id) ? 1 : 0;
      if (aSeen !== bSeen) return aSeen - bSeen;
      return Math.random() - 0.5;
    });
}

export async function getQuestionTopics(subjects: Subject[], filter: PracticeFilter): Promise<string[]> {
  await initializeRepository();
  const db = await getDatabase();
  const params: string[] = [];
  const conditions: string[] = [];
  let query = 'SELECT DISTINCT topic FROM questions';

  if (subjects.length > 0) {
    const placeholders = subjects.map(() => '?').join(', ');
    conditions.push(`subject IN (${placeholders})`);
    params.push(...subjects);
  }

  if (filter !== 'ALL') {
    conditions.push('exam_type IN (?, ?)');
    params.push(filter, 'BOTH');
  }

  conditions.push("topic IS NOT NULL AND TRIM(topic) != ''");

  if (conditions.length > 0) {
    query += ` WHERE ${conditions.join(' AND ')}`;
  }

  query += ' ORDER BY topic ASC';
  const rows = await db.getAllAsync<{ topic: string }>(query, ...params);
  const questionTopics = rows.map((row) => row.topic.trim()).filter(Boolean);
  const catalogSubjects = subjects.length > 0 ? subjects : SUBJECT_KEYS;
  const catalogTopics = catalogSubjects.flatMap((subject) => SUBJECT_TOPIC_CATALOG[subject] ?? []);
  return Array.from(new Set([...questionTopics, ...catalogTopics])).sort((a, b) => a.localeCompare(b));
}

export async function getCustomPracticeQuestions(
  subjects: Subject[],
  topics: string[],
  filter: PracticeFilter,
  count: number
): Promise<Question[]> {
  await initializeRepository();
  const db = await getDatabase();
  const params: string[] = [];
  const conditions: string[] = [];
  let query = 'SELECT * FROM questions';

  if (subjects.length > 0) {
    const placeholders = subjects.map(() => '?').join(', ');
    conditions.push(`subject IN (${placeholders})`);
    params.push(...subjects);
  }

  if (filter !== 'ALL') {
    conditions.push('exam_type IN (?, ?)');
    params.push(filter, 'BOTH');
  }

  if (topics.length > 0) {
    const placeholders = topics.map(() => '?').join(', ');
    conditions.push(`topic IN (${placeholders})`);
    params.push(...topics);
  }

  if (conditions.length > 0) {
    query += ` WHERE ${conditions.join(' AND ')}`;
  }

  const rows = await db.getAllAsync<QuestionRow>(query, ...params);
  const recentRows = await db.getAllAsync<{ question_id: string }>(
    'SELECT question_id FROM user_answers ORDER BY answered_at DESC LIMIT 20'
  );
  const recentSet = new Set(recentRows.map((item) => item.question_id));

  const normalizedQuestions = uniqueQuestions(rows.map(normalizeQuestion));
  const desiredCount = topics.length > 0 ? Math.max(count, 10) : count;
  let supplemented = normalizedQuestions;
  if (normalizedQuestions.length < desiredCount && topics.length > 0) {
    const subjectLessons = (await getLessons()).filter((lesson) => subjects.length === 0 || subjects.includes(lesson.subject));
    supplemented = uniqueQuestions([
      ...normalizedQuestions,
      ...generateFallbackTopicQuestions(subjectLessons, subjects, topics, desiredCount - normalizedQuestions.length),
    ]);
  }

  return supplemented
    .sort((a, b) => {
      const aSeen = recentSet.has(a.id) ? 1 : 0;
      const bSeen = recentSet.has(b.id) ? 1 : 0;
      if (aSeen !== bSeen) return aSeen - bSeen;
      return Math.random() - 0.5;
    })
    .slice(0, desiredCount);
}

export async function getExamQuestions(subjects: Subject[], examType: ExamType, count: number): Promise<Question[]> {
  await initializeRepository();
  const db = await getDatabase();

  let query = 'SELECT * FROM questions';
  const params: string[] = [];
  const conditions: string[] = [];

  if (subjects.length > 0) {
    const placeholders = subjects.map(() => '?').join(', ');
    conditions.push(`subject IN (${placeholders})`);
    params.push(...subjects);
  }

  if (examType !== 'BOTH') {
    conditions.push('exam_type IN (?, ?)');
    params.push(examType, 'BOTH');
  }

  if (conditions.length > 0) {
    query += ` WHERE ${conditions.join(' AND ')}`;
  }

  const rows = await db.getAllAsync<QuestionRow>(query, ...params);
  const shuffled = uniqueQuestions(rows
    .map(normalizeQuestion))
    .sort(() => Math.random() - 0.5);

  return shuffled.slice(0, count);
}

export async function getJambExamQuestions(subjects: Subject[]): Promise<Question[]> {
  await initializeRepository();
  const db = await getDatabase();
  const normalizedSubjects = subjects.length > 0 ? subjects : ['english', 'mathematics', 'physics', 'chemistry'];
  const orderedSubjects = normalizedSubjects.includes('english')
    ? ['english', ...normalizedSubjects.filter((subject) => subject !== 'english')]
    : [...normalizedSubjects];
  const allocations = orderedSubjects.map((subject, index) => ({
    subject,
    count: index === 0 && subject === 'english' ? 60 : 40,
  }));

  const selectedQuestions: Question[] = [];

  for (const allocation of allocations) {
    const rows = await db.getAllAsync<QuestionRow>(
      'SELECT * FROM questions WHERE subject = ? AND exam_type IN (?, ?) ',
      allocation.subject,
      'JAMB',
      'BOTH'
    );
    const pool = uniqueQuestions(rows.map(normalizeQuestion)).sort(() => Math.random() - 0.5);
    selectedQuestions.push(...pool.slice(0, allocation.count));
  }

  return selectedQuestions;
}

export async function getLessons(subject?: Subject): Promise<Lesson[]> {
  await initializeRepository();
  const db = await getDatabase();

  const rows = subject
    ? await db.getAllAsync<LessonRow>(
        'SELECT * FROM lessons WHERE subject = ? ORDER BY is_featured DESC, title ASC',
        subject
      )
    : await db.getAllAsync<LessonRow>(
        'SELECT * FROM lessons ORDER BY is_featured DESC, title ASC'
      );

  return sortLessonsByCurriculum(
    mergeCatalogLessons(rows.map(normalizeLesson))
  );
}

export async function getFeaturedLessons(limit = 4): Promise<Lesson[]> {
  const lessons = await getLessons();
  return lessons.filter((lesson) => lesson.is_featured).slice(0, limit);
}

export async function getLessonById(lessonId: string): Promise<Lesson | null> {
  const lessons = await getLessons();
  return lessons.find((lesson) => lesson.id === lessonId) ?? null;
}

export async function toggleLessonBookmark(lessonId: string): Promise<boolean> {
  const preferences = await getAppPreferences();
  const existing = new Set(preferences.bookmarked_lesson_ids ?? []);
  const nextIsBookmarked = !existing.has(lessonId);
  if (nextIsBookmarked) {
    existing.add(lessonId);
  } else {
    existing.delete(lessonId);
  }
  await updateAppPreferences({
    bookmarked_lesson_ids: Array.from(existing),
  });
  return nextIsBookmarked;
}

export async function getBookmarkedLessons(): Promise<Lesson[]> {
  const preferences = await getAppPreferences();
  const lessons = await getLessons();
  const bookmarked = new Set(preferences.bookmarked_lesson_ids ?? []);
  return lessons.filter((lesson) => bookmarked.has(lesson.id));
}

export async function getLearningOverview(): Promise<LearningOverview> {
  const lessons = await getLessons();
  const lessonsBySubject = createSubjectRecord(0);

  for (const lesson of lessons) {
    lessonsBySubject[lesson.subject] += 1;
  }

  return {
    totalLessons: lessons.length,
    featuredLessons: lessons.filter((lesson) => lesson.is_featured).slice(0, 4),
    lessonsBySubject,
  };
}

export async function createLesson(input: LessonDraft): Promise<Lesson> {
  await initializeRepository();
  const db = await getDatabase();
  const normalized = normalizeLessonDraft(input);
  const lesson: Lesson = {
    id: createId('lesson'),
    ...normalized,
    created_at: nowIso(),
  };

  await db.runAsync(
    `INSERT INTO lessons (
      id, subject, title, summary, topic, content, content_mode, structured_content, estimated_minutes, level, is_featured, created_at
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    lesson.id,
    lesson.subject,
    lesson.title,
    lesson.summary,
    lesson.topic,
    lesson.content,
    lesson.content_mode ?? null,
    JSON.stringify(lesson.structured_content ?? null),
    lesson.estimated_minutes,
    lesson.level,
    lesson.is_featured ? 1 : 0,
    lesson.created_at
  );

  return lesson;
}

export async function updateLesson(lessonId: string, input: LessonDraft): Promise<Lesson | null> {
  await initializeRepository();
  const db = await getDatabase();
  const existing = await db.getFirstAsync<LessonRow>('SELECT * FROM lessons WHERE id = ?', lessonId);
  if (!existing) {
    return null;
  }
  const normalized = normalizeLessonDraft(input);

  await db.runAsync(
    `UPDATE lessons
      SET subject = ?, title = ?, summary = ?, topic = ?, content = ?, content_mode = ?, structured_content = ?, estimated_minutes = ?, level = ?, is_featured = ?
      WHERE id = ?`,
    normalized.subject,
    normalized.title,
    normalized.summary,
    normalized.topic,
    normalized.content,
    normalized.content_mode ?? null,
    JSON.stringify(normalized.structured_content ?? null),
    normalized.estimated_minutes,
    normalized.level,
    normalized.is_featured ? 1 : 0,
    lessonId
  );

  return {
    ...normalizeLesson(existing),
    ...normalized,
  };
}

export async function deleteLesson(lessonId: string): Promise<void> {
  await initializeRepository();
  const db = await getDatabase();
  await db.runAsync('DELETE FROM lessons WHERE id = ?', lessonId);
}

export async function importLessons(lessonDrafts: LessonDraft[]): Promise<number> {
  for (const draft of lessonDrafts) {
    await createLesson(draft);
  }
  return lessonDrafts.length;
}

export async function exportLessonBank(): Promise<Lesson[]> {
  return getLessons();
}

export async function getFlashcards(subject?: Subject): Promise<Flashcard[]> {
  await initializeRepository();
  const db = await getDatabase();
  const rows = subject
    ? await db.getAllAsync<FlashcardRow>('SELECT * FROM flashcards WHERE subject = ? ORDER BY topic ASC, prompt ASC', subject)
    : await db.getAllAsync<FlashcardRow>('SELECT * FROM flashcards ORDER BY topic ASC, prompt ASC');
  return rows;
}

export async function getFlashcardById(flashcardId: string): Promise<Flashcard | null> {
  await initializeRepository();
  const db = await getDatabase();
  const row = await db.getFirstAsync<FlashcardRow>('SELECT * FROM flashcards WHERE id = ?', flashcardId);
  return row ?? null;
}

export async function toggleFlashcardBookmark(flashcardId: string): Promise<boolean> {
  const preferences = await getAppPreferences();
  const existing = new Set(preferences.bookmarked_flashcard_ids ?? []);
  const nextIsBookmarked = !existing.has(flashcardId);
  if (nextIsBookmarked) {
    existing.add(flashcardId);
  } else {
    existing.delete(flashcardId);
  }
  await updateAppPreferences({
    bookmarked_flashcard_ids: Array.from(existing),
  });
  return nextIsBookmarked;
}

export async function toggleRecoveredQuestion(questionId: string): Promise<boolean> {
  const preferences = await getAppPreferences();
  const existing = new Set(preferences.recovered_question_ids ?? []);
  const nextIsRecovered = !existing.has(questionId);
  if (nextIsRecovered) {
    existing.add(questionId);
  } else {
    existing.delete(questionId);
  }
  await updateAppPreferences({
    recovered_question_ids: Array.from(existing),
  });
  return nextIsRecovered;
}

export async function getBookmarkedFlashcards(): Promise<Flashcard[]> {
  const preferences = await getAppPreferences();
  const cards = await getFlashcards();
  const bookmarked = new Set(preferences.bookmarked_flashcard_ids ?? []);
  return cards.filter((card) => bookmarked.has(card.id));
}

export async function getAllFlashcards(): Promise<Flashcard[]> {
  return getFlashcards();
}

export async function createFlashcard(input: FlashcardDraft): Promise<Flashcard> {
  await initializeRepository();
  const db = await getDatabase();
  const flashcard: Flashcard = {
    id: createId('flashcard'),
    subject: input.subject,
    topic: input.topic.trim(),
    prompt: input.prompt.trim(),
    answer: input.answer.trim(),
    hint: input.hint?.trim() || null,
    difficulty: input.difficulty,
    created_at: nowIso(),
  };

  await db.runAsync(
    `INSERT INTO flashcards (
      id, subject, topic, prompt, answer, hint, difficulty, created_at
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
    flashcard.id,
    flashcard.subject,
    flashcard.topic,
    flashcard.prompt,
    flashcard.answer,
    flashcard.hint,
    flashcard.difficulty,
    flashcard.created_at
  );

  return flashcard;
}

export async function updateFlashcard(flashcardId: string, input: FlashcardDraft): Promise<Flashcard | null> {
  await initializeRepository();
  const db = await getDatabase();
  const existing = await db.getFirstAsync<FlashcardRow>('SELECT * FROM flashcards WHERE id = ?', flashcardId);
  if (!existing) {
    return null;
  }

  await db.runAsync(
    `UPDATE flashcards
      SET subject = ?, topic = ?, prompt = ?, answer = ?, hint = ?, difficulty = ?
      WHERE id = ?`,
    input.subject,
    input.topic.trim(),
    input.prompt.trim(),
    input.answer.trim(),
    input.hint?.trim() || null,
    input.difficulty,
    flashcardId
  );

  return {
    ...existing,
    ...input,
    topic: input.topic.trim(),
    prompt: input.prompt.trim(),
    answer: input.answer.trim(),
    hint: input.hint?.trim() || null,
  };
}

export async function deleteFlashcard(flashcardId: string): Promise<void> {
  await initializeRepository();
  const db = await getDatabase();
  await db.runAsync('DELETE FROM flashcards WHERE id = ?', flashcardId);
}

export async function importFlashcards(flashcardDrafts: FlashcardDraft[]): Promise<number> {
  for (const draft of flashcardDrafts) {
    await createFlashcard(draft);
  }
  return flashcardDrafts.length;
}

export async function exportFlashcardBank(): Promise<Flashcard[]> {
  return getAllFlashcards();
}

export async function getFlashcardOverview(): Promise<FlashcardOverview> {
  await initializeRepository();
  const db = await getDatabase();
  const featuredRows = await db.getAllAsync<FlashcardRow>('SELECT * FROM flashcards ORDER BY created_at ASC LIMIT 4');
  const subjects: Subject[] = [...SUBJECT_KEYS];
  const cardsBySubject = createSubjectRecord(0);

  for (const subject of subjects) {
    const row = await db.getFirstAsync<{ count: number }>('SELECT COUNT(*) as count FROM flashcards WHERE subject = ?', subject);
    cardsBySubject[subject] = row?.count ?? 0;
  }

  const totalRow = await db.getFirstAsync<{ count: number }>('SELECT COUNT(*) as count FROM flashcards');

  return {
    totalCards: totalRow?.count ?? 0,
    cardsBySubject,
    featuredCards: featuredRows,
  };
}

export async function createQuestion(input: QuestionDraft): Promise<Question> {
  await initializeRepository();
  const db = await getDatabase();
  const timestamp = nowIso();
  const question: Question = {
    id: createId('question'),
    ...input,
    created_at: timestamp,
  };

  await db.runAsync(
    `INSERT INTO questions (
      id, subject, exam_type, year, question_text, options, correct_answer, explanation, difficulty, topic, created_at, sync_status, updated_at
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    question.id,
    question.subject,
    question.exam_type,
    question.year,
    question.question_text,
    JSON.stringify(question.options),
    question.correct_answer,
    question.explanation,
    question.difficulty,
    question.topic,
    question.created_at,
    'pending',
    timestamp
  );

  void syncWithServer();
  return question;
}

export async function getAllQuestions(): Promise<Question[]> {
  await initializeRepository();
  const db = await getDatabase();
  const rows = await db.getAllAsync<QuestionRow>('SELECT * FROM questions ORDER BY created_at DESC');
  return rows.map(normalizeQuestion);
}

export async function updateQuestion(questionId: string, input: QuestionDraft): Promise<Question | null> {
  await initializeRepository();
  const db = await getDatabase();
  const existing = await db.getFirstAsync<QuestionRow>('SELECT * FROM questions WHERE id = ?', questionId);
  if (!existing) {
    return null;
  }

  const timestamp = nowIso();
  await db.runAsync(
    `UPDATE questions
      SET subject = ?, exam_type = ?, year = ?, question_text = ?, options = ?, correct_answer = ?, explanation = ?, difficulty = ?, topic = ?, sync_status = 'pending', updated_at = ?
      WHERE id = ?`,
    input.subject,
    input.exam_type,
    input.year,
    input.question_text,
    JSON.stringify(input.options),
    input.correct_answer,
    input.explanation,
    input.difficulty,
    input.topic,
    timestamp,
    questionId
  );

  void syncWithServer();
  return {
    id: questionId,
    ...input,
    created_at: existing.created_at,
  };
}

export async function deleteQuestion(questionId: string): Promise<void> {
  await initializeRepository();
  const db = await getDatabase();
  await db.runAsync('DELETE FROM user_answers WHERE question_id = ?', questionId);
  await db.runAsync('DELETE FROM questions WHERE id = ?', questionId);
}

export async function importQuestions(questionDrafts: QuestionDraft[]): Promise<number> {
  for (const draft of questionDrafts) {
    await createQuestion(draft);
  }
  return questionDrafts.length;
}

export async function exportQuestionBank(): Promise<Question[]> {
  return getAllQuestions();
}

export async function toggleQuestionBookmark(questionId: string): Promise<boolean> {
  await initializeRepository();
  const db = await getDatabase();
  const existing = await db.getFirstAsync<{ question_id: string }>('SELECT question_id FROM bookmarks WHERE question_id = ?', questionId);
  if (existing) {
    await db.runAsync('DELETE FROM bookmarks WHERE question_id = ?', questionId);
    return false;
  }

  await db.runAsync('INSERT INTO bookmarks (question_id, created_at) VALUES (?, ?)', questionId, nowIso());
  return true;
}

export async function saveQuestionBookmarks(questionIds: string[]): Promise<void> {
  await initializeRepository();
  const db = await getDatabase();
  for (const questionId of questionIds) {
    await db.runAsync('INSERT OR IGNORE INTO bookmarks (question_id, created_at) VALUES (?, ?)', questionId, nowIso());
  }
}

export async function createPracticeSession(input: {
  subject: Subject | null;
  examType: ExamType | 'ALL' | null;
  isTimedExam: boolean;
  totalQuestions: number;
}): Promise<PracticeSession> {
  await initializeRepository();
  const db = await getDatabase();
  const timestamp = nowIso();
  const session: PracticeSessionRow = {
    id: createId('session'),
    user_id: await getActiveUserId(db),
    subject: input.subject,
    exam_type: input.examType === 'ALL' ? null : input.examType,
    is_timed_exam: input.isTimedExam ? 1 : 0,
    started_at: timestamp,
    completed_at: null,
    total_questions: input.totalQuestions,
    correct_answers: 0,
    score_percentage: 0,
    sync_status: 'pending',
    updated_at: timestamp,
  };

  await db.runAsync(
    `INSERT INTO practice_sessions (
      id, user_id, subject, exam_type, is_timed_exam, started_at, completed_at, total_questions, correct_answers, score_percentage, sync_status, updated_at
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    session.id,
    session.user_id,
    session.subject,
    session.exam_type,
    session.is_timed_exam,
    session.started_at,
    session.completed_at,
    session.total_questions,
    session.correct_answers,
    session.score_percentage,
    session.sync_status,
    session.updated_at
  );

  void syncWithServer();

  return {
    ...session,
    is_timed_exam: session.is_timed_exam === 1,
  };
}

export async function saveUserAnswer(input: {
  sessionId: string;
  questionId: string;
  selectedAnswer: string | null;
  isCorrect: boolean;
  timeTaken?: number;
}): Promise<void> {
  await initializeRepository();
  const db = await getDatabase();
  const answerId = createId('answer');
  const timestamp = nowIso();

  await db.runAsync(
    `INSERT INTO user_answers (
      id, session_id, question_id, selected_answer, is_correct, time_taken, answered_at, sync_status, updated_at
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    answerId,
    input.sessionId,
    input.questionId,
    input.selectedAnswer,
    input.isCorrect ? 1 : 0,
    input.timeTaken ?? 0,
    timestamp,
    'pending',
    timestamp
  );

  void syncWithServer();
}

export async function completePracticeSession(sessionId: string, correctAnswers: number, totalQuestions: number): Promise<void> {
  await initializeRepository();
  const db = await getDatabase();
  const score = totalQuestions > 0 ? Math.round((correctAnswers / totalQuestions) * 100) : 0;
  const timestamp = nowIso();

  await db.runAsync(
    `UPDATE practice_sessions
      SET completed_at = ?, correct_answers = ?, score_percentage = ?, sync_status = 'pending', updated_at = ?
      WHERE id = ?`,
    timestamp,
    correctAnswers,
    score,
    timestamp,
    sessionId
  );

  void syncWithServer();
}

export async function getRecentCompletedSessions(limit = 5): Promise<PracticeSession[]> {
  await initializeRepository();
  const db = await getDatabase();
  const activeUserId = await getActiveUserId(db);
  const rows = await db.getAllAsync<PracticeSessionRow>(
    `SELECT * FROM practice_sessions
      WHERE user_id = ? AND completed_at IS NOT NULL
      ORDER BY completed_at DESC
      LIMIT ?`,
    activeUserId,
    limit
  );

  return rows.map((row) => ({
    ...row,
    is_timed_exam: !!row.is_timed_exam,
  }));
}

export async function getCompletedSessions(): Promise<PracticeSession[]> {
  await initializeRepository();
  const db = await getDatabase();
  const activeUserId = await getActiveUserId(db);
  const rows = await db.getAllAsync<PracticeSessionRow>(
    `SELECT * FROM practice_sessions
      WHERE user_id = ? AND completed_at IS NOT NULL
      ORDER BY completed_at DESC`,
    activeUserId
  );

  return rows.map((row) => ({
    ...row,
    is_timed_exam: !!row.is_timed_exam,
  }));
}

export async function getQuestionsByIds(questionIds: string[]): Promise<Question[]> {
  await initializeRepository();
  const db = await getDatabase();
  const ordered = await Promise.all(
    questionIds.map((questionId) => db.getFirstAsync<QuestionRow>('SELECT * FROM questions WHERE id = ?', questionId))
  );
  return ordered.filter(Boolean).map((row) => normalizeQuestion(row as QuestionRow));
}

export async function getActiveExamSession(): Promise<ActiveExamSession | null> {
  const preferences = await getAppPreferences();
  return preferences.active_exam_session ?? null;
}

export async function updateActiveExamSession(session: ActiveExamSession | null): Promise<AppPreferences> {
  return updateAppPreferences({ active_exam_session: session });
}

export async function getSessionResults(sessionId: string): Promise<{
  session: PracticeSession | null;
  answers: Array<UserAnswer & { question: Question | null }>;
}> {
  await initializeRepository();
  const db = await getDatabase();
  const sessionRow = await db.getFirstAsync<PracticeSessionRow>(
    'SELECT * FROM practice_sessions WHERE id = ?',
    sessionId
  );
  const answerRows = await db.getAllAsync<UserAnswerRow>('SELECT * FROM user_answers WHERE session_id = ?', sessionId);

  const answers = await Promise.all(
    answerRows.map(async (answer) => {
      const questionRow = await db.getFirstAsync<QuestionRow>('SELECT * FROM questions WHERE id = ?', answer.question_id);
      return {
        ...answer,
        is_correct: !!answer.is_correct,
        question: questionRow ? normalizeQuestion(questionRow) : null,
      };
    })
  );

  return {
    session: sessionRow
      ? {
          ...sessionRow,
          is_timed_exam: !!sessionRow.is_timed_exam,
        }
      : null,
    answers,
  };
}

export async function getSyncOverview(): Promise<SyncOverview> {
  await initializeRepository();
  const db = await getDatabase();
  const [
    questionCount,
    sessionCount,
    completedSessionCount,
    pendingQuestionCount,
    pendingConfigCount,
    pendingSessionCount,
    pendingAnswerCount,
    latestSession,
  ] = await Promise.all([
    db.getFirstAsync<{ count: number }>('SELECT COUNT(*) as count FROM questions'),
    db.getFirstAsync<{ count: number }>('SELECT COUNT(*) as count FROM practice_sessions'),
    db.getFirstAsync<{ count: number }>('SELECT COUNT(*) as count FROM practice_sessions WHERE completed_at IS NOT NULL'),
    db.getFirstAsync<{ count: number }>("SELECT COUNT(*) as count FROM questions WHERE sync_status = 'pending'"),
    db.getFirstAsync<{ count: number }>(
      `SELECT COUNT(*) as count FROM app_preferences WHERE sync_status = 'pending' AND key IN (${GLOBAL_PREFERENCE_KEYS.map(() => '?').join(', ')})`,
      ...GLOBAL_PREFERENCE_KEYS
    ),
    db.getFirstAsync<{ count: number }>("SELECT COUNT(*) as count FROM practice_sessions WHERE sync_status = 'pending'"),
    db.getFirstAsync<{ count: number }>("SELECT COUNT(*) as count FROM user_answers WHERE sync_status = 'pending'"),
    db.getFirstAsync<{ completed_at: string | null }>('SELECT completed_at FROM practice_sessions WHERE completed_at IS NOT NULL ORDER BY completed_at DESC LIMIT 1'),
  ]);

  return {
    totalQuestions: questionCount?.count ?? 0,
    totalSessions: sessionCount?.count ?? 0,
    completedSessions: completedSessionCount?.count ?? 0,
    pendingQuestionSync: pendingQuestionCount?.count ?? 0,
    pendingConfigSync: pendingConfigCount?.count ?? 0,
    pendingSessionSync: pendingSessionCount?.count ?? 0,
    pendingAnswerSync: pendingAnswerCount?.count ?? 0,
    lastCompletedAt: latestSession?.completed_at ?? null,
  };
}

export async function getAdminOverview(): Promise<AdminOverview> {
  await initializeRepository();
  const db = await getDatabase();
  const [
    latestQuestionRows,
    lessonCountRow,
    flashcardCountRow,
    latestQuestionUpdateRow,
    latestLessonUpdateRow,
    latestFlashcardUpdateRow,
    latestConfigUpdateRow,
    preferences,
  ] = await Promise.all([
    db.getAllAsync<QuestionRow>('SELECT * FROM questions ORDER BY created_at DESC LIMIT 5'),
    db.getFirstAsync<{ count: number }>('SELECT COUNT(*) as count FROM lessons'),
    db.getFirstAsync<{ count: number }>('SELECT COUNT(*) as count FROM flashcards'),
    db.getFirstAsync<{ updated_at: string | null }>('SELECT updated_at FROM questions ORDER BY updated_at DESC LIMIT 1'),
    db.getFirstAsync<{ created_at: string | null }>('SELECT created_at FROM lessons ORDER BY created_at DESC LIMIT 1'),
    db.getFirstAsync<{ created_at: string | null }>('SELECT created_at FROM flashcards ORDER BY created_at DESC LIMIT 1'),
    db.getFirstAsync<{ updated_at: string | null }>(
      `SELECT updated_at FROM app_preferences WHERE key IN (${GLOBAL_PREFERENCE_KEYS.map(() => '?').join(', ')}) ORDER BY updated_at DESC LIMIT 1`,
      ...GLOBAL_PREFERENCE_KEYS
    ),
    getAppPreferences(),
  ]);

  const subjects: Subject[] = [...SUBJECT_KEYS];
  const questionsBySubject = createSubjectRecord(0);
  const sessionsBySubject = createSubjectRecord(0);

  for (const subject of subjects) {
    const questionRow = await db.getFirstAsync<{ count: number }>('SELECT COUNT(*) as count FROM questions WHERE subject = ?', subject);
    const sessionRow = await db.getFirstAsync<{ count: number }>('SELECT COUNT(*) as count FROM practice_sessions WHERE subject = ?', subject);
    questionsBySubject[subject] = questionRow?.count ?? 0;
    sessionsBySubject[subject] = sessionRow?.count ?? 0;
  }

  return {
    sync: await getSyncOverview(),
    questionsBySubject,
    sessionsBySubject,
    latestQuestions: latestQuestionRows.map(normalizeQuestion),
    usage: await getAdminUsageOverview(),
    totalLessons: lessonCountRow?.count ?? 0,
    totalFlashcards: flashcardCountRow?.count ?? 0,
    totalCmsPages: preferences.cms_pages?.length ?? 0,
    publishedCmsPages: (preferences.cms_pages ?? []).filter((page) => page.published).length,
    lastContentUpdateAt: [latestQuestionUpdateRow?.updated_at, latestLessonUpdateRow?.created_at, latestFlashcardUpdateRow?.created_at, latestConfigUpdateRow?.updated_at]
      .filter(Boolean)
      .sort()
      .at(-1) ?? null,
  };
}

export async function getReviewOverview(): Promise<ReviewOverview> {
  await initializeRepository();
  const db = await getDatabase();
  const preferences = await getAppPreferences();
  const bookmarkedRows = await db.getAllAsync<QuestionRow>(
    `SELECT q.* FROM bookmarks b
      JOIN questions q ON q.id = b.question_id
      ORDER BY b.created_at DESC`
  );
  const missedRows = await db.getAllAsync<QuestionRow>(
    `SELECT DISTINCT q.* FROM user_answers ua
      JOIN questions q ON q.id = ua.question_id
      WHERE ua.is_correct = 0
      ORDER BY q.created_at DESC`
  );
  const bookmarkedLessons = await Promise.all(
    normalizeBookmarkIds(preferences.bookmarked_lesson_ids).map((lessonId) => getLessonById(lessonId))
  );
  const bookmarkedFlashcards = await Promise.all(
    normalizeBookmarkIds(preferences.bookmarked_flashcard_ids).map((flashcardId) => getFlashcardById(flashcardId))
  );

  return {
    bookmarkedQuestions: bookmarkedRows.map(normalizeQuestion),
    bookmarkedLessons: bookmarkedLessons.filter(Boolean) as Lesson[],
    bookmarkedFlashcards: bookmarkedFlashcards.filter(Boolean) as Flashcard[],
    missedQuestions: missedRows.map(normalizeQuestion),
    totalBookmarks: bookmarkedRows.length + bookmarkedLessons.filter(Boolean).length + bookmarkedFlashcards.filter(Boolean).length,
    totalLessonBookmarks: bookmarkedLessons.filter(Boolean).length,
    totalFlashcardBookmarks: bookmarkedFlashcards.filter(Boolean).length,
    totalMissed: missedRows.length,
  };
}

export async function getMistakeBankOverview(): Promise<MistakeBankOverview> {
  await initializeRepository();
  const db = await getDatabase();
  const [preferences, adaptiveOverview, questionRows, answerRows] = await Promise.all([
    getAppPreferences(),
    getAdaptiveOverview(),
    db.getAllAsync<QuestionRow>('SELECT * FROM questions'),
    db.getAllAsync<UserAnswerRow>('SELECT * FROM user_answers WHERE is_correct = 0 ORDER BY answered_at DESC'),
  ]);

  const questionMap = new Map(questionRows.map((row) => [row.id, normalizeQuestion(row)]));
  const recovered = new Set(preferences.recovered_question_ids ?? []);
  const missedCountMap = new Map<string, number>();

  for (const answer of answerRows) {
    missedCountMap.set(answer.question_id, (missedCountMap.get(answer.question_id) ?? 0) + 1);
  }

  const activeMistakes = Array.from(missedCountMap.entries())
    .map(([questionId, missedCount]) => {
      const question = questionMap.get(questionId);
      if (!question) return null;
      return {
        question,
        missedCount,
        topic: question.topic ?? null,
        subject: question.subject,
        mastered: recovered.has(questionId),
      };
    })
    .filter(Boolean)
    .sort((a, b) => (b?.missedCount ?? 0) - (a?.missedCount ?? 0)) as MistakeBankOverview['activeMistakes'];

  const unresolved = activeMistakes.filter((item) => !item.mastered);
  const weakest = adaptiveOverview.weakTopics[0];
  const focusMessage = unresolved[0]
    ? `Start with ${unresolved[0].topic ?? 'this missed concept'} in ${unresolved[0].subject}. Keep retesting it until you can mark it as recovered.`
    : weakest
      ? `Your biggest weak area is ${weakest.topic}. Open a focused practice session and turn it into a mastered topic.`
      : 'Every wrong answer you make will appear here until you work it back into mastery.';

  return {
    activeMistakes: unresolved,
    masteredCount: activeMistakes.filter((item) => item.mastered).length,
    weakTopics: adaptiveOverview.weakTopics,
    focusMessage,
  };
}

export async function createFeedbackEntry(input: Omit<FeedbackEntry, 'id' | 'created_at'>): Promise<FeedbackEntry> {
  await initializeRepository();
  const db = await getDatabase();
  const entry: FeedbackEntry = {
    id: createId('feedback'),
    message: input.message.trim(),
    category: input.category,
    rating: Math.max(1, Math.min(5, input.rating)),
    created_at: nowIso(),
  };
  await db.runAsync(
    'INSERT INTO feedback_entries (id, message, category, rating, created_at, sync_status, updated_at) VALUES (?, ?, ?, ?, ?, ?, ?)',
    entry.id,
    entry.message,
    entry.category,
    entry.rating,
    entry.created_at,
    'pending',
    entry.created_at
  );
  void syncWithServer();
  return entry;
}

export async function getFeedbackEntries(): Promise<FeedbackEntry[]> {
  await initializeRepository();
  const db = await getDatabase();
  const rows = await db.getAllAsync<FeedbackEntry>('SELECT id, message, category, rating, created_at FROM feedback_entries ORDER BY created_at DESC');
  return rows;
}

export async function getAppPreferences(): Promise<AppPreferences> {
  await initializeRepository();
  const db = await getDatabase();
  void syncWithServer();
  const rows = await db.getAllAsync<AppPreferenceRow>('SELECT key, value, sync_status, updated_at FROM app_preferences');
  const preferences = { ...DEFAULT_PREFERENCES };
  for (const row of rows) {
    (preferences as Record<string, unknown>)[row.key] = JSON.parse(row.value);
  }
  preferences.enabled_subjects = mergeEnabledSubjects(preferences.enabled_subjects);
  preferences.bookmarked_lesson_ids = normalizeBookmarkIds(preferences.bookmarked_lesson_ids);
  preferences.bookmarked_flashcard_ids = normalizeBookmarkIds(preferences.bookmarked_flashcard_ids);
  preferences.recovered_question_ids = normalizeBookmarkIds(preferences.recovered_question_ids);
  preferences.weak_topic_notes = normalizeWeakTopicNotes(preferences.weak_topic_notes);
  preferences.cms_pages = normalizeCustomPages(preferences.cms_pages);
  preferences.education_config = normalizeEducationConfig(preferences.education_config);
  preferences.last_custom_practice_setup = normalizeCustomPracticeSetup(preferences.last_custom_practice_setup);
  return preferences;
}

export async function getEducationConfig() {
  const preferences = await getAppPreferences();
  return normalizeEducationConfig(preferences.education_config);
}

export async function updateEducationConfig(education_config: AppPreferences['education_config']) {
  const normalized = normalizeEducationConfig(education_config);
  await updateAppPreferences({ education_config: normalized });
  return normalized;
}

export async function getWeakTopicNotes(filters?: { subject?: Subject; topic?: string }): Promise<WeakTopicNote[]> {
  const preferences = await getAppPreferences();
  return (preferences.weak_topic_notes ?? []).filter((note) => {
    if (filters?.subject && note.subject !== filters.subject) {
      return false;
    }
    if (filters?.topic && note.topic !== filters.topic) {
      return false;
    }
    return true;
  });
}

export async function saveWeakTopicNote(input: {
  id?: string;
  subject: Subject;
  topic: string;
  title: string;
  body: string;
}): Promise<WeakTopicNote> {
  const preferences = await getAppPreferences();
  const timestamp = nowIso();
  const existingNotes = preferences.weak_topic_notes ?? [];
  const existing = input.id ? existingNotes.find((note) => note.id === input.id) : undefined;
  const nextNote: WeakTopicNote = {
    id: input.id ?? createId('weak-note'),
    subject: input.subject,
    topic: normalizeMojibake(input.topic.trim()),
    title: normalizeMojibake(input.title.trim()) || normalizeMojibake(input.topic.trim()),
    body: normalizeMojibake(input.body.trim()),
    created_at: existing?.created_at ?? timestamp,
    updated_at: timestamp,
  };
  await updateAppPreferences({
    weak_topic_notes: [nextNote, ...existingNotes.filter((note) => note.id !== nextNote.id)],
  });
  return nextNote;
}

export async function deleteWeakTopicNote(noteId: string): Promise<void> {
  const preferences = await getAppPreferences();
  await updateAppPreferences({
    weak_topic_notes: (preferences.weak_topic_notes ?? []).filter((note) => note.id !== noteId),
  });
}

export async function getCustomPages(options?: {
  placement?: CustomPage['placement'];
  publishedOnly?: boolean;
  navigationOnly?: boolean;
}): Promise<CustomPage[]> {
  const preferences = await getAppPreferences();
  return (preferences.cms_pages ?? [])
    .filter((page) => (options?.placement ? page.placement === options.placement : true))
    .filter((page) => (options?.publishedOnly ? page.published : true))
    .filter((page) => (options?.navigationOnly ? page.show_in_navigation : true))
    .sort((a, b) => a.title.localeCompare(b.title));
}

export async function getCustomPageBySlug(slug: string): Promise<CustomPage | null> {
  const pages = await getCustomPages();
  return pages.find((page) => page.slug === slug) ?? null;
}

export async function createCustomPage(input: CustomPageDraft): Promise<CustomPage> {
  const preferences = await getAppPreferences();
  const page: CustomPage = normalizeCustomPage({
    id: createId('custom-page'),
    created_at: nowIso(),
    ...normalizeCustomPageDraft(input),
  });
  await updateAppPreferences({
    cms_pages: [page, ...(preferences.cms_pages ?? [])],
  });
  return page;
}

export async function updateCustomPage(pageId: string, input: CustomPageDraft): Promise<CustomPage | null> {
  const preferences = await getAppPreferences();
  const existing = (preferences.cms_pages ?? []).find((page) => page.id === pageId);
  if (!existing) {
    return null;
  }

  const updated = normalizeCustomPage({
    ...existing,
    ...normalizeCustomPageDraft(input),
  });

  await updateAppPreferences({
    cms_pages: (preferences.cms_pages ?? []).map((page) => (page.id === pageId ? updated : page)),
  });
  return updated;
}

export async function deleteCustomPage(pageId: string): Promise<void> {
  const preferences = await getAppPreferences();
  await updateAppPreferences({
    cms_pages: (preferences.cms_pages ?? []).filter((page) => page.id !== pageId),
  });
}

export async function updateAppPreferences(update: Partial<AppPreferences>): Promise<AppPreferences> {
  await initializeRepository();
  const db = await getDatabase();
  const timestamp = nowIso();
  for (const [key, value] of Object.entries(update)) {
    await db.runAsync(
      'INSERT OR REPLACE INTO app_preferences (key, value, sync_status, updated_at) VALUES (?, ?, ?, ?)',
      key,
      JSON.stringify(value),
      isGlobalPreferenceKey(key) ? 'pending' : 'synced',
      timestamp
    );
  }
  void syncWithServer();
  return getAppPreferences();
}

export async function getCurrentUserId(): Promise<string> {
  await initializeRepository();
  const db = await getDatabase();
  return getActiveUserId(db);
}

export async function linkProgressToCloudUser(cloudUserId: string, email: string | null): Promise<void> {
  await initializeRepository();
  const db = await getDatabase();
  const previousUserId = await ensureLocalUserId(db);
  const timestamp = nowIso();

  await db.runAsync(
    'INSERT OR REPLACE INTO app_preferences (key, value, sync_status, updated_at) VALUES (?, ?, ?, ?)',
    'cloud_user_id',
    JSON.stringify(cloudUserId),
    'synced',
    timestamp
  );
  await db.runAsync(
    'INSERT OR REPLACE INTO app_preferences (key, value, sync_status, updated_at) VALUES (?, ?, ?, ?)',
    'cloud_user_email',
    JSON.stringify(email),
    'synced',
    timestamp
  );
  await db.runAsync(
      `UPDATE practice_sessions
        SET user_id = ?, sync_status = 'pending', updated_at = ?
        WHERE user_id = ?`,
      cloudUserId,
      timestamp,
      previousUserId
    );
}

export async function getAdminUsageOverview(): Promise<AdminUsageOverview> {
  await initializeRepository();
  try {
    const rows = await requestSupabase<UserPresenceRecord[]>(
      'user_presence?select=user_id,email,display_name,last_seen_at,last_sync_at,total_completed_sessions,created_at&order=last_seen_at.desc'
    );
    const today = new Date();
    const startOfDay = new Date(today.getFullYear(), today.getMonth(), today.getDate()).getTime();
    return {
      totalUsers: rows.length,
      activeToday: rows.filter((row) => new Date(row.last_seen_at).getTime() >= startOfDay).length,
      totalCompletedSessions: rows.reduce((sum, row) => sum + (row.total_completed_sessions ?? 0), 0),
      recentUsers: rows.slice(0, 8),
    };
  } catch {
    return {
      totalUsers: 0,
      activeToday: 0,
      totalCompletedSessions: 0,
      recentUsers: [],
    };
  }
}

export async function canReachServer(): Promise<boolean> {
  try {
    await requestSupabase('app_config?select=key&limit=1');
    return true;
  } catch {
    return false;
  }
}

export async function resetAppPreferences(): Promise<AppPreferences> {
  await initializeRepository();
  const db = await getDatabase();
  const resetPreferences: AppPreferences = { ...DEFAULT_PREFERENCES, onboarding_completed: true };
  const timestamp = nowIso();
  for (const [key, value] of Object.entries(resetPreferences)) {
    await db.runAsync(
      'INSERT OR REPLACE INTO app_preferences (key, value, sync_status, updated_at) VALUES (?, ?, ?, ?)',
      key,
      JSON.stringify(value),
      isGlobalPreferenceKey(key) ? 'pending' : 'synced',
      timestamp
    );
  }
  void syncWithServer();
  return getAppPreferences();
}

export async function getStudyInsights(): Promise<StudyInsights> {
  await initializeRepository();
  const preferences = await getAppPreferences();
  const sessions = await getCompletedSessions();
  const today = new Date();
  const dayStart = new Date(today.getFullYear(), today.getMonth(), today.getDate());
  const weekStart = new Date(dayStart);
  const jsDay = weekStart.getDay();
  const offset = jsDay === 0 ? 6 : jsDay - 1;
  weekStart.setDate(weekStart.getDate() - offset);

  const uniqueStudyDays = Array.from(
    new Set(
      sessions
        .map((item) => item.completed_at?.slice(0, 10))
        .filter(Boolean) as string[]
    )
  ).sort((a, b) => b.localeCompare(a));

  let streakDays = 0;
  let cursor = new Date(dayStart);
  for (const studyDay of uniqueStudyDays) {
    const expected = cursor.toISOString().slice(0, 10);
    if (studyDay === expected) {
      streakDays += 1;
      cursor.setDate(cursor.getDate() - 1);
      continue;
    }
    if (streakDays === 0) {
      cursor.setDate(cursor.getDate() - 1);
      const yesterday = cursor.toISOString().slice(0, 10);
      if (studyDay === yesterday) {
        streakDays += 1;
        cursor.setDate(cursor.getDate() - 1);
        continue;
      }
    }
    break;
  }

  const sessionsThisWeek = sessions.filter((item) => {
    const completedAt = item.completed_at ? new Date(item.completed_at) : null;
    return completedAt ? completedAt >= weekStart : false;
  }).length;

  return {
    streakDays,
    sessionsThisWeek,
    weeklyGoal: preferences.weekly_goal_sessions,
    weeklyGoalProgress: Math.min(100, Math.round((sessionsThisWeek / Math.max(1, preferences.weekly_goal_sessions)) * 100)),
    lastStudyDate: sessions[0]?.completed_at ?? null,
  };
}

export async function getWeeklyReportOverview(): Promise<WeeklyReportOverview> {
  await initializeRepository();
  const [preferences, sessions, insights] = await Promise.all([getAppPreferences(), getCompletedSessions(), getStudyInsights()]);
  const now = new Date();
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const weekStart = new Date(today);
  const offset = weekStart.getDay() === 0 ? 6 : weekStart.getDay() - 1;
  weekStart.setDate(weekStart.getDate() - offset);
  const lastWeekStart = new Date(weekStart);
  lastWeekStart.setDate(lastWeekStart.getDate() - 7);

  const thisWeekSessions = sessions.filter((session) => {
    const completedAt = session.completed_at ? new Date(session.completed_at) : null;
    return completedAt ? completedAt >= weekStart : false;
  });
  const lastWeekSessions = sessions.filter((session) => {
    const completedAt = session.completed_at ? new Date(session.completed_at) : null;
    return completedAt ? completedAt >= lastWeekStart && completedAt < weekStart : false;
  });

  const averageScoreThisWeek = thisWeekSessions.length
    ? Math.round(thisWeekSessions.reduce((sum, item) => sum + item.score_percentage, 0) / thisWeekSessions.length)
    : null;
  const averageScoreLastWeek = lastWeekSessions.length
    ? Math.round(lastWeekSessions.reduce((sum, item) => sum + item.score_percentage, 0) / lastWeekSessions.length)
    : null;
  const improvement =
    averageScoreThisWeek !== null && averageScoreLastWeek !== null
      ? averageScoreThisWeek - averageScoreLastWeek
      : 0;
  const targetRemaining = Math.max(0, preferences.weekly_goal_sessions - insights.sessionsThisWeek);
  const studiedToday = Boolean(insights.lastStudyDate && insights.lastStudyDate.slice(0, 10) === today.toISOString().slice(0, 10));
  const penaltyWarning = !studiedToday && targetRemaining > 0;

  return {
    headline: penaltyWarning
      ? 'Protect your streak today'
      : insights.weeklyGoalProgress >= 100
        ? 'Weekly goal complete'
        : 'Stay on pace this week',
    summary: penaltyWarning
      ? `You still need ${targetRemaining} session${targetRemaining === 1 ? '' : 's'} to hit your weekly goal. Skipping today slows your momentum.`
      : insights.weeklyGoalProgress >= 100
        ? 'You already cleared your weekly target. Use the rest of the week to deepen weak topics and maintain your streak.'
        : `You are ${insights.weeklyGoalProgress}% toward your weekly goal with ${insights.sessionsThisWeek} session${insights.sessionsThisWeek === 1 ? '' : 's'} completed.`,
    sessionsThisWeek: insights.sessionsThisWeek,
    weeklyGoal: preferences.weekly_goal_sessions,
    weeklyGoalProgress: insights.weeklyGoalProgress,
    averageScoreThisWeek,
    averageScoreLastWeek,
    improvement,
    streakDays: insights.streakDays,
    targetRemaining,
    studiedToday,
    penaltyWarning,
  };
}

export async function getAdaptiveOverview(): Promise<AdaptiveOverview> {
  await initializeRepository();
  const db = await getDatabase();
  const [questions, answerRows, completedSessions, studyInsights] = await Promise.all([
    getAllQuestions(),
    db.getAllAsync<UserAnswerRow>('SELECT * FROM user_answers ORDER BY answered_at DESC'),
    getCompletedSessions(),
    getStudyInsights(),
  ]);
  const answers: UserAnswer[] = answerRows.map((row) => ({
    ...row,
    is_correct: !!row.is_correct,
  }));

  const topicInsights = buildTopicInsights(questions, answers).filter((item) => item.attempts > 0);
  const achievements = buildAchievements(completedSessions, answers, studyInsights.streakDays);
  const recentScores = completedSessions.slice(0, 4).map((item: PracticeSession) => item.score_percentage);
  const previousScores = completedSessions.slice(4, 8).map((item: PracticeSession) => item.score_percentage);
  const recentAverage = recentScores.length ? recentScores.reduce((sum: number, item: number) => sum + item, 0) / recentScores.length : 0;
  const previousAverage = previousScores.length ? previousScores.reduce((sum: number, item: number) => sum + item, 0) / previousScores.length : 0;
  const improvementPercentage = previousScores.length ? Math.round(recentAverage - previousAverage) : 0;

  const weakestTopic = topicInsights[0] ?? null;
  const strongestTopics = [...topicInsights]
    .sort((a, b) => b.accuracy - a.accuracy || b.attempts - a.attempts)
    .slice(0, 3);

  const focusMessage = weakestTopic
    ? `You are struggling with ${weakestTopic.topic} in ${weakestTopic.subject}. Review it, then run ${weakestTopic.recommendedDifficulty} practice.`
    : improvementPercentage > 0
      ? `You improved by ${improvementPercentage}% recently. Keep the momentum with one more focused session today.`
      : 'Build momentum with one focused practice session, then review the explanation for every miss.';

  return {
    weakTopics: topicInsights.slice(0, 3),
    strongestTopics,
    achievements,
    improvementPercentage,
    focusMessage,
  };
}

export async function getChallengeOverview(): Promise<ChallengeOverview> {
  await initializeRepository();
  const [preferences, studyInsights, adaptiveOverview, completedSessions] = await Promise.all([
    getAppPreferences(),
    getStudyInsights(),
    getAdaptiveOverview(),
    getCompletedSessions(),
  ]);

  return buildChallengeOverviewData({
    preferences,
    studyInsights,
    adaptiveOverview,
    completedSessions,
    weakTopicNotes: preferences.weak_topic_notes ?? [],
  });
}

export async function getLearningMapOverview(): Promise<LearningMapOverview> {
  await initializeRepository();
  const [adaptiveOverview, completedSessions, reviewOverview, weakTopicNotes] = await Promise.all([
    getAdaptiveOverview(),
    getCompletedSessions(),
    getReviewOverview(),
    getWeakTopicNotes(),
  ]);

  return buildLearningMapOverviewData({
    adaptiveOverview,
    completedSessions,
    reviewOverview,
    weakTopicNotes,
  });
}

export async function getStudyPracticeOverview(): Promise<StudyPracticeOverview> {
  await initializeRepository();
  const [preferences, completedSessions] = await Promise.all([getAppPreferences(), getCompletedSessions()]);
  return buildStudyPracticeOverviewData({
    preferences,
    completedSessions,
  });
}
