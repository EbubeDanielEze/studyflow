import { createDefaultEducationConfig, normalizeEducationConfig } from '@/lib/educationConfig';
import { normalizeCustomPage, normalizeCustomPageDraft } from '@/lib/cms';
import { mergeCatalogLessons, sortLessonsByCurriculum } from '@/lib/catalogLessons';
import { normalizeLessonDraft, normalizeLessonRecord } from '@/lib/lessonContent';
import { normalizeMojibake } from '@/lib/mathText';
import { generateFallbackTopicQuestions } from '@/lib/topicQuestionFallback';
import { normalizeCustomPracticeSetup } from '@/lib/customPracticeSetup';
import { getSupabaseAccessToken, getSupabaseUserId, isCurrentUserAdmin } from '@/lib/supabase';
import { SUBJECT_KEYS, SUBJECT_TOPIC_CATALOG, createSubjectRecord } from '@/types/database';
import type { ActiveExamSession, AdaptiveOverview, AdminOverview, AdminUsageOverview, AchievementBadge, AppPreferences, ChallengeOverview, CustomPage, CustomPageDraft, Difficulty, ExamType, FeedbackEntry, Flashcard, FlashcardDraft, FlashcardOverview, LearningMapOverview, LearningMapStage, LearningOverview, Lesson, LessonDraft, MistakeBankOverview, PracticeSession, Question, QuestionDraft, ReviewOverview, StudyInsights, StudyChallenge, StudyPracticeOverview, Subject, SyncOverview, TopicInsight, UserAnswer, UserPresenceRecord, WeakTopicNote, WeeklyReportOverview } from '@/types/database';

