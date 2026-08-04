import { useCallback, useEffect, useMemo, useState } from 'react';
import { Alert, Image, Platform, ScrollView, StyleSheet, Switch, Text, TextInput, TouchableOpacity, View, useColorScheme, useWindowDimensions } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { LinearGradient } from 'expo-linear-gradient';
import { useFocusEffect, useRouter } from 'expo-router';
import { ArrowLeft, ChevronDown, ChevronUp, Database, FileJson, Lock, Menu, MessageSquareQuote, Pencil, PlusCircle, RefreshCw, Search, ShieldCheck, Trash2, Upload, X } from 'lucide-react-native';
import { normalizeLessonDraft } from '@/lib/lessonContent';
import { createCurriculumLessonDraft } from '@/lib/lessonAuthoring';
import { getLessonSchemaPlan, getSubjectTopicTitles, getTopicLessonTitles } from '@/lib/educationEngine';
import { createLessonBlock, getLessonBlockLabel, LESSON_BLOCK_TYPES } from '@/lib/lessonBlocks';
import {
  createQuestion,
  createLesson,
  createFlashcard,
  deleteQuestion,
  deleteLesson,
  deleteFlashcard,
  exportQuestionBank,
  exportLessonBank,
  exportFlashcardBank,
  getFeedbackEntries,
  getAppPreferences,
  getAdminOverview,
  getAllQuestions,
  getEducationConfig,
  getLessons,
  getLearningOverview,
  getAllFlashcards,
  getFlashcardOverview,
  importQuestions,
  importLessons,
  importFlashcards,
  syncWithServer,
  updateAppPreferences,
  updateEducationConfig,
  updateQuestion,
  updateLesson,
  updateFlashcard,
} from '@/lib/repository';
import { SUBJECTS, type AdminOverview, type AppPreferences, type Difficulty, type EducationConfig, type EducationLessonType, type ExamType, type FeedbackEntry, type Flashcard, type FlashcardDraft, type FlashcardOverview, type LearningOverview, type Lesson, type LessonContentMode, type LessonDraft, type LessonLevel, type Question, type QuestionDraft, type QuestionOption, type StructuredLessonBlock, type StructuredLessonContent, type Subject, type VisualLessonKind } from '@/types/database';
import { isCurrentUserAdmin, isSupabaseConfigured } from '@/lib/supabase';

const OPTION_LABELS: QuestionOption['label'][] = ['A', 'B', 'C', 'D'];
const EXAM_TYPES: ExamType[] = ['WAEC', 'JAMB', 'BOTH'];
const DIFFICULTIES: Difficulty[] = ['easy', 'medium', 'hard'];
const LESSON_LEVELS: LessonLevel[] = ['foundation', 'exam-focus', 'advanced'];
const LESSON_CONTENT_MODES: LessonContentMode[] = ['numerical', 'science', 'language', 'theory'];
const EDUCATION_LESSON_TYPES: EducationLessonType[] = ['concept', 'worked-example', 'visual', 'graph', 'timeline', 'coding'];
const VISUAL_KINDS: VisualLessonKind[] = ['cartesian', 'wave', 'motion', 'scatter', 'histogram', 'pie', 'coordinate', 'projectile', 'growth', 'algorithm', 'flowchart', 'vector', 'matrix'];
const ADMIN_TABS = [
  { key: 'overview', label: 'Command', title: 'Command Center', description: 'Track sync health, inventory, and the overall state of the study system.' },
  { key: 'questions', label: 'Bank', title: 'Question Bank', description: 'Search, filter, and jump into editing the live question inventory.' },
  { key: 'editor', label: 'Editor', title: 'Question Editor', description: 'Create or update question entries that feed practice and exam sessions.' },
  { key: 'lessons', label: 'Lessons', title: 'Lesson Studio', description: 'Create, update, and curate notes and study content for the learning flow.' },
  { key: 'flashcards', label: 'Flashcards', title: 'Flashcard Decks', description: 'Manage recall cards, prompts, and answers for revision and weak-topic recovery.' },
  { key: 'manage', label: 'Controls', title: 'Admin Controls', description: 'Manage branding, admin defaults, and import-export tools from one place.' },
] as const;

type AdminTabKey = (typeof ADMIN_TABS)[number]['key'];

function createEmptyDraft(): QuestionDraft {
  return {
    subject: 'mathematics',
    exam_type: 'WAEC',
    year: new Date().getFullYear(),
    question_text: '',
    options: OPTION_LABELS.map((label) => ({ label, text: '' })),
    correct_answer: 'A',
    explanation: '',
    difficulty: 'medium',
    topic: '',
  };
}

function questionToDraft(question: Question): QuestionDraft {
  return {
    subject: question.subject,
    exam_type: question.exam_type,
    year: question.year,
    question_text: question.question_text,
    options: question.options,
    correct_answer: question.correct_answer,
    explanation: question.explanation,
    difficulty: question.difficulty,
    topic: question.topic ?? '',
  };
}

function createEmptyLessonDraft(): LessonDraft {
  return createCurriculumLessonDraft('mathematics');
}

function lessonToDraft(lesson: Lesson): LessonDraft {
  return normalizeLessonDraft({
    subject: lesson.subject,
    title: lesson.title,
    summary: lesson.summary,
    topic: lesson.topic,
    content: lesson.content,
    content_mode: lesson.content_mode,
    structured_content: lesson.structured_content ?? null,
    estimated_minutes: lesson.estimated_minutes,
    level: lesson.level,
    is_featured: lesson.is_featured,
  });
}

function createEmptyFlashcardDraft(): FlashcardDraft {
  return {
    subject: 'mathematics',
    topic: '',
    prompt: '',
    answer: '',
    hint: '',
    difficulty: 'medium',
  };
}

function flashcardToDraft(flashcard: Flashcard): FlashcardDraft {
  return {
    subject: flashcard.subject,
    topic: flashcard.topic,
    prompt: flashcard.prompt,
    answer: flashcard.answer,
    hint: flashcard.hint ?? '',
    difficulty: flashcard.difficulty,
  };
}

function formatAdminTimestamp(value: string | null | undefined): string {
  return value ? new Date(value).toLocaleString() : 'Not yet';
}

function formatMetaLine(parts: Array<string | number | null | undefined>): string {
  return parts
    .filter((part): part is string | number => part !== null && part !== undefined && String(part).trim().length > 0)
    .map((part) => String(part).trim())
    .join(' • ');
}