type PracticeFilter = 'ALL' | 'WAEC' | 'JAMB';
type SyncStatus = 'pending' | 'synced';
type FeedbackRecord = FeedbackEntry & { sync_status: SyncStatus; updated_at: string };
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
type GlobalPreferenceSyncRecord = {
  key: GlobalPreferenceKey;
  value: AppPreferences[GlobalPreferenceKey];
  updated_at: string;
  sync_status: SyncStatus;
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

type QuestionRecord = Question & { sync_status: SyncStatus; updated_at: string };

type PersistedStore = {
  questions: QuestionRecord[];
  lessons: Lesson[];
  flashcards: Flashcard[];
  practiceSessions: Array<PracticeSession & { sync_status: SyncStatus; updated_at: string }>;
  userAnswers: Array<UserAnswer & { sync_status: SyncStatus; updated_at: string }>;
  bookmarks: Array<{ question_id: string; created_at: string }>;
  feedback: FeedbackRecord[];
  preferences: AppPreferences;
  globalPreferenceSync: GlobalPreferenceSyncRecord[];
};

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

const bundledQuestionSeed = [
  ...(require('../local-seed.json') as Array<Omit<Question, 'id' | 'created_at'>>),
  ...(require('../local-seed-life.json') as Array<Omit<Question, 'id' | 'created_at'>>),
  ...(require('../local-seed-social.json') as Array<Omit<Question, 'id' | 'created_at'>>),
  ...(require('../local-seed-commercial.json') as Array<Omit<Question, 'id' | 'created_at'>>),
];
const bundledLessonSeed = require('../lessons-seed.json') as Array<Omit<Lesson, 'id' | 'created_at'>>;
const bundledFlashcardSeed = require('../flashcards-seed.json') as Array<Omit<Flashcard, 'id' | 'created_at'>>;
const STORAGE_KEY = 'waec-jamb-offline-web-store-v2';

let initialized = false;
let syncInFlight: Promise<void> | null = null;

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

function getActiveUserId(preferences: AppPreferences): string {
  return preferences.cloud_user_id?.trim() || preferences.local_user_id?.trim() || createLocalUserId();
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

function getInitialQuestions(): QuestionRecord[] {
  return bundledQuestionSeed.map((question, index) => ({
    ...question,
    question_text: normalizeMojibake(question.question_text),
    explanation: normalizeMojibake(question.explanation),
    topic: question.topic ? normalizeMojibake(question.topic) : question.topic,
    options: question.options.map((option) => ({
      ...option,
      text: normalizeMojibake(option.text),
    })),
    id: `seed-${index + 1}`,
    created_at: nowIso(),
    sync_status: 'synced',
    updated_at: nowIso(),
  }));
}

function getInitialLessons(): Lesson[] {
  return bundledLessonSeed.map((lesson, index) =>
    normalizeLessonRecord({
      ...lesson,
      id: `lesson-${index + 1}`,
      created_at: nowIso(),
    })
  );
}

function getInitialFlashcards(): Flashcard[] {
  return bundledFlashcardSeed.map((flashcard, index) => ({
    ...flashcard,
    id: `flashcard-${index + 1}`,
    created_at: nowIso(),
  }));
}

function getDefaultStore(): PersistedStore {
  return {
    questions: getInitialQuestions(),
    lessons: getInitialLessons(),
    flashcards: getInitialFlashcards(),
    practiceSessions: [],
    userAnswers: [],
    bookmarks: [],
    feedback: [],
    preferences: {
      ...DEFAULT_PREFERENCES,
      local_user_id: createLocalUserId(),
    },
    globalPreferenceSync: [],
  };
}

function mergeSeedQuestions(existing: QuestionRecord[]): QuestionRecord[] {
  const byId = new Map(existing.map((question) => [question.id, question]));
  for (const question of getInitialQuestions()) {
    const existingQuestion = byId.get(question.id);
    if (!existingQuestion) {
      byId.set(question.id, question);
      continue;
    }
    byId.set(question.id, {
      ...existingQuestion,
      ...question,
      sync_status: existingQuestion.sync_status ?? 'synced',
      updated_at: existingQuestion.updated_at || question.updated_at,
    });
  }
  return Array.from(byId.values());
}

function mergeSeedLessons(existing: Lesson[]): Lesson[] {
  const byId = new Map(existing.map((lesson) => {
    const normalized = normalizeLessonRecord(lesson);
    return [normalized.id, normalized];
  }));
  for (const lesson of getInitialLessons()) {
    if (!byId.has(lesson.id)) {
      byId.set(lesson.id, lesson);
    }
  }
  return Array.from(byId.values());
}

function mergeSeedFlashcards(existing: Flashcard[]): Flashcard[] {
  const byId = new Map(existing.map((flashcard) => [flashcard.id, flashcard]));
  for (const flashcard of getInitialFlashcards()) {
    if (!byId.has(flashcard.id)) {
      byId.set(flashcard.id, flashcard);
    }
  }
  return Array.from(byId.values());
}

function canUseStorage(): boolean {
  return typeof window !== 'undefined' && typeof window.localStorage !== 'undefined';
}

function mergeEnabledSubjects(subjects: Subject[] | undefined): Subject[] {
  const current = (subjects ?? []).filter((subject): subject is Subject => SUBJECT_KEYS.includes(subject));
  const missing = SUBJECT_KEYS.filter((subject) => !current.includes(subject));
  return [...current, ...missing];
}

function normalizeCustomPages(pages: CustomPage[] | undefined): CustomPage[] {
  return (pages ?? []).map(normalizeCustomPage);
}

function readStore(): PersistedStore {
  if (!canUseStorage()) {
    return getDefaultStore();
  }

  const raw = window.localStorage.getItem(STORAGE_KEY);
  if (!raw) {
    return getDefaultStore();
  }

  try {
    const parsed = JSON.parse(raw) as Partial<PersistedStore>;
    const normalizedLessons = mergeSeedLessons((parsed.lessons ?? []).map(normalizeLessonRecord));
    const nextStore: PersistedStore = {
      ...getDefaultStore(),
      ...parsed,
      preferences: {
        ...DEFAULT_PREFERENCES,
        ...(parsed.preferences ?? {}),
        enabled_subjects: mergeEnabledSubjects(parsed.preferences?.enabled_subjects),
        bookmarked_lesson_ids: normalizeBookmarkIds(parsed.preferences?.bookmarked_lesson_ids),
        bookmarked_flashcard_ids: normalizeBookmarkIds(parsed.preferences?.bookmarked_flashcard_ids),
        weak_topic_notes: normalizeWeakTopicNotes(parsed.preferences?.weak_topic_notes),
        cms_pages: normalizeCustomPages(parsed.preferences?.cms_pages),
        last_custom_practice_setup: normalizeCustomPracticeSetup(parsed.preferences?.last_custom_practice_setup),
      },
      feedback: (parsed.feedback as FeedbackRecord[] | undefined) ?? [],
      lessons: normalizedLessons,
      flashcards: mergeSeedFlashcards(parsed.flashcards ?? []),
      bookmarks: parsed.bookmarks ?? [],
      practiceSessions: parsed.practiceSessions ?? [],
      userAnswers: parsed.userAnswers ?? [],
      questions: mergeSeedQuestions(parsed.questions ?? []),
      globalPreferenceSync: parsed.globalPreferenceSync ?? [],
    };
    const shouldRepairStoredSnapshot =
      (parsed.questions?.length ?? 0) !== nextStore.questions.length ||
      (parsed.lessons?.length ?? 0) !== nextStore.lessons.length ||
      JSON.stringify(parsed.lessons ?? []) !== JSON.stringify(normalizedLessons) ||
      (parsed.flashcards?.length ?? 0) !== nextStore.flashcards.length ||
      JSON.stringify(parsed.preferences?.enabled_subjects ?? []) !== JSON.stringify(nextStore.preferences.enabled_subjects);

    if (shouldRepairStoredSnapshot) {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(nextStore));
    }

    if (!nextStore.preferences.local_user_id) {
      nextStore.preferences.local_user_id = createLocalUserId();
      nextStore.practiceSessions = nextStore.practiceSessions.map((session) =>
        session.user_id === 'local-device-user'
          ? { ...session, user_id: nextStore.preferences.local_user_id as string }
          : session
      );
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(nextStore));
    }

    return nextStore;
  } catch {
    return getDefaultStore();
  }
}

function isGlobalPreferenceKey(key: string): key is GlobalPreferenceKey {
  return GLOBAL_PREFERENCE_KEYS.includes(key as GlobalPreferenceKey);
}

function upsertGlobalPreferenceRecord(
  records: GlobalPreferenceSyncRecord[],
  record: GlobalPreferenceSyncRecord
): GlobalPreferenceSyncRecord[] {
  const existingIndex = records.findIndex((item) => item.key === record.key);
  if (existingIndex === -1) {
    return [...records, record];
  }

  const next = [...records];
  next[existingIndex] = record;
  return next;
}

function applyRemoteGlobalPreferences(store: PersistedStore, remoteRows: Array<{ key: string; value: unknown; updated_at: string }>): PersistedStore {
  let nextStore = { ...store, globalPreferenceSync: [...store.globalPreferenceSync] };

  for (const row of remoteRows) {
    if (!isGlobalPreferenceKey(row.key)) {
      continue;
    }

    const localSync = nextStore.globalPreferenceSync.find((item) => item.key === row.key);
    if (localSync?.sync_status === 'pending' && localSync.updated_at >= row.updated_at) {
      continue;
    }

    nextStore = {
      ...nextStore,
      preferences: {
        ...nextStore.preferences,
        [row.key]: row.value as AppPreferences[typeof row.key],
      },
      globalPreferenceSync: upsertGlobalPreferenceRecord(nextStore.globalPreferenceSync, {
        key: row.key,
        value: row.value as AppPreferences[typeof row.key],
        updated_at: row.updated_at,
        sync_status: 'synced',
      }),
    };
  }

  return nextStore;
}

function writeStore(store: PersistedStore): void {
  if (!canUseStorage()) {
    return;
  }

  window.localStorage.setItem(STORAGE_KEY, JSON.stringify(store));
}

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

async function requestSupabase<T>(path: string, init?: RequestInit): Promise<T> {
  const supabaseUrl = process.env.EXPO_PUBLIC_SUPABASE_URL;
  const supabaseAnonKey = process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY;

  if (!supabaseUrl || !supabaseAnonKey) {
    throw new Error('Sync not configured');
  }

  const accessToken = await getSupabaseAccessToken();

  const controller = new AbortController();
  const timeout = window.setTimeout(() => controller.abort(), 12000);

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
    window.clearTimeout(timeout);
  }

  if (!response.ok) {
    throw new Error(`Sync request failed: ${response.status}`);
  }

  if (response.status === 204) {
    return undefined as T;
  }

  return response.json() as Promise<T>;
}

async function touchUserPresence(store: PersistedStore): Promise<void> {
  const activeUserId = getActiveUserId(store.preferences);
  const completedSessions = store.practiceSessions.filter(
    (item) => item.user_id === activeUserId && !!item.completed_at
  ).length;

  await requestSupabase('user_presence', {
    method: 'POST',
    headers: {
      Prefer: 'resolution=merge-duplicates,return=minimal',
    },
    body: JSON.stringify([
      {
        user_id: activeUserId,
        email: store.preferences.cloud_user_email ?? null,
        display_name: store.preferences.display_name ?? null,
        last_seen_at: nowIso(),
        last_sync_at: nowIso(),
        total_completed_sessions: completedSessions,
      },
    ]),
  });
}

export async function initializeRepository(): Promise<void> {
  if (initialized) {
    return;
  }

  const store = readStore();
  if (store.questions.length === 0) {
    writeStore(getDefaultStore());
  } else {
    if (!store.preferences.local_user_id) {
      store.preferences.local_user_id = createLocalUserId();
    }
    writeStore(store);
  }

  initialized = true;
  await syncWithServer();
}

export async function syncWithServer(): Promise<void> {
  if (!syncInFlight) {
    syncInFlight = (async () => {
      const supabaseUrl = process.env.EXPO_PUBLIC_SUPABASE_URL;
      const supabaseAnonKey = process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY;
      if (!supabaseUrl || !supabaseAnonKey) {
        return;
      }

      const store = readStore();
      const activeUserId = getActiveUserId(store.preferences);
      const remoteQuestions = await requestSupabase<Question[]>('questions?select=*&order=created_at.asc');
      const remoteAppConfig = await requestSupabase<Array<{ key: string; value: unknown; updated_at: string }>>('app_config?select=key,value,updated_at');
      const remoteFeedback = (await isCurrentUserAdmin())
        ? await requestSupabase<Array<FeedbackEntry & { updated_at?: string }>>('feedback_entries?select=id,message,category,rating,created_at,updated_at&order=created_at.desc')
        : [];
      const remoteSessions = await requestSupabase<Array<PracticeSession & { sync_status?: SyncStatus; updated_at?: string }>>(
        `practice_sessions?select=*&user_id=eq.${encodeURIComponent(activeUserId)}&order=updated_at.desc`
      );
      const pendingSessions = store.practiceSessions.filter((item) => item.sync_status === 'pending');
      const pendingAnswers = store.userAnswers.filter((item) => item.sync_status === 'pending');
      const pendingQuestions = store.questions.filter((item) => item.sync_status === 'pending');
      const pendingGlobalPreferences = store.globalPreferenceSync.filter((item) => item.sync_status === 'pending');
      const pendingFeedback = store.feedback.filter((item) => item.sync_status === 'pending');
      const cloudUserId = await getSupabaseUserId();

      if (remoteSessions.length > 0) {
        const existingSessions = new Map(store.practiceSessions.map((session) => [session.id, session]));
        for (const session of remoteSessions) {
          existingSessions.set(session.id, {
            ...session,
            sync_status: 'synced',
            updated_at: session.updated_at ?? nowIso(),
          });
        }
        store.practiceSessions = Array.from(existingSessions.values()).sort((a, b) => b.updated_at.localeCompare(a.updated_at));
      }

      const remoteSessionIds = remoteSessions.map((session) => session.id);
      if (remoteSessionIds.length > 0) {
        const remoteAnswers = await requestSupabase<Array<UserAnswer & { sync_status?: SyncStatus; updated_at?: string }>>(
          `user_answers?select=*&session_id=in.(${remoteSessionIds.join(',')})&order=updated_at.desc`
        );
        const existingAnswers = new Map(store.userAnswers.map((answer) => [answer.id, answer]));
        for (const answer of remoteAnswers) {
          existingAnswers.set(answer.id, {
            ...answer,
            sync_status: 'synced',
            updated_at: answer.updated_at ?? nowIso(),
          });
        }
        store.userAnswers = Array.from(existingAnswers.values()).sort((a, b) => b.answered_at.localeCompare(a.answered_at));
      }

      if (remoteQuestions.length > 0) {
        const existing = new Map(store.questions.map((question) => [question.id, question]));
        for (const question of remoteQuestions) {
          existing.set(question.id, { ...question, sync_status: 'synced', updated_at: nowIso() });
        }
        store.questions = Array.from(existing.values());
      }

      if (remoteAppConfig.length > 0) {
        const mergedStore = applyRemoteGlobalPreferences(store, remoteAppConfig);
        store.preferences = mergedStore.preferences;
        store.globalPreferenceSync = mergedStore.globalPreferenceSync;
      }

      if (remoteFeedback.length > 0) {
        const existing = new Map(store.feedback.map((entry) => [entry.id, entry]));
        for (const entry of remoteFeedback) {
          const updatedAt = entry.updated_at ?? entry.created_at;
          const local = existing.get(entry.id);
          if (local?.sync_status === 'pending' && local.updated_at >= updatedAt) {
            continue;
          }
          existing.set(entry.id, {
            id: entry.id,
            message: entry.message,
            category: entry.category,
            rating: entry.rating,
            created_at: entry.created_at,
            updated_at: updatedAt,
            sync_status: 'synced',
          });
        }
        store.feedback = Array.from(existing.values()).sort((a, b) => b.created_at.localeCompare(a.created_at));
      }

      if (pendingQuestions.length > 0) {
        await requestSupabase('questions', {
          method: 'POST',
          headers: {
            Prefer: 'resolution=merge-duplicates,return=minimal',
          },
          body: JSON.stringify(
            pendingQuestions.map(({ sync_status, updated_at, ...item }) => item)
          ),
        });
        store.questions = store.questions.map((question) => ({
          ...question,
          sync_status: 'synced',
        }));
      }

      if (pendingSessions.length > 0) {
        await requestSupabase('practice_sessions', {
          method: 'POST',
          headers: {
            Prefer: 'resolution=merge-duplicates,return=minimal',
          },
          body: JSON.stringify(
            pendingSessions.map(({ sync_status, updated_at, ...item }) => item)
          ),
        });
        store.practiceSessions = store.practiceSessions.map((session) => ({
          ...session,
          sync_status: 'synced',
        }));
      }

      if (pendingAnswers.length > 0) {
        await requestSupabase('user_answers', {
          method: 'POST',
          headers: {
            Prefer: 'resolution=merge-duplicates,return=minimal',
          },
          body: JSON.stringify(
            pendingAnswers.map(({ sync_status, updated_at, ...item }) => item)
          ),
        });
        store.userAnswers = store.userAnswers.map((answer) => ({
          ...answer,
          sync_status: 'synced',
        }));
      }

      if (pendingGlobalPreferences.length > 0) {
        await requestSupabase('app_config', {
          method: 'POST',
          headers: {
            Prefer: 'resolution=merge-duplicates,return=minimal',
          },
          body: JSON.stringify(
            pendingGlobalPreferences.map((item) => ({
              key: item.key,
              value: item.value,
              updated_at: item.updated_at,
            }))
          ),
        });
        store.globalPreferenceSync = store.globalPreferenceSync.map((item) => ({
          ...item,
          sync_status: 'synced',
        }));
      }

      if (pendingFeedback.length > 0 && cloudUserId) {
        await requestSupabase('feedback_entries', {
          method: 'POST',
          headers: {
            Prefer: 'resolution=merge-duplicates,return=minimal',
          },
          body: JSON.stringify(
            pendingFeedback.map(({ sync_status, ...item }) => ({ ...item, user_id: cloudUserId }))
          ),
        });
        store.feedback = store.feedback.map((item) => ({
          ...item,
          sync_status: 'synced',
        }));
      }

      try {
        await touchUserPresence(store);
      } catch {
        // Presence analytics should never block progress/content sync.
      }

      writeStore(store);
    })()
      .catch(() => {
        // Staying offline is expected and should not break the app.
      })
      .finally(() => {
        syncInFlight = null;
      });
  }

  return syncInFlight;
}