export default function AdminScreen() {
  const router = useRouter();
  const systemScheme = useColorScheme();
  const { width } = useWindowDimensions();
  const [overview, setOverview] = useState<AdminOverview | null>(null);
  const [learningOverview, setLearningOverview] = useState<LearningOverview | null>(null);
  const [flashcardOverview, setFlashcardOverview] = useState<FlashcardOverview | null>(null);
  const [questions, setQuestions] = useState<Question[]>([]);
  const [lessons, setLessons] = useState<Lesson[]>([]);
  const [flashcards, setFlashcards] = useState<Flashcard[]>([]);
  const [feedbackEntries, setFeedbackEntries] = useState<FeedbackEntry[]>([]);
  const [search, setSearch] = useState('');
  const [lessonSearch, setLessonSearch] = useState('');
  const [flashcardSearch, setFlashcardSearch] = useState('');
  const [subjectFilter, setSubjectFilter] = useState<'ALL' | Subject>('ALL');
  const [lessonSubjectFilter, setLessonSubjectFilter] = useState<'ALL' | Subject>('ALL');
  const [flashcardSubjectFilter, setFlashcardSubjectFilter] = useState<'ALL' | Subject>('ALL');
  const [examFilter, setExamFilter] = useState<'ALL' | ExamType>('ALL');
  const [saving, setSaving] = useState(false);
  const [syncing, setSyncing] = useState(false);
  const [syncMessage, setSyncMessage] = useState<{ tone: 'idle' | 'success' | 'error'; text: string } | null>(null);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [lessonEditingId, setLessonEditingId] = useState<string | null>(null);
  const [flashcardEditingId, setFlashcardEditingId] = useState<string | null>(null);
  const [form, setForm] = useState<QuestionDraft>(createEmptyDraft());
  const [lessonForm, setLessonForm] = useState<LessonDraft>(createEmptyLessonDraft());
  const [lessonStructuredText, setLessonStructuredText] = useState(
    JSON.stringify(createEmptyLessonDraft().structured_content, null, 2)
  );
  const [selectedLessonBlockId, setSelectedLessonBlockId] = useState<string | null>(null);
  const [flashcardForm, setFlashcardForm] = useState<FlashcardDraft>(createEmptyFlashcardDraft());
  const [preferences, setPreferences] = useState<AppPreferences | null>(null);
  const [educationConfig, setEducationConfig] = useState<EducationConfig | null>(null);
  const [educationConfigText, setEducationConfigText] = useState('');
  const [selectedEducationSubject, setSelectedEducationSubject] = useState<Subject>('mathematics');
  const [selectedEducationTopic, setSelectedEducationTopic] = useState('');
  const [selectedEducationLesson, setSelectedEducationLesson] = useState('');
  const [brandingForm, setBrandingForm] = useState({ app_name: '', app_title: '', app_slug: '' });
  const [adminPreferenceForm, setAdminPreferenceForm] = useState({ admin_default_tab: 'overview' as AdminTabKey });
  const [releaseForm, setReleaseForm] = useState({
    content_release_version: '1.0.0',
    content_release_notes: '',
    content_release_published_at: null as string | null,
  });
  const [experienceForm, setExperienceForm] = useState({
    weekly_goal_sessions: '5',
    theme_preference: 'system' as AppPreferences['theme_preference'],
    haptics_enabled: true,
    auto_sync_enabled: true,
    show_study_tips: true,
  });
  const [visibilityForm, setVisibilityForm] = useState({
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
  });
  const [examControlForm, setExamControlForm] = useState({
    enabled_subjects: SUBJECTS.map((subject) => subject.key),
    exam_duration_minutes: '40',
    exam_question_count: '10',
  });
  const [importText, setImportText] = useState('');
  const [exportText, setExportText] = useState('');
  const [lessonImportText, setLessonImportText] = useState('');
  const [lessonExportText, setLessonExportText] = useState('');
  const [flashcardImportText, setFlashcardImportText] = useState('');
  const [flashcardExportText, setFlashcardExportText] = useState('');
  const [locked, setLocked] = useState(true);
  const [lockError, setLockError] = useState('');
  const [authReady, setAuthReady] = useState(false);
  const [unlocking, setUnlocking] = useState(false);
  const [activeTab, setActiveTab] = useState<AdminTabKey>('overview');
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [quickActionSheetOpen, setQuickActionSheetOpen] = useState(false);
  const [desktopSearchOpen, setDesktopSearchOpen] = useState(false);
  const [desktopSearchQuery, setDesktopSearchQuery] = useState('');
  const [openSections, setOpenSections] = useState<Record<string, boolean>>({
    overview_sync: true,
    questions_bank: true,
    editor_form: true,
    lessons_bank: true,
    lessons_editor: true,
    flashcards_bank: true,
    flashcards_editor: true,
    manage_branding: false,
    manage_release: true,
    manage_experience: true,
    manage_curriculum: false,
    manage_visibility: false,
    manage_exam_controls: false,
    manage_preferences: false,
    manage_bulk: false,
  });
  const activeSection = ADMIN_TABS.find((tab) => tab.key === activeTab) ?? ADMIN_TABS[0];
  const useSidebarNav = width >= 960;
  const compactLockView = width <= 480;
  const compactAdminView = width <= 640;
  const releaseVersion = preferences?.content_release_version ?? '1.0.0';
  const totalContentFootprint = (overview?.sync.totalQuestions ?? 0) + (overview?.totalLessons ?? 0) + (overview?.totalFlashcards ?? 0);

  const parsedLessonStructured = useMemo(() => {
    try {
      return JSON.parse(lessonStructuredText) as StructuredLessonContent;
    } catch {
      return null;
    }
  }, [lessonStructuredText]);

  const parsedEducationConfig = useMemo(() => {
    try {
      return JSON.parse(educationConfigText) as EducationConfig;
    } catch {
      return null;
    }
  }, [educationConfigText]);

  const lessonTopicOptions = useMemo(() => getSubjectTopicTitles(lessonForm.subject), [lessonForm.subject]);
  const lessonUnitOptions = useMemo(
    () => (lessonForm.topic ? getTopicLessonTitles(lessonForm.subject, lessonForm.topic) : []),
    [lessonForm.subject, lessonForm.topic]
  );
  const lessonSchemaPlan = useMemo(() => {
    const topic = lessonForm.topic || lessonTopicOptions[0] || '';
    const title = lessonForm.title || lessonUnitOptions[0] || topic || 'Lesson';
    return getLessonSchemaPlan(lessonForm.subject, topic, title);
  }, [lessonForm.subject, lessonForm.topic, lessonForm.title, lessonTopicOptions, lessonUnitOptions]);
  const educationInventory = useMemo(() => {
    const source = educationConfig ?? parsedEducationConfig;
    const subjects = source?.subjects.length ?? 0;
    const topics = source?.subjects.reduce((sum, subject) => sum + subject.topics.length, 0) ?? 0;
    const lessons = source?.subjects.reduce(
      (sum, subject) => sum + subject.topics.reduce((topicSum, topic) => topicSum + topic.lessons.length, 0),
      0
    ) ?? 0;
    return { subjects, topics, lessons };
  }, [educationConfig, parsedEducationConfig]);
  const educationConfigSource = parsedEducationConfig ?? educationConfig;
  const selectedEducationSubjectConfig = useMemo(
    () => educationConfigSource?.subjects.find((subject) => subject.subject === selectedEducationSubject) ?? null,
    [educationConfigSource, selectedEducationSubject]
  );
  const selectedEducationTopicConfig = useMemo(
    () => selectedEducationSubjectConfig?.topics.find((topic) => topic.title === selectedEducationTopic) ?? selectedEducationSubjectConfig?.topics[0] ?? null,
    [selectedEducationSubjectConfig, selectedEducationTopic]
  );
  const selectedEducationLessonConfig = useMemo(
    () => selectedEducationTopicConfig?.lessons.find((lesson) => lesson.title === selectedEducationLesson) ?? selectedEducationTopicConfig?.lessons[0] ?? null,
    [selectedEducationTopicConfig, selectedEducationLesson]
  );

  const selectedLessonBlock = useMemo(
    () => parsedLessonStructured?.blocks.find((block) => block.id === selectedLessonBlockId) ?? parsedLessonStructured?.blocks[0] ?? null,
    [parsedLessonStructured, selectedLessonBlockId]
  );

  useEffect(() => {
    setSidebarOpen(useSidebarNav);
  }, [useSidebarNav]);

  useEffect(() => {
    void (async () => {
      const initialPreferences = await getAppPreferences();
      setPreferences(initialPreferences);

      try {
        await syncWithServer();
      } catch {
        // Admin lock can still rely on cached preferences when offline.
      }

      const refreshedPreferences = await getAppPreferences();
      setPreferences(refreshedPreferences);
      setAuthReady(true);
    })();
  }, []);

  const loadData = useCallback(async () => {
    try {
      await syncWithServer();
    } catch {
      // Keep the admin console usable with cached local data when offline.
    }

    const [adminData, questionData, lessonData, lessonSummary, flashcardData, flashcardSummary, feedbackData, prefs, curriculumConfig] = await Promise.all([
      getAdminOverview(),
      getAllQuestions(),
      getLessons(),
      getLearningOverview(),
      getAllFlashcards(),
      getFlashcardOverview(),
      getFeedbackEntries(),
      getAppPreferences(),
      getEducationConfig(),
    ]);
    setOverview(adminData);
    setQuestions(questionData);
    setLessons(lessonData);
    setLearningOverview(lessonSummary);
    setFlashcards(flashcardData);
    setFlashcardOverview(flashcardSummary);
    setFeedbackEntries(feedbackData);
    setPreferences(prefs);
    setEducationConfig(curriculumConfig);
    setEducationConfigText(JSON.stringify(curriculumConfig, null, 2));
    const firstSubject = curriculumConfig.subjects[0];
    setSelectedEducationSubject(firstSubject?.subject ?? 'mathematics');
    setSelectedEducationTopic(firstSubject?.topics[0]?.title ?? '');
    setSelectedEducationLesson(firstSubject?.topics[0]?.lessons[0]?.title ?? '');
    setBrandingForm({
      app_name: prefs.app_name,
      app_title: prefs.app_title,
      app_slug: prefs.app_slug,
    });
    setAdminPreferenceForm({
      admin_default_tab: prefs.admin_default_tab,
    });
    setReleaseForm({
      content_release_version: prefs.content_release_version,
      content_release_notes: prefs.content_release_notes,
      content_release_published_at: prefs.content_release_published_at,
    });
    setExperienceForm({
      weekly_goal_sessions: String(prefs.weekly_goal_sessions),
      theme_preference: prefs.theme_preference,
      haptics_enabled: prefs.haptics_enabled,
      auto_sync_enabled: prefs.auto_sync_enabled,
      show_study_tips: prefs.show_study_tips,
    });
    setVisibilityForm({
      home_show_continue_learning: prefs.home_show_continue_learning,
      home_show_weekly_focus: prefs.home_show_weekly_focus,
      home_show_study_planner: prefs.home_show_study_planner,
      home_show_learning_hub: prefs.home_show_learning_hub,
      home_show_mock_exam_banner: prefs.home_show_mock_exam_banner,
      home_show_recent_activity: prefs.home_show_recent_activity,
      feature_show_progress: prefs.feature_show_progress,
      feature_show_planner: prefs.feature_show_planner,
      feature_show_calculator: prefs.feature_show_calculator,
      feature_show_flashcards: prefs.feature_show_flashcards,
      feature_show_about: prefs.feature_show_about,
      feature_show_review: prefs.feature_show_review,
      feature_show_feedback: prefs.feature_show_feedback,
    });
    setExamControlForm({
      enabled_subjects: prefs.enabled_subjects,
      exam_duration_minutes: String(prefs.exam_duration_minutes),
      exam_question_count: String(prefs.exam_question_count),
    });
    setActiveTab(prefs.admin_default_tab);
  }, []);

  const handleSync = useCallback(async () => {
    if (syncing) {
      return;
    }

    setSyncing(true);
    setSyncMessage({ tone: 'idle', text: 'Syncing owner content and shared app settings...' });
    try {
      await loadData();
      setSyncMessage({ tone: 'success', text: 'Sync complete. Shared app settings and owner content are up to date.' });
      Alert.alert('Sync complete', 'Shared app settings and owner-managed content have been refreshed.');
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Sync failed. Check your connection and try again.';
      setSyncMessage({ tone: 'error', text: message });
      Alert.alert('Sync failed', message);
    } finally {
      setSyncing(false);
    }
  }, [loadData, syncing]);

  useEffect(() => {
    if (!locked) {
      void loadData();
    }
  }, [locked, loadData]);

  useFocusEffect(
    useCallback(() => {
      if (!locked) {
        void loadData();
      }
    }, [locked, loadData])
  );

  const resolvedTheme =
    preferences?.theme_preference === 'system'
      ? systemScheme === 'dark' ? 'dark' : 'light'
      : preferences?.theme_preference;
  const isDark = resolvedTheme === 'dark';
  const colors = isDark
    ? {
        screen: '#07111F',
        card: '#101A2C',
        cardSoft: '#162235',
        text: '#F8FAFC',
        muted: '#94A3B8',
        border: '#22314A',
        input: '#0F172A',
        chip: '#162235',
        chipActive: '#1E3A8A',
        chipText: '#CBD5E1',
        chipTextActive: '#DBEAFE',
        buttonSoft: '#162B52',
        buttonSoftText: '#93C5FD',
      }
    : {
        screen: '#EAF0F8',
        card: '#FFFFFF',
        cardSoft: '#F8FAFC',
        text: '#0F172A',
        muted: '#64748B',
        border: '#D9E2EC',
        input: '#F8FAFC',
        chip: '#F1F5F9',
        chipActive: '#DBEAFE',
        chipText: '#475569',
        chipTextActive: '#1D4ED8',
        buttonSoft: '#EFF6FF',
        buttonSoftText: '#1D4ED8',
      };
  const pendingOwnerSyncCount = (overview?.sync.pendingQuestionSync ?? 0) + (overview?.sync.pendingConfigSync ?? 0);
  const pendingLearnerSyncCount = (overview?.sync.pendingSessionSync ?? 0) + (overview?.sync.pendingAnswerSync ?? 0);

  const closeQuickActionSheet = () => setQuickActionSheetOpen(false);

  const openQuickActionSheet = () => setQuickActionSheetOpen(true);

  const handleQuickAction = (action: 'question' | 'lesson' | 'flashcard' | 'release' | 'cms' | 'sync') => {
    closeQuickActionSheet();

    if (action === 'question') {
      setEditingId(null);
      setForm(createEmptyDraft());
      setActiveTab('editor');
      setOpenSections((prev) => ({ ...prev, editor_form: true }));
      return;
    }

    if (action === 'lesson') {
      resetLessonForm();
      setLessonEditingId(null);
      setActiveTab('lessons');
      setOpenSections((prev) => ({ ...prev, lessons_editor: true }));
      return;
    }

    if (action === 'flashcard') {
      resetFlashcardForm();
      setFlashcardEditingId(null);
      setActiveTab('flashcards');
      setOpenSections((prev) => ({ ...prev, flashcards_editor: true }));
      return;
    }

    if (action === 'release') {
      setActiveTab('manage');
      setOpenSections((prev) => ({ ...prev, manage_release: true }));
      return;
    }

    if (action === 'cms') {
      router.push('/cms-studio');
      return;
    }

    void handleSync();
  };

  const closeDesktopSearch = () => {
    setDesktopSearchOpen(false);
    setDesktopSearchQuery('');
  };

  const desktopSearchItems = useMemo(
    () => [
      ...ADMIN_TABS.map((tab) => ({
        id: `tab-${tab.key}`,
        title: tab.title,
        description: tab.description,
        meta: 'Workspace',
        onPress: () => {
          setActiveTab(tab.key);
          closeDesktopSearch();
        },
      })),
      {
        id: 'action-sync',
        title: syncing ? 'Syncing now' : 'Run Sync',
        description: 'Push owner changes and pull the latest shared updates.',
        meta: 'Action',
        onPress: () => {
          closeDesktopSearch();
          void handleSync();
        },
      },
      {
        id: 'action-release',
        title: 'Release Manager',
        description: 'Open publishing controls and update release notes before syncing.',
        meta: 'Action',
        onPress: () => {
          setActiveTab('manage');
          setOpenSections((prev) => ({ ...prev, manage_release: true }));
          closeDesktopSearch();
        },
      },
      {
        id: 'action-cms',
        title: 'CMS Studio',
        description: `Open no-code pages and CMS controls. ${overview?.publishedCmsPages ?? 0} page${(overview?.publishedCmsPages ?? 0) === 1 ? '' : 's'} currently published.`,
        meta: 'CMS',
        onPress: () => {
          closeDesktopSearch();
          router.push('/cms-studio');
        },
      },
      {
        id: 'action-content-search',
        title: 'Search Study Content',
        description: 'Search questions, lessons, flashcards, and published CMS pages.',
        meta: 'Search',
        onPress: () => {
          closeDesktopSearch();
          router.push('/search');
        },
      },
    ],
    [closeDesktopSearch, overview?.publishedCmsPages, router, syncing]
  );

  const filteredDesktopSearchItems = useMemo(() => {
    const query = desktopSearchQuery.trim().toLowerCase();
    if (!query) return desktopSearchItems;

    return desktopSearchItems.filter((item) =>
      [item.title, item.description, item.meta].some((value) => value.toLowerCase().includes(query))
    );
  }, [desktopSearchItems, desktopSearchQuery]);

  const filteredQuestions = useMemo(() => {
    return questions.filter((question) => {
      const matchesSearch =
        !search.trim() ||
        question.question_text.toLowerCase().includes(search.toLowerCase()) ||
        (question.topic ?? '').toLowerCase().includes(search.toLowerCase());
      const matchesSubject = subjectFilter === 'ALL' || question.subject === subjectFilter;
      const matchesExam = examFilter === 'ALL' || question.exam_type === examFilter;
      return matchesSearch && matchesSubject && matchesExam;
    });
  }, [questions, search, subjectFilter, examFilter]);

  const filteredLessons = useMemo(() => {
    return lessons.filter((lesson) => {
      const matchesSearch =
        !lessonSearch.trim() ||
        lesson.title.toLowerCase().includes(lessonSearch.toLowerCase()) ||
        lesson.topic.toLowerCase().includes(lessonSearch.toLowerCase()) ||
        lesson.summary.toLowerCase().includes(lessonSearch.toLowerCase());
      const matchesSubject = lessonSubjectFilter === 'ALL' || lesson.subject === lessonSubjectFilter;
      return matchesSearch && matchesSubject;
    });
  }, [lessons, lessonSearch, lessonSubjectFilter]);

  const filteredFlashcards = useMemo(() => {
    return flashcards.filter((card) => {
      const matchesSearch =
        !flashcardSearch.trim() ||
        card.prompt.toLowerCase().includes(flashcardSearch.toLowerCase()) ||
        card.answer.toLowerCase().includes(flashcardSearch.toLowerCase()) ||
        card.topic.toLowerCase().includes(flashcardSearch.toLowerCase());
      const matchesSubject = flashcardSubjectFilter === 'ALL' || card.subject === flashcardSubjectFilter;
      return matchesSearch && matchesSubject;
    });
  }, [flashcards, flashcardSearch, flashcardSubjectFilter]);

  const updateOption = (label: QuestionOption['label'], text: string) => {
    setForm((prev) => ({
      ...prev,
      options: prev.options.map((item) => (item.label === label ? { ...item, text } : item)),
    }));
  };

  const resetForm = () => {
    setEditingId(null);
    setForm(createEmptyDraft());
  };

  const resetLessonForm = () => {
    const nextDraft = createEmptyLessonDraft();
    setLessonEditingId(null);
    setLessonForm(nextDraft);
    setLessonStructuredText(JSON.stringify(nextDraft.structured_content, null, 2));
    setSelectedLessonBlockId(nextDraft.structured_content?.blocks[0]?.id ?? null);
  };

  const applyCurriculumLessonDraft = (subject: Subject, topic?: string, title?: string) => {
    const nextDraft = createCurriculumLessonDraft(subject, topic, title);
    setLessonForm((prev) => ({
      ...nextDraft,
      level: prev.level,
      is_featured: prev.is_featured,
      estimated_minutes: prev.estimated_minutes || nextDraft.estimated_minutes,
    }));
    setLessonStructuredText(JSON.stringify(nextDraft.structured_content, null, 2));
    setSelectedLessonBlockId(nextDraft.structured_content?.blocks[0]?.id ?? null);
  };

  const updateEducationEditor = (updater: (current: EducationConfig) => EducationConfig) => {
    const current = parsedEducationConfig ?? educationConfig;
    if (!current) {
      Alert.alert('Education engine unavailable', 'The curriculum config is not ready yet.');
      return;
    }
    const next = updater(current);
    setEducationConfig(next);
    setEducationConfigText(JSON.stringify(next, null, 2));
  };

  const updateSelectedEducationLesson = (
    updater: (lesson: NonNullable<typeof selectedEducationLessonConfig>) => NonNullable<typeof selectedEducationLessonConfig>
  ) => {
    if (!selectedEducationSubjectConfig || !selectedEducationTopicConfig || !selectedEducationLessonConfig) {
      return;
    }
    updateEducationEditor((current) => ({
      ...current,
      subjects: current.subjects.map((subject) =>
        subject.subject !== selectedEducationSubject
          ? subject
          : {
              ...subject,
              topics: subject.topics.map((topic) =>
                topic.title !== selectedEducationTopicConfig.title
                  ? topic
                  : {
                      ...topic,
                      lessons: topic.lessons.map((lesson) =>
                        lesson.title !== selectedEducationLessonConfig.title ? lesson : updater(lesson)
                      ),
                    }
              ),
            }
      ),
    }));
  };

  const updateStructuredLesson = (updater: (current: StructuredLessonContent) => StructuredLessonContent) => {
    if (!parsedLessonStructured) {
      Alert.alert('Invalid structured content', 'Fix the structured lesson JSON before using the block editor.');
      return;
    }

    const next = updater(parsedLessonStructured);
    setLessonStructuredText(JSON.stringify(next, null, 2));
    if (!selectedLessonBlockId && next.blocks[0]) {
      setSelectedLessonBlockId(next.blocks[0].id);
    }
  };

  const updateStructuredBlock = (blockId: string, updater: (block: StructuredLessonBlock) => StructuredLessonBlock) => {
    updateStructuredLesson((current) => ({
      ...current,
      blocks: current.blocks.map((block) => (block.id === blockId ? updater(block) : block)),
    }));
  };

  const resetFlashcardForm = () => {
    setFlashcardEditingId(null);
    setFlashcardForm(createEmptyFlashcardDraft());
  };

  const handleSave = async () => {
    if (!form.question_text.trim() || !form.explanation.trim() || form.options.some((item) => !item.text.trim())) {
      Alert.alert('Missing fields', 'Fill the question, all options, and the explanation before saving.');
      return;
    }

    setSaving(true);
    const payload: QuestionDraft = {
      ...form,
      topic: form.topic?.trim() || null,
      year: form.year || null,
      question_text: form.question_text.trim(),
      explanation: form.explanation.trim(),
      options: form.options.map((item) => ({ ...item, text: item.text.trim() })),
    };

    if (editingId) {
      await updateQuestion(editingId, payload);
    } else {
      await createQuestion(payload);
    }

    await loadData();
    resetForm();
    setSaving(false);
    Alert.alert('Saved', editingId ? 'Question updated successfully.' : 'Question added to the local database.');
  };

  const handleDelete = async (questionId: string) => {
    await deleteQuestion(questionId);
    await loadData();
    if (editingId === questionId) {
      resetForm();
    }
  };

  const handleLessonSave = async () => {
    if (!lessonForm.title.trim() || !lessonForm.summary.trim() || !lessonForm.topic.trim()) {
      Alert.alert('Missing fields', 'Fill the lesson title, summary, and topic before saving.');
      return;
    }

    let parsedStructured: LessonDraft['structured_content'] = null;
    try {
      parsedStructured = JSON.parse(lessonStructuredText);
    } catch {
      Alert.alert('Invalid structured content', 'Fix the structured lesson JSON before saving.');
      return;
    }

    if (!parsedStructured || !Array.isArray(parsedStructured.blocks) || parsedStructured.blocks.length === 0) {
      Alert.alert('Missing blocks', 'Add at least one structured lesson block before saving.');
      return;
    }

    const missingRequiredBlocks = lessonSchemaPlan.requiredBlocks.filter(
      (requiredType) => !parsedStructured?.blocks.some((block) => block.type === requiredType)
    );

    if (missingRequiredBlocks.length > 0) {
      Alert.alert(
        'Schema incomplete',
        `This ${lessonSchemaPlan.lessonType} lesson is missing required blocks: ${missingRequiredBlocks.join(', ')}.`
      );
      return;
    }

    const payload = normalizeLessonDraft({
      ...lessonForm,
      structured_content: {
        ...parsedStructured,
        mode: lessonSchemaPlan.mode,
        meta: {
          ...(parsedStructured.meta ?? {}),
          chapter_title: lessonForm.topic.trim(),
          chapter_subtitle: lessonForm.summary.trim(),
          lesson_type: lessonSchemaPlan.lessonType,
          curriculum_path: [lessonForm.subject, lessonForm.topic.trim(), lessonForm.title.trim()],
          supported_interactions: lessonSchemaPlan.supportedInteractions,
          supported_assessments: lessonSchemaPlan.supportedAssessments,
        },
      },
    });

    setSaving(true);
    if (lessonEditingId) {
      await updateLesson(lessonEditingId, payload);
    } else {
      await createLesson(payload);
    }

    await loadData();
    resetLessonForm();
    setSaving(false);
    Alert.alert('Saved', lessonEditingId ? 'Lesson updated successfully.' : 'Lesson added successfully.');
  };

  const handleLessonDelete = async (lessonId: string) => {
    await deleteLesson(lessonId);
    await loadData();
    if (lessonEditingId === lessonId) {
      resetLessonForm();
    }
  };

  const handleLessonImport = async () => {
    try {
      const parsed = JSON.parse(lessonImportText) as LessonDraft[];
      await importLessons(parsed);
      await loadData();
      setLessonImportText('');
      Alert.alert('Imported', `${parsed.length} lessons added successfully.`);
    } catch {
      Alert.alert('Import failed', 'Paste a valid JSON array of lesson objects.');
    }
  };

  const handleLessonExport = async () => {
    const exported = await exportLessonBank();
    setLessonExportText(JSON.stringify(exported, null, 2));
  };

  const handleEducationConfigSave = async () => {
    let parsed: EducationConfig | null = null;
    try {
      parsed = JSON.parse(educationConfigText) as EducationConfig;
    } catch {
      Alert.alert('Invalid curriculum config', 'Fix the education engine JSON before saving.');
      return;
    }

    if (!parsed || !Array.isArray(parsed.subjects) || parsed.subjects.length === 0) {
      Alert.alert('Missing curriculum data', 'Add at least one subject configuration before saving.');
      return;
    }

    setSaving(true);
    const saved = await updateEducationConfig(parsed);
    setEducationConfig(saved);
    setEducationConfigText(JSON.stringify(saved, null, 2));
    await loadData();
    setSaving(false);
    Alert.alert('Saved', 'Education engine configuration updated successfully.');
  };

  const handleFlashcardSave = async () => {
    if (!flashcardForm.topic.trim() || !flashcardForm.prompt.trim() || !flashcardForm.answer.trim()) {
      Alert.alert('Missing fields', 'Fill the topic, prompt, and answer before saving.');
      return;
    }

    const payload: FlashcardDraft = {
      ...flashcardForm,
      topic: flashcardForm.topic.trim(),
      prompt: flashcardForm.prompt.trim(),
      answer: flashcardForm.answer.trim(),
      hint: flashcardForm.hint?.trim() || null,
    };

    setSaving(true);
    if (flashcardEditingId) {
      await updateFlashcard(flashcardEditingId, payload);
    } else {
      await createFlashcard(payload);
    }

    await loadData();
    resetFlashcardForm();
    setSaving(false);
    Alert.alert('Saved', flashcardEditingId ? 'Flashcard updated successfully.' : 'Flashcard added successfully.');
  };

  const handleFlashcardDelete = async (flashcardId: string) => {
    await deleteFlashcard(flashcardId);
    await loadData();
    if (flashcardEditingId === flashcardId) {
      resetFlashcardForm();
    }
  };

  const handleFlashcardImport = async () => {
    try {
      const parsed = JSON.parse(flashcardImportText) as FlashcardDraft[];
      await importFlashcards(parsed);
      await loadData();
      setFlashcardImportText('');
      Alert.alert('Imported', `${parsed.length} flashcards added successfully.`);
    } catch {
      Alert.alert('Import failed', 'Paste a valid JSON array of flashcard objects.');
    }
  };

  const handleFlashcardExport = async () => {
    const exported = await exportFlashcardBank();
    setFlashcardExportText(JSON.stringify(exported, null, 2));
  };

  const handleImport = async () => {
    try {
      const parsed = JSON.parse(importText) as QuestionDraft[];
      await importQuestions(parsed);
      await loadData();
      setImportText('');
      Alert.alert('Imported', `${parsed.length} questions added successfully.`);
    } catch {
      Alert.alert('Import failed', 'Paste a valid JSON array of question objects.');
    }
  };

  const handleExport = async () => {
    const exported = await exportQuestionBank();
    setExportText(JSON.stringify(exported, null, 2));
  };

  const handleBrandingSave = async () => {
    const updated = await updateAppPreferences({
      app_name: brandingForm.app_name.trim() || 'StudyFlow by ZeeFlow',
      app_title: brandingForm.app_title.trim() || 'StudyFlow by ZeeFlow',
      app_slug: brandingForm.app_slug.trim() || 'studyflow-by-zeeflow',
    });
    setPreferences(updated);
    setBrandingForm({
      app_name: updated.app_name,
      app_title: updated.app_title,
      app_slug: updated.app_slug,
    });
    Alert.alert('Branding updated', 'Visible app branding was updated. About and other preference-driven screens will reflect it when reopened. Build-time package identity still needs a rebuild.');
  };

  const handleAdminPreferenceSave = async () => {
    const updated = await updateAppPreferences({
      admin_default_tab: adminPreferenceForm.admin_default_tab,
    });
    setPreferences(updated);
    setAdminPreferenceForm({
      admin_default_tab: updated.admin_default_tab,
    });
    setActiveTab(updated.admin_default_tab);
    Alert.alert('Admin preferences updated', 'Your admin lock and default admin tab have been saved.');
  };

  const handleReleaseSave = async (mode: 'draft' | 'publish') => {
    const nextVersion = releaseForm.content_release_version.trim() || '1.0.0';
    const nextNotes = releaseForm.content_release_notes.trim();
    const nextPublishedAt =
      mode === 'publish'
        ? new Date().toISOString()
        : releaseForm.content_release_published_at;

    const updated = await updateAppPreferences({
      content_release_version: nextVersion,
      content_release_notes: nextNotes,
      content_release_published_at: nextPublishedAt,
    });
    setPreferences(updated);
    setReleaseForm({
      content_release_version: updated.content_release_version,
      content_release_notes: updated.content_release_notes,
      content_release_published_at: updated.content_release_published_at,
    });
    Alert.alert(
      mode === 'publish' ? 'Release published' : 'Release draft saved',
      mode === 'publish'
        ? 'Release metadata was saved for sync. User devices will receive it the next time they come online and refresh.'
        : 'Release notes were saved as a draft in the shared config.'
    );
  };

  const handleExperienceSave = async () => {
    const updated = await updateAppPreferences({
      weekly_goal_sessions: Math.max(1, Number(experienceForm.weekly_goal_sessions) || 5),
      theme_preference: experienceForm.theme_preference,
      haptics_enabled: experienceForm.haptics_enabled,
      auto_sync_enabled: experienceForm.auto_sync_enabled,
      show_study_tips: experienceForm.show_study_tips,
    });
    setPreferences(updated);
    setExperienceForm({
      weekly_goal_sessions: String(updated.weekly_goal_sessions),
      theme_preference: updated.theme_preference,
      haptics_enabled: updated.haptics_enabled,
      auto_sync_enabled: updated.auto_sync_enabled,
      show_study_tips: updated.show_study_tips,
    });
    Alert.alert('App experience updated', 'Shared app behavior settings have been saved for sync.');
  };

  const handleVisibilitySave = async () => {
    const updated = await updateAppPreferences({ ...visibilityForm });
    setPreferences(updated);
    setVisibilityForm({
      home_show_continue_learning: updated.home_show_continue_learning,
      home_show_weekly_focus: updated.home_show_weekly_focus,
      home_show_study_planner: updated.home_show_study_planner,
      home_show_learning_hub: updated.home_show_learning_hub,
      home_show_mock_exam_banner: updated.home_show_mock_exam_banner,
      home_show_recent_activity: updated.home_show_recent_activity,
      feature_show_progress: updated.feature_show_progress,
      feature_show_planner: updated.feature_show_planner,
      feature_show_calculator: updated.feature_show_calculator,
      feature_show_flashcards: updated.feature_show_flashcards,
      feature_show_about: updated.feature_show_about,
      feature_show_review: updated.feature_show_review,
      feature_show_feedback: updated.feature_show_feedback,
    });
    Alert.alert('Visibility updated', 'Home sections and feature visibility settings were saved for sync.');
  };

  const handleExamControlSave = async () => {
    const updated = await updateAppPreferences({
      enabled_subjects: examControlForm.enabled_subjects.length > 0 ? examControlForm.enabled_subjects : SUBJECTS.map((subject) => subject.key),
      exam_duration_minutes: Math.max(5, Number(examControlForm.exam_duration_minutes) || 40),
      exam_question_count: Math.max(1, Number(examControlForm.exam_question_count) || 10),
    });
    setPreferences(updated);
    setExamControlForm({
      enabled_subjects: updated.enabled_subjects,
      exam_duration_minutes: String(updated.exam_duration_minutes),
      exam_question_count: String(updated.exam_question_count),
    });
    Alert.alert('Exam controls updated', 'Subject availability and exam defaults were saved for sync.');
  };

  const handleUnlock = async () => {
    setLockError('');
    setUnlocking(true);

    try {
      if (!isSupabaseConfigured) {
        setLockError('Admin access requires a configured cloud owner account in this build.');
        return;
      }

      if (!(await isCurrentUserAdmin())) {
        setLockError('Sign in with an owner account before opening the admin console.');
        return;
      }

      await syncWithServer();
      setLocked(false);
    } catch {
      setLockError('Unable to verify owner access. Check your connection and try again.');
      return;
    } finally {
      setUnlocking(false);
    }
  };

  const toggleSection = (key: string) => {
    setOpenSections((prev) => ({
      ...prev,
      [key]: !prev[key],
    }));
  };

  const handleNavSelect = (tabKey: AdminTabKey) => {
    setActiveTab(tabKey);
    if (!useSidebarNav) {
      setSidebarOpen(false);
    }
  };

  const renderAdminTabIcon = (tabKey: AdminTabKey, color: string) => {
    if (tabKey === 'overview') return <ShieldCheck size={18} color={color} strokeWidth={2.2} />;
    if (tabKey === 'questions') return <Database size={18} color={color} strokeWidth={2.2} />;
    if (tabKey === 'editor') return <Pencil size={18} color={color} strokeWidth={2.2} />;
    if (tabKey === 'lessons') return <FileJson size={18} color={color} strokeWidth={2.2} />;
    if (tabKey === 'flashcards') return <PlusCircle size={18} color={color} strokeWidth={2.2} />;
    return <Lock size={18} color={color} strokeWidth={2.2} />;
  };

  const renderToggleRow = (
    label: string,
    description: string,
    value: boolean,
    onValueChange: (next: boolean) => void
  ) => (
    <View style={[styles.toggleControlRow, { borderColor: colors.border, backgroundColor: colors.input }]}>
      <View style={styles.toggleControlBody}>
        <Text style={[styles.toggleControlLabel, { color: colors.text }]}>{label}</Text>
        <Text style={[styles.toggleControlDescription, { color: colors.muted }]}>{description}</Text>
      </View>
      <Switch
        value={value}
        onValueChange={onValueChange}
        trackColor={{ false: '#CBD5E1', true: '#60A5FA' }}
        thumbColor="#FFFFFF"
      />
    </View>
  );

  if (locked) {
    return (
      <SafeAreaView style={[styles.safe, { backgroundColor: colors.screen }]}>
        <ScrollView contentContainerStyle={[styles.lockWrap, compactLockView && styles.lockWrapCompact]}>
          <LinearGradient colors={['#0B1220', '#12315E', '#2563EB']} style={[styles.lockCard, compactLockView && styles.lockCardCompact]}>
            <View style={[styles.lockBrandRow, compactLockView && styles.lockBrandRowCompact]}>
              <Image source={require('../assets/images/icon.png')} style={[styles.lockBrandLogo, compactLockView && styles.lockBrandLogoCompact]} />
              <View style={styles.lockBrandText}>
                <Text style={[styles.lockBrandTitle, compactLockView && styles.lockBrandTitleCompact]}>{preferences?.app_title || 'StudyFlow by ZeeFlow'}</Text>
                <Text style={styles.lockBrandSub}>Owner publishing console</Text>
              </View>
            </View>

            <View style={styles.lockShell}>
              <View style={[styles.lockShieldWrap, compactLockView && styles.lockShieldWrapCompact]}>
                <View style={[styles.lockShield, compactLockView && styles.lockShieldCompact]}>
                  <Lock size={28} color="#FFFFFF" strokeWidth={2.2} />
                </View>
              </View>

              <View style={[styles.lockPanel, compactLockView && styles.lockPanelCompact]}>
                <Text style={styles.lockPanelEyebrow}>Admin Access</Text>
                <Text style={[styles.lockTitle, compactLockView && styles.lockTitleCompact]}>Unlock the owner console</Text>
                <Text style={[styles.lockText, compactLockView && styles.lockTextCompact]}>
                  Sign in with an approved owner account to publish releases, update synced study content, and manage the app experience users receive after refresh.
                </Text>

                <View style={[styles.lockInfoRow, compactLockView && styles.lockInfoRowCompact]}>
                  <View style={styles.lockInfoPill}>
                    <Text style={styles.lockInfoLabel}>Release</Text>
                    <Text style={styles.lockInfoValue}>{preferences?.content_release_version ?? '1.0.0'}</Text>
                  </View>
                  <View style={styles.lockInfoPill}>
                    <Text style={styles.lockInfoLabel}>Pending</Text>
                    <Text style={styles.lockInfoValue}>{pendingOwnerSyncCount}</Text>
                  </View>
                </View>

                <Text style={styles.lockFieldLabel}>Owner account</Text>
                <Text style={styles.lockStatus}>Admin access is verified through the signed-in Supabase account.</Text>

                {!authReady ? <Text style={styles.lockStatus}>Checking latest admin access settings...</Text> : null}
                {lockError ? <Text style={styles.lockError}>{lockError}</Text> : null}

                <TouchableOpacity
                  style={[styles.unlockBtn, !authReady && styles.unlockBtnDisabled]}
                  onPress={() => void handleUnlock()}
                  disabled={!authReady || unlocking}
                  activeOpacity={0.88}
                >
                  <Text style={styles.unlockBtnText}>{unlocking ? 'Checking access...' : 'Enter Admin Console'}</Text>
                </TouchableOpacity>

                <Text style={[styles.lockHint, compactLockView && styles.lockHintCompact]}>
                  This screen is for the app owner only. It does not create a separate user-facing admin account system.
                </Text>

                <TouchableOpacity style={styles.backLink} onPress={() => router.replace('/(tabs)')} activeOpacity={0.75}>
                  <Text style={styles.backLinkText}>Back to app</Text>
                </TouchableOpacity>
              </View>
            </View>
          </LinearGradient>
        </ScrollView>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={[styles.safe, { backgroundColor: colors.screen }]}>
      <ScrollView style={styles.scroll} showsVerticalScrollIndicator={false}>
        {compactAdminView ? (
          <LinearGradient colors={['#2563EB', '#3B82F6', '#60A5FA']} style={styles.mobileHero}>
            <View style={styles.mobileHeroTopRow}>
              <TouchableOpacity style={styles.mobileHeroIconBtn} onPress={() => router.back()} activeOpacity={0.8}>
                <ArrowLeft size={18} color="#FFFFFF" strokeWidth={2.2} />
              </TouchableOpacity>
              <View style={styles.mobileHeroBrand}>
                <Image source={require('../assets/images/icon.png')} style={styles.mobileHeroLogo} />
                <View style={styles.mobileHeroBrandText}>
                  <Text style={styles.mobileHeroTitle}>{preferences?.app_title || 'StudyFlow by ZeeFlow'}</Text>
                  <Text style={styles.mobileHeroSub}>Owner publishing console</Text>
                </View>
              </View>
              <View style={styles.mobileHeroActions}>
                <TouchableOpacity
                  style={styles.mobileHeroIconBtn}
                  onPress={() => {
                    void handleSync();
                  }}
                  disabled={syncing}
                  activeOpacity={0.85}
                >
                  <RefreshCw size={17} color="#FFFFFF" strokeWidth={2.2} />
                </TouchableOpacity>
                <TouchableOpacity style={styles.mobileHeroAvatar} onPress={() => setSidebarOpen(true)} activeOpacity={0.85}>
                  <ShieldCheck size={18} color="#1D4ED8" strokeWidth={2.2} />
                </TouchableOpacity>
              </View>
            </View>
          </LinearGradient>
        ) : !useSidebarNav ? (
          <LinearGradient colors={['#071126', '#12366B', '#0F6CBD']} style={[styles.hero, compactAdminView && styles.heroCompact]}>
            <View style={styles.heroControls}>
              <View style={styles.heroControlGroup}>
                <TouchableOpacity style={styles.backBtn} onPress={() => router.back()} activeOpacity={0.8}>
                  <ArrowLeft size={18} color="#fff" strokeWidth={2.2} />
                </TouchableOpacity>
                {!useSidebarNav ? (
                  <TouchableOpacity style={styles.backBtn} onPress={() => setSidebarOpen(true)} activeOpacity={0.8}>
                    <Menu size={18} color="#fff" strokeWidth={2.2} />
                  </TouchableOpacity>
                ) : null}
              </View>
              <View style={styles.heroStatusRow}>
                <View style={styles.heroStatusBadge}>
                  <Text style={styles.heroStatusText}>Owner mode</Text>
                </View>
                <TouchableOpacity
                  style={styles.heroSyncBtn}
                  onPress={() => {
                    void handleSync();
                  }}
                  disabled={syncing}
                  activeOpacity={0.85}
                >
                  <RefreshCw size={15} color="#DCEBFF" strokeWidth={2.2} />
                </TouchableOpacity>
              </View>
            </View>

            <View style={[styles.heroBrandRow, compactAdminView && styles.heroBrandRowCompact]}>
              <View style={styles.heroBrandBlock}>
                <View style={styles.heroBrandTitleRow}>
                  <Image source={require('../assets/images/icon.png')} style={styles.heroBrandLogo} />
                  <View style={styles.heroBrandTextWrap}>
                    <Text style={styles.heroEyebrow}>Owner Console</Text>
                    <Text style={[styles.heroTitle, compactAdminView && styles.heroTitleCompact]}>{preferences?.app_title || 'StudyFlow by ZeeFlow'}</Text>
                  </View>
                </View>
                <Text style={[styles.heroSub, compactAdminView && styles.heroSubCompact]}>
                  Publish content updates, monitor user reach, and control what devices receive the next time they come online.
                </Text>
              </View>

              <View style={[styles.heroOwnerCard, compactAdminView && styles.heroOwnerCardCompact]}>
                <Text style={styles.heroOwnerLabel}>Current release</Text>
                <Text style={styles.heroOwnerValue}>{releaseVersion}</Text>
                <Text style={styles.heroOwnerMeta}>Published {formatAdminTimestamp(preferences?.content_release_published_at)}</Text>
              </View>
            </View>

            <View style={styles.heroStatGrid}>
              <View style={styles.heroStatCard}>
                <Text style={styles.heroStatLabel}>Pending sync</Text>
                <Text style={styles.heroStatValue}>{pendingOwnerSyncCount}</Text>
                <Text style={styles.heroStatMeta}>Owner changes waiting to publish</Text>
              </View>
              <View style={styles.heroStatCard}>
                <Text style={styles.heroStatLabel}>Users reached</Text>
                <Text style={styles.heroStatValue}>{overview?.usage?.activeToday ?? 0}</Text>
                <Text style={styles.heroStatMeta}>Devices seen online today</Text>
              </View>
              <View style={styles.heroStatCard}>
                <Text style={styles.heroStatLabel}>Content bank</Text>
                <Text style={styles.heroStatValue}>{totalContentFootprint}</Text>
                <Text style={styles.heroStatMeta}>Questions, lessons, and flashcards</Text>
              </View>
            </View>
          </LinearGradient>
        ) : null}

        <View style={[styles.content, useSidebarNav && styles.contentWide, useSidebarNav && styles.desktopContent]}>
          {!useSidebarNav ? (
            <View style={styles.mobileDashboardIntro}>
              <View style={styles.mobileSectionHeader}>
                <Text style={[styles.mobileSectionTitle, { color: colors.text }]}>{activeSection.title}</Text>
                <TouchableOpacity style={[styles.mobileSectionAction, { backgroundColor: colors.buttonSoft }]} onPress={() => setSidebarOpen(true)} activeOpacity={0.85}>
                  <Text style={[styles.mobileSectionActionText, { color: colors.buttonSoftText }]}>Sections</Text>
                </TouchableOpacity>
              </View>
              {activeTab === 'overview' ? (
                <>
                  <TouchableOpacity
                    style={[styles.mobileSearchCard, { backgroundColor: colors.card, borderColor: colors.border }]}
                    onPress={() => router.push('/search')}
                    activeOpacity={0.88}
                  >
                    <Search size={18} color={colors.muted} strokeWidth={2.2} />
                    <Text style={[styles.mobileSearchText, { color: colors.muted }]}>Search admin workspace...</Text>
                    <View style={[styles.mobileSearchAction, { backgroundColor: colors.buttonSoft }]}>
                      <Text style={[styles.mobileSearchActionText, { color: colors.buttonSoftText }]}>Open</Text>
                    </View>
                  </TouchableOpacity>

                  <View style={styles.mobileMetricGrid}>
                    <View style={[styles.mobileMetricCard, styles.mobileMetricCardAccentGreen, { backgroundColor: colors.card, borderColor: colors.border }]}>
                      <ShieldCheck size={18} color="#10B981" strokeWidth={2.2} />
                      <Text style={[styles.mobileMetricLabel, { color: colors.muted }]}>Users</Text>
                      <Text style={[styles.mobileMetricValue, { color: colors.text }]}>{overview?.usage?.totalUsers ?? 0}</Text>
                    </View>
                    <View style={[styles.mobileMetricCard, styles.mobileMetricCardAccentBlue, { backgroundColor: colors.card, borderColor: colors.border }]}>
                      <RefreshCw size={18} color="#2563EB" strokeWidth={2.2} />
                      <Text style={[styles.mobileMetricLabel, { color: colors.muted }]}>Active today</Text>
                      <Text style={[styles.mobileMetricValue, { color: colors.text }]}>{overview?.usage?.activeToday ?? 0}</Text>
                    </View>
                    <View style={[styles.mobileMetricCard, styles.mobileMetricCardAccentAmber, { backgroundColor: colors.card, borderColor: colors.border }]}>
                      <FileJson size={18} color="#F59E0B" strokeWidth={2.2} />
                      <Text style={[styles.mobileMetricLabel, { color: colors.muted }]}>Content</Text>
                      <Text style={[styles.mobileMetricValue, { color: colors.text }]}>{totalContentFootprint}</Text>
                    </View>
                    <View style={[styles.mobileMetricCard, styles.mobileMetricCardAccentViolet, { backgroundColor: colors.card, borderColor: colors.border }]}>
                      <Database size={18} color="#8B5CF6" strokeWidth={2.2} />
                      <Text style={[styles.mobileMetricLabel, { color: colors.muted }]}>Release</Text>
                      <Text style={[styles.mobileMetricValue, { color: colors.text }]}>{releaseVersion}</Text>
                    </View>
                  </View>

                  <View style={[styles.mobileQuickActionsCard, { backgroundColor: colors.card, borderColor: colors.border }]}>
                    <View style={styles.mobileQuickActionsHeader}>
                      <Text style={[styles.mobileQuickActionsTitle, { color: colors.text }]}>Quick Actions</Text>
                      <TouchableOpacity style={[styles.mobileQuickActionsMoreBtn, { backgroundColor: colors.buttonSoft }]} onPress={openQuickActionSheet} activeOpacity={0.85}>
                        <Text style={[styles.mobileQuickActionsMoreBtnText, { color: colors.buttonSoftText }]}>More</Text>
                      </TouchableOpacity>
                    </View>
                    <View style={[styles.mobileQuickActionRow, { borderTopColor: colors.border }]}>
                      <TouchableOpacity style={styles.mobileQuickActionItem} onPress={() => setActiveTab('editor')} activeOpacity={0.85}>
                        <View style={[styles.mobileQuickActionIcon, { backgroundColor: '#DBEAFE' }]}>
                          <Pencil size={16} color="#2563EB" strokeWidth={2.2} />
                        </View>
                        <Text style={[styles.mobileQuickActionText, { color: colors.text }]}>Add Question</Text>
                      </TouchableOpacity>
                      <TouchableOpacity style={styles.mobileQuickActionItem} onPress={() => setActiveTab('lessons')} activeOpacity={0.85}>
                        <View style={[styles.mobileQuickActionIcon, { backgroundColor: '#EDE9FE' }]}>
                          <FileJson size={16} color="#7C3AED" strokeWidth={2.2} />
                        </View>
                        <Text style={[styles.mobileQuickActionText, { color: colors.text }]}>Lesson Studio</Text>
                      </TouchableOpacity>
                    </View>
                    <View style={[styles.mobileQuickActionRow, { borderTopColor: colors.border }]}>
                      <TouchableOpacity style={styles.mobileQuickActionItem} onPress={() => router.push('/cms-studio')} activeOpacity={0.85}>
                        <View style={[styles.mobileQuickActionIcon, { backgroundColor: '#DCFCE7' }]}>
                          <PlusCircle size={16} color="#059669" strokeWidth={2.2} />
                        </View>
                        <Text style={[styles.mobileQuickActionText, { color: colors.text }]}>CMS Studio</Text>
                      </TouchableOpacity>
                      <TouchableOpacity
                        style={styles.mobileQuickActionItem}
                        onPress={() => {
                          void handleSync();
                        }}
                        activeOpacity={0.85}
                      >
                        <View style={[styles.mobileQuickActionIcon, { backgroundColor: '#FEF3C7' }]}>
                          <RefreshCw size={16} color="#D97706" strokeWidth={2.2} />
                        </View>
                        <Text style={[styles.mobileQuickActionText, { color: colors.text }]}>{syncing ? 'Syncing' : 'Run Sync'}</Text>
                      </TouchableOpacity>
                    </View>
                    <Text style={[styles.mobileQuickActionsHint, { color: colors.muted }]}>Use More for release tools, flashcards, and faster publishing actions.</Text>
                  </View>
                </>
              ) : (
                <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.mobileTabRail}>
                  {ADMIN_TABS.map((tab) => {
                    const isActive = activeTab === tab.key;
                    const iconColor = isActive ? '#FFFFFF' : '#1D4ED8';

                    return (
                      <TouchableOpacity
                        key={tab.key}
                        style={[
                          styles.mobileTabChip,
                          {
                            backgroundColor: isActive ? '#2563EB' : colors.card,
                            borderColor: isActive ? '#2563EB' : colors.border,
                          },
                        ]}
                        onPress={() => handleNavSelect(tab.key)}
                        activeOpacity={0.88}
                      >
                        <View style={[styles.mobileTabIconWrap, { backgroundColor: isActive ? 'rgba(255,255,255,0.14)' : colors.buttonSoft }]}>
                          {renderAdminTabIcon(tab.key, iconColor)}
                        </View>
                        <Text style={[styles.mobileTabText, { color: isActive ? '#FFFFFF' : colors.text }]}>{tab.label}</Text>
                      </TouchableOpacity>
                    );
                  })}
                </ScrollView>
              )}
            </View>
          ) : null}

          <View style={[styles.adminWorkspace, useSidebarNav && styles.adminWorkspaceWide]}>
            {useSidebarNav ? (
            <LinearGradient
              colors={['#215BB6', '#153A78', '#102C5D']}
              style={[
                styles.adminNavCard,
                styles.adminNavCardWide,
                styles.adminNavCardDesktop,
                Platform.OS === 'web' ? styles.adminNavCardDesktopSticky : null,
              ]}
            >
              <LinearGradient colors={['#0B1730', '#143B6B']} style={styles.navHeroCard}>
                <View style={styles.navHeroBrand}>
                  <Image source={require('../assets/images/icon.png')} style={styles.navHeroLogo} />
                  <View style={styles.navHeroTextWrap}>
                    <Text style={styles.navHeroLabel}>Publishing Console</Text>
                    <Text style={styles.navHeroTitle}>{preferences?.app_title || 'StudyFlow by ZeeFlow'}</Text>
                  </View>
                </View>
                <Text style={styles.navHeroText}>Offline-first content control with sync-ready releases, CMS pages, and learner reach visibility.</Text>
                <TouchableOpacity
                  style={styles.navHeroButton}
                  onPress={() => handleNavSelect('manage')}
                  activeOpacity={0.88}
                >
                  <Text style={styles.navHeroButtonText}>Open controls</Text>
                </TouchableOpacity>
              </LinearGradient>

              <View style={styles.navSectionHeader}>
                <Text style={[styles.adminNavEyebrow, styles.adminNavEyebrowDesktop]}>Navigation</Text>
                <Text style={[styles.navSectionMeta, styles.navSectionMetaDesktop]}>6 workspaces</Text>
              </View>
              {ADMIN_TABS.map((tab) => {
                const isActive = activeTab === tab.key;
                const iconColor = isActive ? '#FFFFFF' : '#DBEAFE';

                return (
                  <TouchableOpacity
                    key={tab.key}
                    style={[styles.adminNavItem, styles.adminNavItemDesktop, { backgroundColor: isActive ? 'rgba(255,255,255,0.16)' : 'transparent', borderColor: isActive ? 'rgba(255,255,255,0.16)' : 'transparent' }]}
                    onPress={() => handleNavSelect(tab.key)}
                    activeOpacity={0.88}
                  >
                    <View style={[styles.adminNavIconWrap, { backgroundColor: isActive ? 'rgba(255,255,255,0.16)' : 'rgba(255,255,255,0.1)' }]}>
                      {renderAdminTabIcon(tab.key, iconColor)}
                    </View>
                    <View style={styles.adminNavTextWrap}>
                      <Text style={[styles.adminNavTitle, styles.adminNavTitleDesktop, isActive && styles.adminNavTitleDesktopActive]}>{tab.title}</Text>
                      <Text style={styles.adminNavTextDesktop}>{tab.description}</Text>
                    </View>
                  </TouchableOpacity>
                );
              })}

              <View style={styles.navFootCardDesktop}>
                <Text style={styles.navFootLabelDesktop}>Next publish</Text>
                <Text style={styles.navFootValueDesktop}>{pendingOwnerSyncCount} changes</Text>
                <Text style={styles.navFootTextDesktop}>Run sync after your edits to push this release to the shared database.</Text>
                <TouchableOpacity
                  style={styles.navFootButtonDesktop}
                  onPress={() => {
                    void handleSync();
                  }}
                  activeOpacity={0.88}
                >
                  <Text style={styles.navFootButtonTextDesktop}>{syncing ? 'Syncing...' : 'Run Sync'}</Text>
                </TouchableOpacity>
              </View>
            </LinearGradient>
            ) : null}

            <View style={[styles.adminMainColumn, useSidebarNav && styles.adminMainColumnWide]}>
              {useSidebarNav ? (
                <View style={[styles.desktopTopbar, { backgroundColor: colors.card, borderColor: colors.border }]}>
                  <View style={styles.desktopTopbarLeft}>
                    <View style={[styles.desktopTopbarPill, { backgroundColor: colors.buttonSoft }]}>
                      {renderAdminTabIcon(activeTab, '#1D4ED8')}
                    </View>
                    <View>
                      <Text style={[styles.desktopTopbarEyebrow, { color: colors.muted }]}>Admin workspace</Text>
                      <Text style={[styles.desktopTopbarTitle, { color: colors.text }]}>{activeSection.title}</Text>
                    </View>
                  </View>
                  <View style={styles.desktopTopbarRight}>
                    <TouchableOpacity
                      style={[styles.desktopSearchBar, { backgroundColor: colors.input, borderColor: colors.border }]}
                      onPress={() => setDesktopSearchOpen(true)}
                      activeOpacity={0.88}
                    >
                      <Search size={16} color={colors.muted} strokeWidth={2.2} />
                      <Text style={[styles.desktopSearchPlaceholder, { color: colors.muted }]}>Search admin workspace...</Text>
                    </TouchableOpacity>
                    <View style={[styles.desktopAvatarBadge, { backgroundColor: colors.cardSoft, borderColor: colors.border }]}>
                      <ShieldCheck size={18} color="#1D4ED8" strokeWidth={2.2} />
                    </View>
                  </View>
                </View>
              ) : null}

              <View style={[styles.sectionCard, { backgroundColor: colors.cardSoft, borderColor: colors.border }, compactAdminView && styles.sectionCardCompact, useSidebarNav && styles.sectionCardDesktop]}>
                <View style={styles.sectionCardTopRow}>
                  <View style={styles.sectionCardTitleWrap}>
                    <Text style={[styles.sectionEyebrow, { color: colors.buttonSoftText }]}>{activeSection.label}</Text>
                    <Text style={[styles.sectionCardTitle, { color: colors.text }]}>{activeSection.title}</Text>
                    <Text style={[styles.sectionCardText, { color: colors.muted }]}>{activeSection.description}</Text>
                  </View>
                  <View style={styles.sectionMetaGroup}>
                    <View style={[styles.sectionMetaPill, { backgroundColor: colors.input, borderColor: colors.border }]}>
                      <Text style={[styles.sectionMetaLabel, { color: colors.muted }]}>Release</Text>
                      <Text style={[styles.sectionMetaValue, { color: colors.text }]}>{releaseVersion}</Text>
                    </View>
                    <View style={[styles.sectionMetaPill, { backgroundColor: colors.input, borderColor: colors.border }]}>
                      <Text style={[styles.sectionMetaLabel, { color: colors.muted }]}>Pending</Text>
                      <Text style={[styles.sectionMetaValue, { color: colors.text }]}>{pendingOwnerSyncCount}</Text>
                    </View>
                  </View>
                </View>
              </View>

          {activeTab === 'manage' && !compactAdminView ? (
          <View style={styles.desktopFeatureRow}>
            <LinearGradient colors={['#0B1730', '#153B78', '#2563EB']} style={styles.desktopFeatureHero}>
              <View style={styles.desktopFeatureHeader}>
                <View style={styles.desktopFeatureBadge}>
                  <Text style={styles.desktopFeatureBadgeText}>Control workspace</Text>
                </View>
                <Text style={styles.desktopFeatureVersion}>{releaseVersion}</Text>
              </View>
              <Text style={styles.desktopFeatureTitle}>Operate publishing, visibility, and release settings from one owner console.</Text>
              <Text style={styles.desktopFeatureText}>
                The controls tab now acts like the app&apos;s command deck: branding, synced feature switches, exam defaults, release metadata, and CMS publishing all live under one coordinated workspace.
              </Text>
              <View style={styles.desktopFeatureMetrics}>
                <View style={styles.desktopFeatureMetric}>
                  <Text style={styles.desktopFeatureMetricLabel}>Pending owner sync</Text>
                  <Text style={styles.desktopFeatureMetricValue}>{pendingOwnerSyncCount}</Text>
                </View>
                <View style={styles.desktopFeatureMetric}>
                  <Text style={styles.desktopFeatureMetricLabel}>Published CMS pages</Text>
                  <Text style={styles.desktopFeatureMetricValue}>{overview?.publishedCmsPages ?? 0}</Text>
                </View>
                <View style={styles.desktopFeatureMetric}>
                  <Text style={styles.desktopFeatureMetricLabel}>Feature switches</Text>
                  <Text style={styles.desktopFeatureMetricValue}>
                    {[
                      visibilityForm.feature_show_progress,
                      visibilityForm.feature_show_planner,
                      visibilityForm.feature_show_calculator,
                      visibilityForm.feature_show_flashcards,
                      visibilityForm.feature_show_about,
                      visibilityForm.feature_show_review,
                      visibilityForm.feature_show_feedback,
                    ].filter(Boolean).length}
                  </Text>
                </View>
              </View>
            </LinearGradient>

            <View style={[styles.desktopSignalCard, { backgroundColor: colors.cardSoft, borderColor: colors.border }]}>
              <Text style={[styles.desktopSignalEyebrow, { color: colors.buttonSoftText }]}>Control checklist</Text>
              <Text style={[styles.desktopSignalTitle, { color: colors.text }]}>Tune the next release before publishing.</Text>
              <View style={styles.desktopSignalList}>
                <View style={styles.desktopSignalItem}>
                  <View style={[styles.desktopSignalDot, { backgroundColor: '#2563EB' }]} />
                  <Text style={[styles.desktopSignalText, { color: colors.muted }]}>Update branding and feature visibility if the release changes navigation or surface area.</Text>
                </View>
                <View style={styles.desktopSignalItem}>
                  <View style={[styles.desktopSignalDot, { backgroundColor: '#059669' }]} />
                  <Text style={[styles.desktopSignalText, { color: colors.muted }]}>Save release notes so connected devices can understand what changed after sync.</Text>
                </View>
                <View style={styles.desktopSignalItem}>
                  <View style={[styles.desktopSignalDot, { backgroundColor: '#D97706' }]} />
                  <Text style={[styles.desktopSignalText, { color: colors.muted }]}>Use bulk tools and CMS Studio together when you are shipping a larger content refresh.</Text>
                </View>
              </View>
            </View>
          </View>
          ) : null}

          {activeTab === 'manage' && (
          <View style={[styles.formCard, { backgroundColor: colors.card }]}>
            <TouchableOpacity style={styles.accordionHeader} onPress={() => toggleSection('manage_branding')} activeOpacity={0.88}>
              <View style={styles.accordionHeaderMain}>
                <ShieldCheck size={18} color="#2563EB" strokeWidth={2.2} />
                <View style={styles.accordionHeaderTextWrap}>
                  <Text style={[styles.sectionTitle, { color: colors.text }]}>Branding</Text>
                  <Text style={[styles.accordionSummary, { color: colors.muted }]}>
                    {brandingForm.app_title || 'StudyFlow by ZeeFlow'}
                  </Text>
                </View>
              </View>
              {openSections.manage_branding ? <ChevronUp size={18} color={colors.muted} strokeWidth={2.2} /> : <ChevronDown size={18} color={colors.muted} strokeWidth={2.2} />}
            </TouchableOpacity>

            {openSections.manage_branding ? (
              <>
                <Text style={[styles.helperText, { color: colors.muted }]}>Control the visible app identity here. Package/build identity still needs a rebuild to fully change on installed apps.</Text>

                <Text style={[styles.fieldLabel, { color: colors.text }]}>App name</Text>
                <TextInput
                  value={brandingForm.app_name}
                  onChangeText={(app_name) => setBrandingForm((prev) => ({ ...prev, app_name }))}
                  style={[styles.input, { color: colors.text, borderColor: colors.border, backgroundColor: colors.input }]}
                  placeholder="StudyFlow by ZeeFlow"
                  placeholderTextColor={colors.muted}
                />

                <Text style={[styles.fieldLabel, { color: colors.text }]}>App title</Text>
                <TextInput
                  value={brandingForm.app_title}
                  onChangeText={(app_title) => setBrandingForm((prev) => ({ ...prev, app_title }))}
                  style={[styles.input, { color: colors.text, borderColor: colors.border, backgroundColor: colors.input }]}
                  placeholder="StudyFlow by ZeeFlow"
                  placeholderTextColor={colors.muted}
                />

                <Text style={[styles.fieldLabel, { color: colors.text }]}>Slug</Text>
                <TextInput
                  value={brandingForm.app_slug}
                  onChangeText={(app_slug) => setBrandingForm((prev) => ({ ...prev, app_slug }))}
                  style={[styles.input, { color: colors.text, borderColor: colors.border, backgroundColor: colors.input }]}
                  placeholder="studyflow-by-zeeflow"
                  placeholderTextColor={colors.muted}
                  autoCapitalize="none"
                />

                <View style={[styles.previewCard, { backgroundColor: colors.cardSoft }]}>
                  <Text style={[styles.previewTitle, { color: colors.text }]}>Brand preview</Text>
                  <Text style={[styles.previewQuestion, { color: colors.text }]}>{brandingForm.app_title || 'StudyFlow by ZeeFlow'}</Text>
                  <Text style={[styles.previewOption, { color: colors.muted }]}>Name: {brandingForm.app_name || 'StudyFlow by ZeeFlow'}</Text>
                  <Text style={[styles.previewOption, { color: colors.muted }]}>Slug: {brandingForm.app_slug || 'studyflow-by-zeeflow'}</Text>
                </View>

                <TouchableOpacity style={[styles.secondaryWideBtn, { backgroundColor: colors.buttonSoft }]} onPress={() => void handleBrandingSave()} activeOpacity={0.88}>
                  <Text style={[styles.secondaryWideBtnText, { color: colors.buttonSoftText }]}>Save Branding</Text>
                </TouchableOpacity>
              </>
            ) : null}
          </View>
          )}

          {activeTab === 'manage' && (
          <View style={[styles.formCard, { backgroundColor: colors.card }]}>
            <TouchableOpacity style={styles.accordionHeader} onPress={() => toggleSection('manage_visibility')} activeOpacity={0.88}>
              <View style={styles.accordionHeaderMain}>
                <Database size={18} color="#7C3AED" strokeWidth={2.2} />
                <View style={styles.accordionHeaderTextWrap}>
                  <Text style={[styles.sectionTitle, { color: colors.text }]}>Feature Visibility</Text>
                  <Text style={[styles.accordionSummary, { color: colors.muted }]}>Control home sections and tool access across the app</Text>
                </View>
              </View>
              {openSections.manage_visibility ? <ChevronUp size={18} color={colors.muted} strokeWidth={2.2} /> : <ChevronDown size={18} color={colors.muted} strokeWidth={2.2} />}
            </TouchableOpacity>

            {openSections.manage_visibility ? (
              <>
                <Text style={[styles.fieldLabel, { color: colors.text }]}>Home sections</Text>
                {renderToggleRow(
                  'Continue learning',
                  'Show the continuation card near the top of the home screen.',
                  visibilityForm.home_show_continue_learning,
                  (home_show_continue_learning) => setVisibilityForm((prev) => ({ ...prev, home_show_continue_learning }))
                )}
                {renderToggleRow(
                  'Weekly focus',
                  'Show the weekly goal and streak card on the home screen.',
                  visibilityForm.home_show_weekly_focus,
                  (home_show_weekly_focus) => setVisibilityForm((prev) => ({ ...prev, home_show_weekly_focus }))
                )}
                {renderToggleRow(
                  'Study planner',
                  'Show the countdown and study-planner callout on the home screen.',
                  visibilityForm.home_show_study_planner,
                  (home_show_study_planner) => setVisibilityForm((prev) => ({ ...prev, home_show_study_planner }))
                )}
                {renderToggleRow(
                  'Learning hub',
                  'Show the Learning Hub shortcut card on home.',
                  visibilityForm.home_show_learning_hub,
                  (home_show_learning_hub) => setVisibilityForm((prev) => ({ ...prev, home_show_learning_hub }))
                )}
                {renderToggleRow(
                  'Mock exam banner',
                  'Show the mock exam highlight banner on the home screen.',
                  visibilityForm.home_show_mock_exam_banner,
                  (home_show_mock_exam_banner) => setVisibilityForm((prev) => ({ ...prev, home_show_mock_exam_banner }))
                )}
                {renderToggleRow(
                  'Recent activity',
                  'Show recent sessions and empty-state progress cues on home.',
                  visibilityForm.home_show_recent_activity,
                  (home_show_recent_activity) => setVisibilityForm((prev) => ({ ...prev, home_show_recent_activity }))
                )}

                <Text style={[styles.fieldLabel, { color: colors.text }]}>Extra tools</Text>
                {renderToggleRow(
                  'Progress',
                  'Let users access the Progress page from More.',
                  visibilityForm.feature_show_progress,
                  (feature_show_progress) => setVisibilityForm((prev) => ({ ...prev, feature_show_progress }))
                )}
                {renderToggleRow(
                  'Planner',
                  'Let users access the Study Planner page from More and linked surfaces.',
                  visibilityForm.feature_show_planner,
                  (feature_show_planner) => setVisibilityForm((prev) => ({ ...prev, feature_show_planner }))
                )}
                {renderToggleRow(
                  'Calculator',
                  'Show calculator shortcuts in the app.',
                  visibilityForm.feature_show_calculator,
                  (feature_show_calculator) => setVisibilityForm((prev) => ({ ...prev, feature_show_calculator }))
                )}
                {renderToggleRow(
                  'Flashcards',
                  'Show flashcard access points and cards.',
                  visibilityForm.feature_show_flashcards,
                  (feature_show_flashcards) => setVisibilityForm((prev) => ({ ...prev, feature_show_flashcards }))
                )}
                {renderToggleRow(
                  'About',
                  'Show the About screen entry points.',
                  visibilityForm.feature_show_about,
                  (feature_show_about) => setVisibilityForm((prev) => ({ ...prev, feature_show_about }))
                )}
                {renderToggleRow(
                  'Review',
                  'Show the review and revision hub entry points.',
                  visibilityForm.feature_show_review,
                  (feature_show_review) => setVisibilityForm((prev) => ({ ...prev, feature_show_review }))
                )}
                {renderToggleRow(
                  'Feedback',
                  'Show the in-app feedback page so users can report bugs and request content.',
                  visibilityForm.feature_show_feedback,
                  (feature_show_feedback) => setVisibilityForm((prev) => ({ ...prev, feature_show_feedback }))
                )}

                <TouchableOpacity style={[styles.secondaryWideBtn, { backgroundColor: colors.buttonSoft }]} onPress={() => void handleVisibilitySave()} activeOpacity={0.88}>
                  <Text style={[styles.secondaryWideBtnText, { color: colors.buttonSoftText }]}>Save Visibility Controls</Text>
                </TouchableOpacity>
              </>
            ) : null}
          </View>
          )}

          {activeTab === 'manage' && (
          <View style={[styles.formCard, { backgroundColor: colors.card }]}>
            <TouchableOpacity style={styles.accordionHeader} onPress={() => toggleSection('manage_curriculum')} activeOpacity={0.88}>
              <View style={styles.accordionHeaderMain}>
                <Database size={18} color="#7C3AED" strokeWidth={2.2} />
                <View style={styles.accordionHeaderTextWrap}>
                  <Text style={[styles.sectionTitle, { color: colors.text }]}>Education Engine</Text>
                  <Text style={[styles.accordionSummary, { color: colors.muted }]}>
                    {educationInventory.subjects} subjects • {educationInventory.topics} topics • {educationInventory.lessons} lesson units
                  </Text>
                </View>
              </View>
              {openSections.manage_curriculum ? <ChevronUp size={18} color={colors.muted} strokeWidth={2.2} /> : <ChevronDown size={18} color={colors.muted} strokeWidth={2.2} />}
            </TouchableOpacity>

            {openSections.manage_curriculum ? (
              <>
                <Text style={[styles.helperText, { color: colors.muted }]}>
                  This is the stored curriculum engine for StudyFlow. Subjects, topics, lesson units, lesson types, supported interactions, and supported assessments should live here instead of being treated as screen assumptions.
                </Text>

                <View style={styles.metricRow}>
                  <View style={[styles.metricCard, { backgroundColor: colors.cardSoft }]}>
                    <Text style={[styles.metricLabel, { color: colors.muted }]}>Subjects</Text>
                    <Text style={[styles.metricValue, { color: colors.text }]}>{educationInventory.subjects}</Text>
                  </View>
                  <View style={[styles.metricCard, { backgroundColor: colors.cardSoft }]}>
                    <Text style={[styles.metricLabel, { color: colors.muted }]}>Topics</Text>
                    <Text style={[styles.metricValue, { color: colors.text }]}>{educationInventory.topics}</Text>
                  </View>
                  <View style={[styles.metricCard, { backgroundColor: colors.cardSoft }]}>
                    <Text style={[styles.metricLabel, { color: colors.muted }]}>Lesson units</Text>
                    <Text style={[styles.metricValue, { color: colors.text }]}>{educationInventory.lessons}</Text>
                  </View>
                </View>

                <Text style={[styles.fieldLabel, { color: colors.text }]}>Subject workspace</Text>
                <View style={styles.chipRow}>
                  {(educationConfigSource?.subjects ?? []).map((subject) => (
                    <TouchableOpacity
                      key={subject.subject}
                      style={[styles.chip, { backgroundColor: selectedEducationSubject === subject.subject ? colors.chipActive : colors.chip }]}
                      onPress={() => {
                        setSelectedEducationSubject(subject.subject);
                        setSelectedEducationTopic(subject.topics[0]?.title ?? '');
                        setSelectedEducationLesson(subject.topics[0]?.lessons[0]?.title ?? '');
                      }}
                    >
                      <Text style={[styles.chipText, { color: selectedEducationSubject === subject.subject ? colors.chipTextActive : colors.chipText }]}>{subject.label}</Text>
                    </TouchableOpacity>
                  ))}
                </View>

                {selectedEducationSubjectConfig ? (
                  <>
                    <Text style={[styles.fieldLabel, { color: colors.text }]}>Topic workspace</Text>
                    <View style={styles.chipRow}>
                      {selectedEducationSubjectConfig.topics.map((topic) => (
                        <TouchableOpacity
                          key={topic.title}
                          style={[styles.chip, { backgroundColor: selectedEducationTopicConfig?.title === topic.title ? colors.chipActive : colors.chip }]}
                          onPress={() => {
                            setSelectedEducationTopic(topic.title);
                            setSelectedEducationLesson(topic.lessons[0]?.title ?? '');
                          }}
                        >
                          <Text style={[styles.chipText, { color: selectedEducationTopicConfig?.title === topic.title ? colors.chipTextActive : colors.chipText }]}>{topic.title}</Text>
                        </TouchableOpacity>
                      ))}
                    </View>
                  </>
                ) : null}

                {selectedEducationTopicConfig ? (
                  <>
                    <Text style={[styles.fieldLabel, { color: colors.text }]}>Lesson unit workspace</Text>
                    <View style={styles.chipRow}>
                      {selectedEducationTopicConfig.lessons.map((lesson) => (
                        <TouchableOpacity
                          key={lesson.title}
                          style={[styles.chip, { backgroundColor: selectedEducationLessonConfig?.title === lesson.title ? colors.chipActive : colors.chip }]}
                          onPress={() => setSelectedEducationLesson(lesson.title)}
                        >
                          <Text style={[styles.chipText, { color: selectedEducationLessonConfig?.title === lesson.title ? colors.chipTextActive : colors.chipText }]}>{lesson.title}</Text>
                        </TouchableOpacity>
                      ))}
                    </View>
                  </>
                ) : null}

                {selectedEducationLessonConfig ? (
                  <View style={[styles.blockStudioCard, { backgroundColor: colors.cardSoft, borderColor: colors.border }]}>
                    <Text style={[styles.previewTitle, { color: colors.text }]}>Lesson engine editor</Text>
                    <Text style={[styles.helperText, { color: colors.muted }]}>
                      Edit the selected lesson unit’s engine settings here. This controls which renderer family, interactions, and assessment options the platform expects for the unit.
                    </Text>

                    <Text style={[styles.fieldLabel, { color: colors.text }]}>Lesson title</Text>
                    <TextInput
                      value={selectedEducationLessonConfig.title}
                      onChangeText={(title) =>
                        updateSelectedEducationLesson((lesson) => ({
                          ...lesson,
                          title,
                        }))
                      }
                      style={[styles.input, { color: colors.text, borderColor: colors.border, backgroundColor: colors.input }]}
                      placeholder="Lesson unit title"
                      placeholderTextColor={colors.muted}
                    />

                    <Text style={[styles.fieldLabel, { color: colors.text }]}>Lesson type</Text>
                    <View style={styles.chipRow}>
                      {EDUCATION_LESSON_TYPES.map((type) => (
                        <TouchableOpacity
                          key={type}
                          style={[styles.chip, { backgroundColor: selectedEducationLessonConfig.lesson_type === type ? colors.chipActive : colors.chip }]}
                          onPress={() =>
                            updateSelectedEducationLesson((lesson) => ({
                              ...lesson,
                              lesson_type: type,
                            }))
                          }
                        >
                          <Text style={[styles.chipText, { color: selectedEducationLessonConfig.lesson_type === type ? colors.chipTextActive : colors.chipText }]}>{type}</Text>
                        </TouchableOpacity>
                      ))}
                    </View>

                    <Text style={[styles.fieldLabel, { color: colors.text }]}>Content mode</Text>
                    <View style={styles.chipRow}>
                      {LESSON_CONTENT_MODES.map((mode) => (
                        <TouchableOpacity
                          key={mode}
                          style={[styles.chip, { backgroundColor: selectedEducationLessonConfig.mode === mode ? colors.chipActive : colors.chip }]}
                          onPress={() =>
                            updateSelectedEducationLesson((lesson) => ({
                              ...lesson,
                              mode,
                            }))
                          }
                        >
                          <Text style={[styles.chipText, { color: selectedEducationLessonConfig.mode === mode ? colors.chipTextActive : colors.chipText }]}>{mode}</Text>
                        </TouchableOpacity>
                      ))}
                    </View>

                    <Text style={[styles.fieldLabel, { color: colors.text }]}>Supported interactions</Text>
                    <TextInput
                      value={selectedEducationLessonConfig.supported_interactions.join(', ')}
                      onChangeText={(value) =>
                        updateSelectedEducationLesson((lesson) => ({
                          ...lesson,
                          supported_interactions: value.split(',').map((item) => item.trim()).filter(Boolean),
                        }))
                      }
                      style={[styles.input, { color: colors.text, borderColor: colors.border, backgroundColor: colors.input }]}
                      placeholder="reading-flow, step-reveal"
                      placeholderTextColor={colors.muted}
                    />

                    <Text style={[styles.fieldLabel, { color: colors.text }]}>Supported assessments</Text>
                    <TextInput
                      value={selectedEducationLessonConfig.supported_assessments.join(', ')}
                      onChangeText={(value) =>
                        updateSelectedEducationLesson((lesson) => ({
                          ...lesson,
                          supported_assessments: value.split(',').map((item) => item.trim()).filter(Boolean),
                        }))
                      }
                      style={[styles.input, { color: colors.text, borderColor: colors.border, backgroundColor: colors.input }]}
                      placeholder="practice, quiz, exam"
                      placeholderTextColor={colors.muted}
                    />
                  </View>
                ) : null}

                <Text style={[styles.fieldLabel, { color: colors.text }]}>Education config JSON</Text>
                <Text style={[styles.helperText, { color: colors.muted }]}>
                  Treat this as the source of truth for curriculum shape until we replace it with richer no-code editors. It controls what lessons exist and what lesson engine each unit should use.
                </Text>
                <TextInput
                  value={educationConfigText}
                  onChangeText={setEducationConfigText}
                  style={[styles.input, styles.multiline, styles.codeInput, styles.lessonJsonInput, { color: colors.text, borderColor: colors.border, backgroundColor: colors.input }]}
                  multiline
                  placeholder='{"version":1,"subjects":[]}'
                  placeholderTextColor={colors.muted}
                />

                <TouchableOpacity style={[styles.secondaryWideBtn, { backgroundColor: colors.buttonSoft }]} onPress={() => void handleEducationConfigSave()} activeOpacity={0.88}>
                  <Text style={[styles.secondaryWideBtnText, { color: colors.buttonSoftText }]}>Save Education Engine</Text>
                </TouchableOpacity>
              </>
            ) : null}
          </View>
          )}

          {activeTab === 'manage' && (
          <View style={[styles.formCard, { backgroundColor: colors.card }]}>
            <TouchableOpacity style={styles.accordionHeader} onPress={() => toggleSection('manage_exam_controls')} activeOpacity={0.88}>
              <View style={styles.accordionHeaderMain}>
                <Pencil size={18} color="#D97706" strokeWidth={2.2} />
                <View style={styles.accordionHeaderTextWrap}>
                  <Text style={[styles.sectionTitle, { color: colors.text }]}>Exam Controls</Text>
                  <Text style={[styles.accordionSummary, { color: colors.muted }]}>Default duration, question count, and available subjects</Text>
                </View>
              </View>
              {openSections.manage_exam_controls ? <ChevronUp size={18} color={colors.muted} strokeWidth={2.2} /> : <ChevronDown size={18} color={colors.muted} strokeWidth={2.2} />}
            </TouchableOpacity>

            {openSections.manage_exam_controls ? (
              <>
                <Text style={[styles.fieldLabel, { color: colors.text }]}>Enabled subjects</Text>
                <View style={styles.chipRow}>
                  {SUBJECTS.map((subject) => {
                    const active = examControlForm.enabled_subjects.includes(subject.key);
                    return (
                      <TouchableOpacity
                        key={subject.key}
                        style={[styles.chip, { backgroundColor: active ? colors.chipActive : colors.chip }]}
                        onPress={() =>
                          setExamControlForm((prev) => ({
                            ...prev,
                            enabled_subjects: active
                              ? prev.enabled_subjects.filter((item) => item !== subject.key)
                              : [...prev.enabled_subjects, subject.key],
                          }))
                        }
                      >
                        <Text style={[styles.chipText, { color: active ? colors.chipTextActive : colors.chipText }]}>{subject.label}</Text>
                      </TouchableOpacity>
                    );
                  })}
                </View>

                <Text style={[styles.fieldLabel, { color: colors.text }]}>Default exam duration (minutes)</Text>
                <TextInput
                  value={examControlForm.exam_duration_minutes}
                  onChangeText={(exam_duration_minutes) => setExamControlForm((prev) => ({ ...prev, exam_duration_minutes }))}
                  style={[styles.input, { color: colors.text, borderColor: colors.border, backgroundColor: colors.input }]}
                  keyboardType="numeric"
                  placeholder="40"
                  placeholderTextColor={colors.muted}
                />

                <Text style={[styles.fieldLabel, { color: colors.text }]}>Default exam question count</Text>
                <TextInput
                  value={examControlForm.exam_question_count}
                  onChangeText={(exam_question_count) => setExamControlForm((prev) => ({ ...prev, exam_question_count }))}
                  style={[styles.input, { color: colors.text, borderColor: colors.border, backgroundColor: colors.input }]}
                  keyboardType="numeric"
                  placeholder="10"
                  placeholderTextColor={colors.muted}
                />

                <TouchableOpacity style={[styles.secondaryWideBtn, { backgroundColor: colors.buttonSoft }]} onPress={() => void handleExamControlSave()} activeOpacity={0.88}>
                  <Text style={[styles.secondaryWideBtnText, { color: colors.buttonSoftText }]}>Save Exam Controls</Text>
                </TouchableOpacity>
              </>
            ) : null}
          </View>
          )}

          {activeTab === 'manage' && (
          <View style={[styles.formCard, { backgroundColor: colors.card }]}>
            <TouchableOpacity style={styles.accordionHeader} onPress={() => toggleSection('manage_preferences')} activeOpacity={0.88}>
              <View style={styles.accordionHeaderMain}>
                <Lock size={18} color="#1D4ED8" strokeWidth={2.2} />
                <View style={styles.accordionHeaderTextWrap}>
                  <Text style={[styles.sectionTitle, { color: colors.text }]}>Admin Preferences</Text>
                  <Text style={[styles.accordionSummary, { color: colors.muted }]}>
                    Default tab: {ADMIN_TABS.find((tab) => tab.key === adminPreferenceForm.admin_default_tab)?.label || 'Command'}
                  </Text>
                </View>
              </View>
              {openSections.manage_preferences ? <ChevronUp size={18} color={colors.muted} strokeWidth={2.2} /> : <ChevronDown size={18} color={colors.muted} strokeWidth={2.2} />}
            </TouchableOpacity>

            {openSections.manage_preferences ? (
              <>
                <Text style={[styles.helperText, { color: colors.muted }]}>Owner access is verified through Supabase membership. Choose which tab opens first after access is granted.</Text>

                <Text style={[styles.fieldLabel, { color: colors.text }]}>Default admin tab</Text>
                <View style={styles.chipRow}>
                  {ADMIN_TABS.map((tab) => (
                    <TouchableOpacity
                      key={tab.key}
                      style={[styles.chip, { backgroundColor: adminPreferenceForm.admin_default_tab === tab.key ? colors.chipActive : colors.chip }]}
                      onPress={() => setAdminPreferenceForm((prev) => ({ ...prev, admin_default_tab: tab.key }))}
                    >
                      <Text style={[styles.chipText, { color: adminPreferenceForm.admin_default_tab === tab.key ? colors.chipTextActive : colors.chipText }]}>{tab.label}</Text>
                    </TouchableOpacity>
                  ))}
                </View>

                <TouchableOpacity style={[styles.secondaryWideBtn, { backgroundColor: colors.buttonSoft }]} onPress={() => void handleAdminPreferenceSave()} activeOpacity={0.88}>
                  <Text style={[styles.secondaryWideBtnText, { color: colors.buttonSoftText }]}>Save Admin Preferences</Text>
                </TouchableOpacity>
              </>
            ) : null}
          </View>
          )}

          {activeTab === 'manage' && (
          <View style={[styles.formCard, { backgroundColor: colors.card }]}>
            <TouchableOpacity style={styles.accordionHeader} onPress={() => toggleSection('manage_release')} activeOpacity={0.88}>
              <View style={styles.accordionHeaderMain}>
                <RefreshCw size={18} color="#0F766E" strokeWidth={2.2} />
                <View style={styles.accordionHeaderTextWrap}>
                  <Text style={[styles.sectionTitle, { color: colors.text }]}>Release Manager</Text>
                  <Text style={[styles.accordionSummary, { color: colors.muted }]}>
                    {formatMetaLine([
                      `Version ${releaseForm.content_release_version || '1.0.0'}`,
                      `Last published ${formatAdminTimestamp(releaseForm.content_release_published_at)}`,
                    ])}
                  </Text>
                </View>
              </View>
              {openSections.manage_release ? <ChevronUp size={18} color={colors.muted} strokeWidth={2.2} /> : <ChevronDown size={18} color={colors.muted} strokeWidth={2.2} />}
            </TouchableOpacity>

            {openSections.manage_release ? (
              <>
                <Text style={[styles.helperText, { color: colors.muted }]}>
                  Use release metadata to mark what changed in each owner update. This syncs through shared config, so connected user devices can understand which release they have received.
                </Text>

                <Text style={[styles.fieldLabel, { color: colors.text }]}>Release version</Text>
                <TextInput
                  value={releaseForm.content_release_version}
                  onChangeText={(content_release_version) => setReleaseForm((prev) => ({ ...prev, content_release_version }))}
                  style={[styles.input, { color: colors.text, borderColor: colors.border, backgroundColor: colors.input }]}
                  placeholder="1.0.0"
                  placeholderTextColor={colors.muted}
                  autoCapitalize="none"
                />

                <Text style={[styles.fieldLabel, { color: colors.text }]}>Release notes</Text>
                <TextInput
                  value={releaseForm.content_release_notes}
                  onChangeText={(content_release_notes) => setReleaseForm((prev) => ({ ...prev, content_release_notes }))}
                  style={[styles.input, styles.multiline, { color: colors.text, borderColor: colors.border, backgroundColor: colors.input }]}
                  multiline
                  placeholder="What changed in this release? Example: Added new math questions, updated planner prompts, fixed symbol rendering."
                  placeholderTextColor={colors.muted}
                />

                <View style={[styles.previewCard, { backgroundColor: colors.cardSoft }]}>
                  <Text style={[styles.previewTitle, { color: colors.text }]}>Release preview</Text>
                  <Text style={[styles.previewQuestion, { color: colors.text }]}>Version {releaseForm.content_release_version || '1.0.0'}</Text>
                  <Text style={[styles.previewOption, { color: colors.muted }]}>
                    Last published: {formatAdminTimestamp(releaseForm.content_release_published_at)}
                  </Text>
                  <Text style={[styles.previewOption, { color: colors.muted }]}>
                    {releaseForm.content_release_notes.trim() || 'No release notes written yet.'}
                  </Text>
                </View>

                <View style={styles.formActionRow}>
                  <TouchableOpacity style={[styles.secondaryBtn, { backgroundColor: colors.chip }]} onPress={() => void handleReleaseSave('draft')} activeOpacity={0.85}>
                    <Text style={[styles.secondaryBtnText, { color: colors.chipText }]}>Save Draft</Text>
                  </TouchableOpacity>
                  <TouchableOpacity style={styles.saveBtn} onPress={() => void handleReleaseSave('publish')} activeOpacity={0.88}>
                    <Text style={styles.saveBtnText}>Publish Release</Text>
                  </TouchableOpacity>
                </View>
              </>
            ) : null}
          </View>
          )}

          {activeTab === 'manage' && (
          <View style={[styles.formCard, { backgroundColor: colors.card }]}>
            <TouchableOpacity style={styles.accordionHeader} onPress={() => toggleSection('manage_experience')} activeOpacity={0.88}>
              <View style={styles.accordionHeaderMain}>
                <ShieldCheck size={18} color="#0F766E" strokeWidth={2.2} />
                <View style={styles.accordionHeaderTextWrap}>
                  <Text style={[styles.sectionTitle, { color: colors.text }]}>App Experience</Text>
                  <Text style={[styles.accordionSummary, { color: colors.muted }]}>
                    Theme: {experienceForm.theme_preference}, weekly goal: {experienceForm.weekly_goal_sessions}
                  </Text>
                </View>
              </View>
              {openSections.manage_experience ? <ChevronUp size={18} color={colors.muted} strokeWidth={2.2} /> : <ChevronDown size={18} color={colors.muted} strokeWidth={2.2} />}
            </TouchableOpacity>

            {openSections.manage_experience ? (
              <>
                <Text style={[styles.helperText, { color: colors.muted }]}>Control the shared app behavior users experience across devices after sync.</Text>

                <Text style={[styles.fieldLabel, { color: colors.text }]}>Weekly goal sessions</Text>
                <TextInput
                  value={experienceForm.weekly_goal_sessions}
                  onChangeText={(weekly_goal_sessions) => setExperienceForm((prev) => ({ ...prev, weekly_goal_sessions }))}
                  style={[styles.input, { color: colors.text, borderColor: colors.border, backgroundColor: colors.input }]}
                  keyboardType="numeric"
                  placeholder="5"
                  placeholderTextColor={colors.muted}
                />

                <Text style={[styles.fieldLabel, { color: colors.text }]}>Default theme</Text>
                <View style={styles.chipRow}>
                  {(['system', 'light', 'dark'] as const).map((theme) => (
                    <TouchableOpacity
                      key={theme}
                      style={[styles.chip, { backgroundColor: experienceForm.theme_preference === theme ? colors.chipActive : colors.chip }]}
                      onPress={() => setExperienceForm((prev) => ({ ...prev, theme_preference: theme }))}
                    >
                      <Text style={[styles.chipText, { color: experienceForm.theme_preference === theme ? colors.chipTextActive : colors.chipText }]}>
                        {theme.charAt(0).toUpperCase() + theme.slice(1)}
                      </Text>
                    </TouchableOpacity>
                  ))}
                </View>

                <Text style={[styles.fieldLabel, { color: colors.text }]}>Feature switches</Text>
                {renderToggleRow(
                  'Study tips',
                  'Show guidance text and helpful prompts across the learning flow.',
                  experienceForm.show_study_tips,
                  (show_study_tips) => setExperienceForm((prev) => ({ ...prev, show_study_tips }))
                )}
                {renderToggleRow(
                  'Auto sync',
                  'Automatically push and pull shared updates whenever internet is available.',
                  experienceForm.auto_sync_enabled,
                  (auto_sync_enabled) => setExperienceForm((prev) => ({ ...prev, auto_sync_enabled }))
                )}
                {renderToggleRow(
                  'Haptics',
                  'Allow vibration feedback on supported devices.',
                  experienceForm.haptics_enabled,
                  (haptics_enabled) => setExperienceForm((prev) => ({ ...prev, haptics_enabled }))
                )}

                <TouchableOpacity style={[styles.secondaryWideBtn, { backgroundColor: colors.buttonSoft }]} onPress={() => void handleExperienceSave()} activeOpacity={0.88}>
                  <Text style={[styles.secondaryWideBtnText, { color: colors.buttonSoftText }]}>Save App Experience</Text>
                </TouchableOpacity>
              </>
            ) : null}
          </View>
          )}

          {activeTab === 'overview' && (
          <View style={[styles.summaryCard, { backgroundColor: colors.card }, compactAdminView && styles.summaryCardCompact, !compactAdminView && styles.summaryCardDesktop]}>
            <View style={styles.commandHeader}>
              <View style={styles.commandHeaderText}>
                <Text style={[styles.commandEyebrow, { color: colors.buttonSoftText }]}>Owner Dashboard</Text>
                <Text style={[styles.sectionTitle, { color: colors.text }]}>Command Center</Text>
                <Text style={[styles.helperText, { color: colors.muted, marginBottom: 0 }]}>
                  See what needs publishing, how far your updates have reached, and jump straight into the next action.
                </Text>
              </View>
              <TouchableOpacity
                style={[styles.syncBtn, { backgroundColor: colors.buttonSoft }]}
                onPress={() => {
                  void handleSync();
                }}
                disabled={syncing}
                activeOpacity={0.85}
              >
                <RefreshCw size={16} color="#1D4ED8" strokeWidth={2.2} />
                <Text style={[styles.syncBtnText, { color: colors.buttonSoftText }]}>{syncing ? 'Syncing...' : 'Run Sync'}</Text>
              </TouchableOpacity>
            </View>

            {compactAdminView ? (
              <View style={[styles.mobileFeatureCard, { borderColor: colors.border }]}>
                <LinearGradient colors={['#0F3C8A', '#2563EB']} style={styles.mobileFeatureGradient}>
                  <View style={styles.mobileFeatureTop}>
                    <View style={styles.mobileFeatureBadge}>
                      <Text style={styles.mobileFeatureBadgeText}>Live owner release</Text>
                    </View>
                    <Text style={styles.mobileFeatureRelease}>{releaseVersion}</Text>
                  </View>
                  <Text style={styles.mobileFeatureTitle}>Publish smarter, not louder.</Text>
                  <Text style={styles.mobileFeatureText}>
                    {pendingOwnerSyncCount} owner update{pendingOwnerSyncCount === 1 ? '' : 's'} are waiting to sync, and connected devices will receive them automatically when they reconnect.
                  </Text>
                  <View style={styles.mobileFeatureMetaRow}>
                    <View style={styles.mobileFeatureMetaCard}>
                      <Text style={styles.mobileFeatureMetaLabel}>Users today</Text>
                      <Text style={styles.mobileFeatureMetaValue}>{overview?.usage?.activeToday ?? 0}</Text>
                    </View>
                    <View style={styles.mobileFeatureMetaCard}>
                      <Text style={styles.mobileFeatureMetaLabel}>Content</Text>
                      <Text style={styles.mobileFeatureMetaValue}>{totalContentFootprint}</Text>
                    </View>
                  </View>
                </LinearGradient>
              </View>
            ) : null}

            {!compactAdminView ? (
              <View style={styles.desktopFeatureRow}>
                <LinearGradient colors={['#0B1730', '#123B78', '#1D4ED8']} style={styles.desktopFeatureHero}>
                  <View style={styles.desktopFeatureHeader}>
                    <View style={styles.desktopFeatureBadge}>
                      <Text style={styles.desktopFeatureBadgeText}>Owner release flow</Text>
                    </View>
                    <Text style={styles.desktopFeatureVersion}>{releaseVersion}</Text>
                  </View>
                  <Text style={styles.desktopFeatureTitle}>Ship updates with clarity across offline-first devices.</Text>
                  <Text style={styles.desktopFeatureText}>
                    Your admin now behaves like a real publishing console: owner changes sync to the shared database, and user devices apply them the next time they reconnect.
                  </Text>
                  <View style={styles.desktopFeatureMetrics}>
                    <View style={styles.desktopFeatureMetric}>
                      <Text style={styles.desktopFeatureMetricLabel}>Pending owner sync</Text>
                      <Text style={styles.desktopFeatureMetricValue}>{pendingOwnerSyncCount}</Text>
                    </View>
                    <View style={styles.desktopFeatureMetric}>
                      <Text style={styles.desktopFeatureMetricLabel}>Users reached today</Text>
                      <Text style={styles.desktopFeatureMetricValue}>{overview?.usage?.activeToday ?? 0}</Text>
                    </View>
                    <View style={styles.desktopFeatureMetric}>
                      <Text style={styles.desktopFeatureMetricLabel}>Content footprint</Text>
                      <Text style={styles.desktopFeatureMetricValue}>{totalContentFootprint}</Text>
                    </View>
                  </View>
                </LinearGradient>

                <View style={[styles.desktopSignalCard, { backgroundColor: colors.cardSoft, borderColor: colors.border }]}>
                  <Text style={[styles.desktopSignalEyebrow, { color: colors.buttonSoftText }]}>Next actions</Text>
                  <Text style={[styles.desktopSignalTitle, { color: colors.text }]}>Keep the release train moving.</Text>
                  <View style={styles.desktopSignalList}>
                    <View style={styles.desktopSignalItem}>
                      <View style={[styles.desktopSignalDot, { backgroundColor: '#2563EB' }]} />
                      <Text style={[styles.desktopSignalText, { color: colors.muted }]}>Review pending owner changes before syncing.</Text>
                    </View>
                    <View style={styles.desktopSignalItem}>
                      <View style={[styles.desktopSignalDot, { backgroundColor: '#059669' }]} />
                      <Text style={[styles.desktopSignalText, { color: colors.muted }]}>Use release notes to describe what users will receive.</Text>
                    </View>
                    <View style={styles.desktopSignalItem}>
                      <View style={[styles.desktopSignalDot, { backgroundColor: '#7C3AED' }]} />
                      <Text style={[styles.desktopSignalText, { color: colors.muted }]}>Publish CMS updates together with content-bank changes.</Text>
                    </View>
                  </View>
                </View>
              </View>
            ) : null}

            <View style={[styles.dashboardGrid, compactAdminView && styles.dashboardGridCompact]}>
              <View style={[styles.dashboardCard, { backgroundColor: colors.cardSoft, borderColor: colors.border }, compactAdminView && styles.dashboardCardCompact]}>
                <Text style={[styles.dashboardLabel, { color: colors.muted }]}>Waiting to publish</Text>
                <Text style={[styles.dashboardValue, { color: colors.text }, compactAdminView && styles.dashboardValueCompact]}>{pendingOwnerSyncCount}</Text>
                <Text style={[styles.dashboardText, { color: colors.muted }, compactAdminView && styles.dashboardTextCompact]}>Owner updates that still need to reach the shared database.</Text>
              </View>
              <View style={[styles.dashboardCard, { backgroundColor: colors.cardSoft, borderColor: colors.border }, compactAdminView && styles.dashboardCardCompact]}>
                <Text style={[styles.dashboardLabel, { color: colors.muted }]}>Users reached today</Text>
                <Text style={[styles.dashboardValue, { color: colors.text }, compactAdminView && styles.dashboardValueCompact]}>{overview?.usage?.activeToday ?? 0}</Text>
                <Text style={[styles.dashboardText, { color: colors.muted }, compactAdminView && styles.dashboardTextCompact]}>Devices seen online today that could receive updates.</Text>
              </View>
              <View style={[styles.dashboardCard, { backgroundColor: colors.cardSoft, borderColor: colors.border }, compactAdminView && styles.dashboardCardCompact]}>
                <Text style={[styles.dashboardLabel, { color: colors.muted }]}>Current release</Text>
                <Text style={[styles.dashboardValue, { color: colors.text }, compactAdminView && styles.dashboardValueCompact]}>{preferences?.content_release_version ?? '1.0.0'}</Text>
                <Text style={[styles.dashboardText, { color: colors.muted }, compactAdminView && styles.dashboardTextCompact]}>Published {formatAdminTimestamp(preferences?.content_release_published_at)}</Text>
              </View>
              <View style={[styles.dashboardCard, { backgroundColor: colors.cardSoft, borderColor: colors.border }, compactAdminView && styles.dashboardCardCompact]}>
                <Text style={[styles.dashboardLabel, { color: colors.muted }]}>Content footprint</Text>
                <Text style={[styles.dashboardValue, { color: colors.text }, compactAdminView && styles.dashboardValueCompact]}>
                  {(overview?.sync.totalQuestions ?? 0) + (overview?.totalLessons ?? 0) + (overview?.totalFlashcards ?? 0)}
                </Text>
                <Text style={[styles.dashboardText, { color: colors.muted }, compactAdminView && styles.dashboardTextCompact]}>Questions, lessons, and flashcards currently in circulation.</Text>
              </View>
            </View>

            <View style={[styles.quickActionRow, compactAdminView && styles.quickActionRowCompact]}>
              <TouchableOpacity
                style={[styles.quickActionCard, { backgroundColor: colors.cardSoft, borderColor: colors.border }, compactAdminView && styles.quickActionCardCompact]}
                onPress={() => setActiveTab('editor')}
                activeOpacity={0.88}
              >
                <Pencil size={18} color="#2563EB" strokeWidth={2.2} />
                <Text style={[styles.quickActionTitle, { color: colors.text }]}>Add Question</Text>
                <Text style={[styles.quickActionText, { color: colors.muted }]}>Jump straight into the question editor.</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[styles.quickActionCard, { backgroundColor: colors.cardSoft, borderColor: colors.border }, compactAdminView && styles.quickActionCardCompact]}
                onPress={() => setActiveTab('lessons')}
                activeOpacity={0.88}
              >
                <FileJson size={18} color="#7C3AED" strokeWidth={2.2} />
                <Text style={[styles.quickActionTitle, { color: colors.text }]}>Lesson Studio</Text>
                <Text style={[styles.quickActionText, { color: colors.muted }]}>Create or revise study notes users can sync offline.</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[styles.quickActionCard, { backgroundColor: colors.cardSoft, borderColor: colors.border }, compactAdminView && styles.quickActionCardCompact]}
                onPress={() => router.push('/cms-studio')}
                activeOpacity={0.88}
              >
                <PlusCircle size={18} color="#059669" strokeWidth={2.2} />
                <Text style={[styles.quickActionTitle, { color: colors.text }]}>Open CMS Studio</Text>
                <Text style={[styles.quickActionText, { color: colors.muted }]}>Manage pages and no-code content blocks.</Text>
              </TouchableOpacity>
            </View>
          </View>
          )}

          {activeTab === 'overview' && (
          <View style={[styles.summaryCard, { backgroundColor: colors.card }, compactAdminView && styles.summaryCardCompact]}>
            <View style={styles.accordionHeader}>
              <View style={styles.accordionHeaderMain}>
                <ShieldCheck size={18} color="#059669" strokeWidth={2.2} />
                <View style={styles.accordionHeaderTextWrap}>
                  <Text style={[styles.sectionTitle, { color: colors.text }]}>User Reach</Text>
                  <Text style={[styles.accordionSummary, { color: colors.muted }]}>
                    {overview?.usage?.totalUsers ?? 0} users tracked, {overview?.usage?.activeToday ?? 0} seen online today
                  </Text>
                </View>
              </View>
            </View>
            {compactAdminView ? (
              <View style={styles.mobileOverviewStatsRow}>
                <View style={[styles.mobileOverviewStatCard, { backgroundColor: colors.cardSoft, borderColor: colors.border }]}>
                  <ShieldCheck size={18} color="#10B981" strokeWidth={2.1} />
                  <Text style={[styles.mobileOverviewStatValue, { color: colors.text }]}>{overview?.usage?.totalUsers ?? 0}</Text>
                  <Text style={[styles.mobileOverviewStatLabel, { color: colors.muted }]}>Users</Text>
                </View>
                <View style={[styles.mobileOverviewStatCard, { backgroundColor: colors.cardSoft, borderColor: colors.border }]}>
                  <RefreshCw size={18} color="#2563EB" strokeWidth={2.1} />
                  <Text style={[styles.mobileOverviewStatValue, { color: colors.text }]}>{overview?.usage?.totalCompletedSessions ?? 0}</Text>
                  <Text style={[styles.mobileOverviewStatLabel, { color: colors.muted }]}>Completed</Text>
                </View>
              </View>
            ) : (
              <View style={styles.metricRow}>
                <View style={[styles.metricCard, { backgroundColor: colors.cardSoft }]}>
                  <ShieldCheck size={18} color="#059669" strokeWidth={2.1} />
                  <Text style={[styles.metricValue, { color: colors.text }]}>{overview?.usage?.totalUsers ?? 0}</Text>
                  <Text style={[styles.metricLabel, { color: colors.muted }]}>Users</Text>
                </View>
                <View style={[styles.metricCard, { backgroundColor: colors.cardSoft }]}>
                  <RefreshCw size={18} color="#2563EB" strokeWidth={2.1} />
                  <Text style={[styles.metricValue, { color: colors.text }]}>{overview?.usage?.totalCompletedSessions ?? 0}</Text>
                  <Text style={[styles.metricLabel, { color: colors.muted }]}>Completed Sessions</Text>
                </View>
              </View>
            )}
            {!compactAdminView ? (
              <View style={[styles.desktopOverviewHero, { backgroundColor: colors.cardSoft, borderColor: colors.border }]}>
                <View style={styles.desktopOverviewHeroMain}>
                  <Text style={[styles.desktopOverviewEyebrow, { color: colors.muted }]}>Active network footprint</Text>
                  <Text style={[styles.desktopOverviewHeroTitle, { color: colors.text }]}>
                    {overview?.usage?.activeToday ?? 0} learner{(overview?.usage?.activeToday ?? 0) === 1 ? '' : 's'} checked in today
                  </Text>
                  <Text style={[styles.desktopOverviewHeroText, { color: colors.muted }]}>
                    Presence, sync activity, and restored progress now share one live operator view so you can tell at a glance whether the app is actually reaching devices.
                  </Text>
                </View>
                <View style={styles.desktopOverviewHeroSide}>
                  <View style={[styles.desktopMiniMetric, { backgroundColor: colors.card, borderColor: colors.border }]}>
                    <Text style={[styles.desktopMiniMetricLabel, { color: colors.muted }]}>Reach today</Text>
                    <Text style={[styles.desktopMiniMetricValue, { color: colors.text }]}>{overview?.usage?.activeToday ?? 0}</Text>
                  </View>
                  <View style={[styles.desktopMiniMetric, { backgroundColor: colors.card, borderColor: colors.border }]}>
                    <Text style={[styles.desktopMiniMetricLabel, { color: colors.muted }]}>Sessions done</Text>
                    <Text style={[styles.desktopMiniMetricValue, { color: colors.text }]}>{overview?.usage?.totalCompletedSessions ?? 0}</Text>
                  </View>
                </View>
              </View>
            ) : null}
            {(overview?.usage?.recentUsers ?? []).length === 0 ? (
              <Text style={[styles.helperText, { color: colors.muted }]}>No online user activity has been synced yet.</Text>
            ) : (
              (overview?.usage?.recentUsers ?? []).map((user) => (
                compactAdminView ? (
                  <View key={user.user_id} style={[styles.mobileActivityCard, { backgroundColor: colors.cardSoft, borderColor: colors.border }]}>
                    <Text style={[styles.mobileActivityTitle, { color: colors.text }]} numberOfLines={1}>
                      {(user.email || user.display_name || user.user_id).trim()}
                    </Text>
                    <Text style={[styles.mobileActivityMeta, { color: colors.muted }]}>
                      Last seen {formatAdminTimestamp(user.last_seen_at)}
                    </Text>
                    <Text style={[styles.mobileActivityMeta, { color: colors.muted }]}>
                      {user.total_completed_sessions} completed session{user.total_completed_sessions === 1 ? '' : 's'} | Last sync {formatAdminTimestamp(user.last_sync_at)}
                    </Text>
                  </View>
                ) : (
                  <View key={user.user_id} style={[styles.desktopInsightCard, { backgroundColor: colors.cardSoft, borderColor: colors.border }]}>
                    <View style={styles.desktopInsightAvatar}>
                      <Text style={styles.desktopInsightAvatarText}>
                        {((user.display_name || user.email || user.user_id).trim().charAt(0) || 'U').toUpperCase()}
                      </Text>
                    </View>
                    <View style={styles.desktopInsightBody}>
                      <Text style={[styles.desktopInsightTitle, { color: colors.text }]} numberOfLines={1}>
                        {(user.email || user.display_name || user.user_id).trim()}
                      </Text>
                      <Text style={[styles.desktopInsightMeta, { color: colors.muted }]}>
                        {formatMetaLine([
                          `Last seen ${formatAdminTimestamp(user.last_seen_at)}`,
                          `Last sync ${formatAdminTimestamp(user.last_sync_at)}`,
                        ])}
                      </Text>
                    </View>
                    <View style={[styles.desktopInsightStat, { backgroundColor: colors.card }]}>
                      <Text style={[styles.desktopInsightStatValue, { color: colors.text }]}>{user.total_completed_sessions}</Text>
                      <Text style={[styles.desktopInsightStatLabel, { color: colors.muted }]}>sessions</Text>
                    </View>
                  </View>
                )
              ))
            )}
          </View>
          )}

          {activeTab === 'overview' && (
          <View style={[styles.summaryCard, { backgroundColor: colors.card }, compactAdminView && styles.summaryCardCompact]}>
            <TouchableOpacity style={styles.accordionHeader} onPress={() => toggleSection('overview_sync')} activeOpacity={0.88}>
              <View style={styles.accordionHeaderMain}>
                <Database size={18} color="#2563EB" strokeWidth={2.2} />
                <View style={styles.accordionHeaderTextWrap}>
                  <Text style={[styles.sectionTitle, { color: colors.text }]}>Owner Publish Queue</Text>
                  <Text style={[styles.accordionSummary, { color: colors.muted }]}>
                    {overview?.sync.totalQuestions ?? 0} questions, {pendingOwnerSyncCount} owner updates pending, and {pendingLearnerSyncCount} learner records waiting to upload
                  </Text>
                </View>
              </View>
              {openSections.overview_sync ? <ChevronUp size={18} color={colors.muted} strokeWidth={2.2} /> : <ChevronDown size={18} color={colors.muted} strokeWidth={2.2} />}
            </TouchableOpacity>
            {openSections.overview_sync ? (
              <>
                <View style={[styles.summaryHeader, compactAdminView && styles.summaryHeaderCompact]}>
                  <View />
                  <TouchableOpacity
                    style={[styles.syncBtn, { backgroundColor: colors.buttonSoft }]}
                    onPress={() => {
                      void handleSync();
                    }}
                    disabled={syncing}
                    activeOpacity={0.85}
                  >
                    <RefreshCw size={16} color="#1D4ED8" strokeWidth={2.2} />
                    <Text style={[styles.syncBtnText, { color: colors.buttonSoftText }]}>{syncing ? 'Syncing...' : 'Sync'}</Text>
                  </TouchableOpacity>
                </View>
                {syncMessage ? (
                  <Text
                    style={[
                      styles.syncStatus,
                      {
                        color:
                          syncMessage.tone === 'error'
                            ? '#DC2626'
                            : syncMessage.tone === 'success'
                              ? '#059669'
                              : colors.muted,
                      },
                    ]}
                  >
                    {syncMessage.text}
                  </Text>
                ) : null}
                <Text style={[styles.helperText, { color: colors.muted }]}>
                  Owner sync publishes shared content and app settings. Learner sync uploads progress, answers, feedback, and online presence whenever devices reconnect.
                </Text>
                <Text style={[styles.helperText, { color: colors.muted }]}>
                  Current release: {preferences?.content_release_version ?? '1.0.0'} | Published {formatAdminTimestamp(preferences?.content_release_published_at)}
                </Text>
                {!compactAdminView ? (
                  <View style={styles.desktopPublishBoard}>
                    <View style={[styles.desktopPublishPrimary, { backgroundColor: colors.cardSoft, borderColor: colors.border }]}>
                      <Text style={[styles.desktopOverviewEyebrow, { color: colors.muted }]}>Release channel</Text>
                      <Text style={[styles.desktopOverviewHeroTitle, { color: colors.text }]}>
                        Version {preferences?.content_release_version ?? '1.0.0'}
                      </Text>
                      <Text style={[styles.desktopOverviewHeroText, { color: colors.muted }]}>
                        Owner publishing sends lessons, questions, flashcards, CMS changes, and shared app controls through one release stream that users receive on their next connection.
                      </Text>
                    </View>
                    <View style={styles.desktopPublishGrid}>
                      <View style={[styles.desktopMiniMetric, { backgroundColor: colors.cardSoft, borderColor: colors.border }]}>
                        <Text style={[styles.desktopMiniMetricLabel, { color: colors.muted }]}>Question bank</Text>
                        <Text style={[styles.desktopMiniMetricValue, { color: colors.text }]}>{overview?.sync.totalQuestions ?? 0}</Text>
                      </View>
                      <View style={[styles.desktopMiniMetric, { backgroundColor: colors.cardSoft, borderColor: colors.border }]}>
                        <Text style={[styles.desktopMiniMetricLabel, { color: colors.muted }]}>Owner sync</Text>
                        <Text style={[styles.desktopMiniMetricValue, { color: colors.text }]}>{pendingOwnerSyncCount}</Text>
                      </View>
                      <View style={[styles.desktopMiniMetric, { backgroundColor: colors.cardSoft, borderColor: colors.border }]}>
                        <Text style={[styles.desktopMiniMetricLabel, { color: colors.muted }]}>Learner sync</Text>
                        <Text style={[styles.desktopMiniMetricValue, { color: colors.text }]}>{pendingLearnerSyncCount}</Text>
                      </View>
                      <View style={[styles.desktopMiniMetric, { backgroundColor: colors.cardSoft, borderColor: colors.border }]}>
                        <Text style={[styles.desktopMiniMetricLabel, { color: colors.muted }]}>Latest change</Text>
                        <Text style={[styles.desktopMiniMetricInline, { color: colors.text }]}>{formatAdminTimestamp(overview?.lastContentUpdateAt)}</Text>
                      </View>
                    </View>
                  </View>
                ) : null}
                {compactAdminView ? (
                  <View style={styles.mobileOverviewStatsRow}>
                    <View style={[styles.mobileOverviewStatCard, { backgroundColor: colors.cardSoft, borderColor: colors.border }]}>
                      <Database size={18} color="#2563EB" strokeWidth={2.1} />
                      <Text style={[styles.mobileOverviewStatValue, { color: colors.text }]}>{overview?.sync.totalQuestions ?? 0}</Text>
                      <Text style={[styles.mobileOverviewStatLabel, { color: colors.muted }]}>Questions</Text>
                    </View>
                    <View style={[styles.mobileOverviewStatCard, { backgroundColor: colors.cardSoft, borderColor: colors.border }]}>
                      <ShieldCheck size={18} color="#059669" strokeWidth={2.1} />
                      <Text style={[styles.mobileOverviewStatValue, { color: colors.text }]}>{pendingOwnerSyncCount}</Text>
                      <Text style={[styles.mobileOverviewStatLabel, { color: colors.muted }]}>Owner sync</Text>
                    </View>
                    <View style={[styles.mobileOverviewStatCard, { backgroundColor: colors.cardSoft, borderColor: colors.border }]}>
                      <RefreshCw size={18} color="#D97706" strokeWidth={2.1} />
                      <Text style={[styles.mobileOverviewStatValue, { color: colors.text }]}>{pendingLearnerSyncCount}</Text>
                      <Text style={[styles.mobileOverviewStatLabel, { color: colors.muted }]}>Learner sync</Text>
                    </View>
                    <View style={[styles.mobileOverviewStatCard, { backgroundColor: colors.cardSoft, borderColor: colors.border }]}>
                      <Database size={18} color="#7C3AED" strokeWidth={2.1} />
                      <Text style={[styles.mobileOverviewMiniValue, { color: colors.text }]} numberOfLines={2}>
                        {formatAdminTimestamp(overview?.lastContentUpdateAt)}
                      </Text>
                      <Text style={[styles.mobileOverviewStatLabel, { color: colors.muted }]}>Latest change</Text>
                    </View>
                  </View>
                ) : null}
              </>
            ) : null}
          </View>
          )}
          {activeTab === 'overview' && (
          <View style={[styles.summaryCard, { backgroundColor: colors.card }, compactAdminView && styles.summaryCardCompact]}>
            <View style={styles.accordionHeader}>
              <View style={styles.accordionHeaderMain}>
                <FileJson size={18} color="#7C3AED" strokeWidth={2.2} />
                <View style={styles.accordionHeaderTextWrap}>
                  <Text style={[styles.sectionTitle, { color: colors.text }]}>Content Inventory</Text>
                  <Text style={[styles.accordionSummary, { color: colors.muted }]}>
                    {learningOverview?.totalLessons ?? 0} lessons, {flashcardOverview?.totalCards ?? 0} flashcards, and {overview?.publishedCmsPages ?? 0} published CMS pages ready
                  </Text>
                </View>
              </View>
            </View>
            {!compactAdminView ? (
              <View style={styles.desktopInventoryGrid}>
                <View style={[styles.desktopInventoryFeature, { backgroundColor: colors.cardSoft, borderColor: colors.border }]}>
                  <Text style={[styles.desktopOverviewEyebrow, { color: colors.muted }]}>Inventory pulse</Text>
                  <Text style={[styles.desktopOverviewHeroTitle, { color: colors.text }]}>
                    {learningOverview?.totalLessons ?? 0} lessons, {flashcardOverview?.totalCards ?? 0} flashcards, and {overview?.publishedCmsPages ?? 0} live CMS pages
                  </Text>
                  <Text style={[styles.desktopOverviewHeroText, { color: colors.muted }]}>
                    The study catalog is now treated like one release surface, so content can be published, synced, and audited without bouncing between disconnected tools.
                  </Text>
                </View>
                <View style={styles.desktopInventoryStats}>
                  <View style={[styles.desktopMiniMetric, { backgroundColor: colors.cardSoft, borderColor: colors.border }]}>
                    <Text style={[styles.desktopMiniMetricLabel, { color: colors.muted }]}>Lessons</Text>
                    <Text style={[styles.desktopMiniMetricValue, { color: colors.text }]}>{learningOverview?.totalLessons ?? 0}</Text>
                  </View>
                  <View style={[styles.desktopMiniMetric, { backgroundColor: colors.cardSoft, borderColor: colors.border }]}>
                    <Text style={[styles.desktopMiniMetricLabel, { color: colors.muted }]}>Flashcards</Text>
                    <Text style={[styles.desktopMiniMetricValue, { color: colors.text }]}>{flashcardOverview?.totalCards ?? 0}</Text>
                  </View>
                  <View style={[styles.desktopMiniMetric, { backgroundColor: colors.cardSoft, borderColor: colors.border }]}>
                    <Text style={[styles.desktopMiniMetricLabel, { color: colors.muted }]}>CMS pages</Text>
                    <Text style={[styles.desktopMiniMetricValue, { color: colors.text }]}>{overview?.totalCmsPages ?? 0}</Text>
                  </View>
                  <View style={[styles.desktopMiniMetric, { backgroundColor: colors.cardSoft, borderColor: colors.border }]}>
                    <Text style={[styles.desktopMiniMetricLabel, { color: colors.muted }]}>Published</Text>
                    <Text style={[styles.desktopMiniMetricValue, { color: colors.text }]}>{overview?.publishedCmsPages ?? 0}</Text>
                  </View>
                </View>
              </View>
            ) : null}
            {compactAdminView ? (
              <View style={styles.mobileOverviewStatsRow}>
                <View style={[styles.mobileOverviewStatCard, { backgroundColor: colors.cardSoft, borderColor: colors.border }]}>
                  <FileJson size={18} color="#7C3AED" strokeWidth={2.1} />
                  <Text style={[styles.mobileOverviewStatValue, { color: colors.text }]}>{learningOverview?.totalLessons ?? 0}</Text>
                  <Text style={[styles.mobileOverviewStatLabel, { color: colors.muted }]}>Lessons</Text>
                </View>
                <View style={[styles.mobileOverviewStatCard, { backgroundColor: colors.cardSoft, borderColor: colors.border }]}>
                  <Database size={18} color="#2563EB" strokeWidth={2.1} />
                  <Text style={[styles.mobileOverviewStatValue, { color: colors.text }]}>{flashcardOverview?.totalCards ?? 0}</Text>
                  <Text style={[styles.mobileOverviewStatLabel, { color: colors.muted }]}>Flashcards</Text>
                </View>
                <View style={[styles.mobileOverviewStatCard, { backgroundColor: colors.cardSoft, borderColor: colors.border }]}>
                  <FileJson size={18} color="#059669" strokeWidth={2.1} />
                  <Text style={[styles.mobileOverviewStatValue, { color: colors.text }]}>{overview?.totalCmsPages ?? 0}</Text>
                  <Text style={[styles.mobileOverviewStatLabel, { color: colors.muted }]}>CMS pages</Text>
                </View>
                <View style={[styles.mobileOverviewStatCard, { backgroundColor: colors.cardSoft, borderColor: colors.border }]}>
                  <ShieldCheck size={18} color="#2563EB" strokeWidth={2.1} />
                  <Text style={[styles.mobileOverviewStatValue, { color: colors.text }]}>{overview?.publishedCmsPages ?? 0}</Text>
                  <Text style={[styles.mobileOverviewStatLabel, { color: colors.muted }]}>Published</Text>
                </View>
              </View>
            ) : null}
          </View>
          )}

          {activeTab === 'overview' && (
          <View style={[styles.summaryCard, { backgroundColor: colors.card }, compactAdminView && styles.summaryCardCompact]}>
            <View style={styles.accordionHeader}>
              <View style={styles.accordionHeaderMain}>
                <MessageSquareQuote size={18} color="#DC2626" strokeWidth={2.2} />
                <View style={styles.accordionHeaderTextWrap}>
                  <Text style={[styles.sectionTitle, { color: colors.text }]}>Feedback Inbox</Text>
                  <Text style={[styles.accordionSummary, { color: colors.muted }]}>
                    {feedbackEntries.length} message{feedbackEntries.length === 1 ? '' : 's'} from users
                  </Text>
                </View>
              </View>
            </View>
            {!compactAdminView && feedbackEntries.length > 0 ? (
              <View style={styles.desktopFeedbackGrid}>
                <View style={[styles.desktopFeedbackFeature, { backgroundColor: colors.cardSoft, borderColor: colors.border }]}>
                  <Text style={[styles.desktopOverviewEyebrow, { color: colors.muted }]}>Latest signal</Text>
                  <Text style={[styles.desktopOverviewHeroTitle, { color: colors.text }]} numberOfLines={2}>
                    {feedbackEntries[0]?.message ?? ''}
                  </Text>
                  <Text style={[styles.desktopOverviewHeroText, { color: colors.muted }]}>
                    {formatMetaLine([
                      feedbackEntries[0]?.category,
                      `${feedbackEntries[0]?.rating ?? 0}/5`,
                      feedbackEntries[0] ? new Date(feedbackEntries[0].created_at).toLocaleDateString() : '',
                    ])}
                  </Text>
                </View>
                <View style={styles.desktopFeedbackList}>
                  {feedbackEntries.slice(1, 4).map((entry) => (
                    <View key={entry.id} style={[styles.desktopFeedbackItem, { backgroundColor: colors.cardSoft, borderColor: colors.border }]}>
                      <Text style={[styles.desktopInsightMeta, { color: colors.muted }]}>
                        {formatMetaLine([entry.category, `${entry.rating}/5`, new Date(entry.created_at).toLocaleDateString()])}
                      </Text>
                      <Text style={[styles.desktopFeedbackText, { color: colors.text }]} numberOfLines={2}>
                        {entry.message}
                      </Text>
                    </View>
                  ))}
                </View>
              </View>
            ) : null}
            {feedbackEntries.length === 0 ? (
              <Text style={[styles.helperText, { color: colors.muted }]}>No user feedback has been submitted yet.</Text>
            ) : (
              feedbackEntries.slice(compactAdminView ? 0 : 4, compactAdminView ? 5 : 8).map((entry) => (
                <View key={entry.id} style={[styles.questionRow, { borderTopColor: colors.border }]}>
                  <View style={{ flex: 1 }}>
                    <Text style={[styles.questionRowMeta, { color: colors.muted }]}>
                      {formatMetaLine([entry.category, `${entry.rating}/5`, new Date(entry.created_at).toLocaleDateString()])}
                    </Text>
                    <Text style={[styles.questionRowText, { color: colors.text }]} numberOfLines={3}>
                      {entry.message}
                    </Text>
                  </View>
                </View>
              ))
            )}
          </View>
          )}

          {activeTab === 'questions' && (
          <View style={[styles.summaryCard, { backgroundColor: colors.card }]}>
            <TouchableOpacity style={styles.accordionHeader} onPress={() => toggleSection('questions_bank')} activeOpacity={0.88}>
              <View style={styles.accordionHeaderMain}>
                <Search size={18} color="#1D4ED8" strokeWidth={2.2} />
                <View style={styles.accordionHeaderTextWrap}>
                  <Text style={[styles.sectionTitle, { color: colors.text }]}>Question Bank</Text>
                  <Text style={[styles.accordionSummary, { color: colors.muted }]}>{filteredQuestions.length} matching questions</Text>
                </View>
              </View>
              {openSections.questions_bank ? <ChevronUp size={18} color={colors.muted} strokeWidth={2.2} /> : <ChevronDown size={18} color={colors.muted} strokeWidth={2.2} />}
            </TouchableOpacity>
            {openSections.questions_bank ? (
              <>
            {compactAdminView ? (
              <>
                <View style={styles.mobileBankHeader}>
                  <Text style={[styles.mobileBankTitle, { color: colors.text }]}>Question Bank</Text>
                  <TouchableOpacity
                    style={[styles.mobileBankAddBtn, { backgroundColor: '#2563EB' }]}
                    onPress={() => {
                      setEditingId(null);
                      setForm(createEmptyDraft());
                      setActiveTab('editor');
                    }}
                    activeOpacity={0.88}
                  >
                    <PlusCircle size={15} color="#FFFFFF" strokeWidth={2.2} />
                    <Text style={styles.mobileBankAddBtnText}>Add Question</Text>
                  </TouchableOpacity>
                </View>

                <View style={[styles.mobileBankSearchWrap, { backgroundColor: colors.input, borderColor: colors.border }]}>
                  <Search size={16} color={colors.muted} strokeWidth={2.2} />
                  <TextInput
                    value={search}
                    onChangeText={setSearch}
                    style={[styles.mobileBankSearchInput, { color: colors.text }]}
                    placeholder="Search questions..."
                    placeholderTextColor={colors.muted}
                  />
                </View>

                <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.mobileFilterRail}>
                  <TouchableOpacity style={[styles.mobileFilterChip, { backgroundColor: subjectFilter === 'ALL' ? colors.buttonSoft : colors.cardSoft, borderColor: subjectFilter === 'ALL' ? '#93C5FD' : colors.border }]} onPress={() => setSubjectFilter('ALL')}>
                    <Text style={[styles.mobileFilterChipText, { color: subjectFilter === 'ALL' ? colors.buttonSoftText : colors.text }]}>All subjects</Text>
                  </TouchableOpacity>
                  {SUBJECTS.map((subject) => (
                    <TouchableOpacity
                      key={subject.key}
                      style={[styles.mobileFilterChip, { backgroundColor: subjectFilter === subject.key ? colors.buttonSoft : colors.cardSoft, borderColor: subjectFilter === subject.key ? '#93C5FD' : colors.border }]}
                      onPress={() => setSubjectFilter(subject.key)}
                    >
                      <Text style={[styles.mobileFilterChipText, { color: subjectFilter === subject.key ? colors.buttonSoftText : colors.text }]}>{subject.label}</Text>
                    </TouchableOpacity>
                  ))}
                </ScrollView>

                <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.mobileFilterRail}>
                  <TouchableOpacity style={[styles.mobileFilterChip, { backgroundColor: examFilter === 'ALL' ? colors.buttonSoft : colors.cardSoft, borderColor: examFilter === 'ALL' ? '#93C5FD' : colors.border }]} onPress={() => setExamFilter('ALL')}>
                    <Text style={[styles.mobileFilterChipText, { color: examFilter === 'ALL' ? colors.buttonSoftText : colors.text }]}>All exams</Text>
                  </TouchableOpacity>
                  {EXAM_TYPES.map((type) => (
                    <TouchableOpacity
                      key={type}
                      style={[styles.mobileFilterChip, { backgroundColor: examFilter === type ? colors.buttonSoft : colors.cardSoft, borderColor: examFilter === type ? '#93C5FD' : colors.border }]}
                      onPress={() => setExamFilter(type)}
                    >
                      <Text style={[styles.mobileFilterChipText, { color: examFilter === type ? colors.buttonSoftText : colors.text }]}>{type}</Text>
                    </TouchableOpacity>
                  ))}
                </ScrollView>

                <View style={[styles.mobileBankStatsCard, { backgroundColor: colors.cardSoft, borderColor: colors.border }]}>
                  <Text style={[styles.mobileBankStatsLabel, { color: colors.muted }]}>Showing</Text>
                  <Text style={[styles.mobileBankStatsValue, { color: colors.text }]}>{filteredQuestions.length}</Text>
                  <Text style={[styles.mobileBankStatsText, { color: colors.muted }]}>matching questions in the synced bank</Text>
                </View>

                {filteredQuestions.slice(0, 8).map((question) => (
                  <View key={question.id} style={[styles.mobileQuestionCard, { backgroundColor: colors.cardSoft, borderColor: colors.border }]}>
                    <View style={styles.mobileQuestionCardTop}>
                      <Text style={[styles.mobileQuestionMeta, { color: colors.muted }]}>{question.subject}</Text>
                      <View style={[styles.mobileQuestionBadge, question.difficulty === 'easy' ? styles.mobileQuestionBadgeEasy : question.difficulty === 'medium' ? styles.mobileQuestionBadgeMedium : styles.mobileQuestionBadgeHard]}>
                        <Text style={styles.mobileQuestionBadgeText}>{question.difficulty}</Text>
                      </View>
                    </View>
                    <Text style={[styles.mobileQuestionText, { color: colors.text }]} numberOfLines={3}>{question.question_text}</Text>
                    <View style={styles.mobileQuestionFooter}>
                      <Text style={[styles.mobileQuestionSubMeta, { color: colors.muted }]}>{question.exam_type}</Text>
                      <View style={styles.mobileQuestionActions}>
                        <TouchableOpacity
                          style={[styles.mobileQuestionActionBtn, { backgroundColor: colors.buttonSoft }]}
                          onPress={() => {
                            setEditingId(question.id);
                            setForm(questionToDraft(question));
                            setActiveTab('editor');
                          }}
                          activeOpacity={0.8}
                        >
                          <Pencil size={15} color="#1D4ED8" strokeWidth={2.2} />
                        </TouchableOpacity>
                        <TouchableOpacity
                          style={[styles.mobileQuestionActionBtn, { backgroundColor: '#FEE2E2' }]}
                          onPress={() => {
                            Alert.alert('Delete question', 'Remove this question from the local bank?', [
                              { text: 'Cancel', style: 'cancel' },
                              { text: 'Delete', style: 'destructive', onPress: () => void handleDelete(question.id) },
                            ]);
                          }}
                          activeOpacity={0.8}
                        >
                          <Trash2 size={15} color="#DC2626" strokeWidth={2.2} />
                        </TouchableOpacity>
                      </View>
                    </View>
                  </View>
                ))}
              </>
            ) : (
              <>
            <View style={[styles.searchWrap, { borderColor: colors.border, backgroundColor: colors.input }]}>
              <Search size={16} color="#64748B" strokeWidth={2.2} />
              <TextInput
                value={search}
                onChangeText={setSearch}
                style={[styles.searchInput, { color: colors.text }]}
                placeholder="Search question text or topic"
                placeholderTextColor={colors.muted}
              />
            </View>

            <Text style={[styles.fieldLabel, { color: colors.text }]}>Filter by subject</Text>
            <View style={styles.chipRow}>
              <TouchableOpacity style={[styles.chip, { backgroundColor: subjectFilter === 'ALL' ? colors.chipActive : colors.chip }]} onPress={() => setSubjectFilter('ALL')}>
                <Text style={[styles.chipText, { color: subjectFilter === 'ALL' ? colors.chipTextActive : colors.chipText }]}>All</Text>
              </TouchableOpacity>
              {SUBJECTS.map((subject) => (
                <TouchableOpacity
                  key={subject.key}
                  style={[styles.chip, { backgroundColor: subjectFilter === subject.key ? colors.chipActive : colors.chip }]}
                  onPress={() => setSubjectFilter(subject.key)}
                >
                  <Text style={[styles.chipText, { color: subjectFilter === subject.key ? colors.chipTextActive : colors.chipText }]}>{subject.label}</Text>
                </TouchableOpacity>
              ))}
            </View>

            <Text style={[styles.fieldLabel, { color: colors.text }]}>Filter by exam type</Text>
            <View style={styles.chipRow}>
              <TouchableOpacity style={[styles.chip, { backgroundColor: examFilter === 'ALL' ? colors.chipActive : colors.chip }]} onPress={() => setExamFilter('ALL')}>
                <Text style={[styles.chipText, { color: examFilter === 'ALL' ? colors.chipTextActive : colors.chipText }]}>All</Text>
              </TouchableOpacity>
              {EXAM_TYPES.map((type) => (
                <TouchableOpacity key={type} style={[styles.chip, { backgroundColor: examFilter === type ? colors.chipActive : colors.chip }]} onPress={() => setExamFilter(type)}>
                  <Text style={[styles.chipText, { color: examFilter === type ? colors.chipTextActive : colors.chipText }]}>{type}</Text>
                </TouchableOpacity>
              ))}
            </View>

            {filteredQuestions.slice(0, 8).map((question) => (
              <View key={question.id} style={[styles.questionRow, { borderTopColor: colors.border }]}>
                <View style={{ flex: 1 }}>
                  <Text style={[styles.questionRowMeta, { color: colors.muted }]}>
                    {formatMetaLine([question.subject, question.exam_type, question.difficulty])}
                  </Text>
                  <Text style={[styles.questionRowText, { color: colors.text }]} numberOfLines={2}>{question.question_text}</Text>
                </View>
                <View style={styles.rowActions}>
                  <TouchableOpacity
                    style={[styles.iconBtn, { backgroundColor: colors.cardSoft }]}
                    onPress={() => {
                      setEditingId(question.id);
                      setForm(questionToDraft(question));
                      setActiveTab('editor');
                    }}
                    activeOpacity={0.8}
                  >
                    <Pencil size={16} color="#1D4ED8" strokeWidth={2.2} />
                  </TouchableOpacity>
                  <TouchableOpacity
                    style={[styles.iconBtn, { backgroundColor: colors.cardSoft }]}
                    onPress={() => {
                      Alert.alert('Delete question', 'Remove this question from the local bank?', [
                        { text: 'Cancel', style: 'cancel' },
                        { text: 'Delete', style: 'destructive', onPress: () => void handleDelete(question.id) },
                      ]);
                    }}
                    activeOpacity={0.8}
                  >
                    <Trash2 size={16} color="#DC2626" strokeWidth={2.2} />
                  </TouchableOpacity>
                </View>
              </View>
            ))}
              </>
            )}
              </>
            ) : null}
          </View>
          )}

          {activeTab === 'editor' && (
          <View style={[styles.formCard, { backgroundColor: colors.card }]}>
            <TouchableOpacity style={styles.accordionHeader} onPress={() => toggleSection('editor_form')} activeOpacity={0.88}>
              <View style={styles.accordionHeaderMain}>
                <PlusCircle size={20} color="#1D4ED8" strokeWidth={2.1} />
                <View style={styles.accordionHeaderTextWrap}>
                  <Text style={[styles.sectionTitle, { color: colors.text }]}>{editingId ? 'Edit Question' : 'Add New Question'}</Text>
                  <Text style={[styles.accordionSummary, { color: colors.muted }]}>
                    {editingId ? 'Editing a selected question' : 'Create a new question for the bank'}
                  </Text>
                </View>
              </View>
              {openSections.editor_form ? <ChevronUp size={18} color={colors.muted} strokeWidth={2.2} /> : <ChevronDown size={18} color={colors.muted} strokeWidth={2.2} />}
            </TouchableOpacity>

            {openSections.editor_form ? (
              <>

            <Text style={[styles.fieldLabel, { color: colors.text }]}>Subject</Text>
            <View style={styles.chipRow}>
              {SUBJECTS.map((subject) => (
                <TouchableOpacity
                  key={subject.key}
                  style={[styles.chip, { backgroundColor: form.subject === subject.key ? colors.chipActive : colors.chip }]}
                  onPress={() => setForm((prev) => ({ ...prev, subject: subject.key }))}
                >
                  <Text style={[styles.chipText, { color: form.subject === subject.key ? colors.chipTextActive : colors.chipText }]}>{subject.label}</Text>
                </TouchableOpacity>
              ))}
            </View>

            <Text style={[styles.fieldLabel, { color: colors.text }]}>Exam Type</Text>
            <View style={styles.chipRow}>
              {EXAM_TYPES.map((type) => (
                <TouchableOpacity
                  key={type}
                  style={[styles.chip, { backgroundColor: form.exam_type === type ? colors.chipActive : colors.chip }]}
                  onPress={() => setForm((prev) => ({ ...prev, exam_type: type }))}
                >
                  <Text style={[styles.chipText, { color: form.exam_type === type ? colors.chipTextActive : colors.chipText }]}>{type}</Text>
                </TouchableOpacity>
              ))}
            </View>

            <Text style={[styles.fieldLabel, { color: colors.text }]}>Difficulty</Text>
            <View style={styles.chipRow}>
              {DIFFICULTIES.map((difficulty) => (
                <TouchableOpacity
                  key={difficulty}
                  style={[styles.chip, { backgroundColor: form.difficulty === difficulty ? colors.chipActive : colors.chip }]}
                  onPress={() => setForm((prev) => ({ ...prev, difficulty }))}
                >
                  <Text style={[styles.chipText, { color: form.difficulty === difficulty ? colors.chipTextActive : colors.chipText }]}>{difficulty}</Text>
                </TouchableOpacity>
              ))}
            </View>

            <Text style={[styles.fieldLabel, { color: colors.text }]}>Topic</Text>
            <TextInput value={form.topic ?? ''} onChangeText={(topic) => setForm((prev) => ({ ...prev, topic }))} style={[styles.input, { color: colors.text, borderColor: colors.border, backgroundColor: colors.input }]} placeholder="e.g. Algebra" placeholderTextColor={colors.muted} />

            <Text style={[styles.fieldLabel, { color: colors.text }]}>Year</Text>
            <TextInput
              value={form.year ? String(form.year) : ''}
              onChangeText={(year) => setForm((prev) => ({ ...prev, year: year ? Number(year) : null }))}
              style={[styles.input, { color: colors.text, borderColor: colors.border, backgroundColor: colors.input }]}
              keyboardType="numeric"
              placeholder="2024"
              placeholderTextColor={colors.muted}
            />

            <Text style={[styles.fieldLabel, { color: colors.text }]}>Question</Text>
            <TextInput
              value={form.question_text}
              onChangeText={(question_text) => setForm((prev) => ({ ...prev, question_text }))}
              style={[styles.input, styles.multiline, { color: colors.text, borderColor: colors.border, backgroundColor: colors.input }]}
              multiline
              placeholder="Enter the question text"
              placeholderTextColor={colors.muted}
            />

            {OPTION_LABELS.map((label) => (
              <View key={label}>
                <Text style={[styles.fieldLabel, { color: colors.text }]}>Option {label}</Text>
                <TextInput
                  value={form.options.find((item) => item.label === label)?.text ?? ''}
                  onChangeText={(text) => updateOption(label, text)}
                  style={[styles.input, { color: colors.text, borderColor: colors.border, backgroundColor: colors.input }]}
                  placeholder={`Option ${label}`}
                  placeholderTextColor={colors.muted}
                />
              </View>
            ))}

            <Text style={[styles.fieldLabel, { color: colors.text }]}>Correct Answer</Text>
            <View style={styles.chipRow}>
              {OPTION_LABELS.map((label) => (
                <TouchableOpacity
                  key={label}
                  style={[styles.chip, { backgroundColor: form.correct_answer === label ? colors.chipActive : colors.chip }]}
                  onPress={() => setForm((prev) => ({ ...prev, correct_answer: label }))}
                >
                  <Text style={[styles.chipText, { color: form.correct_answer === label ? colors.chipTextActive : colors.chipText }]}>{label}</Text>
                </TouchableOpacity>
              ))}
            </View>

            <Text style={[styles.fieldLabel, { color: colors.text }]}>Explanation</Text>
            <TextInput
              value={form.explanation}
              onChangeText={(explanation) => setForm((prev) => ({ ...prev, explanation }))}
              style={[styles.input, styles.multiline, { color: colors.text, borderColor: colors.border, backgroundColor: colors.input }]}
              multiline
              placeholder="Explain why the answer is correct"
              placeholderTextColor={colors.muted}
            />

            <View style={[styles.previewCard, { backgroundColor: colors.cardSoft }]}>
              <Text style={[styles.previewTitle, { color: colors.text }]}>Preview</Text>
              <Text style={[styles.previewQuestion, { color: colors.text }]}>{form.question_text || 'Your question preview will appear here.'}</Text>
              {form.options.map((option) => (
                <Text key={option.label} style={[styles.previewOption, { color: colors.muted }]}>
                  {option.label}. {option.text || 'Option text'}
                </Text>
              ))}
            </View>

            <View style={styles.formActionRow}>
              <TouchableOpacity style={[styles.secondaryBtn, { backgroundColor: colors.chip }]} onPress={resetForm} activeOpacity={0.85}>
                <Text style={[styles.secondaryBtnText, { color: colors.chipText }]}>Reset</Text>
              </TouchableOpacity>
              <TouchableOpacity style={styles.saveBtn} onPress={() => void handleSave()} disabled={saving} activeOpacity={0.88}>
                <Text style={styles.saveBtnText}>{saving ? 'Saving...' : editingId ? 'Update Question' : 'Save Question'}</Text>
              </TouchableOpacity>
            </View>
              </>
            ) : null}
          </View>
          )}

          {activeTab === 'lessons' && (
          <View style={[styles.summaryCard, { backgroundColor: colors.card }]}>
            <TouchableOpacity style={styles.accordionHeader} onPress={() => toggleSection('lessons_bank')} activeOpacity={0.88}>
              <View style={styles.accordionHeaderMain}>
                <FileJson size={18} color="#2563EB" strokeWidth={2.2} />
                <View style={styles.accordionHeaderTextWrap}>
                  <Text style={[styles.sectionTitle, { color: colors.text }]}>Lesson Library</Text>
                  <Text style={[styles.accordionSummary, { color: colors.muted }]}>
                    {learningOverview?.totalLessons ?? 0} lessons, {filteredLessons.length} showing
                  </Text>
                </View>
              </View>
              {openSections.lessons_bank ? <ChevronUp size={18} color={colors.muted} strokeWidth={2.2} /> : <ChevronDown size={18} color={colors.muted} strokeWidth={2.2} />}
            </TouchableOpacity>
            {openSections.lessons_bank ? (
              <>
                {compactAdminView ? (
                  <>
                    <View style={styles.mobileBankHeader}>
                      <Text style={[styles.mobileBankTitle, { color: colors.text }]}>Lesson Library</Text>
                      <TouchableOpacity
                        style={[styles.mobileBankAddBtn, { backgroundColor: '#2563EB' }]}
                        onPress={() => {
                          setLessonEditingId(null);
                          resetLessonForm();
                          setOpenSections((prev) => ({ ...prev, lessons_editor: true }));
                        }}
                        activeOpacity={0.88}
                      >
                        <PlusCircle size={15} color="#FFFFFF" strokeWidth={2.2} />
                        <Text style={styles.mobileBankAddBtnText}>Add Lesson</Text>
                      </TouchableOpacity>
                    </View>

                    <View style={styles.mobileOverviewStatsRow}>
                      <View style={[styles.mobileOverviewStatCard, { backgroundColor: colors.cardSoft, borderColor: colors.border }]}>
                        <Database size={18} color="#2563EB" strokeWidth={2.1} />
                        <Text style={[styles.mobileOverviewStatValue, { color: colors.text }]}>{learningOverview?.totalLessons ?? 0}</Text>
                        <Text style={[styles.mobileOverviewStatLabel, { color: colors.muted }]}>Lessons</Text>
                      </View>
                      <View style={[styles.mobileOverviewStatCard, { backgroundColor: colors.cardSoft, borderColor: colors.border }]}>
                        <ShieldCheck size={18} color="#059669" strokeWidth={2.1} />
                        <Text style={[styles.mobileOverviewStatValue, { color: colors.text }]}>{learningOverview?.featuredLessons.length ?? 0}</Text>
                        <Text style={[styles.mobileOverviewStatLabel, { color: colors.muted }]}>Featured</Text>
                      </View>
                    </View>

                    <View style={[styles.mobileBankSearchWrap, { backgroundColor: colors.input, borderColor: colors.border }]}>
                      <Search size={16} color={colors.muted} strokeWidth={2.2} />
                      <TextInput
                        value={lessonSearch}
                        onChangeText={setLessonSearch}
                        style={[styles.mobileBankSearchInput, { color: colors.text }]}
                        placeholder="Search lessons..."
                        placeholderTextColor={colors.muted}
                      />
                    </View>

                    <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.mobileFilterRail}>
                      <TouchableOpacity style={[styles.mobileFilterChip, { backgroundColor: lessonSubjectFilter === 'ALL' ? colors.buttonSoft : colors.cardSoft, borderColor: lessonSubjectFilter === 'ALL' ? '#93C5FD' : colors.border }]} onPress={() => setLessonSubjectFilter('ALL')}>
                        <Text style={[styles.mobileFilterChipText, { color: lessonSubjectFilter === 'ALL' ? colors.buttonSoftText : colors.text }]}>All subjects</Text>
                      </TouchableOpacity>
                      {SUBJECTS.map((subject) => (
                        <TouchableOpacity
                          key={subject.key}
                          style={[styles.mobileFilterChip, { backgroundColor: lessonSubjectFilter === subject.key ? colors.buttonSoft : colors.cardSoft, borderColor: lessonSubjectFilter === subject.key ? '#93C5FD' : colors.border }]}
                          onPress={() => setLessonSubjectFilter(subject.key)}
                        >
                          <Text style={[styles.mobileFilterChipText, { color: lessonSubjectFilter === subject.key ? colors.buttonSoftText : colors.text }]}>{subject.label}</Text>
                        </TouchableOpacity>
                      ))}
                    </ScrollView>
                  </>
                ) : (
                  <>
                    <View style={styles.metricRow}>
                      <View style={[styles.metricCard, { backgroundColor: colors.cardSoft }]}>
                        <Database size={18} color="#2563EB" strokeWidth={2.1} />
                        <Text style={[styles.metricValue, { color: colors.text }]}>{learningOverview?.totalLessons ?? 0}</Text>
                        <Text style={[styles.metricLabel, { color: colors.muted }]}>Lessons</Text>
                      </View>
                      <View style={[styles.metricCard, { backgroundColor: colors.cardSoft }]}>
                        <ShieldCheck size={18} color="#059669" strokeWidth={2.1} />
                        <Text style={[styles.metricValue, { color: colors.text }]}>{learningOverview?.featuredLessons.length ?? 0}</Text>
                        <Text style={[styles.metricLabel, { color: colors.muted }]}>Featured</Text>
                      </View>
                    </View>

                    <View style={[styles.searchWrap, { borderColor: colors.border, backgroundColor: colors.input }]}>
                      <Search size={16} color="#64748B" strokeWidth={2.2} />
                      <TextInput
                        value={lessonSearch}
                        onChangeText={setLessonSearch}
                        style={[styles.searchInput, { color: colors.text }]}
                        placeholder="Search title, topic, or summary"
                        placeholderTextColor={colors.muted}
                      />
                    </View>

                    <Text style={[styles.fieldLabel, { color: colors.text }]}>Filter by subject</Text>
                    <View style={styles.chipRow}>
                      <TouchableOpacity style={[styles.chip, { backgroundColor: lessonSubjectFilter === 'ALL' ? colors.chipActive : colors.chip }]} onPress={() => setLessonSubjectFilter('ALL')}>
                        <Text style={[styles.chipText, { color: lessonSubjectFilter === 'ALL' ? colors.chipTextActive : colors.chipText }]}>All</Text>
                      </TouchableOpacity>
                      {SUBJECTS.map((subject) => (
                        <TouchableOpacity
                          key={subject.key}
                          style={[styles.chip, { backgroundColor: lessonSubjectFilter === subject.key ? colors.chipActive : colors.chip }]}
                          onPress={() => setLessonSubjectFilter(subject.key)}
                        >
                          <Text style={[styles.chipText, { color: lessonSubjectFilter === subject.key ? colors.chipTextActive : colors.chipText }]}>{subject.label}</Text>
                        </TouchableOpacity>
                      ))}
                    </View>
                  </>
                )}

                {filteredLessons.slice(0, 8).map((lesson) =>
                  compactAdminView ? (
                    <View key={lesson.id} style={[styles.mobileLessonCard, { backgroundColor: colors.cardSoft, borderColor: colors.border }]}>
                      <View style={styles.mobileLessonCardTop}>
                        <View style={styles.mobileLessonMeta}>
                          <Text style={[styles.mobileLessonTitle, { color: colors.text }]} numberOfLines={2}>{lesson.title}</Text>
                          <Text style={[styles.mobileLessonSubMeta, { color: colors.muted }]}>
                            {[lesson.subject, lesson.level, `${lesson.estimated_minutes} mins`].filter(Boolean).join(' • ')}
                          </Text>
                        </View>
                        <View style={[styles.mobileLessonBadge, lesson.is_featured ? styles.mobileLessonBadgeFeatured : styles.mobileLessonBadgeNeutral]}>
                          <Text style={styles.mobileLessonBadgeText}>{lesson.is_featured ? 'Featured' : 'Library'}</Text>
                        </View>
                      </View>
                      <Text style={[styles.mobileLessonSummary, { color: colors.muted }]} numberOfLines={3}>
                        {lesson.summary || 'No summary added yet.'}
                      </Text>
                      <View style={styles.mobileLessonFooter}>
                        <View style={styles.rowActions}>
                          <TouchableOpacity
                            style={[styles.mobileQuestionActionBtn, { backgroundColor: colors.input, borderColor: colors.border }]}
                            onPress={() => {
                              const draft = lessonToDraft(lesson);
                              setLessonEditingId(lesson.id);
                              setLessonForm(draft);
                              setLessonStructuredText(JSON.stringify(draft.structured_content, null, 2));
                              setSelectedLessonBlockId(draft.structured_content?.blocks[0]?.id ?? null);
                              setActiveTab('lessons');
                              setOpenSections((prev) => ({ ...prev, lessons_editor: true }));
                            }}
                            activeOpacity={0.82}
                          >
                            <Pencil size={15} color="#1D4ED8" strokeWidth={2.2} />
                          </TouchableOpacity>
                          <TouchableOpacity
                            style={[styles.mobileQuestionActionBtn, { backgroundColor: colors.input, borderColor: colors.border }]}
                            onPress={() => {
                              Alert.alert('Delete lesson', 'Remove this lesson from the library?', [
                                { text: 'Cancel', style: 'cancel' },
                                { text: 'Delete', style: 'destructive', onPress: () => void handleLessonDelete(lesson.id) },
                              ]);
                            }}
                            activeOpacity={0.82}
                          >
                            <Trash2 size={15} color="#DC2626" strokeWidth={2.2} />
                          </TouchableOpacity>
                        </View>
                      </View>
                    </View>
                  ) : (
                    <View key={lesson.id} style={[styles.questionRow, { borderTopColor: colors.border }]}>
                      <View style={{ flex: 1 }}>
                        <Text style={[styles.questionRowMeta, { color: colors.muted }]}>
                          {[lesson.subject, lesson.level, `${lesson.estimated_minutes} mins`, lesson.is_featured ? 'featured' : ''].filter(Boolean).join(' • ')}
                        </Text>
                        <Text style={[styles.questionRowText, { color: colors.text }]} numberOfLines={1}>{lesson.title}</Text>
                        <Text style={[styles.previewOption, { color: colors.muted }]} numberOfLines={2}>{lesson.summary}</Text>
                      </View>
                      <View style={styles.rowActions}>
                        <TouchableOpacity
                          style={[styles.iconBtn, { backgroundColor: colors.cardSoft }]}
                          onPress={() => {
                            const draft = lessonToDraft(lesson);
                            setLessonEditingId(lesson.id);
                            setLessonForm(draft);
                            setLessonStructuredText(JSON.stringify(draft.structured_content, null, 2));
                            setSelectedLessonBlockId(draft.structured_content?.blocks[0]?.id ?? null);
                            setActiveTab('lessons');
                            setOpenSections((prev) => ({ ...prev, lessons_editor: true }));
                          }}
                          activeOpacity={0.8}
                        >
                          <Pencil size={16} color="#1D4ED8" strokeWidth={2.2} />
                        </TouchableOpacity>
                        <TouchableOpacity
                          style={[styles.iconBtn, { backgroundColor: colors.cardSoft }]}
                          onPress={() => {
                            Alert.alert('Delete lesson', 'Remove this lesson from the library?', [
                              { text: 'Cancel', style: 'cancel' },
                              { text: 'Delete', style: 'destructive', onPress: () => void handleLessonDelete(lesson.id) },
                            ]);
                          }}
                          activeOpacity={0.8}
                        >
                          <Trash2 size={16} color="#DC2626" strokeWidth={2.2} />
                        </TouchableOpacity>
                      </View>
                    </View>
                  )
                )}
              </>
            ) : null}
          </View>
          )}

          {activeTab === 'lessons' && (
          <View style={[styles.formCard, { backgroundColor: colors.card }]}>
            <TouchableOpacity style={styles.accordionHeader} onPress={() => toggleSection('lessons_editor')} activeOpacity={0.88}>
              <View style={styles.accordionHeaderMain}>
                <PlusCircle size={20} color="#1D4ED8" strokeWidth={2.1} />
                <View style={styles.accordionHeaderTextWrap}>
                  <Text style={[styles.sectionTitle, { color: colors.text }]}>{lessonEditingId ? 'Edit Lesson' : 'Add New Lesson'}</Text>
                  <Text style={[styles.accordionSummary, { color: colors.muted }]}>
                    {lessonEditingId ? 'Updating a lesson note' : 'Create a study note users can read offline'}
                  </Text>
                </View>
              </View>
              {openSections.lessons_editor ? <ChevronUp size={18} color={colors.muted} strokeWidth={2.2} /> : <ChevronDown size={18} color={colors.muted} strokeWidth={2.2} />}
            </TouchableOpacity>
            {openSections.lessons_editor ? (
              <>
                <View style={compactAdminView ? [styles.mobileEditorSection, { backgroundColor: colors.cardSoft, borderColor: colors.border }] : null}>
                  {compactAdminView ? <Text style={[styles.mobileEditorSectionTitle, { color: colors.text }]}>Lesson setup</Text> : null}
                  <Text style={[styles.fieldLabel, { color: colors.text }]}>Subject</Text>
                  <View style={styles.chipRow}>
                    {SUBJECTS.map((subject) => (
                      <TouchableOpacity
                        key={subject.key}
                        style={[styles.chip, { backgroundColor: lessonForm.subject === subject.key ? colors.chipActive : colors.chip }]}
                        onPress={() => applyCurriculumLessonDraft(subject.key)}
                      >
                        <Text style={[styles.chipText, { color: lessonForm.subject === subject.key ? colors.chipTextActive : colors.chipText }]}>{subject.label}</Text>
                      </TouchableOpacity>
                    ))}
                  </View>

                  <Text style={[styles.fieldLabel, { color: colors.text }]}>Curriculum topic</Text>
                  <View style={styles.chipRow}>
                    {lessonTopicOptions.map((topic) => (
                      <TouchableOpacity
                        key={topic}
                        style={[styles.chip, { backgroundColor: lessonForm.topic === topic ? colors.chipActive : colors.chip }]}
                        onPress={() => applyCurriculumLessonDraft(lessonForm.subject, topic)}
                      >
                        <Text style={[styles.chipText, { color: lessonForm.topic === topic ? colors.chipTextActive : colors.chipText }]}>{topic}</Text>
                      </TouchableOpacity>
                    ))}
                  </View>

                  <Text style={[styles.fieldLabel, { color: colors.text }]}>Lesson unit</Text>
                  <View style={styles.chipRow}>
                    {lessonUnitOptions.map((title) => (
                      <TouchableOpacity
                        key={title}
                        style={[styles.chip, { backgroundColor: lessonForm.title === title ? colors.chipActive : colors.chip }]}
                        onPress={() => applyCurriculumLessonDraft(lessonForm.subject, lessonForm.topic, title)}
                      >
                        <Text style={[styles.chipText, { color: lessonForm.title === title ? colors.chipTextActive : colors.chipText }]}>{title}</Text>
                      </TouchableOpacity>
                    ))}
                  </View>

                  <Text style={[styles.fieldLabel, { color: colors.text }]}>Level</Text>
                  <View style={styles.chipRow}>
                    {LESSON_LEVELS.map((level) => (
                      <TouchableOpacity
                        key={level}
                        style={[styles.chip, { backgroundColor: lessonForm.level === level ? colors.chipActive : colors.chip }]}
                        onPress={() => setLessonForm((prev) => ({ ...prev, level }))}
                      >
                        <Text style={[styles.chipText, { color: lessonForm.level === level ? colors.chipTextActive : colors.chipText }]}>{level}</Text>
                      </TouchableOpacity>
                    ))}
                  </View>

                  <Text style={[styles.fieldLabel, { color: colors.text }]}>Content mode</Text>
                  <View style={styles.chipRow}>
                    {LESSON_CONTENT_MODES.map((mode) => (
                      <TouchableOpacity
                        key={mode}
                        style={[styles.chip, { backgroundColor: lessonForm.content_mode === mode ? colors.chipActive : colors.chip }]}
                        onPress={() =>
                          setLessonForm((prev) => ({
                            ...prev,
                            content_mode: mode,
                          }))
                        }
                      >
                        <Text style={[styles.chipText, { color: lessonForm.content_mode === mode ? colors.chipTextActive : colors.chipText }]}>{mode}</Text>
                      </TouchableOpacity>
                    ))}
                  </View>
                  <Text style={[styles.helperText, { color: colors.muted }]}>
                    Engine lesson type: {lessonSchemaPlan.lessonType} • Required blocks: {lessonSchemaPlan.requiredBlocks.join(', ')}
                  </Text>
                  <Text style={[styles.helperText, { color: colors.muted }]}>
                    Interactions: {lessonSchemaPlan.supportedInteractions.join(', ')} • Assessments: {lessonSchemaPlan.supportedAssessments.join(', ')}
                  </Text>

                  <Text style={[styles.fieldLabel, { color: colors.text }]}>Title</Text>
                  <TextInput value={lessonForm.title} onChangeText={(title) => setLessonForm((prev) => ({ ...prev, title }))} style={[styles.input, { color: colors.text, borderColor: colors.border, backgroundColor: colors.input }]} placeholder="e.g. Solving quadratic equations" placeholderTextColor={colors.muted} />

                  <Text style={[styles.fieldLabel, { color: colors.text }]}>Topic</Text>
                  <TextInput value={lessonForm.topic} onChangeText={(topic) => setLessonForm((prev) => ({ ...prev, topic }))} style={[styles.input, { color: colors.text, borderColor: colors.border, backgroundColor: colors.input }]} placeholder="e.g. Algebra" placeholderTextColor={colors.muted} />

                  <Text style={[styles.fieldLabel, { color: colors.text }]}>Summary</Text>
                  <TextInput value={lessonForm.summary} onChangeText={(summary) => setLessonForm((prev) => ({ ...prev, summary }))} style={[styles.input, styles.multiline, { color: colors.text, borderColor: colors.border, backgroundColor: colors.input }]} multiline placeholder="Short lesson summary" placeholderTextColor={colors.muted} />

                  <Text style={[styles.fieldLabel, { color: colors.text }]}>Estimated minutes</Text>
                  <TextInput value={String(lessonForm.estimated_minutes)} onChangeText={(estimated_minutes) => setLessonForm((prev) => ({ ...prev, estimated_minutes: Number(estimated_minutes) || 0 }))} style={[styles.input, { color: colors.text, borderColor: colors.border, backgroundColor: colors.input }]} keyboardType="numeric" placeholder="12" placeholderTextColor={colors.muted} />

                  {renderToggleRow(
                    'Featured lesson',
                    'Make this lesson easier to discover on home and learning hubs.',
                    lessonForm.is_featured,
                    (is_featured) => setLessonForm((prev) => ({ ...prev, is_featured }))
                  )}
                </View>

                <View style={compactAdminView ? [styles.mobileEditorSection, { backgroundColor: colors.cardSoft, borderColor: colors.border }] : null}>
                  {compactAdminView ? <Text style={[styles.mobileEditorSectionTitle, { color: colors.text }]}>Lesson content</Text> : null}
                  <Text style={[styles.fieldLabel, { color: colors.text }]}>Structured lesson JSON</Text>
                  <Text style={[styles.helperText, { color: colors.muted }]}>
                    This is the real source of truth for the lesson engine. Blocks here drive formulas, diagrams, graphs, exercises, and future renderers.
                  </Text>
                  <TextInput
                    value={lessonStructuredText}
                    onChangeText={setLessonStructuredText}
                    style={[styles.input, styles.multiline, styles.codeInput, styles.lessonJsonInput, { color: colors.text, borderColor: colors.border, backgroundColor: colors.input }]}
                    multiline
                    placeholder='{"version":1,"mode":"numerical","blocks":[]}'
                    placeholderTextColor={colors.muted}
                  />
                  <TouchableOpacity
                    style={[styles.secondaryWideBtn, { backgroundColor: colors.buttonSoft }]}
                    onPress={() => {
                      applyCurriculumLessonDraft(lessonForm.subject, lessonForm.topic, lessonForm.title);
                    }}
                    activeOpacity={0.88}
                  >
                    <Text style={[styles.secondaryWideBtnText, { color: colors.buttonSoftText }]}>Generate Engine Template</Text>
                  </TouchableOpacity>

                  {parsedLessonStructured ? (
                    <View style={[styles.blockStudioCard, { backgroundColor: colors.card, borderColor: colors.border }]}>
                      <Text style={[styles.previewTitle, { color: colors.text }]}>Block studio</Text>
                      <Text style={[styles.helperText, { color: colors.muted }]}>
                        Build the lesson from reusable render blocks. These controls update the structured lesson source directly.
                      </Text>

                      <View style={styles.chipRow}>
                        {LESSON_BLOCK_TYPES.map((type) => (
                          <TouchableOpacity
                            key={type}
                            style={[styles.chip, { backgroundColor: colors.chip }]}
                            onPress={() => {
                              const nextBlock = createLessonBlock(type);
                              updateStructuredLesson((current) => ({
                                ...current,
                                blocks: [...current.blocks, nextBlock],
                              }));
                              setSelectedLessonBlockId(nextBlock.id);
                            }}
                            activeOpacity={0.88}
                          >
                            <Text style={[styles.chipText, { color: colors.chipText }]}>{getLessonBlockLabel(type)}</Text>
                          </TouchableOpacity>
                        ))}
                      </View>

                      <View style={styles.blockStudioList}>
                        {parsedLessonStructured.blocks.map((block, index) => {
                          const active = selectedLessonBlock?.id === block.id;
                          return (
                            <TouchableOpacity
                              key={block.id}
                              style={[styles.blockStudioItem, { backgroundColor: active ? colors.chipActive : colors.cardSoft, borderColor: colors.border }]}
                              onPress={() => setSelectedLessonBlockId(block.id)}
                              activeOpacity={0.88}
                            >
                              <View style={styles.blockStudioItemMain}>
                                <Text style={[styles.blockStudioItemMeta, { color: colors.muted }]}>{`${index + 1}. ${block.type}`}</Text>
                                <Text style={[styles.blockStudioItemTitle, { color: colors.text }]}>{block.title || 'Untitled block'}</Text>
                              </View>
                              <View style={styles.blockStudioActions}>
                                <TouchableOpacity
                                  style={[styles.blockStudioActionBtn, { backgroundColor: colors.input, borderColor: colors.border }]}
                                  onPress={() =>
                                    updateStructuredLesson((current) => {
                                      const currentIndex = current.blocks.findIndex((item) => item.id === block.id);
                                      if (currentIndex <= 0) return current;
                                      const nextBlocks = [...current.blocks];
                                      [nextBlocks[currentIndex - 1], nextBlocks[currentIndex]] = [nextBlocks[currentIndex], nextBlocks[currentIndex - 1]];
                                      return { ...current, blocks: nextBlocks };
                                    })
                                  }
                                  activeOpacity={0.85}
                                >
                                  <Text style={[styles.blockStudioActionText, { color: colors.text }]}>Up</Text>
                                </TouchableOpacity>
                                <TouchableOpacity
                                  style={[styles.blockStudioActionBtn, { backgroundColor: colors.input, borderColor: colors.border }]}
                                  onPress={() =>
                                    updateStructuredLesson((current) => {
                                      const currentIndex = current.blocks.findIndex((item) => item.id === block.id);
                                      if (currentIndex === -1 || currentIndex >= current.blocks.length - 1) return current;
                                      const nextBlocks = [...current.blocks];
                                      [nextBlocks[currentIndex + 1], nextBlocks[currentIndex]] = [nextBlocks[currentIndex], nextBlocks[currentIndex + 1]];
                                      return { ...current, blocks: nextBlocks };
                                    })
                                  }
                                  activeOpacity={0.85}
                                >
                                  <Text style={[styles.blockStudioActionText, { color: colors.text }]}>Down</Text>
                                </TouchableOpacity>
                                <TouchableOpacity
                                  style={[styles.blockStudioActionBtn, { backgroundColor: colors.input, borderColor: colors.border }]}
                                  onPress={() =>
                                    updateStructuredLesson((current) => {
                                      const nextBlocks = current.blocks.filter((item) => item.id !== block.id);
                                      if (selectedLessonBlockId === block.id) {
                                        setSelectedLessonBlockId(nextBlocks[0]?.id ?? null);
                                      }
                                      return { ...current, blocks: nextBlocks };
                                    })
                                  }
                                  activeOpacity={0.85}
                                >
                                  <Text style={[styles.blockStudioActionText, { color: '#DC2626' }]}>Delete</Text>
                                </TouchableOpacity>
                              </View>
                            </TouchableOpacity>
                          );
                        })}
                      </View>

                      {selectedLessonBlock ? (
                        <View style={[styles.blockEditorCard, { backgroundColor: colors.cardSoft, borderColor: colors.border }]}>
                          <Text style={[styles.fieldLabel, { color: colors.text, marginTop: 0 }]}>Selected block title</Text>
                          <TextInput
                            value={selectedLessonBlock.title}
                            onChangeText={(title) => updateStructuredBlock(selectedLessonBlock.id, (block) => ({ ...block, title }))}
                            style={[styles.input, { color: colors.text, borderColor: colors.border, backgroundColor: colors.input }]}
                            placeholder="Block title"
                            placeholderTextColor={colors.muted}
                          />

                          {(selectedLessonBlock.type === 'definition' || selectedLessonBlock.type === 'explanation') && (
                            <>
                              <Text style={[styles.fieldLabel, { color: colors.text }]}>Body</Text>
                              <TextInput
                                value={selectedLessonBlock.body}
                                onChangeText={(body) => updateStructuredBlock(selectedLessonBlock.id, (block) => ({ ...block, body }))}
                                style={[styles.input, styles.multiline, { color: colors.text, borderColor: colors.border, backgroundColor: colors.input }]}
                                multiline
                                placeholder="Explain the concept"
                                placeholderTextColor={colors.muted}
                              />
                              <Text style={[styles.fieldLabel, { color: colors.text }]}>Callout</Text>
                              <TextInput
                                value={selectedLessonBlock.callout ?? ''}
                                onChangeText={(callout) => updateStructuredBlock(selectedLessonBlock.id, (block) => ({ ...block, callout }))}
                                style={[styles.input, styles.multiline, { color: colors.text, borderColor: colors.border, backgroundColor: colors.input }]}
                                multiline
                                placeholder="Optional study cue"
                                placeholderTextColor={colors.muted}
                              />
                            </>
                          )}

                          {selectedLessonBlock.type === 'notation' && (
                            <>
                              <Text style={[styles.fieldLabel, { color: colors.text }]}>Entries</Text>
                              {selectedLessonBlock.entries.map((entry, entryIndex) => (
                                <View key={`${selectedLessonBlock.id}-entry-${entryIndex}`} style={styles.blockEditorPair}>
                                  <TextInput
                                    value={entry.symbol}
                                    onChangeText={(symbol) =>
                                      updateStructuredBlock(selectedLessonBlock.id, (block) => {
                                        if (block.type !== 'notation') {
                                          return block;
                                        }
                                        return {
                                          ...block,
                                          entries: block.entries.map((item, index) => (index === entryIndex ? { ...item, symbol } : item)),
                                        };
                                      })
                                    }
                                    style={[styles.input, styles.blockEditorSplit, { color: colors.text, borderColor: colors.border, backgroundColor: colors.input }]}
                                    placeholder="Symbol"
                                    placeholderTextColor={colors.muted}
                                  />
                                  <TextInput
                                    value={entry.meaning}
                                    onChangeText={(meaning) =>
                                      updateStructuredBlock(selectedLessonBlock.id, (block) => {
                                        if (block.type !== 'notation') {
                                          return block;
                                        }
                                        return {
                                          ...block,
                                          entries: block.entries.map((item, index) => (index === entryIndex ? { ...item, meaning } : item)),
                                        };
                                      })
                                    }
                                    style={[styles.input, styles.blockEditorSplit, { color: colors.text, borderColor: colors.border, backgroundColor: colors.input }]}
                                    placeholder="Meaning"
                                    placeholderTextColor={colors.muted}
                                  />
                                </View>
                              ))}
                              <TouchableOpacity
                                style={[styles.blockStudioActionBtn, { backgroundColor: colors.input, borderColor: colors.border }]}
                                onPress={() =>
                                  updateStructuredBlock(selectedLessonBlock.id, (block) => {
                                    if (block.type !== 'notation') {
                                      return block;
                                    }
                                    return {
                                      ...block,
                                      entries: [...block.entries, { symbol: '', meaning: '' }],
                                    };
                                  })
                                }
                                activeOpacity={0.85}
                              >
                                <Text style={[styles.blockStudioActionText, { color: colors.text }]}>Add entry</Text>
                              </TouchableOpacity>
                            </>
                          )}

                          {(selectedLessonBlock.type === 'diagram' ||
                            selectedLessonBlock.type === 'graph' ||
                            selectedLessonBlock.type === 'chart' ||
                            selectedLessonBlock.type === 'simulation') && (
                            <>
                              <Text style={[styles.fieldLabel, { color: colors.text }]}>Body</Text>
                              <TextInput
                                value={selectedLessonBlock.body ?? ''}
                                onChangeText={(body) =>
                                  updateStructuredBlock(selectedLessonBlock.id, (block) => {
                                    if (
                                      block.type !== 'diagram' &&
                                      block.type !== 'graph' &&
                                      block.type !== 'chart' &&
                                      block.type !== 'simulation'
                                    ) {
                                      return block;
                                    }
                                    return { ...block, body };
                                  })
                                }
                                style={[styles.input, styles.multiline, { color: colors.text, borderColor: colors.border, backgroundColor: colors.input }]}
                                multiline
                                placeholder="Explain what the learner should notice"
                                placeholderTextColor={colors.muted}
                              />
                            </>
                          )}

                          {(selectedLessonBlock.type === 'graph' ||
                            selectedLessonBlock.type === 'chart' ||
                            selectedLessonBlock.type === 'simulation') && (
                            <>
                              <Text style={[styles.fieldLabel, { color: colors.text }]}>Visual kind</Text>
                              <View style={styles.chipRow}>
                                {VISUAL_KINDS.map((kind) => (
                                  <TouchableOpacity
                                    key={kind}
                                    style={[styles.chip, { backgroundColor: selectedLessonBlock.visual_kind === kind ? colors.chipActive : colors.chip }]}
                                    onPress={() =>
                                      updateStructuredBlock(selectedLessonBlock.id, (block) => {
                                        if (block.type !== 'graph' && block.type !== 'chart' && block.type !== 'simulation') {
                                          return block;
                                        }
                                        return { ...block, visual_kind: kind };
                                      })
                                    }
                                  >
                                    <Text style={[styles.chipText, { color: selectedLessonBlock.visual_kind === kind ? colors.chipTextActive : colors.chipText }]}>{kind}</Text>
                                  </TouchableOpacity>
                                ))}
                              </View>
                            </>
                          )}

                          {selectedLessonBlock.type === 'process' && (
                            <>
                              <Text style={[styles.fieldLabel, { color: colors.text }]}>Steps</Text>
                              {selectedLessonBlock.steps.map((step, stepIndex) => (
                                <View key={`${selectedLessonBlock.id}-step-${stepIndex}`} style={styles.blockEditorStack}>
                                  <TextInput
                                    value={step.title ?? ''}
                                    onChangeText={(title) =>
                                      updateStructuredBlock(selectedLessonBlock.id, (block) => {
                                        if (block.type !== 'process') {
                                          return block;
                                        }
                                        return {
                                          ...block,
                                          steps: block.steps.map((item, index) => (index === stepIndex ? { ...item, title } : item)),
                                        };
                                      })
                                    }
                                    style={[styles.input, { color: colors.text, borderColor: colors.border, backgroundColor: colors.input }]}
                                    placeholder="Step title"
                                    placeholderTextColor={colors.muted}
                                  />
                                  <TextInput
                                    value={step.body}
                                    onChangeText={(body) =>
                                      updateStructuredBlock(selectedLessonBlock.id, (block) => {
                                        if (block.type !== 'process') {
                                          return block;
                                        }
                                        return {
                                          ...block,
                                          steps: block.steps.map((item, index) => (index === stepIndex ? { ...item, body } : item)),
                                        };
                                      })
                                    }
                                    style={[styles.input, styles.multiline, { color: colors.text, borderColor: colors.border, backgroundColor: colors.input }]}
                                    multiline
                                    placeholder="Step explanation"
                                    placeholderTextColor={colors.muted}
                                  />
                                </View>
                              ))}
                              <TouchableOpacity
                                style={[styles.blockStudioActionBtn, { backgroundColor: colors.input, borderColor: colors.border }]}
                                onPress={() =>
                                  updateStructuredBlock(selectedLessonBlock.id, (block) => {
                                    if (block.type !== 'process') {
                                      return block;
                                    }
                                    return {
                                      ...block,
                                      steps: [...block.steps, { title: `Step ${block.steps.length + 1}`, body: '' }],
                                    };
                                  })
                                }
                                activeOpacity={0.85}
                              >
                                <Text style={[styles.blockStudioActionText, { color: colors.text }]}>Add step</Text>
                              </TouchableOpacity>
                            </>
                          )}

                          {(selectedLessonBlock.type === 'worked-example' ||
                            selectedLessonBlock.type === 'case-study' ||
                            selectedLessonBlock.type === 'try-it-yourself') && (
                            <>
                              <Text style={[styles.fieldLabel, { color: colors.text }]}>Prompt</Text>
                              <TextInput
                                value={selectedLessonBlock.prompt}
                                onChangeText={(prompt) =>
                                  updateStructuredBlock(selectedLessonBlock.id, (block) => {
                                    if (
                                      block.type !== 'worked-example' &&
                                      block.type !== 'case-study' &&
                                      block.type !== 'try-it-yourself'
                                    ) {
                                      return block;
                                    }
                                    return { ...block, prompt };
                                  })
                                }
                                style={[styles.input, styles.multiline, { color: colors.text, borderColor: colors.border, backgroundColor: colors.input }]}
                                multiline
                                placeholder="Prompt"
                                placeholderTextColor={colors.muted}
                              />
                            </>
                          )}

                          {(selectedLessonBlock.type === 'worked-example' || selectedLessonBlock.type === 'case-study') && (
                            <>
                              <Text style={[styles.fieldLabel, { color: colors.text }]}>Worked steps</Text>
                              {selectedLessonBlock.steps.map((step, stepIndex) => (
                                <View key={`${selectedLessonBlock.id}-worked-step-${stepIndex}`} style={styles.blockEditorStack}>
                                  <TextInput
                                    value={step.title ?? ''}
                                    onChangeText={(title) =>
                                      updateStructuredBlock(selectedLessonBlock.id, (block) => {
                                        if (block.type !== 'worked-example' && block.type !== 'case-study') {
                                          return block;
                                        }
                                        return {
                                          ...block,
                                          steps: block.steps.map((item, index) => (index === stepIndex ? { ...item, title } : item)),
                                        };
                                      })
                                    }
                                    style={[styles.input, { color: colors.text, borderColor: colors.border, backgroundColor: colors.input }]}
                                    placeholder="Step title"
                                    placeholderTextColor={colors.muted}
                                  />
                                  <TextInput
                                    value={step.body}
                                    onChangeText={(body) =>
                                      updateStructuredBlock(selectedLessonBlock.id, (block) => {
                                        if (block.type !== 'worked-example' && block.type !== 'case-study') {
                                          return block;
                                        }
                                        return {
                                          ...block,
                                          steps: block.steps.map((item, index) => (index === stepIndex ? { ...item, body } : item)),
                                        };
                                      })
                                    }
                                    style={[styles.input, styles.multiline, { color: colors.text, borderColor: colors.border, backgroundColor: colors.input }]}
                                    multiline
                                    placeholder="Show the reasoning for this step"
                                    placeholderTextColor={colors.muted}
                                  />
                                </View>
                              ))}
                              <TouchableOpacity
                                style={[styles.blockStudioActionBtn, { backgroundColor: colors.input, borderColor: colors.border }]}
                                onPress={() =>
                                  updateStructuredBlock(selectedLessonBlock.id, (block) => {
                                    if (block.type !== 'worked-example' && block.type !== 'case-study') {
                                      return block;
                                    }
                                    return {
                                      ...block,
                                      steps: [...block.steps, { title: `Step ${block.steps.length + 1}`, body: '' }],
                                    };
                                  })
                                }
                                activeOpacity={0.85}
                              >
                                <Text style={[styles.blockStudioActionText, { color: colors.text }]}>Add worked step</Text>
                              </TouchableOpacity>
                              <Text style={[styles.fieldLabel, { color: colors.text }]}>Result</Text>
                              <TextInput
                                value={selectedLessonBlock.result ?? ''}
                                onChangeText={(result) =>
                                  updateStructuredBlock(selectedLessonBlock.id, (block) => {
                                    if (block.type !== 'worked-example' && block.type !== 'case-study') {
                                      return block;
                                    }
                                    return { ...block, result };
                                  })
                                }
                                style={[styles.input, styles.multiline, { color: colors.text, borderColor: colors.border, backgroundColor: colors.input }]}
                                multiline
                                placeholder="Outcome or takeaway"
                                placeholderTextColor={colors.muted}
                              />
                            </>
                          )}

                          {selectedLessonBlock.type === 'try-it-yourself' && (
                            <>
                              <Text style={[styles.fieldLabel, { color: colors.text }]}>Follow up</Text>
                              <TextInput
                                value={selectedLessonBlock.follow_up ?? ''}
                                onChangeText={(follow_up) =>
                                  updateStructuredBlock(selectedLessonBlock.id, (block) => {
                                    if (block.type !== 'try-it-yourself') {
                                      return block;
                                    }
                                    return { ...block, follow_up };
                                  })
                                }
                                style={[styles.input, styles.multiline, { color: colors.text, borderColor: colors.border, backgroundColor: colors.input }]}
                                multiline
                                placeholder="Hint, reminder, or teacher cue"
                                placeholderTextColor={colors.muted}
                              />
                              <Text style={[styles.fieldLabel, { color: colors.text }]}>Answer lines</Text>
                              {(selectedLessonBlock.answer_lines ?? []).map((line, lineIndex) => (
                                <TextInput
                                  key={`${selectedLessonBlock.id}-answer-line-${lineIndex}`}
                                  value={line}
                                  onChangeText={(value) =>
                                    updateStructuredBlock(selectedLessonBlock.id, (block) => {
                                      if (block.type !== 'try-it-yourself') {
                                        return block;
                                      }
                                      return {
                                        ...block,
                                        answer_lines: (block.answer_lines ?? []).map((item, index) => (index === lineIndex ? value : item)),
                                      };
                                    })
                                  }
                                  style={[styles.input, { color: colors.text, borderColor: colors.border, backgroundColor: colors.input }]}
                                  placeholder={`Answer line ${lineIndex + 1}`}
                                  placeholderTextColor={colors.muted}
                                />
                              ))}
                              <TouchableOpacity
                                style={[styles.blockStudioActionBtn, { backgroundColor: colors.input, borderColor: colors.border }]}
                                onPress={() =>
                                  updateStructuredBlock(selectedLessonBlock.id, (block) => {
                                    if (block.type !== 'try-it-yourself') {
                                      return block;
                                    }
                                    return {
                                      ...block,
                                      answer_lines: [...(block.answer_lines ?? []), ''],
                                    };
                                  })
                                }
                                activeOpacity={0.85}
                              >
                                <Text style={[styles.blockStudioActionText, { color: colors.text }]}>Add answer line</Text>
                              </TouchableOpacity>
                            </>
                          )}

                          {selectedLessonBlock.type === 'key-points' && (
                            <>
                              <Text style={[styles.fieldLabel, { color: colors.text }]}>Key points</Text>
                              <TextInput
                                value={selectedLessonBlock.points.join('\n')}
                                onChangeText={(value) =>
                                  updateStructuredBlock(selectedLessonBlock.id, (block) => ({
                                    ...block,
                                    points: value.split('\n').map((item) => item.trim()).filter(Boolean),
                                  }))
                                }
                                style={[styles.input, styles.multiline, { color: colors.text, borderColor: colors.border, backgroundColor: colors.input }]}
                                multiline
                                placeholder="One point per line"
                                placeholderTextColor={colors.muted}
                              />
                            </>
                          )}
                        </View>
                      ) : null}
                    </View>
                  ) : null}

                  <Text style={[styles.fieldLabel, { color: colors.text }]}>Legacy compatibility notes</Text>
                  <Text style={[styles.helperText, { color: colors.muted }]}>
                    Keep this for compatibility, imports, or editorial notes. Learner rendering should come from the structured blocks above.
                  </Text>
                  <TextInput value={lessonForm.content} onChangeText={(content) => setLessonForm((prev) => ({ ...prev, content }))} style={[styles.input, styles.multiline, styles.codeInput, { color: colors.text, borderColor: colors.border, backgroundColor: colors.input }]} multiline placeholder="Optional plain-text notes or migration source" placeholderTextColor={colors.muted} />

                  <View style={[styles.previewCard, { backgroundColor: colors.cardSoft }]}>
                    <Text style={[styles.previewTitle, { color: colors.text }]}>Lesson preview</Text>
                    <Text style={[styles.previewQuestion, { color: colors.text }]}>{lessonForm.title || 'Lesson title preview'}</Text>
                    <Text style={[styles.previewOption, { color: colors.muted }]}>{lessonForm.summary || 'Lesson summary preview'}</Text>
                  </View>
                </View>

                <View style={compactAdminView ? [styles.mobileEditorSection, { backgroundColor: colors.cardSoft, borderColor: colors.border }] : null}>
                  {compactAdminView ? <Text style={[styles.mobileEditorSectionTitle, { color: colors.text }]}>Save and transfer</Text> : null}
                  <View style={styles.formActionRow}>
                    <TouchableOpacity style={[styles.secondaryBtn, { backgroundColor: colors.chip }]} onPress={resetLessonForm} activeOpacity={0.85}>
                      <Text style={[styles.secondaryBtnText, { color: colors.chipText }]}>Reset</Text>
                    </TouchableOpacity>
                    <TouchableOpacity style={styles.saveBtn} onPress={() => void handleLessonSave()} disabled={saving} activeOpacity={0.88}>
                      <Text style={styles.saveBtnText}>{saving ? 'Saving...' : lessonEditingId ? 'Update Lesson' : 'Save Lesson'}</Text>
                    </TouchableOpacity>
                  </View>

                  <Text style={[styles.fieldLabel, { color: colors.text }]}>Import lessons JSON</Text>
                  <TextInput value={lessonImportText} onChangeText={setLessonImportText} style={[styles.input, styles.multiline, styles.codeInput, { color: colors.text, borderColor: colors.border, backgroundColor: colors.input }]} multiline placeholder='[{"subject":"mathematics", ...}]' placeholderTextColor={colors.muted} />
                  <TouchableOpacity style={[styles.secondaryWideBtn, { backgroundColor: colors.buttonSoft }]} onPress={() => void handleLessonImport()} activeOpacity={0.88}>
                    <Text style={[styles.secondaryWideBtnText, { color: colors.buttonSoftText }]}>Import Lessons</Text>
                  </TouchableOpacity>
                  <TouchableOpacity style={[styles.secondaryWideBtn, { backgroundColor: colors.buttonSoft }]} onPress={() => void handleLessonExport()} activeOpacity={0.88}>
                    <Text style={[styles.secondaryWideBtnText, { color: colors.buttonSoftText }]}>Export Lessons</Text>
                  </TouchableOpacity>
                  <TextInput value={lessonExportText} onChangeText={setLessonExportText} style={[styles.input, styles.multiline, styles.codeInput, { color: colors.text, borderColor: colors.border, backgroundColor: colors.input }]} multiline placeholder="Exported lessons will appear here" placeholderTextColor={colors.muted} />
                </View>
              </>
            ) : null}
          </View>
          )}

          {activeTab === 'flashcards' && (
          <View style={[styles.summaryCard, { backgroundColor: colors.card }]}>
            <TouchableOpacity style={styles.accordionHeader} onPress={() => toggleSection('flashcards_bank')} activeOpacity={0.88}>
              <View style={styles.accordionHeaderMain}>
                <Database size={18} color="#7C3AED" strokeWidth={2.2} />
                <View style={styles.accordionHeaderTextWrap}>
                  <Text style={[styles.sectionTitle, { color: colors.text }]}>Flashcard Library</Text>
                  <Text style={[styles.accordionSummary, { color: colors.muted }]}>
                    {flashcardOverview?.totalCards ?? 0} cards, {filteredFlashcards.length} showing
                  </Text>
                </View>
              </View>
              {openSections.flashcards_bank ? <ChevronUp size={18} color={colors.muted} strokeWidth={2.2} /> : <ChevronDown size={18} color={colors.muted} strokeWidth={2.2} />}
            </TouchableOpacity>
            {openSections.flashcards_bank ? (
              <>
                {compactAdminView ? (
                  <>
                    <View style={styles.mobileBankHeader}>
                      <Text style={[styles.mobileBankTitle, { color: colors.text }]}>Deck library</Text>
                      <TouchableOpacity
                        style={[styles.mobileBankAddBtn, { backgroundColor: '#7C3AED' }]}
                        onPress={() => {
                          resetFlashcardForm();
                          setFlashcardEditingId(null);
                          setOpenSections((prev) => ({ ...prev, flashcards_editor: true }));
                        }}
                        activeOpacity={0.88}
                      >
                        <PlusCircle size={15} color="#FFFFFF" strokeWidth={2.2} />
                        <Text style={styles.mobileBankAddBtnText}>Add Card</Text>
                      </TouchableOpacity>
                    </View>

                    <View style={styles.mobileOverviewStatsRow}>
                      <View style={[styles.mobileOverviewStatCard, { backgroundColor: colors.cardSoft, borderColor: colors.border }]}>
                        <Database size={18} color="#7C3AED" strokeWidth={2.1} />
                        <Text style={[styles.mobileOverviewStatValue, { color: colors.text }]}>{flashcardOverview?.totalCards ?? 0}</Text>
                        <Text style={[styles.mobileOverviewStatLabel, { color: colors.muted }]}>Cards</Text>
                      </View>
                      <View style={[styles.mobileOverviewStatCard, { backgroundColor: colors.cardSoft, borderColor: colors.border }]}>
                        <ShieldCheck size={18} color="#059669" strokeWidth={2.1} />
                        <Text style={[styles.mobileOverviewStatValue, { color: colors.text }]}>{flashcardOverview?.featuredCards.length ?? 0}</Text>
                        <Text style={[styles.mobileOverviewStatLabel, { color: colors.muted }]}>Featured</Text>
                      </View>
                    </View>

                    <View style={[styles.mobileBankSearchWrap, { backgroundColor: colors.input, borderColor: colors.border }]}>
                      <Search size={16} color={colors.muted} strokeWidth={2.2} />
                      <TextInput
                        value={flashcardSearch}
                        onChangeText={setFlashcardSearch}
                        style={[styles.mobileBankSearchInput, { color: colors.text }]}
                        placeholder="Search prompt, answer, or topic"
                        placeholderTextColor={colors.muted}
                      />
                    </View>

                    <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.mobileFilterRail}>
                      <TouchableOpacity style={[styles.mobileFilterChip, { backgroundColor: flashcardSubjectFilter === 'ALL' ? colors.buttonSoft : colors.cardSoft, borderColor: flashcardSubjectFilter === 'ALL' ? '#C4B5FD' : colors.border }]} onPress={() => setFlashcardSubjectFilter('ALL')}>
                        <Text style={[styles.mobileFilterChipText, { color: flashcardSubjectFilter === 'ALL' ? colors.buttonSoftText : colors.text }]}>All subjects</Text>
                      </TouchableOpacity>
                      {SUBJECTS.map((subject) => (
                        <TouchableOpacity
                          key={subject.key}
                          style={[styles.mobileFilterChip, { backgroundColor: flashcardSubjectFilter === subject.key ? colors.buttonSoft : colors.cardSoft, borderColor: flashcardSubjectFilter === subject.key ? '#C4B5FD' : colors.border }]}
                          onPress={() => setFlashcardSubjectFilter(subject.key)}
                        >
                          <Text style={[styles.mobileFilterChipText, { color: flashcardSubjectFilter === subject.key ? colors.buttonSoftText : colors.text }]}>{subject.label}</Text>
                        </TouchableOpacity>
                      ))}
                    </ScrollView>
                  </>
                ) : (
                  <>
                    <View style={styles.metricRow}>
                      <View style={[styles.metricCard, { backgroundColor: colors.cardSoft }]}>
                        <Database size={18} color="#7C3AED" strokeWidth={2.1} />
                        <Text style={[styles.metricValue, { color: colors.text }]}>{flashcardOverview?.totalCards ?? 0}</Text>
                        <Text style={[styles.metricLabel, { color: colors.muted }]}>Cards</Text>
                      </View>
                      <View style={[styles.metricCard, { backgroundColor: colors.cardSoft }]}>
                        <ShieldCheck size={18} color="#059669" strokeWidth={2.1} />
                        <Text style={[styles.metricValue, { color: colors.text }]}>{flashcardOverview?.featuredCards.length ?? 0}</Text>
                        <Text style={[styles.metricLabel, { color: colors.muted }]}>Recent sample</Text>
                      </View>
                    </View>

                    <View style={[styles.searchWrap, { borderColor: colors.border, backgroundColor: colors.input }]}>
                      <Search size={16} color="#64748B" strokeWidth={2.2} />
                      <TextInput
                        value={flashcardSearch}
                        onChangeText={setFlashcardSearch}
                        style={[styles.searchInput, { color: colors.text }]}
                        placeholder="Search prompt, answer, or topic"
                        placeholderTextColor={colors.muted}
                      />
                    </View>

                    <Text style={[styles.fieldLabel, { color: colors.text }]}>Filter by subject</Text>
                    <View style={styles.chipRow}>
                      <TouchableOpacity style={[styles.chip, { backgroundColor: flashcardSubjectFilter === 'ALL' ? colors.chipActive : colors.chip }]} onPress={() => setFlashcardSubjectFilter('ALL')}>
                        <Text style={[styles.chipText, { color: flashcardSubjectFilter === 'ALL' ? colors.chipTextActive : colors.chipText }]}>All</Text>
                      </TouchableOpacity>
                      {SUBJECTS.map((subject) => (
                        <TouchableOpacity
                          key={subject.key}
                          style={[styles.chip, { backgroundColor: flashcardSubjectFilter === subject.key ? colors.chipActive : colors.chip }]}
                          onPress={() => setFlashcardSubjectFilter(subject.key)}
                        >
                          <Text style={[styles.chipText, { color: flashcardSubjectFilter === subject.key ? colors.chipTextActive : colors.chipText }]}>{subject.label}</Text>
                        </TouchableOpacity>
                      ))}
                    </View>
                  </>
                )}

                {filteredFlashcards.slice(0, 10).map((card) =>
                  compactAdminView ? (
                    <View key={card.id} style={[styles.mobileFlashcardCard, { backgroundColor: colors.cardSoft, borderColor: colors.border }]}>
                      <View style={styles.mobileFlashcardCardTop}>
                        <View style={styles.mobileFlashcardMeta}>
                          <Text style={[styles.mobileFlashcardPrompt, { color: colors.text }]} numberOfLines={2}>{card.prompt}</Text>
                          <Text style={[styles.mobileFlashcardSubMeta, { color: colors.muted }]}>
                            {[card.subject, card.topic, card.difficulty].filter(Boolean).join(' • ')}
                          </Text>
                        </View>
                        <View style={[styles.mobileFlashcardBadge, card.difficulty === 'hard' ? styles.mobileFlashcardBadgeHard : card.difficulty === 'medium' ? styles.mobileFlashcardBadgeMedium : styles.mobileFlashcardBadgeEasy]}>
                          <Text style={styles.mobileFlashcardBadgeText}>{card.difficulty}</Text>
                        </View>
                      </View>
                      <Text style={[styles.mobileFlashcardAnswer, { color: colors.muted }]} numberOfLines={3}>
                        {card.answer}
                      </Text>
                      <View style={styles.mobileFlashcardFooter}>
                        <View style={styles.rowActions}>
                          <TouchableOpacity
                            style={[styles.mobileQuestionActionBtn, { backgroundColor: colors.input, borderColor: colors.border }]}
                            onPress={() => {
                              setFlashcardEditingId(card.id);
                              setFlashcardForm(flashcardToDraft(card));
                              setActiveTab('flashcards');
                              setOpenSections((prev) => ({ ...prev, flashcards_editor: true }));
                            }}
                            activeOpacity={0.82}
                          >
                            <Pencil size={15} color="#1D4ED8" strokeWidth={2.2} />
                          </TouchableOpacity>
                          <TouchableOpacity
                            style={[styles.mobileQuestionActionBtn, { backgroundColor: colors.input, borderColor: colors.border }]}
                            onPress={() => {
                              Alert.alert('Delete flashcard', 'Remove this flashcard from the deck?', [
                                { text: 'Cancel', style: 'cancel' },
                                { text: 'Delete', style: 'destructive', onPress: () => void handleFlashcardDelete(card.id) },
                              ]);
                            }}
                            activeOpacity={0.82}
                          >
                            <Trash2 size={15} color="#DC2626" strokeWidth={2.2} />
                          </TouchableOpacity>
                        </View>
                      </View>
                    </View>
                  ) : (
                    <View key={card.id} style={[styles.questionRow, { borderTopColor: colors.border }]}>
                      <View style={{ flex: 1 }}>
                        <Text style={[styles.questionRowMeta, { color: colors.muted }]}>
                          {[card.subject, card.topic, card.difficulty].filter(Boolean).join(' • ')}
                        </Text>
                        <Text style={[styles.questionRowText, { color: colors.text }]} numberOfLines={2}>{card.prompt}</Text>
                      </View>
                      <View style={styles.rowActions}>
                        <TouchableOpacity
                          style={[styles.iconBtn, { backgroundColor: colors.cardSoft }]}
                          onPress={() => {
                            setFlashcardEditingId(card.id);
                            setFlashcardForm(flashcardToDraft(card));
                            setActiveTab('flashcards');
                            setOpenSections((prev) => ({ ...prev, flashcards_editor: true }));
                          }}
                          activeOpacity={0.8}
                        >
                          <Pencil size={16} color="#1D4ED8" strokeWidth={2.2} />
                        </TouchableOpacity>
                        <TouchableOpacity
                          style={[styles.iconBtn, { backgroundColor: colors.cardSoft }]}
                          onPress={() => {
                            Alert.alert('Delete flashcard', 'Remove this flashcard from the deck?', [
                              { text: 'Cancel', style: 'cancel' },
                              { text: 'Delete', style: 'destructive', onPress: () => void handleFlashcardDelete(card.id) },
                            ]);
                          }}
                          activeOpacity={0.8}
                        >
                          <Trash2 size={16} color="#DC2626" strokeWidth={2.2} />
                        </TouchableOpacity>
                      </View>
                    </View>
                  )
                )}
              </>
            ) : null}
          </View>
          )}

          {activeTab === 'flashcards' && (
          <View style={[styles.formCard, { backgroundColor: colors.card }]}>
            <TouchableOpacity style={styles.accordionHeader} onPress={() => toggleSection('flashcards_editor')} activeOpacity={0.88}>
              <View style={styles.accordionHeaderMain}>
                <PlusCircle size={20} color="#7C3AED" strokeWidth={2.1} />
                <View style={styles.accordionHeaderTextWrap}>
                  <Text style={[styles.sectionTitle, { color: colors.text }]}>{flashcardEditingId ? 'Edit Flashcard' : 'Add New Flashcard'}</Text>
                  <Text style={[styles.accordionSummary, { color: colors.muted }]}>
                    {flashcardEditingId ? 'Updating a saved recall card' : 'Create a flashcard for revision and weak-topic recovery'}
                  </Text>
                </View>
              </View>
              {openSections.flashcards_editor ? <ChevronUp size={18} color={colors.muted} strokeWidth={2.2} /> : <ChevronDown size={18} color={colors.muted} strokeWidth={2.2} />}
            </TouchableOpacity>
            {openSections.flashcards_editor ? (
              <>
                <View style={compactAdminView ? [styles.mobileEditorSection, { backgroundColor: colors.cardSoft, borderColor: colors.border }] : null}>
                  {compactAdminView ? <Text style={[styles.mobileEditorSectionTitle, { color: colors.text }]}>Card setup</Text> : null}
                  <Text style={[styles.fieldLabel, { color: colors.text }]}>Subject</Text>
                  <View style={styles.chipRow}>
                    {SUBJECTS.map((subject) => (
                      <TouchableOpacity
                        key={subject.key}
                        style={[styles.chip, { backgroundColor: flashcardForm.subject === subject.key ? colors.chipActive : colors.chip }]}
                        onPress={() => setFlashcardForm((prev) => ({ ...prev, subject: subject.key }))}
                      >
                        <Text style={[styles.chipText, { color: flashcardForm.subject === subject.key ? colors.chipTextActive : colors.chipText }]}>{subject.label}</Text>
                      </TouchableOpacity>
                    ))}
                  </View>

                  <Text style={[styles.fieldLabel, { color: colors.text }]}>Difficulty</Text>
                  <View style={styles.chipRow}>
                    {DIFFICULTIES.map((difficulty) => (
                      <TouchableOpacity
                        key={difficulty}
                        style={[styles.chip, { backgroundColor: flashcardForm.difficulty === difficulty ? colors.chipActive : colors.chip }]}
                        onPress={() => setFlashcardForm((prev) => ({ ...prev, difficulty }))}
                      >
                        <Text style={[styles.chipText, { color: flashcardForm.difficulty === difficulty ? colors.chipTextActive : colors.chipText }]}>{difficulty}</Text>
                      </TouchableOpacity>
                    ))}
                  </View>

                  <Text style={[styles.fieldLabel, { color: colors.text }]}>Topic</Text>
                  <TextInput value={flashcardForm.topic} onChangeText={(topic) => setFlashcardForm((prev) => ({ ...prev, topic }))} style={[styles.input, { color: colors.text, borderColor: colors.border, backgroundColor: colors.input }]} placeholder="e.g. Trigonometry" placeholderTextColor={colors.muted} />

                  <Text style={[styles.fieldLabel, { color: colors.text }]}>Hint</Text>
                  <TextInput value={flashcardForm.hint ?? ''} onChangeText={(hint) => setFlashcardForm((prev) => ({ ...prev, hint }))} style={[styles.input, { color: colors.text, borderColor: colors.border, backgroundColor: colors.input }]} placeholder="Optional clue" placeholderTextColor={colors.muted} />
                </View>

                <View style={compactAdminView ? [styles.mobileEditorSection, { backgroundColor: colors.cardSoft, borderColor: colors.border }] : null}>
                  {compactAdminView ? <Text style={[styles.mobileEditorSectionTitle, { color: colors.text }]}>Recall content</Text> : null}
                  <Text style={[styles.fieldLabel, { color: colors.text }]}>Prompt</Text>
                  <TextInput value={flashcardForm.prompt} onChangeText={(prompt) => setFlashcardForm((prev) => ({ ...prev, prompt }))} style={[styles.input, styles.multiline, { color: colors.text, borderColor: colors.border, backgroundColor: colors.input }]} multiline placeholder="What should the learner recall?" placeholderTextColor={colors.muted} />

                  <Text style={[styles.fieldLabel, { color: colors.text }]}>Answer</Text>
                  <TextInput value={flashcardForm.answer} onChangeText={(answer) => setFlashcardForm((prev) => ({ ...prev, answer }))} style={[styles.input, styles.multiline, { color: colors.text, borderColor: colors.border, backgroundColor: colors.input }]} multiline placeholder="Correct recall answer" placeholderTextColor={colors.muted} />

                  <View style={[styles.previewCard, { backgroundColor: colors.cardSoft }]}>
                    <Text style={[styles.previewTitle, { color: colors.text }]}>Flashcard preview</Text>
                    <Text style={[styles.previewQuestion, { color: colors.text }]}>{flashcardForm.prompt || 'Prompt preview'}</Text>
                    <Text style={[styles.previewOption, { color: colors.muted }]}>{flashcardForm.answer || 'Answer preview'}</Text>
                  </View>
                </View>

                <View style={compactAdminView ? [styles.mobileEditorSection, { backgroundColor: colors.cardSoft, borderColor: colors.border }] : null}>
                  {compactAdminView ? <Text style={[styles.mobileEditorSectionTitle, { color: colors.text }]}>Save and transfer</Text> : null}
                  <View style={styles.formActionRow}>
                    <TouchableOpacity style={[styles.secondaryBtn, { backgroundColor: colors.chip }]} onPress={resetFlashcardForm} activeOpacity={0.85}>
                      <Text style={[styles.secondaryBtnText, { color: colors.chipText }]}>Reset</Text>
                    </TouchableOpacity>
                    <TouchableOpacity style={styles.saveBtn} onPress={() => void handleFlashcardSave()} disabled={saving} activeOpacity={0.88}>
                      <Text style={styles.saveBtnText}>{saving ? 'Saving...' : flashcardEditingId ? 'Update Flashcard' : 'Save Flashcard'}</Text>
                    </TouchableOpacity>
                  </View>

                  <Text style={[styles.fieldLabel, { color: colors.text }]}>Import flashcards JSON</Text>
                  <TextInput value={flashcardImportText} onChangeText={setFlashcardImportText} style={[styles.input, styles.multiline, styles.codeInput, { color: colors.text, borderColor: colors.border, backgroundColor: colors.input }]} multiline placeholder='[{"subject":"mathematics", ...}]' placeholderTextColor={colors.muted} />
                  <TouchableOpacity style={[styles.secondaryWideBtn, { backgroundColor: colors.buttonSoft }]} onPress={() => void handleFlashcardImport()} activeOpacity={0.88}>
                    <Text style={[styles.secondaryWideBtnText, { color: colors.buttonSoftText }]}>Import Flashcards</Text>
                  </TouchableOpacity>
                  <TouchableOpacity style={[styles.secondaryWideBtn, { backgroundColor: colors.buttonSoft }]} onPress={() => void handleFlashcardExport()} activeOpacity={0.88}>
                    <Text style={[styles.secondaryWideBtnText, { color: colors.buttonSoftText }]}>Export Flashcards</Text>
                  </TouchableOpacity>
                  <TextInput value={flashcardExportText} onChangeText={setFlashcardExportText} style={[styles.input, styles.multiline, styles.codeInput, { color: colors.text, borderColor: colors.border, backgroundColor: colors.input }]} multiline placeholder="Exported flashcards will appear here" placeholderTextColor={colors.muted} />
                </View>
              </>
            ) : null}
          </View>
          )}

          {activeTab === 'manage' && (
          <View style={[styles.summaryCard, { backgroundColor: colors.card }]}>
            {compactAdminView ? (
              <View style={[styles.mobileManageCard, { backgroundColor: colors.cardSoft, borderColor: colors.border }]}>
                <View style={styles.mobileManageCardTop}>
                  <View style={[styles.mobileManageIconWrap, { backgroundColor: colors.buttonSoft }]}>
                    <Database size={18} color={colors.buttonSoftText} strokeWidth={2.1} />
                  </View>
                  <View style={styles.mobileManageTextWrap}>
                    <Text style={[styles.mobileManageEyebrow, { color: colors.buttonSoftText }]}>Control center</Text>
                    <Text style={[styles.mobileManageTitle, { color: colors.text }]}>CMS Studio</Text>
                    <Text style={[styles.mobileManageText, { color: colors.muted }]}>
                      Build synced pages, banners, and extra app sections without writing code.
                    </Text>
                  </View>
                </View>
                <TouchableOpacity style={[styles.mobileManagePrimaryBtn, { backgroundColor: '#2563EB' }]} onPress={() => router.push('/cms-studio')} activeOpacity={0.88}>
                  <Text style={styles.mobileManagePrimaryBtnText}>Open CMS Studio</Text>
                </TouchableOpacity>
              </View>
            ) : (
              <>
                <Text style={[styles.sectionTitle, { color: colors.text }]}>CMS Studio</Text>
                <Text style={[styles.helperText, { color: colors.muted }]}>
                  Launch the no-code page builder for custom screens, content blocks, and extra app sections.
                </Text>
                <TouchableOpacity style={[styles.secondaryWideBtn, { backgroundColor: colors.buttonSoft }]} onPress={() => router.push('/cms-studio')} activeOpacity={0.88}>
                  <Text style={[styles.secondaryWideBtnText, { color: colors.buttonSoftText }]}>Open CMS Studio</Text>
                </TouchableOpacity>
              </>
            )}
          </View>
          )}

          {activeTab === 'manage' && (
          <View style={[styles.summaryCard, { backgroundColor: colors.card }]}>
            <TouchableOpacity style={styles.accordionHeader} onPress={() => toggleSection('manage_bulk')} activeOpacity={0.88}>
              <View style={styles.accordionHeaderMain}>
                <Upload size={20} color="#1D4ED8" strokeWidth={2.1} />
                <View style={styles.accordionHeaderTextWrap}>
                  <Text style={[styles.sectionTitle, { color: colors.text }]}>Bulk Import / Export</Text>
                  <Text style={[styles.accordionSummary, { color: colors.muted }]}>JSON tools for moving the question bank in and out</Text>
                </View>
              </View>
              {openSections.manage_bulk ? <ChevronUp size={18} color={colors.muted} strokeWidth={2.2} /> : <ChevronDown size={18} color={colors.muted} strokeWidth={2.2} />}
            </TouchableOpacity>

            {openSections.manage_bulk ? (
              <>
                <View style={compactAdminView ? [styles.mobileEditorSection, { backgroundColor: colors.cardSoft, borderColor: colors.border }] : null}>
                  {compactAdminView ? <Text style={[styles.mobileEditorSectionTitle, { color: colors.text }]}>Import questions</Text> : null}
                  <Text style={[styles.fieldLabel, { color: colors.text }]}>Import JSON array</Text>
                  <TextInput
                    value={importText}
                    onChangeText={setImportText}
                    style={[styles.input, styles.multiline, styles.codeInput, { color: colors.text, borderColor: colors.border, backgroundColor: colors.input }]}
                    multiline
                    placeholder='[{"subject":"mathematics", ...}]'
                    placeholderTextColor={colors.muted}
                  />
                  <TouchableOpacity style={[styles.secondaryWideBtn, { backgroundColor: colors.buttonSoft }]} onPress={() => void handleImport()} activeOpacity={0.88}>
                    <Text style={[styles.secondaryWideBtnText, { color: colors.buttonSoftText }]}>Import Questions</Text>
                  </TouchableOpacity>
                </View>

                <View style={compactAdminView ? [styles.mobileEditorSection, { backgroundColor: colors.cardSoft, borderColor: colors.border }] : null}>
                  {compactAdminView ? <Text style={[styles.mobileEditorSectionTitle, { color: colors.text }]}>Export question bank</Text> : null}
                  <View style={styles.exportHeader}>
                    <FileJson size={18} color="#059669" strokeWidth={2.1} />
                    <Text style={[styles.fieldLabel, { color: colors.text }]}>Export JSON</Text>
                  </View>
                  <TouchableOpacity style={[styles.secondaryWideBtn, { backgroundColor: colors.buttonSoft }]} onPress={() => void handleExport()} activeOpacity={0.88}>
                    <Text style={[styles.secondaryWideBtnText, { color: colors.buttonSoftText }]}>Generate Export</Text>
                  </TouchableOpacity>
                  <TextInput
                    value={exportText}
                    onChangeText={setExportText}
                    style={[styles.input, styles.multiline, styles.codeInput, { color: colors.text, borderColor: colors.border, backgroundColor: colors.input }]}
                    multiline
                    placeholder="Exported question bank will appear here"
                    placeholderTextColor={colors.muted}
                  />
                </View>
              </>
            ) : null}
          </View>
          )}
            </View>
          </View>
        </View>
      </ScrollView>
      {!useSidebarNav && sidebarOpen ? (
        <View style={styles.mobileSidebarOverlay}>
          <TouchableOpacity style={styles.mobileSidebarBackdrop} onPress={() => setSidebarOpen(false)} activeOpacity={1} />
          <View style={[styles.mobileSidebarPanel, { backgroundColor: colors.card, borderColor: colors.border }]}>
            <View style={styles.mobileSidebarHeader}>
              <Text style={[styles.adminNavEyebrow, { color: colors.buttonSoftText }]}>Sections</Text>
              <TouchableOpacity style={[styles.mobileSidebarClose, { backgroundColor: colors.cardSoft }]} onPress={() => setSidebarOpen(false)} activeOpacity={0.88}>
                <X size={16} color={colors.text} strokeWidth={2.2} />
              </TouchableOpacity>
            </View>
            <ScrollView
              style={styles.mobileSidebarScroll}
              contentContainerStyle={styles.mobileSidebarScrollContent}
              showsVerticalScrollIndicator={false}
            >
              {ADMIN_TABS.map((tab) => {
                const isActive = activeTab === tab.key;
                const iconColor = isActive ? '#1D4ED8' : colors.muted;

                return (
                  <TouchableOpacity
                    key={tab.key}
                    style={[styles.adminNavItem, { backgroundColor: isActive ? colors.buttonSoft : 'transparent', borderColor: isActive ? colors.border : 'transparent' }]}
                    onPress={() => handleNavSelect(tab.key)}
                    activeOpacity={0.88}
                  >
                    {renderAdminTabIcon(tab.key, iconColor)}
                    <View style={styles.adminNavTextWrap}>
                      <Text style={[styles.adminNavTitle, { color: isActive ? '#1D4ED8' : colors.text }]}>{tab.title}</Text>
                      <Text style={[styles.adminNavText, { color: colors.muted }]}>{tab.description}</Text>
                    </View>
                  </TouchableOpacity>
                );
              })}
            </ScrollView>
          </View>
        </View>
      ) : null}
      {!useSidebarNav && quickActionSheetOpen ? (
        <View style={styles.quickActionSheetOverlay}>
          <TouchableOpacity style={styles.quickActionSheetBackdrop} onPress={closeQuickActionSheet} activeOpacity={1} />
          <View style={[styles.quickActionSheetPanel, { backgroundColor: colors.card, borderColor: colors.border }]}>
            <View style={styles.quickActionSheetHandle} />
            <View style={styles.quickActionSheetHeader}>
              <View>
                <Text style={[styles.quickActionSheetEyebrow, { color: colors.buttonSoftText }]}>Quick actions</Text>
                <Text style={[styles.quickActionSheetTitle, { color: colors.text }]}>Move faster from mobile</Text>
              </View>
              <TouchableOpacity style={[styles.mobileSidebarClose, { backgroundColor: colors.cardSoft }]} onPress={closeQuickActionSheet} activeOpacity={0.88}>
                <X size={16} color={colors.text} strokeWidth={2.2} />
              </TouchableOpacity>
            </View>
            <View style={styles.quickActionSheetGrid}>
              <TouchableOpacity style={[styles.quickActionSheetItem, { backgroundColor: colors.cardSoft, borderColor: colors.border }]} onPress={() => handleQuickAction('question')} activeOpacity={0.88}>
                <View style={[styles.quickActionSheetIcon, { backgroundColor: '#DBEAFE' }]}>
                  <Pencil size={16} color="#2563EB" strokeWidth={2.2} />
                </View>
                <Text style={[styles.quickActionSheetItemTitle, { color: colors.text }]}>Add Question</Text>
                <Text style={[styles.quickActionSheetItemText, { color: colors.muted }]}>Jump into the exam question editor.</Text>
              </TouchableOpacity>
              <TouchableOpacity style={[styles.quickActionSheetItem, { backgroundColor: colors.cardSoft, borderColor: colors.border }]} onPress={() => handleQuickAction('lesson')} activeOpacity={0.88}>
                <View style={[styles.quickActionSheetIcon, { backgroundColor: '#EDE9FE' }]}>
                  <FileJson size={16} color="#7C3AED" strokeWidth={2.2} />
                </View>
                <Text style={[styles.quickActionSheetItemTitle, { color: colors.text }]}>Add Lesson</Text>
                <Text style={[styles.quickActionSheetItemText, { color: colors.muted }]}>Create a study note for offline learners.</Text>
              </TouchableOpacity>
              <TouchableOpacity style={[styles.quickActionSheetItem, { backgroundColor: colors.cardSoft, borderColor: colors.border }]} onPress={() => handleQuickAction('flashcard')} activeOpacity={0.88}>
                <View style={[styles.quickActionSheetIcon, { backgroundColor: '#FCE7F3' }]}>
                  <MessageSquareQuote size={16} color="#BE185D" strokeWidth={2.2} />
                </View>
                <Text style={[styles.quickActionSheetItemTitle, { color: colors.text }]}>Add Flashcard</Text>
                <Text style={[styles.quickActionSheetItemText, { color: colors.muted }]}>Create a fast recall card for revision.</Text>
              </TouchableOpacity>
              <TouchableOpacity style={[styles.quickActionSheetItem, { backgroundColor: colors.cardSoft, borderColor: colors.border }]} onPress={() => handleQuickAction('release')} activeOpacity={0.88}>
                <View style={[styles.quickActionSheetIcon, { backgroundColor: '#FEF3C7' }]}>
                  <Upload size={16} color="#D97706" strokeWidth={2.2} />
                </View>
                <Text style={[styles.quickActionSheetItemTitle, { color: colors.text }]}>Release</Text>
                <Text style={[styles.quickActionSheetItemText, { color: colors.muted }]}>Open publishing controls and release tools.</Text>
              </TouchableOpacity>
              <TouchableOpacity style={[styles.quickActionSheetItem, { backgroundColor: colors.cardSoft, borderColor: colors.border }]} onPress={() => handleQuickAction('cms')} activeOpacity={0.88}>
                <View style={[styles.quickActionSheetIcon, { backgroundColor: '#DCFCE7' }]}>
                  <PlusCircle size={16} color="#059669" strokeWidth={2.2} />
                </View>
                <Text style={[styles.quickActionSheetItemTitle, { color: colors.text }]}>CMS Studio</Text>
                <Text style={[styles.quickActionSheetItemText, { color: colors.muted }]}>Open the no-code page builder.</Text>
              </TouchableOpacity>
              <TouchableOpacity style={[styles.quickActionSheetItem, { backgroundColor: colors.cardSoft, borderColor: colors.border }]} onPress={() => handleQuickAction('sync')} activeOpacity={0.88}>
                <View style={[styles.quickActionSheetIcon, { backgroundColor: '#DBEAFE' }]}>
                  <RefreshCw size={16} color="#2563EB" strokeWidth={2.2} />
                </View>
                <Text style={[styles.quickActionSheetItemTitle, { color: colors.text }]}>{syncing ? 'Syncing' : 'Run Sync'}</Text>
                <Text style={[styles.quickActionSheetItemText, { color: colors.muted }]}>Push owner changes and fetch fresh data.</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      ) : null}
      {useSidebarNav && desktopSearchOpen ? (
        <View style={styles.quickActionSheetOverlay}>
          <TouchableOpacity style={styles.quickActionSheetBackdrop} onPress={closeDesktopSearch} activeOpacity={1} />
          <View style={[styles.desktopCommandPanel, { backgroundColor: colors.card, borderColor: colors.border }]}>
            <View style={styles.quickActionSheetHeader}>
              <View>
                <Text style={[styles.quickActionSheetEyebrow, { color: colors.buttonSoftText }]}>Admin search</Text>
                <Text style={[styles.quickActionSheetTitle, { color: colors.text }]}>Search the admin and CMS workspace</Text>
              </View>
              <TouchableOpacity style={[styles.mobileSidebarClose, { backgroundColor: colors.cardSoft }]} onPress={closeDesktopSearch} activeOpacity={0.88}>
                <X size={16} color={colors.text} strokeWidth={2.2} />
              </TouchableOpacity>
            </View>
            <View style={[styles.desktopCommandSearchBar, { backgroundColor: colors.input, borderColor: colors.border }]}>
              <Search size={16} color={colors.muted} strokeWidth={2.2} />
              <TextInput
                value={desktopSearchQuery}
                onChangeText={setDesktopSearchQuery}
                style={[styles.desktopCommandSearchInput, { color: colors.text }]}
                placeholder="Search workspaces, actions, and CMS tools..."
                placeholderTextColor={colors.muted}
                autoFocus
              />
            </View>
            <ScrollView style={styles.desktopCommandResults} contentContainerStyle={styles.desktopCommandResultsContent} keyboardShouldPersistTaps="handled">
              {filteredDesktopSearchItems.map((item) => (
                <TouchableOpacity
                  key={item.id}
                  style={[styles.desktopCommandItem, { backgroundColor: colors.cardSoft, borderColor: colors.border }]}
                  onPress={item.onPress}
                  activeOpacity={0.88}
                >
                  <View style={[styles.desktopCommandMetaPill, { backgroundColor: colors.buttonSoft }]}>
                    <Text style={[styles.desktopCommandMetaText, { color: colors.buttonSoftText }]}>{item.meta}</Text>
                  </View>
                  <Text style={[styles.desktopCommandItemTitle, { color: colors.text }]}>{item.title}</Text>
                  <Text style={[styles.desktopCommandItemText, { color: colors.muted }]}>{item.description}</Text>
                </TouchableOpacity>
              ))}
              {filteredDesktopSearchItems.length === 0 ? (
                <View style={[styles.desktopCommandEmpty, { backgroundColor: colors.cardSoft, borderColor: colors.border }]}>
                  <Text style={[styles.desktopCommandItemTitle, { color: colors.text }]}>No matches yet</Text>
                  <Text style={[styles.desktopCommandItemText, { color: colors.muted }]}>Try terms like `CMS`, `release`, `questions`, or `sync`.</Text>
                </View>
              ) : null}
            </ScrollView>
          </View>
        </View>
      ) : null}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: {
    flex: 1,
    backgroundColor: '#EAF0F8',
  },
  scroll: {
    flex: 1,
  },
  lockWrap: {
    flexGrow: 1,
    justifyContent: 'center',
    padding: 20,
  },
  lockWrapCompact: {
    padding: 0,
  },
  lockCard: {
    borderRadius: 28,
    padding: 24,
    overflow: 'hidden',
  },
  lockCardCompact: {
    minHeight: '100%',
    borderRadius: 0,
    paddingHorizontal: 16,
    paddingTop: 18,
    paddingBottom: 20,
  },
  lockBrandRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    marginBottom: 28,
  },
  lockBrandRowCompact: {
    marginBottom: 22,
    gap: 10,
  },
  lockBrandLogo: {
    width: 56,
    height: 56,
    borderRadius: 18,
  },
  lockBrandLogoCompact: {
    width: 48,
    height: 48,
    borderRadius: 15,
  },
  lockBrandText: {
    flex: 1,
  },
  lockBrandTitle: {
    color: '#FFFFFF',
    fontSize: 24,
    fontWeight: '800',
    marginBottom: 2,
  },
  lockBrandTitleCompact: {
    fontSize: 19,
    lineHeight: 25,
  },
  lockBrandSub: {
    color: 'rgba(255,255,255,0.7)',
    fontSize: 13,
    fontWeight: '700',
  },
  lockShell: {
    alignItems: 'center',
  },
  lockShieldWrap: {
    zIndex: 2,
    marginBottom: -26,
  },
  lockShieldWrapCompact: {
    marginBottom: -20,
  },
  lockShield: {
    width: 74,
    height: 74,
    borderRadius: 24,
    backgroundColor: '#3B82F6',
    borderWidth: 3,
    borderColor: 'rgba(255,255,255,0.88)',
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#0F172A',
    shadowOffset: { width: 0, height: 10 },
    shadowOpacity: 0.24,
    shadowRadius: 20,
    elevation: 8,
  },
  lockShieldCompact: {
    width: 62,
    height: 62,
    borderRadius: 20,
  },
  lockPanel: {
    width: '100%',
    maxWidth: 470,
    backgroundColor: 'rgba(255,255,255,0.96)',
    borderRadius: 28,
    paddingHorizontal: 22,
    paddingTop: 38,
    paddingBottom: 22,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.66)',
  },
  lockPanelCompact: {
    maxWidth: '100%',
    borderRadius: 24,
    paddingHorizontal: 16,
    paddingTop: 30,
    paddingBottom: 18,
  },
  lockPanelEyebrow: {
    color: '#3B82F6',
    fontSize: 11,
    fontWeight: '800',
    textTransform: 'uppercase',
    letterSpacing: 0.8,
    textAlign: 'center',
    marginBottom: 8,
  },
  lockTitle: {
    color: '#0F172A',
    fontSize: 28,
    fontWeight: '800',
    textAlign: 'center',
    marginBottom: 8,
  },
  lockTitleCompact: {
    fontSize: 22,
    lineHeight: 30,
  },
  lockText: {
    color: '#64748B',
    textAlign: 'center',
    fontSize: 14,
    lineHeight: 22,
    marginBottom: 18,
  },
  lockTextCompact: {
    fontSize: 13,
    lineHeight: 21,
    marginBottom: 14,
  },
  lockInfoRow: {
    flexDirection: 'row',
    gap: 10,
    marginBottom: 16,
  },
  lockInfoRowCompact: {
    gap: 8,
    marginBottom: 14,
  },
  lockInfoPill: {
    flex: 1,
    borderRadius: 16,
    paddingHorizontal: 14,
    paddingVertical: 12,
    backgroundColor: '#EFF6FF',
    borderWidth: 1,
    borderColor: '#BFDBFE',
  },
  lockInfoLabel: {
    color: '#64748B',
    fontSize: 11,
    fontWeight: '800',
    textTransform: 'uppercase',
    letterSpacing: 0.7,
    marginBottom: 3,
  },
  lockInfoValue: {
    color: '#0F172A',
    fontSize: 16,
    fontWeight: '800',
  },
  lockFieldLabel: {
    color: '#334155',
    fontSize: 13,
    fontWeight: '700',
    marginBottom: 8,
  },
  lockInput: {
    width: '100%',
    borderRadius: 16,
    borderWidth: 1,
    borderColor: '#D9E2EC',
    backgroundColor: '#F8FAFC',
    color: '#0F172A',
    paddingHorizontal: 14,
    paddingVertical: 12,
    fontSize: 14,
    lineHeight: 20,
    marginBottom: 12,
    ...(Platform.OS === 'web' ? { outlineWidth: 0 } : null),
  },
  unlockBtn: {
    width: '100%',
    backgroundColor: '#2563EB',
    paddingVertical: 14,
    borderRadius: 16,
    alignItems: 'center',
  },
  unlockBtnDisabled: {
    opacity: 0.6,
  },
  unlockBtnText: {
    color: '#FFFFFF',
    fontWeight: '800',
    fontSize: 15,
  },
  lockStatus: {
    color: '#64748B',
    fontSize: 12,
    marginBottom: 10,
    textAlign: 'center',
  },
  lockError: {
    width: '100%',
    color: '#DC2626',
    fontSize: 13,
    fontWeight: '700',
    marginBottom: 10,
    textAlign: 'center',
  },
  lockHint: {
    color: '#64748B',
    fontSize: 12,
    marginTop: 14,
    lineHeight: 18,
    textAlign: 'center',
  },
  lockHintCompact: {
    fontSize: 11,
    lineHeight: 17,
  },
  backLink: {
    marginTop: 14,
    alignSelf: 'center',
  },
  backLinkText: {
    color: '#2563EB',
    fontSize: 13,
    fontWeight: '700',
  },
  mobileHero: {
    paddingHorizontal: 16,
    paddingTop: 16,
    paddingBottom: 18,
    borderBottomLeftRadius: 24,
    borderBottomRightRadius: 24,
  },
  mobileHeroTopRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
  },
  mobileHeroIconBtn: {
    width: 38,
    height: 38,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'rgba(255,255,255,0.16)',
  },
  mobileHeroBrand: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  mobileHeroLogo: {
    width: 42,
    height: 42,
    borderRadius: 14,
  },
  mobileHeroBrandText: {
    flex: 1,
  },
  mobileHeroTitle: {
    color: '#FFFFFF',
    fontSize: 17,
    fontWeight: '800',
    marginBottom: 2,
  },
  mobileHeroSub: {
    color: 'rgba(255,255,255,0.78)',
    fontSize: 12,
  },
  mobileHeroActions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  mobileHeroAvatar: {
    width: 38,
    height: 38,
    borderRadius: 19,
    backgroundColor: '#FFFFFF',
    alignItems: 'center',
    justifyContent: 'center',
  },
  hero: {
    padding: 24,
    paddingTop: 22,
    paddingBottom: 28,
    borderBottomLeftRadius: 28,
    borderBottomRightRadius: 28,
  },
  heroCompact: {
    paddingHorizontal: 18,
    paddingTop: 18,
    paddingBottom: 22,
  },
  heroControls: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 18,
  },
  heroControlGroup: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  heroStatusRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  heroStatusBadge: {
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 999,
    backgroundColor: 'rgba(255,255,255,0.12)',
  },
  heroStatusText: {
    color: '#E0ECFF',
    fontSize: 12,
    fontWeight: '800',
  },
  heroSyncBtn: {
    width: 40,
    height: 40,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'rgba(255,255,255,0.12)',
  },
  backBtn: {
    width: 40,
    height: 40,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'rgba(255,255,255,0.12)',
  },
  heroEyebrow: {
    color: '#BFDBFE',
    fontSize: 12,
    fontWeight: '800',
    textTransform: 'uppercase',
    letterSpacing: 1,
    marginBottom: 8,
  },
  heroTitle: {
    color: '#fff',
    fontSize: 30,
    fontWeight: '800',
    marginBottom: 10,
  },
  heroTitleCompact: {
    fontSize: 24,
    marginBottom: 8,
  },
  heroSub: {
    color: 'rgba(255,255,255,0.74)',
    fontSize: 15,
    lineHeight: 23,
    maxWidth: 360,
  },
  heroSubCompact: {
    fontSize: 14,
    lineHeight: 21,
  },
  heroBrandRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-end',
    gap: 18,
    marginBottom: 18,
  },
  heroBrandRowCompact: {
    flexDirection: 'column',
    alignItems: 'stretch',
  },
  heroBrandBlock: {
    flex: 1,
    minWidth: 220,
  },
  heroBrandTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
    marginBottom: 10,
  },
  heroBrandLogo: {
    width: 52,
    height: 52,
    borderRadius: 16,
  },
  heroBrandTextWrap: {
    flex: 1,
  },
  heroOwnerCard: {
    minWidth: 180,
    borderRadius: 22,
    backgroundColor: 'rgba(255,255,255,0.1)',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.16)',
    padding: 16,
  },
  heroOwnerCardCompact: {
    minWidth: 0,
  },
  heroOwnerLabel: {
    color: '#BFDBFE',
    fontSize: 11,
    fontWeight: '800',
    textTransform: 'uppercase',
    letterSpacing: 0.8,
    marginBottom: 6,
  },
  heroOwnerValue: {
    color: '#FFFFFF',
    fontSize: 24,
    fontWeight: '800',
    marginBottom: 4,
  },
  heroOwnerMeta: {
    color: 'rgba(255,255,255,0.72)',
    fontSize: 12,
    lineHeight: 18,
  },
  heroStatGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 12,
  },
  heroStatCard: {
    flexGrow: 1,
    flexBasis: 170,
    borderRadius: 20,
    backgroundColor: 'rgba(255,255,255,0.1)',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.12)',
    padding: 16,
  },
  heroStatLabel: {
    color: '#BFDBFE',
    fontSize: 11,
    fontWeight: '800',
    textTransform: 'uppercase',
    letterSpacing: 0.7,
    marginBottom: 6,
  },
  heroStatValue: {
    color: '#FFFFFF',
    fontSize: 28,
    fontWeight: '800',
    marginBottom: 6,
  },
  heroStatMeta: {
    color: 'rgba(255,255,255,0.72)',
    fontSize: 12,
    lineHeight: 18,
  },
  content: {
    paddingHorizontal: 18,
    paddingTop: 16,
    gap: 14,
    paddingBottom: 40,
  },
  mobileDashboardIntro: {
    gap: 10,
    marginTop: -4,
    marginBottom: 4,
  },
  mobileSectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
  },
  mobileSectionTitle: {
    fontSize: 18,
    fontWeight: '800',
    flex: 1,
  },
  mobileSectionAction: {
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 999,
  },
  mobileSectionActionText: {
    fontSize: 12,
    fontWeight: '800',
  },
  mobileSearchCard: {
    borderWidth: 1,
    borderRadius: 18,
    paddingHorizontal: 14,
    paddingVertical: 12,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  mobileSearchText: {
    flex: 1,
    fontSize: 14,
  },
  mobileSearchAction: {
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 999,
  },
  mobileSearchActionText: {
    fontSize: 11,
    fontWeight: '800',
  },
  mobileTabRail: {
    gap: 10,
    paddingRight: 8,
  },
  mobileTabChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    borderWidth: 1,
    borderRadius: 18,
    paddingHorizontal: 12,
    paddingVertical: 10,
  },
  mobileTabIconWrap: {
    width: 32,
    height: 32,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  mobileTabText: {
    fontSize: 13,
    fontWeight: '800',
  },
  mobileMetricGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 9,
  },
  mobileMetricCard: {
    flexGrow: 1,
    flexBasis: 140,
    borderRadius: 18,
    borderWidth: 1,
    paddingHorizontal: 14,
    paddingVertical: 13,
    gap: 4,
  },
  mobileMetricCardAccentGreen: {
    borderBottomWidth: 3,
    borderBottomColor: '#34D399',
  },
  mobileMetricCardAccentBlue: {
    borderBottomWidth: 3,
    borderBottomColor: '#60A5FA',
  },
  mobileMetricCardAccentAmber: {
    borderBottomWidth: 3,
    borderBottomColor: '#FBBF24',
  },
  mobileMetricCardAccentViolet: {
    borderBottomWidth: 3,
    borderBottomColor: '#C084FC',
  },
  mobileMetricLabel: {
    fontSize: 11,
    fontWeight: '800',
    textTransform: 'uppercase',
    letterSpacing: 0.7,
    marginBottom: 5,
  },
  mobileMetricValue: {
    fontSize: 22,
    fontWeight: '800',
  },
  mobileQuickActionsCard: {
    borderWidth: 1,
    borderRadius: 20,
    overflow: 'hidden',
    shadowColor: '#0F172A',
    shadowOffset: { width: 0, height: 10 },
    shadowOpacity: 0.04,
    shadowRadius: 18,
    elevation: 2,
  },
  mobileQuickActionsTitle: {
    fontSize: 18,
    fontWeight: '800',
    paddingHorizontal: 16,
    paddingTop: 16,
    paddingBottom: 12,
  },
  mobileQuickActionsHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
    paddingRight: 14,
  },
  mobileQuickActionsMoreBtn: {
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: 999,
  },
  mobileQuickActionsMoreBtnText: {
    fontSize: 12,
    fontWeight: '800',
  },
  mobileQuickActionRow: {
    flexDirection: 'row',
    borderTopWidth: 1,
  },
  mobileQuickActionItem: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingHorizontal: 14,
    paddingVertical: 16,
  },
  mobileQuickActionIcon: {
    width: 36,
    height: 36,
    borderRadius: 18,
    alignItems: 'center',
    justifyContent: 'center',
  },
  mobileQuickActionText: {
    fontSize: 14,
    fontWeight: '700',
    flex: 1,
  },
  mobileQuickActionsHint: {
    fontSize: 12,
    lineHeight: 18,
    paddingHorizontal: 16,
    paddingTop: 10,
    paddingBottom: 14,
  },
  mobileBankHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
    marginBottom: 12,
  },
  mobileBankTitle: {
    fontSize: 18,
    fontWeight: '800',
    flex: 1,
  },
  mobileBankAddBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 12,
    paddingVertical: 9,
    borderRadius: 12,
  },
  mobileBankAddBtnText: {
    color: '#FFFFFF',
    fontSize: 12,
    fontWeight: '800',
  },
  mobileBankSearchWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    borderWidth: 1,
    borderRadius: 16,
    paddingHorizontal: 14,
    paddingVertical: 11,
    marginBottom: 10,
  },
  mobileBankSearchInput: {
    flex: 1,
    fontSize: 14,
    lineHeight: 20,
    paddingVertical: 0,
    ...(Platform.OS === 'web' ? { outlineWidth: 0 } : null),
  },
  mobileFilterRail: {
    gap: 10,
    paddingRight: 8,
    marginBottom: 10,
  },
  mobileFilterChip: {
    borderWidth: 1,
    borderRadius: 14,
    paddingHorizontal: 12,
    paddingVertical: 9,
  },
  mobileFilterChipText: {
    fontSize: 12,
    fontWeight: '700',
  },
  mobileBankStatsCard: {
    borderWidth: 1,
    borderRadius: 18,
    paddingHorizontal: 16,
    paddingVertical: 14,
    marginBottom: 12,
  },
  mobileBankStatsLabel: {
    fontSize: 11,
    fontWeight: '800',
    textTransform: 'uppercase',
    letterSpacing: 0.7,
    marginBottom: 4,
  },
  mobileBankStatsValue: {
    fontSize: 24,
    fontWeight: '800',
    marginBottom: 4,
  },
  mobileBankStatsText: {
    fontSize: 12,
    lineHeight: 18,
  },
  mobileQuestionCard: {
    borderWidth: 1,
    borderRadius: 20,
    padding: 14,
    marginBottom: 12,
  },
  mobileQuestionCardTop: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
    marginBottom: 10,
  },
  mobileQuestionMeta: {
    fontSize: 12,
    fontWeight: '700',
    textTransform: 'capitalize',
    flex: 1,
  },
  mobileQuestionBadge: {
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 999,
  },
  mobileQuestionBadgeEasy: {
    backgroundColor: '#DCFCE7',
  },
  mobileQuestionBadgeMedium: {
    backgroundColor: '#FEF3C7',
  },
  mobileQuestionBadgeHard: {
    backgroundColor: '#FEE2E2',
  },
  mobileQuestionBadgeText: {
    fontSize: 11,
    fontWeight: '800',
    textTransform: 'capitalize',
    color: '#0F172A',
  },
  mobileQuestionText: {
    fontSize: 18,
    lineHeight: 25,
    fontWeight: '700',
    marginBottom: 12,
  },
  mobileQuestionFooter: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
  },
  mobileQuestionSubMeta: {
    fontSize: 12,
    fontWeight: '700',
  },
  mobileQuestionActions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  mobileQuestionActionBtn: {
    width: 34,
    height: 34,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  mobileOverviewStatsRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 10,
  },
  mobileOverviewStatCard: {
    flexGrow: 1,
    flexBasis: 130,
    borderWidth: 1,
    borderRadius: 18,
    padding: 14,
    gap: 6,
  },
  mobileOverviewStatValue: {
    fontSize: 22,
    fontWeight: '800',
  },
  mobileOverviewMiniValue: {
    fontSize: 13,
    lineHeight: 18,
    fontWeight: '800',
  },
  mobileOverviewStatLabel: {
    fontSize: 11,
    fontWeight: '800',
    textTransform: 'uppercase',
    letterSpacing: 0.7,
  },
  mobileActivityCard: {
    borderWidth: 1,
    borderRadius: 18,
    padding: 14,
    marginTop: 10,
  },
  mobileActivityTitle: {
    fontSize: 14,
    fontWeight: '800',
    marginBottom: 4,
  },
  mobileActivityMeta: {
    fontSize: 12,
    lineHeight: 18,
  },
  mobileFeedbackCard: {
    borderWidth: 1,
    borderRadius: 18,
    padding: 14,
    marginTop: 10,
  },
  mobileFeedbackMeta: {
    fontSize: 12,
    lineHeight: 18,
    marginBottom: 6,
  },
  mobileFeedbackText: {
    fontSize: 14,
    lineHeight: 21,
    fontWeight: '600',
  },
  contentWide: {
    width: '100%',
    maxWidth: 1480,
    alignSelf: 'center',
    paddingHorizontal: 24,
    paddingTop: 4,
    paddingBottom: 40,
  },
  desktopContent: {
    paddingTop: 20,
  },
  adminWorkspace: {
    gap: 18,
  },
  adminWorkspaceWide: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 22,
  },
  adminNavCard: {
    borderWidth: 1,
    borderRadius: 24,
    padding: 14,
    gap: 10,
  },
  adminNavCardCompact: {
    width: '100%',
  },
  adminNavCardWide: {
    width: 300,
    alignSelf: 'stretch',
  },
  adminNavCardDesktop: {
    padding: 16,
    overflow: 'hidden',
    alignSelf: 'flex-start',
  },
  adminNavCardDesktopSticky: {
    position: 'sticky',
    top: 18,
  },
  navHeroCard: {
    borderRadius: 22,
    padding: 16,
    gap: 12,
    marginBottom: 8,
  },
  navHeroBrand: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  navHeroLogo: {
    width: 42,
    height: 42,
    borderRadius: 14,
  },
  navHeroTextWrap: {
    flex: 1,
  },
  navHeroLabel: {
    color: '#BFDBFE',
    fontSize: 11,
    fontWeight: '800',
    textTransform: 'uppercase',
    letterSpacing: 0.8,
    marginBottom: 2,
  },
  navHeroTitle: {
    color: '#FFFFFF',
    fontSize: 18,
    fontWeight: '800',
  },
  navHeroText: {
    color: 'rgba(255,255,255,0.76)',
    fontSize: 12,
    lineHeight: 18,
  },
  navHeroButton: {
    alignSelf: 'flex-start',
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderRadius: 14,
    backgroundColor: 'rgba(255,255,255,0.14)',
  },
  navHeroButtonText: {
    color: '#FFFFFF',
    fontSize: 12,
    fontWeight: '800',
  },
  navSectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: 4,
    marginBottom: 2,
  },
  navSectionMeta: {
    fontSize: 12,
    fontWeight: '600',
  },
  navSectionMetaDesktop: {
    color: 'rgba(255,255,255,0.66)',
  },
  adminNavEyebrow: {
    fontSize: 11,
    fontWeight: '800',
    textTransform: 'uppercase',
    letterSpacing: 0.8,
    marginBottom: 2,
  },
  adminNavEyebrowDesktop: {
    color: '#DBEAFE',
  },
  adminNavItem: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 12,
    borderRadius: 18,
    borderWidth: 1,
    padding: 14,
  },
  adminNavItemDesktop: {
    minHeight: 76,
  },
  adminNavIconWrap: {
    width: 38,
    height: 38,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
  },
  adminNavTextWrap: {
    flex: 1,
  },
  adminNavTitle: {
    fontSize: 14,
    fontWeight: '800',
    marginBottom: 3,
  },
  adminNavTitleDesktop: {
    color: '#FFFFFF',
  },
  adminNavTitleDesktopActive: {
    color: '#FFFFFF',
  },
  adminNavText: {
    fontSize: 12,
    lineHeight: 18,
  },
  adminNavTextDesktop: {
    fontSize: 12,
    lineHeight: 18,
    color: 'rgba(255,255,255,0.72)',
  },
  mobileSidebarOverlay: {
    ...StyleSheet.absoluteFillObject,
    flexDirection: 'row',
    zIndex: 30,
  },
  mobileSidebarBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(2, 6, 23, 0.48)',
  },
  mobileSidebarPanel: {
    width: 300,
    maxWidth: '86%',
    borderLeftWidth: 1,
    padding: 16,
    gap: 10,
    paddingBottom: 10,
  },
  mobileSidebarScroll: {
    flex: 1,
  },
  mobileSidebarScrollContent: {
    gap: 10,
    paddingBottom: 24,
  },
  mobileSidebarHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 6,
  },
  mobileSidebarClose: {
    width: 34,
    height: 34,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  quickActionSheetOverlay: {
    ...StyleSheet.absoluteFillObject,
    justifyContent: 'flex-end',
    zIndex: 35,
  },
  quickActionSheetBackdrop: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: 'rgba(2, 6, 23, 0.48)',
  },
  quickActionSheetPanel: {
    borderTopLeftRadius: 26,
    borderTopRightRadius: 26,
    borderWidth: 1,
    paddingHorizontal: 16,
    paddingTop: 10,
    paddingBottom: 24,
    gap: 14,
  },
  quickActionSheetHandle: {
    width: 46,
    height: 5,
    borderRadius: 999,
    backgroundColor: '#CBD5E1',
    alignSelf: 'center',
  },
  quickActionSheetHeader: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    gap: 12,
  },
  quickActionSheetEyebrow: {
    fontSize: 11,
    fontWeight: '800',
    textTransform: 'uppercase',
    letterSpacing: 0.7,
    marginBottom: 4,
  },
  quickActionSheetTitle: {
    fontSize: 20,
    lineHeight: 26,
    fontWeight: '800',
  },
  quickActionSheetGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 10,
  },
  quickActionSheetItem: {
    width: '48%',
    borderRadius: 18,
    borderWidth: 1,
    padding: 14,
    gap: 10,
  },
  quickActionSheetIcon: {
    width: 38,
    height: 38,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
  },
  quickActionSheetItemTitle: {
    fontSize: 14,
    fontWeight: '800',
  },
  quickActionSheetItemText: {
    fontSize: 12,
    lineHeight: 18,
  },
  desktopCommandPanel: {
    alignSelf: 'center',
    width: '100%',
    maxWidth: 760,
    borderRadius: 26,
    borderWidth: 1,
    padding: 18,
    gap: 14,
    marginTop: 68,
    marginBottom: 48,
    shadowColor: '#0F172A',
    shadowOffset: { width: 0, height: 14 },
    shadowOpacity: 0.08,
    shadowRadius: 24,
    elevation: 5,
  },
  desktopCommandSearchBar: {
    borderWidth: 1,
    borderRadius: 18,
    paddingHorizontal: 14,
    paddingVertical: 12,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  desktopCommandSearchInput: {
    flex: 1,
    fontSize: 14,
    lineHeight: 20,
    paddingHorizontal: 0,
    paddingVertical: 0,
    backgroundColor: 'transparent',
    ...(Platform.OS === 'web'
      ? ({ outlineWidth: 0, outlineColor: 'transparent', borderWidth: 0, boxShadow: 'none', appearance: 'none' } as any)
      : null),
  },
  desktopCommandResults: {
    maxHeight: 420,
  },
  desktopCommandResultsContent: {
    gap: 10,
    paddingBottom: 4,
  },
  desktopCommandItem: {
    borderRadius: 18,
    borderWidth: 1,
    padding: 14,
    gap: 8,
  },
  desktopCommandMetaPill: {
    alignSelf: 'flex-start',
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 999,
  },
  desktopCommandMetaText: {
    fontSize: 11,
    fontWeight: '800',
    textTransform: 'uppercase',
    letterSpacing: 0.7,
  },
  desktopCommandItemTitle: {
    fontSize: 16,
    fontWeight: '800',
  },
  desktopCommandItemText: {
    fontSize: 13,
    lineHeight: 20,
  },
  desktopCommandEmpty: {
    borderRadius: 18,
    borderWidth: 1,
    padding: 18,
    gap: 8,
  },
  navFootCard: {
    borderRadius: 20,
    borderWidth: 1,
    padding: 16,
    marginTop: 8,
  },
  navFootLabel: {
    fontSize: 11,
    fontWeight: '800',
    textTransform: 'uppercase',
    letterSpacing: 0.7,
    marginBottom: 4,
  },
  navFootValue: {
    fontSize: 22,
    fontWeight: '800',
    marginBottom: 6,
  },
  navFootText: {
    fontSize: 12,
    lineHeight: 18,
  },
  navFootCardDesktop: {
    borderRadius: 22,
    backgroundColor: 'rgba(255,255,255,0.12)',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.12)',
    padding: 16,
    marginTop: 12,
  },
  navFootLabelDesktop: {
    color: '#BFDBFE',
    fontSize: 11,
    fontWeight: '800',
    textTransform: 'uppercase',
    letterSpacing: 0.7,
    marginBottom: 4,
  },
  navFootValueDesktop: {
    color: '#FFFFFF',
    fontSize: 24,
    fontWeight: '800',
    marginBottom: 6,
  },
  navFootTextDesktop: {
    color: 'rgba(255,255,255,0.76)',
    fontSize: 12,
    lineHeight: 18,
    marginBottom: 12,
  },
  navFootButtonDesktop: {
    backgroundColor: '#4ADE80',
    paddingVertical: 12,
    borderRadius: 999,
    alignItems: 'center',
  },
  navFootButtonTextDesktop: {
    color: '#0F172A',
    fontSize: 13,
    fontWeight: '800',
  },
  adminMainColumn: {
    flex: 1,
    gap: 20,
  },
  adminMainColumnWide: {
    minWidth: 0,
  },
  desktopTopbar: {
    borderWidth: 1,
    borderRadius: 24,
    paddingHorizontal: 22,
    paddingVertical: 16,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 16,
    shadowColor: '#0F172A',
    shadowOffset: { width: 0, height: 10 },
    shadowOpacity: 0.04,
    shadowRadius: 18,
    elevation: 2,
  },
  desktopTopbarLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    minWidth: 260,
  },
  desktopTopbarPill: {
    width: 42,
    height: 42,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
  },
  desktopTopbarEyebrow: {
    fontSize: 11,
    fontWeight: '800',
    textTransform: 'uppercase',
    letterSpacing: 0.8,
    marginBottom: 2,
  },
  desktopTopbarTitle: {
    fontSize: 20,
    fontWeight: '800',
  },
  desktopTopbarRight: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    flex: 1,
    justifyContent: 'flex-end',
  },
  desktopSearchBar: {
    minWidth: 320,
    maxWidth: 420,
    flex: 1,
    borderWidth: 1,
    borderRadius: 18,
    paddingHorizontal: 14,
    paddingVertical: 12,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  desktopSearchPlaceholder: {
    fontSize: 14,
    flex: 1,
  },
  desktopAvatarBadge: {
    width: 44,
    height: 44,
    borderRadius: 22,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  sectionCard: {
    borderRadius: 24,
    borderWidth: 1,
    padding: 20,
    shadowColor: '#0F172A',
    shadowOffset: { width: 0, height: 10 },
    shadowOpacity: 0.03,
    shadowRadius: 18,
    elevation: 2,
  },
  sectionCardDesktop: {
    padding: 24,
    borderRadius: 28,
  },
  sectionCardCompact: {
    padding: 15,
  },
  sectionCardTopRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    gap: 14,
    flexWrap: 'wrap',
  },
  sectionCardTitleWrap: {
    flex: 1,
    minWidth: 220,
  },
  sectionEyebrow: {
    fontSize: 12,
    fontWeight: '800',
    textTransform: 'uppercase',
    letterSpacing: 0.8,
    marginBottom: 6,
  },
  sectionCardTitle: {
    fontSize: 23,
    fontWeight: '800',
    marginBottom: 6,
  },
  sectionCardText: {
    fontSize: 14,
    lineHeight: 21,
  },
  sectionMetaGroup: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 10,
  },
  sectionMetaPill: {
    minWidth: 110,
    borderRadius: 16,
    borderWidth: 1,
    paddingHorizontal: 14,
    paddingVertical: 12,
  },
  sectionMetaLabel: {
    fontSize: 11,
    fontWeight: '800',
    textTransform: 'uppercase',
    letterSpacing: 0.7,
    marginBottom: 4,
  },
  sectionMetaValue: {
    fontSize: 20,
    fontWeight: '800',
  },
  accordionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
  },
  accordionHeaderMain: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    flex: 1,
  },
  accordionHeaderTextWrap: {
    flex: 1,
  },
  accordionSummary: {
    fontSize: 12,
    lineHeight: 18,
    marginTop: 2,
  },
  toggleControlRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    borderWidth: 1,
    borderRadius: 18,
    paddingHorizontal: 14,
    paddingVertical: 12,
    marginTop: 10,
  },
  toggleControlBody: {
    flex: 1,
  },
  toggleControlLabel: {
    fontSize: 14,
    fontWeight: '800',
    marginBottom: 2,
  },
  toggleControlDescription: {
    fontSize: 12,
    lineHeight: 18,
  },
  summaryCard: {
    backgroundColor: '#fff',
    borderRadius: 24,
    padding: 18,
    borderWidth: 1,
    borderColor: 'rgba(15, 23, 42, 0.04)',
    shadowColor: '#0F172A',
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.03,
    shadowRadius: 16,
    elevation: 2,
  },
  summaryCardCompact: {
    padding: 14,
    borderRadius: 20,
  },
  summaryCardDesktop: {
    borderRadius: 30,
    padding: 24,
  },
  commandHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    gap: 12,
    marginBottom: 14,
    flexWrap: 'wrap',
  },
  commandHeaderText: {
    flex: 1,
    minWidth: 220,
  },
  desktopFeatureRow: {
    flexDirection: 'row',
    gap: 16,
    marginBottom: 16,
    alignItems: 'stretch',
  },
  desktopDashboardRow: {
    flexDirection: 'row',
    gap: 18,
    alignItems: 'stretch',
  },
  desktopDashboardPanelWide: {
    flex: 1.2,
    minWidth: 0,
  },
  desktopDashboardPanelNarrow: {
    flex: 0.8,
    minWidth: 0,
  },
  desktopFeatureHero: {
    flex: 1.5,
    borderRadius: 24,
    padding: 22,
  },
  desktopFeatureHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
    marginBottom: 14,
  },
  desktopFeatureBadge: {
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: 999,
    backgroundColor: 'rgba(255,255,255,0.14)',
  },
  desktopFeatureBadgeText: {
    color: '#E0ECFF',
    fontSize: 11,
    fontWeight: '800',
    textTransform: 'uppercase',
    letterSpacing: 0.8,
  },
  desktopFeatureVersion: {
    color: '#FFFFFF',
    fontSize: 24,
    fontWeight: '800',
  },
  desktopFeatureTitle: {
    color: '#FFFFFF',
    fontSize: 28,
    lineHeight: 34,
    fontWeight: '800',
    marginBottom: 10,
    maxWidth: 520,
  },
  desktopFeatureText: {
    color: 'rgba(255,255,255,0.82)',
    fontSize: 14,
    lineHeight: 22,
    marginBottom: 18,
    maxWidth: 620,
  },
  desktopFeatureMetrics: {
    flexDirection: 'row',
    gap: 12,
  },
  desktopFeatureMetric: {
    flex: 1,
    borderRadius: 18,
    padding: 14,
    backgroundColor: 'rgba(255,255,255,0.12)',
  },
  desktopFeatureMetricLabel: {
    color: '#BFDBFE',
    fontSize: 11,
    fontWeight: '800',
    textTransform: 'uppercase',
    letterSpacing: 0.7,
    marginBottom: 6,
  },
  desktopFeatureMetricValue: {
    color: '#FFFFFF',
    fontSize: 24,
    fontWeight: '800',
  },
  desktopSignalCard: {
    flex: 0.95,
    borderWidth: 1,
    borderRadius: 24,
    padding: 20,
    justifyContent: 'space-between',
  },
  desktopSignalEyebrow: {
    fontSize: 11,
    fontWeight: '800',
    textTransform: 'uppercase',
    letterSpacing: 0.8,
    marginBottom: 6,
  },
  desktopSignalTitle: {
    fontSize: 24,
    lineHeight: 30,
    fontWeight: '800',
    marginBottom: 12,
  },
  desktopSignalList: {
    gap: 12,
  },
  desktopSignalItem: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 10,
  },
  desktopSignalDot: {
    width: 10,
    height: 10,
    borderRadius: 999,
    marginTop: 6,
  },
  desktopSignalText: {
    flex: 1,
    fontSize: 13,
    lineHeight: 20,
  },
  commandEyebrow: {
    fontSize: 11,
    fontWeight: '800',
    textTransform: 'uppercase',
    letterSpacing: 0.8,
    marginBottom: 4,
  },
  dashboardGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 12,
    marginBottom: 14,
  },
  dashboardGridCompact: {
    gap: 10,
    marginBottom: 10,
  },
  dashboardCard: {
    flexGrow: 1,
    flexBasis: 180,
    minHeight: 132,
    borderRadius: 20,
    borderWidth: 1,
    padding: 16,
  },
  dashboardCardCompact: {
    flexBasis: 140,
    minHeight: 104,
    borderRadius: 18,
    padding: 14,
  },
  dashboardLabel: {
    fontSize: 11,
    fontWeight: '800',
    textTransform: 'uppercase',
    letterSpacing: 0.7,
    marginBottom: 6,
  },
  dashboardValue: {
    fontSize: 28,
    fontWeight: '800',
    marginBottom: 6,
  },
  dashboardValueCompact: {
    fontSize: 24,
    marginBottom: 4,
  },
  dashboardText: {
    fontSize: 13,
    lineHeight: 20,
  },
  dashboardTextCompact: {
    fontSize: 12,
    lineHeight: 18,
  },
  quickActionRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 12,
  },
  quickActionRowCompact: {
    gap: 10,
  },
  quickActionCard: {
    flexGrow: 1,
    flexBasis: 200,
    borderRadius: 20,
    borderWidth: 1,
    padding: 16,
    minHeight: 126,
  },
  quickActionCardCompact: {
    flexBasis: 150,
    minHeight: 104,
    borderRadius: 18,
    padding: 14,
  },
  quickActionTitle: {
    fontSize: 15,
    fontWeight: '800',
    marginTop: 12,
    marginBottom: 6,
  },
  quickActionText: {
    fontSize: 13,
    lineHeight: 20,
  },
  formCard: {
    backgroundColor: '#fff',
    borderRadius: 24,
    padding: 18,
    borderWidth: 1,
    borderColor: 'rgba(15, 23, 42, 0.04)',
    shadowColor: '#0F172A',
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.03,
    shadowRadius: 16,
    elevation: 2,
  },
  summaryHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 14,
  },
  summaryHeaderCompact: {
    marginBottom: 10,
  },
  formHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    marginBottom: 10,
  },
  sectionTitle: {
    color: '#0F172A',
    fontSize: 18,
    fontWeight: '800',
  },
  syncBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 999,
    backgroundColor: '#EFF6FF',
  },
  syncBtnText: {
    color: '#1D4ED8',
    fontSize: 13,
    fontWeight: '800',
  },
  syncStatus: {
    fontSize: 13,
    fontWeight: '700',
    marginBottom: 12,
  },
  metricRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 12,
  },
  metricRowCompact: {
    gap: 10,
  },
  metricCard: {
    flex: 1,
    minWidth: 160,
    borderRadius: 18,
    backgroundColor: '#F8FAFC',
    padding: 16,
    gap: 6,
  },
  metricCardCompact: {
    minWidth: 130,
    borderRadius: 16,
    padding: 14,
  },
  metricValue: {
    color: '#0F172A',
    fontSize: 24,
    fontWeight: '800',
  },
  metricMiniValue: {
    color: '#0F172A',
    fontSize: 14,
    lineHeight: 20,
    fontWeight: '800',
  },
  metricLabel: {
    color: '#64748B',
    fontSize: 12,
    fontWeight: '700',
    textTransform: 'uppercase',
    letterSpacing: 0.7,
  },
  desktopOverviewHero: {
    borderWidth: 1,
    borderRadius: 22,
    padding: 18,
    flexDirection: 'row',
    gap: 16,
    marginTop: 14,
    marginBottom: 6,
  },
  desktopOverviewHeroMain: {
    flex: 1.15,
  },
  desktopOverviewHeroSide: {
    flex: 0.85,
    gap: 12,
  },
  desktopOverviewEyebrow: {
    fontSize: 11,
    fontWeight: '800',
    textTransform: 'uppercase',
    letterSpacing: 0.72,
    marginBottom: 6,
  },
  desktopOverviewHeroTitle: {
    fontSize: 24,
    lineHeight: 31,
    fontWeight: '800',
    marginBottom: 8,
  },
  desktopOverviewHeroText: {
    fontSize: 13,
    lineHeight: 20,
  },
  desktopMiniMetric: {
    borderWidth: 1,
    borderRadius: 18,
    padding: 14,
    minHeight: 96,
  },
  desktopMiniMetricLabel: {
    fontSize: 11,
    fontWeight: '800',
    textTransform: 'uppercase',
    letterSpacing: 0.72,
    marginBottom: 6,
  },
  desktopMiniMetricValue: {
    fontSize: 24,
    fontWeight: '800',
  },
  desktopMiniMetricInline: {
    fontSize: 13,
    lineHeight: 20,
    fontWeight: '800',
  },
  desktopInsightCard: {
    borderWidth: 1,
    borderRadius: 18,
    padding: 14,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    marginTop: 12,
  },
  desktopInsightAvatar: {
    width: 42,
    height: 42,
    borderRadius: 21,
    backgroundColor: '#2563EB',
    alignItems: 'center',
    justifyContent: 'center',
  },
  desktopInsightAvatarText: {
    color: '#FFFFFF',
    fontSize: 15,
    fontWeight: '800',
  },
  desktopInsightBody: {
    flex: 1,
  },
  desktopInsightTitle: {
    fontSize: 15,
    fontWeight: '800',
    marginBottom: 4,
  },
  desktopInsightMeta: {
    fontSize: 12,
    lineHeight: 18,
  },
  desktopInsightStat: {
    minWidth: 92,
    borderRadius: 16,
    paddingHorizontal: 12,
    paddingVertical: 10,
    alignItems: 'center',
    justifyContent: 'center',
  },
  desktopInsightStatValue: {
    fontSize: 22,
    fontWeight: '800',
  },
  desktopInsightStatLabel: {
    fontSize: 11,
    fontWeight: '700',
    textTransform: 'uppercase',
    letterSpacing: 0.6,
  },
  desktopPublishBoard: {
    flexDirection: 'row',
    gap: 14,
    marginTop: 10,
    marginBottom: 8,
  },
  desktopPublishPrimary: {
    flex: 1.1,
    borderWidth: 1,
    borderRadius: 22,
    padding: 18,
  },
  desktopPublishGrid: {
    flex: 0.9,
    gap: 12,
  },
  desktopInventoryGrid: {
    flexDirection: 'row',
    gap: 14,
    marginTop: 14,
  },
  desktopInventoryFeature: {
    flex: 1.1,
    borderWidth: 1,
    borderRadius: 22,
    padding: 18,
  },
  desktopInventoryStats: {
    flex: 0.9,
    gap: 12,
  },
  desktopFeedbackGrid: {
    flexDirection: 'row',
    gap: 14,
    marginTop: 14,
    marginBottom: 6,
  },
  desktopFeedbackFeature: {
    flex: 1.1,
    borderWidth: 1,
    borderRadius: 22,
    padding: 18,
  },
  desktopFeedbackList: {
    flex: 0.9,
    gap: 12,
  },
  desktopFeedbackItem: {
    borderWidth: 1,
    borderRadius: 18,
    padding: 14,
    minHeight: 92,
    justifyContent: 'center',
  },
  desktopFeedbackText: {
    fontSize: 14,
    lineHeight: 21,
    fontWeight: '700',
    marginTop: 6,
  },
  mobileFeatureCard: {
    borderRadius: 22,
    overflow: 'hidden',
    borderWidth: 1,
    marginBottom: 10,
  },
  mobileFeatureGradient: {
    padding: 16,
  },
  mobileFeatureTop: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 12,
    gap: 10,
  },
  mobileFeatureBadge: {
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 999,
    backgroundColor: 'rgba(255,255,255,0.16)',
  },
  mobileFeatureBadgeText: {
    color: '#E0ECFF',
    fontSize: 11,
    fontWeight: '800',
    textTransform: 'uppercase',
    letterSpacing: 0.7,
  },
  mobileFeatureRelease: {
    color: '#FFFFFF',
    fontSize: 20,
    fontWeight: '800',
  },
  mobileFeatureTitle: {
    color: '#FFFFFF',
    fontSize: 22,
    fontWeight: '800',
    marginBottom: 8,
  },
  mobileFeatureText: {
    color: 'rgba(255,255,255,0.82)',
    fontSize: 13,
    lineHeight: 20,
    marginBottom: 14,
  },
  mobileFeatureMetaRow: {
    flexDirection: 'row',
    gap: 10,
  },
  mobileFeatureMetaCard: {
    flex: 1,
    borderRadius: 16,
    backgroundColor: 'rgba(255,255,255,0.14)',
    padding: 12,
  },
  mobileFeatureMetaLabel: {
    color: '#BFDBFE',
    fontSize: 11,
    fontWeight: '800',
    textTransform: 'uppercase',
    letterSpacing: 0.7,
    marginBottom: 4,
  },
  mobileFeatureMetaValue: {
    color: '#FFFFFF',
    fontSize: 22,
    fontWeight: '800',
  },
  mobileLessonCard: {
    borderRadius: 18,
    borderWidth: 1,
    padding: 14,
    marginTop: 10,
    gap: 12,
  },
  mobileLessonCardTop: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    gap: 10,
  },
  mobileLessonMeta: {
    flex: 1,
    gap: 6,
  },
  mobileLessonBadge: {
    borderRadius: 999,
    paddingHorizontal: 10,
    paddingVertical: 6,
  },
  mobileLessonBadgeFeatured: {
    backgroundColor: '#DCFCE7',
  },
  mobileLessonBadgeNeutral: {
    backgroundColor: '#DBEAFE',
  },
  mobileLessonBadgeText: {
    color: '#0F172A',
    fontSize: 11,
    fontWeight: '800',
    textTransform: 'uppercase',
    letterSpacing: 0.6,
  },
  mobileLessonTitle: {
    fontSize: 15,
    lineHeight: 22,
    fontWeight: '800',
  },
  mobileLessonSummary: {
    fontSize: 13,
    lineHeight: 20,
  },
  mobileLessonFooter: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
  },
  mobileLessonSubMeta: {
    fontSize: 12,
    lineHeight: 18,
    fontWeight: '600',
  },
  mobileFlashcardCard: {
    borderRadius: 18,
    borderWidth: 1,
    padding: 14,
    marginTop: 10,
    gap: 12,
  },
  mobileFlashcardCardTop: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    gap: 10,
  },
  mobileFlashcardMeta: {
    flex: 1,
    gap: 6,
  },
  mobileFlashcardBadge: {
    borderRadius: 999,
    paddingHorizontal: 10,
    paddingVertical: 6,
  },
  mobileFlashcardBadgeEasy: {
    backgroundColor: '#DCFCE7',
  },
  mobileFlashcardBadgeMedium: {
    backgroundColor: '#FEF3C7',
  },
  mobileFlashcardBadgeHard: {
    backgroundColor: '#FEE2E2',
  },
  mobileFlashcardBadgeText: {
    color: '#0F172A',
    fontSize: 11,
    fontWeight: '800',
    textTransform: 'uppercase',
    letterSpacing: 0.6,
  },
  mobileFlashcardPrompt: {
    fontSize: 15,
    lineHeight: 22,
    fontWeight: '800',
  },
  mobileFlashcardAnswer: {
    fontSize: 13,
    lineHeight: 20,
  },
  mobileFlashcardFooter: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
  },
  mobileFlashcardSubMeta: {
    fontSize: 12,
    lineHeight: 18,
    fontWeight: '600',
  },
  mobileManageCard: {
    borderRadius: 20,
    borderWidth: 1,
    padding: 16,
    gap: 14,
  },
  mobileManageCardTop: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 12,
  },
  mobileManageIconWrap: {
    width: 42,
    height: 42,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
  },
  mobileManageTextWrap: {
    flex: 1,
    gap: 4,
  },
  mobileManageEyebrow: {
    fontSize: 11,
    fontWeight: '800',
    textTransform: 'uppercase',
    letterSpacing: 0.7,
  },
  mobileManageTitle: {
    fontSize: 18,
    lineHeight: 24,
    fontWeight: '800',
  },
  mobileManageText: {
    fontSize: 13,
    lineHeight: 20,
  },
  mobileManagePrimaryBtn: {
    borderRadius: 16,
    paddingVertical: 14,
    alignItems: 'center',
  },
  mobileManagePrimaryBtnText: {
    color: '#FFFFFF',
    fontSize: 14,
    fontWeight: '800',
  },
  mobileEditorSection: {
    borderWidth: 1,
    borderRadius: 18,
    padding: 14,
    marginBottom: 14,
  },
  mobileEditorSectionTitle: {
    fontSize: 13,
    fontWeight: '800',
    textTransform: 'uppercase',
    letterSpacing: 0.8,
    marginBottom: 2,
  },
  searchWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    borderWidth: 1,
    borderColor: '#D9E2EC',
    borderRadius: 16,
    paddingHorizontal: 14,
    paddingVertical: 10,
    backgroundColor: '#F8FAFC',
    marginBottom: 6,
  },
  searchInput: {
    flex: 1,
    fontSize: 14,
    lineHeight: 20,
    color: '#0F172A',
    paddingHorizontal: 0,
    paddingVertical: 0,
    backgroundColor: 'transparent',
    ...(Platform.OS === 'web'
      ? ({ outlineWidth: 0, outlineColor: 'transparent', borderWidth: 0, boxShadow: 'none', appearance: 'none' } as any)
      : null),
  },
  questionRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingVertical: 12,
    borderTopWidth: 1,
    borderTopColor: '#EEF2F7',
  },
  questionRowMeta: {
    color: '#64748B',
    fontSize: 11,
    fontWeight: '800',
    textTransform: 'uppercase',
    letterSpacing: 0.7,
    marginBottom: 4,
  },
  questionRowText: {
    color: '#0F172A',
    fontSize: 14,
    lineHeight: 21,
    fontWeight: '600',
  },
  rowActions: {
    flexDirection: 'row',
    gap: 8,
  },
  iconBtn: {
    width: 36,
    height: 36,
    borderRadius: 12,
    backgroundColor: '#F8FAFC',
    alignItems: 'center',
    justifyContent: 'center',
  },
  fieldLabel: {
    color: '#334155',
    fontSize: 13,
    fontWeight: '700',
    marginTop: 12,
    marginBottom: 8,
  },
  helperText: {
    color: '#64748B',
    fontSize: 13,
    lineHeight: 20,
    marginBottom: 8,
  },
  input: {
    borderWidth: 1,
    borderColor: '#D9E2EC',
    borderRadius: 16,
    paddingHorizontal: 14,
    paddingVertical: 12,
    fontSize: 14,
    lineHeight: 20,
    color: '#0F172A',
    backgroundColor: '#F8FAFC',
    ...(Platform.OS === 'web'
      ? ({ outlineWidth: 0, outlineColor: 'transparent', boxShadow: 'none', appearance: 'none' } as any)
      : null),
  },
  multiline: {
    minHeight: 108,
    textAlignVertical: 'top',
  },
  lessonJsonInput: {
    minHeight: 240,
  },
  blockStudioCard: {
    borderWidth: 1,
    borderRadius: 18,
    padding: 14,
    marginTop: 14,
    gap: 12,
  },
  blockStudioList: {
    gap: 10,
  },
  blockStudioItem: {
    borderWidth: 1,
    borderRadius: 16,
    padding: 12,
    gap: 10,
  },
  blockStudioItemMain: {
    gap: 4,
  },
  blockStudioItemMeta: {
    fontSize: 11,
    fontWeight: '800',
    textTransform: 'uppercase',
    letterSpacing: 0.6,
  },
  blockStudioItemTitle: {
    fontSize: 14,
    fontWeight: '800',
  },
  blockStudioActions: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  blockStudioActionBtn: {
    borderWidth: 1,
    borderRadius: 12,
    paddingHorizontal: 10,
    paddingVertical: 8,
  },
  blockStudioActionText: {
    fontSize: 12,
    fontWeight: '800',
  },
  blockEditorCard: {
    borderWidth: 1,
    borderRadius: 18,
    padding: 14,
  },
  blockEditorPair: {
    flexDirection: 'row',
    gap: 10,
    marginBottom: 10,
  },
  blockEditorSplit: {
    flex: 1,
  },
  blockEditorStack: {
    gap: 10,
    marginBottom: 10,
  },
  codeInput: {
    fontFamily: 'monospace',
  },
  chipRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  chip: {
    paddingHorizontal: 14,
    paddingVertical: 9,
    borderRadius: 999,
    backgroundColor: '#F1F5F9',
  },
  chipActive: {
    backgroundColor: '#DBEAFE',
  },
  chipText: {
    color: '#475569',
    fontSize: 13,
    fontWeight: '700',
  },
  chipTextActive: {
    color: '#1D4ED8',
  },
  previewCard: {
    marginTop: 16,
    borderRadius: 18,
    backgroundColor: '#F8FAFC',
    padding: 16,
  },
  previewTitle: {
    color: '#0F172A',
    fontSize: 14,
    fontWeight: '800',
    marginBottom: 10,
  },
  previewQuestion: {
    color: '#0F172A',
    fontSize: 15,
    lineHeight: 22,
    fontWeight: '700',
    marginBottom: 10,
  },
  previewOption: {
    color: '#475569',
    fontSize: 14,
    lineHeight: 21,
    marginBottom: 4,
  },
  formActionRow: {
    flexDirection: 'row',
    gap: 10,
    marginTop: 18,
  },
  secondaryBtn: {
    paddingHorizontal: 18,
    paddingVertical: 14,
    borderRadius: 16,
    backgroundColor: '#F1F5F9',
    alignItems: 'center',
    justifyContent: 'center',
  },
  secondaryBtnText: {
    color: '#475569',
    fontSize: 14,
    fontWeight: '800',
  },
  saveBtn: {
    flex: 1,
    backgroundColor: '#1D4ED8',
    borderRadius: 16,
    paddingVertical: 14,
    alignItems: 'center',
  },
  saveBtnText: {
    color: '#fff',
    fontSize: 15,
    fontWeight: '800',
  },
  secondaryWideBtn: {
    marginTop: 8,
    marginBottom: 4,
    borderRadius: 16,
    backgroundColor: '#EFF6FF',
    paddingVertical: 14,
    alignItems: 'center',
  },
  secondaryWideBtnText: {
    color: '#1D4ED8',
    fontSize: 14,
    fontWeight: '800',
  },
  exportHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginTop: 6,
  },
});