export async function getQuestionCounts(filter: PracticeFilter): Promise<Record<string, number>> {
  await initializeRepository();
  const store = readStore();
  const subjects: Subject[] = [...SUBJECT_KEYS];
  const counts: Record<string, number> = {};

  for (const subject of subjects) {
    counts[subject] = store.questions.filter((question) => {
      if (question.subject !== subject) {
        return false;
      }

      return filter === 'ALL' || question.exam_type === filter || question.exam_type === 'BOTH';
    }).length;
  }

  return counts;
}

export async function getPracticeQuestions(subject: Subject, filter: PracticeFilter): Promise<Question[]> {
  await initializeRepository();
  const store = readStore();
  const filtered = store.questions.filter((question) => {
    if (question.subject !== subject) {
      return false;
    }

    return filter === 'ALL' || question.exam_type === filter || question.exam_type === 'BOTH';
  });

  const recentQuestionIds = store.userAnswers
    .sort((a, b) => b.answered_at.localeCompare(a.answered_at))
    .slice(0, 12)
    .map((answer) => answer.question_id);
  const recentSet = new Set(recentQuestionIds);
  const supplemented =
    filtered.length < 20
      ? uniqueQuestions([
          ...filtered,
          ...generateFallbackTopicQuestions(store.lessons, [subject], [], 20 - filtered.length),
        ])
      : uniqueQuestions([...filtered]);

  return [...supplemented].sort((a, b) => {
    const aSeen = recentSet.has(a.id) ? 1 : 0;
    const bSeen = recentSet.has(b.id) ? 1 : 0;
    if (aSeen !== bSeen) return aSeen - bSeen;
    return Math.random() - 0.5;
  });
}

export async function getQuestionTopics(subjects: Subject[], filter: PracticeFilter): Promise<string[]> {
  await initializeRepository();
  const subjectSet = new Set(subjects);
  const questionTopics = readStore().questions
    .filter((question) => {
      const matchesSubject = subjectSet.size === 0 || subjectSet.has(question.subject);
      const matchesExam = filter === 'ALL' || question.exam_type === filter || question.exam_type === 'BOTH';
      return matchesSubject && matchesExam && !!question.topic;
    })
    .map((question) => question.topic?.trim() ?? '')
    .filter(Boolean);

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
  const store = readStore();
  const subjectSet = new Set(subjects);
  const topicSet = new Set(topics.map((topic) => topic.trim().toLowerCase()));
  const filtered = uniqueQuestions(
    store.questions.filter((question) => {
      const matchesSubject = subjectSet.size === 0 || subjectSet.has(question.subject);
      const matchesExam = filter === 'ALL' || question.exam_type === filter || question.exam_type === 'BOTH';
      const matchesTopic = topicSet.size === 0 || (!!question.topic && topicSet.has(question.topic.trim().toLowerCase()));
      return matchesSubject && matchesExam && matchesTopic;
    })
  );

  const recentQuestionIds = store.userAnswers
    .sort((a, b) => b.answered_at.localeCompare(a.answered_at))
    .slice(0, 20)
    .map((answer) => answer.question_id);
  const recentSet = new Set(recentQuestionIds);

  const desiredCount = topics.length > 0 ? Math.max(count, 10) : count;
  const supplemented =
    filtered.length < desiredCount && topics.length > 0
      ? uniqueQuestions([
          ...filtered,
          ...generateFallbackTopicQuestions(store.lessons, subjects, topics, desiredCount - filtered.length),
        ])
      : [...filtered];

  return [...supplemented]
    .sort((a, b) => {
      const aSeen = recentSet.has(a.id) ? 1 : 0;
      const bSeen = recentSet.has(b.id) ? 1 : 0;
      if (aSeen !== bSeen) return aSeen - bSeen;
      return Math.random() - 0.5;
    })
    .slice(0, desiredCount);
}

export async function getLessons(subject?: Subject): Promise<Lesson[]> {
  await initializeRepository();
  const lessons = mergeCatalogLessons(readStore().lessons);
  const filtered = subject ? lessons.filter((lesson) => lesson.subject === subject) : lessons;
  return sortLessonsByCurriculum(filtered);
}

export async function getFeaturedLessons(limit = 4): Promise<Lesson[]> {
  const lessons = await getLessons();
  return lessons.filter((lesson) => lesson.is_featured).slice(0, limit);
}

export async function getLessonById(lessonId: string): Promise<Lesson | null> {
  await initializeRepository();
  return (await getLessons()).find((lesson) => lesson.id === lessonId) ?? null;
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
  const store = readStore();
  const normalized = normalizeLessonDraft(input);
  const lesson: Lesson = {
    ...normalized,
    id: createId('lesson'),
    created_at: nowIso(),
  };

  store.lessons.unshift(lesson);
  writeStore(store);
  return lesson;
}

export async function updateLesson(lessonId: string, input: LessonDraft): Promise<Lesson | null> {
  await initializeRepository();
  const store = readStore();
  const existing = store.lessons.find((item) => item.id === lessonId);
  if (!existing) {
    return null;
  }
  const normalized = normalizeLessonDraft(input);

  const updated: Lesson = {
    ...existing,
    ...normalized,
  };

  store.lessons = store.lessons.map((item) => (item.id === lessonId ? updated : item));
  writeStore(store);
  return updated;
}

export async function deleteLesson(lessonId: string): Promise<void> {
  await initializeRepository();
  const store = readStore();
  store.lessons = store.lessons.filter((item) => item.id !== lessonId);
  writeStore(store);
}

export async function importLessons(lessonDrafts: LessonDraft[]): Promise<number> {
  await initializeRepository();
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
  const cards = readStore().flashcards;
  const filtered = subject ? cards.filter((card) => card.subject === subject) : cards;
  return [...filtered].sort((a, b) => a.topic.localeCompare(b.topic) || a.prompt.localeCompare(b.prompt));
}

export async function getAllFlashcards(): Promise<Flashcard[]> {
  return getFlashcards();
}

export async function createFlashcard(input: FlashcardDraft): Promise<Flashcard> {
  await initializeRepository();
  const store = readStore();
  const flashcard: Flashcard = {
    ...input,
    topic: input.topic.trim(),
    prompt: input.prompt.trim(),
    answer: input.answer.trim(),
    hint: input.hint?.trim() || null,
    id: createId('flashcard'),
    created_at: nowIso(),
  };

  store.flashcards.unshift(flashcard);
  writeStore(store);
  return flashcard;
}

export async function updateFlashcard(flashcardId: string, input: FlashcardDraft): Promise<Flashcard | null> {
  await initializeRepository();
  const store = readStore();
  const existing = store.flashcards.find((item) => item.id === flashcardId);
  if (!existing) {
    return null;
  }

  const updated: Flashcard = {
    ...existing,
    ...input,
    topic: input.topic.trim(),
    prompt: input.prompt.trim(),
    answer: input.answer.trim(),
    hint: input.hint?.trim() || null,
  };

  store.flashcards = store.flashcards.map((item) => (item.id === flashcardId ? updated : item));
  writeStore(store);
  return updated;
}

export async function deleteFlashcard(flashcardId: string): Promise<void> {
  await initializeRepository();
  const store = readStore();
  store.flashcards = store.flashcards.filter((item) => item.id !== flashcardId);
  writeStore(store);
}

export async function importFlashcards(flashcardDrafts: FlashcardDraft[]): Promise<number> {
  await initializeRepository();
  for (const draft of flashcardDrafts) {
    await createFlashcard(draft);
  }
  return flashcardDrafts.length;
}

export async function exportFlashcardBank(): Promise<Flashcard[]> {
  return getAllFlashcards();
}

export async function getFlashcardOverview(): Promise<FlashcardOverview> {
  const cards = await getFlashcards();
  const cardsBySubject = createSubjectRecord(0);

  for (const card of cards) {
    cardsBySubject[card.subject] += 1;
  }

  return {
    totalCards: cards.length,
    cardsBySubject,
    featuredCards: cards.slice(0, 4),
  };
}

export async function getExamQuestions(subjects: Subject[], examType: ExamType, count: number): Promise<Question[]> {
  await initializeRepository();
  const store = readStore();

  const filtered = store.questions.filter((question) => {
    const subjectMatch = subjects.length === 0 || subjects.includes(question.subject);
    const examMatch = examType === 'BOTH' || question.exam_type === examType || question.exam_type === 'BOTH';
    return subjectMatch && examMatch;
  });

  return uniqueQuestions([...filtered]).sort(() => Math.random() - 0.5).slice(0, count);
}

export async function getJambExamQuestions(subjects: Subject[]): Promise<Question[]> {
  await initializeRepository();
  const store = readStore();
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
    const pool = uniqueQuestions(
      store.questions.filter(
        (question) =>
          question.subject === allocation.subject &&
          (question.exam_type === 'JAMB' || question.exam_type === 'BOTH')
      )
    ).sort(() => Math.random() - 0.5);

    selectedQuestions.push(...pool.slice(0, allocation.count));
  }

  return selectedQuestions;
}

export async function createQuestion(input: QuestionDraft): Promise<Question> {
  await initializeRepository();
  const store = readStore();
  const timestamp = nowIso();
  const question: QuestionRecord = {
    id: createId('question'),
    ...input,
    created_at: timestamp,
    sync_status: 'pending',
    updated_at: timestamp,
  };

  store.questions.unshift(question);
  writeStore(store);
  void syncWithServer();
  return question;
}

export async function getAllQuestions(): Promise<Question[]> {
  await initializeRepository();
  return [...readStore().questions].sort((a, b) => b.created_at.localeCompare(a.created_at));
}

export async function updateQuestion(questionId: string, input: QuestionDraft): Promise<Question | null> {
  await initializeRepository();
  const store = readStore();
  const existing = store.questions.find((item) => item.id === questionId);
  if (!existing) {
    return null;
  }

  const updated: QuestionRecord = {
    ...existing,
    ...input,
    updated_at: nowIso(),
    sync_status: 'pending',
  };

  store.questions = store.questions.map((item) => (item.id === questionId ? updated : item));
  writeStore(store);
  void syncWithServer();
  return updated;
}

export async function deleteQuestion(questionId: string): Promise<void> {
  await initializeRepository();
  const store = readStore();
  store.questions = store.questions.filter((item) => item.id !== questionId);
  store.userAnswers = store.userAnswers.filter((item) => item.question_id !== questionId);
  writeStore(store);
}

export async function importQuestions(questionDrafts: QuestionDraft[]): Promise<number> {
  await initializeRepository();
  const created = await Promise.all(questionDrafts.map((draft) => createQuestion(draft)));
  return created.length;
}

export async function exportQuestionBank(): Promise<Question[]> {
  return getAllQuestions();
}

export async function toggleQuestionBookmark(questionId: string): Promise<boolean> {
  await initializeRepository();
  const store = readStore();
  const existing = store.bookmarks.find((item) => item.question_id === questionId);
  if (existing) {
    store.bookmarks = store.bookmarks.filter((item) => item.question_id !== questionId);
    writeStore(store);
    return false;
  }

  store.bookmarks.unshift({ question_id: questionId, created_at: nowIso() });
  writeStore(store);
  return true;
}

export async function saveQuestionBookmarks(questionIds: string[]): Promise<void> {
  await initializeRepository();
  const store = readStore();
  const known = new Set(store.bookmarks.map((item) => item.question_id));
  for (const questionId of questionIds) {
    if (!known.has(questionId)) {
      store.bookmarks.unshift({ question_id: questionId, created_at: nowIso() });
      known.add(questionId);
    }
  }
  writeStore(store);
}

export async function getReviewOverview(): Promise<ReviewOverview> {
  await initializeRepository();
  const store = readStore();
  const questionMap = new Map(store.questions.map((question) => [question.id, question]));
  const lessonMap = new Map(store.lessons.map((lesson) => [lesson.id, lesson]));
  const flashcardMap = new Map(store.flashcards.map((flashcard) => [flashcard.id, flashcard]));
  const bookmarkedQuestions = store.bookmarks
    .map((bookmark) => questionMap.get(bookmark.question_id))
    .filter(Boolean) as Question[];
  const bookmarkedLessons = normalizeBookmarkIds(store.preferences.bookmarked_lesson_ids)
    .map((lessonId) => lessonMap.get(lessonId))
    .filter(Boolean) as Lesson[];
  const bookmarkedFlashcards = normalizeBookmarkIds(store.preferences.bookmarked_flashcard_ids)
    .map((flashcardId) => flashcardMap.get(flashcardId))
    .filter(Boolean) as Flashcard[];

  const missedQuestionIds = Array.from(
    new Set(store.userAnswers.filter((answer) => !answer.is_correct).map((answer) => answer.question_id))
  );
  const missedQuestions = missedQuestionIds
    .map((questionId) => questionMap.get(questionId))
    .filter(Boolean) as Question[];

  return {
    bookmarkedQuestions,
    bookmarkedLessons,
    bookmarkedFlashcards,
    missedQuestions,
    totalBookmarks: bookmarkedQuestions.length + bookmarkedLessons.length + bookmarkedFlashcards.length,
    totalLessonBookmarks: bookmarkedLessons.length,
    totalFlashcardBookmarks: bookmarkedFlashcards.length,
    totalMissed: missedQuestions.length,
  };
}

export async function getMistakeBankOverview(): Promise<MistakeBankOverview> {
  await initializeRepository();
  const store = readStore();
  const [preferences, adaptiveOverview] = await Promise.all([getAppPreferences(), getAdaptiveOverview()]);
  const questionMap = new Map(store.questions.map((question) => [question.id, question]));
  const recovered = new Set(preferences.recovered_question_ids ?? []);
  const missedCountMap = new Map<string, number>();

  for (const answer of store.userAnswers.filter((item) => !item.is_correct)) {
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
  const store = readStore();
  const entry: FeedbackRecord = {
    id: createId('feedback'),
    message: input.message.trim(),
    category: input.category,
    rating: Math.max(1, Math.min(5, input.rating)),
    created_at: nowIso(),
    updated_at: nowIso(),
    sync_status: 'pending',
  };
  store.feedback.unshift(entry);
  writeStore(store);
  void syncWithServer();
  return entry;
}

export async function getFeedbackEntries(): Promise<FeedbackEntry[]> {
  await initializeRepository();
  return readStore().feedback.map(({ id, message, category, rating, created_at }) => ({
    id,
    message,
    category,
    rating,
    created_at,
  }));
}

export async function getAppPreferences(): Promise<AppPreferences> {
  await initializeRepository();
  void syncWithServer();
  const preferences = readStore().preferences;
  return {
    ...preferences,
    bookmarked_lesson_ids: normalizeBookmarkIds(preferences.bookmarked_lesson_ids),
    bookmarked_flashcard_ids: normalizeBookmarkIds(preferences.bookmarked_flashcard_ids),
    recovered_question_ids: normalizeBookmarkIds(preferences.recovered_question_ids),
    weak_topic_notes: normalizeWeakTopicNotes(preferences.weak_topic_notes),
    cms_pages: normalizeCustomPages(preferences.cms_pages),
    education_config: normalizeEducationConfig(preferences.education_config),
    last_custom_practice_setup: normalizeCustomPracticeSetup(preferences.last_custom_practice_setup),
  };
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

export async function toggleLessonBookmark(lessonId: string): Promise<boolean> {
  const preferences = await getAppPreferences();
  const existing = new Set(preferences.bookmarked_lesson_ids ?? []);
  const nextIsBookmarked = !existing.has(lessonId);
  if (nextIsBookmarked) {
    existing.add(lessonId);
  } else {
    existing.delete(lessonId);
  }
  await updateAppPreferences({ bookmarked_lesson_ids: Array.from(existing) });
  return nextIsBookmarked;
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
  await updateAppPreferences({ bookmarked_flashcard_ids: Array.from(existing) });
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
  await updateAppPreferences({ recovered_question_ids: Array.from(existing) });
  return nextIsRecovered;
}

export async function getBookmarkedLessons(): Promise<Lesson[]> {
  await initializeRepository();
  const store = readStore();
  const bookmarked = new Set(normalizeBookmarkIds(store.preferences.bookmarked_lesson_ids));
  return store.lessons.filter((lesson) => bookmarked.has(lesson.id));
}

export async function getBookmarkedFlashcards(): Promise<Flashcard[]> {
  await initializeRepository();
  const store = readStore();
  const bookmarked = new Set(normalizeBookmarkIds(store.preferences.bookmarked_flashcard_ids));
  return store.flashcards.filter((flashcard) => bookmarked.has(flashcard.id));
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

export async function getCurrentUserId(): Promise<string> {
  await initializeRepository();
  return getActiveUserId(readStore().preferences);
}

export async function getCustomPages(options?: {
  placement?: CustomPage['placement'];
  publishedOnly?: boolean;
  navigationOnly?: boolean;
}): Promise<CustomPage[]> {
  await initializeRepository();
  return (readStore().preferences.cms_pages ?? [])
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

export async function linkProgressToCloudUser(cloudUserId: string, email: string | null): Promise<void> {
  await initializeRepository();
  const store = readStore();
  const previousUserId = store.preferences.local_user_id || createLocalUserId();
  const timestamp = nowIso();

  store.preferences = {
    ...store.preferences,
    local_user_id: store.preferences.local_user_id || previousUserId,
    cloud_user_id: cloudUserId,
    cloud_user_email: email,
  };

  store.practiceSessions = store.practiceSessions.map((session) =>
    session.user_id === previousUserId
      ? { ...session, user_id: cloudUserId, sync_status: 'pending', updated_at: timestamp }
      : session
  );

  writeStore(store);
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

export async function updateAppPreferences(update: Partial<AppPreferences>): Promise<AppPreferences> {
  await initializeRepository();
  const store = readStore();
  store.preferences = { ...store.preferences, ...update };
  const timestamp = nowIso();

  for (const [key, value] of Object.entries(update)) {
    if (!isGlobalPreferenceKey(key) || value === undefined) {
      continue;
    }

    store.globalPreferenceSync = upsertGlobalPreferenceRecord(store.globalPreferenceSync, {
      key,
      value: value as AppPreferences[typeof key],
      updated_at: timestamp,
      sync_status: 'pending',
    });
  }

  writeStore(store);
  void syncWithServer();
  return store.preferences;
}

export async function resetAppPreferences(): Promise<AppPreferences> {
  await initializeRepository();
  const store = readStore();
  store.preferences = { ...DEFAULT_PREFERENCES, onboarding_completed: true };
  writeStore(store);
  return store.preferences;
}

export async function getStudyInsights(): Promise<StudyInsights> {
  await initializeRepository();
  const store = readStore();
  const completedSessions = store.practiceSessions
    .filter((item) => item.completed_at)
    .sort((a, b) => (b.completed_at ?? '').localeCompare(a.completed_at ?? ''));

  const today = new Date();
  const dayStart = new Date(today.getFullYear(), today.getMonth(), today.getDate());
  const weekStart = new Date(dayStart);
  const jsDay = weekStart.getDay();
  const offset = jsDay === 0 ? 6 : jsDay - 1;
  weekStart.setDate(weekStart.getDate() - offset);

  const uniqueStudyDays = Array.from(
    new Set(
      completedSessions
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

  const sessionsThisWeek = completedSessions.filter((item) => {
    const completedAt = item.completed_at ? new Date(item.completed_at) : null;
    return completedAt ? completedAt >= weekStart : false;
  }).length;

  return {
    streakDays,
    sessionsThisWeek,
    weeklyGoal: store.preferences.weekly_goal_sessions,
    weeklyGoalProgress: Math.min(100, Math.round((sessionsThisWeek / Math.max(1, store.preferences.weekly_goal_sessions)) * 100)),
    lastStudyDate: completedSessions[0]?.completed_at ?? null,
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
  const store = readStore();
  const completedSessions = store.practiceSessions
    .filter((item) => item.completed_at)
    .sort((a, b) => (b.completed_at ?? '').localeCompare(a.completed_at ?? ''));
  const answers = [...store.userAnswers].sort((a, b) => b.answered_at.localeCompare(a.answered_at));
  const topicInsights = buildTopicInsights(store.questions, answers).filter((item) => item.attempts > 0);
  const studyInsights = await getStudyInsights();
  const achievements = buildAchievements(completedSessions, answers, studyInsights.streakDays);

  const recentScores = completedSessions.slice(0, 4).map((item) => item.score_percentage);
  const previousScores = completedSessions.slice(4, 8).map((item) => item.score_percentage);
  const recentAverage = recentScores.length ? recentScores.reduce((sum, item) => sum + item, 0) / recentScores.length : 0;
  const previousAverage = previousScores.length ? previousScores.reduce((sum, item) => sum + item, 0) / previousScores.length : 0;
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

export async function createPracticeSession(input: {
  subject: Subject | null;
  examType: ExamType | 'ALL' | null;
  isTimedExam: boolean;
  totalQuestions: number;
}): Promise<PracticeSession> {
  await initializeRepository();
  const store = readStore();
  const timestamp = nowIso();
  const session: PracticeSession & { sync_status: SyncStatus; updated_at: string } = {
    id: createId('session'),
    user_id: 'local-device-user',
    subject: input.subject,
    exam_type: input.examType === 'ALL' ? null : input.examType,
    is_timed_exam: input.isTimedExam,
    started_at: timestamp,
    completed_at: null,
    total_questions: input.totalQuestions,
    correct_answers: 0,
    score_percentage: 0,
    sync_status: 'pending',
    updated_at: timestamp,
  };

  store.practiceSessions.unshift(session);
  writeStore(store);
  void syncWithServer();
  return session;
}

export async function saveUserAnswer(input: {
  sessionId: string;
  questionId: string;
  selectedAnswer: string | null;
  isCorrect: boolean;
  timeTaken?: number;
}): Promise<void> {
  await initializeRepository();
  const store = readStore();
  store.userAnswers.push({
    id: createId('answer'),
    session_id: input.sessionId,
    question_id: input.questionId,
    selected_answer: input.selectedAnswer,
    is_correct: input.isCorrect,
    time_taken: input.timeTaken ?? 0,
    answered_at: nowIso(),
    sync_status: 'pending',
    updated_at: nowIso(),
  });
  writeStore(store);
  void syncWithServer();
}

export async function completePracticeSession(sessionId: string, correctAnswers: number, totalQuestions: number): Promise<void> {
  await initializeRepository();
  const store = readStore();
  const score = totalQuestions > 0 ? Math.round((correctAnswers / totalQuestions) * 100) : 0;
  const timestamp = nowIso();

  store.practiceSessions = store.practiceSessions.map((session) =>
    session.id === sessionId
      ? {
          ...session,
          completed_at: timestamp,
          correct_answers: correctAnswers,
          score_percentage: score,
          sync_status: 'pending',
          updated_at: timestamp,
        }
      : session
  );

  writeStore(store);
  void syncWithServer();
}

export async function getRecentCompletedSessions(limit = 5): Promise<PracticeSession[]> {
  await initializeRepository();
  return readStore().practiceSessions.filter((session) => session.completed_at).slice(0, limit);
}

export async function getCompletedSessions(): Promise<PracticeSession[]> {
  await initializeRepository();
  return readStore().practiceSessions.filter((session) => session.completed_at);
}

export async function getQuestionsByIds(questionIds: string[]): Promise<Question[]> {
  await initializeRepository();
  const store = readStore();
  const questionMap = new Map(store.questions.map((question) => [question.id, question]));
  return questionIds.map((questionId) => questionMap.get(questionId)).filter(Boolean) as Question[];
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
  const store = readStore();
  const session = store.practiceSessions.find((item) => item.id === sessionId) ?? null;
  const answers = store.userAnswers
    .filter((item) => item.session_id === sessionId)
    .map((answer) => ({
      ...answer,
      question: store.questions.find((question) => question.id === answer.question_id) ?? null,
    }));

  return { session, answers };
}

export async function getSyncOverview(): Promise<SyncOverview> {
  await initializeRepository();
  const store = readStore();
  const completed = store.practiceSessions.filter((item) => item.completed_at);
  return {
    totalQuestions: store.questions.length,
    totalSessions: store.practiceSessions.length,
    completedSessions: completed.length,
    pendingQuestionSync: store.questions.filter((item) => item.sync_status === 'pending').length,
    pendingConfigSync: store.globalPreferenceSync.filter((item) => item.sync_status === 'pending').length,
    pendingSessionSync: store.practiceSessions.filter((item) => item.sync_status === 'pending').length,
    pendingAnswerSync: store.userAnswers.filter((item) => item.sync_status === 'pending').length,
    lastCompletedAt: completed[0]?.completed_at ?? null,
  };
}

export async function getAdminOverview(): Promise<AdminOverview> {
  await initializeRepository();
  const store = readStore();
  const questionsBySubject = createSubjectRecord(0);
  const sessionsBySubject = createSubjectRecord(0);

  for (const question of store.questions) {
    questionsBySubject[question.subject] += 1;
  }

  for (const session of store.practiceSessions) {
    if (session.subject) {
      sessionsBySubject[session.subject] += 1;
    }
  }

  return {
    sync: await getSyncOverview(),
    questionsBySubject,
    sessionsBySubject,
    latestQuestions: [...store.questions].sort((a, b) => b.created_at.localeCompare(a.created_at)).slice(0, 5),
    usage: await getAdminUsageOverview(),
  };
}
