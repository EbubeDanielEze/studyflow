export type Subject =
  | 'mathematics'
  | 'english'
  | 'igbo'
  | 'computer_science'
  | 'physics'
  | 'chemistry'
  | 'biology'
  | 'agricultural_science'
  | 'economics'
  | 'geography'
  | 'government'
  | 'civic_education'
  | 'literature'
  | 'commerce'
  | 'accounting'
  | 'christian_religious_studies';
export type ExamType = 'WAEC' | 'JAMB' | 'BOTH';
export type Difficulty = 'easy' | 'medium' | 'hard';
export type LessonLevel = 'foundation' | 'exam-focus' | 'advanced';
export type LessonContentMode = 'numerical' | 'science' | 'theory' | 'language';
export type LessonBlockType =
  | 'definition'
  | 'explanation'
  | 'notation'
  | 'diagram'
  | 'graph'
  | 'chart'
  | 'simulation'
  | 'process'
  | 'worked-example'
  | 'case-study'
  | 'try-it-yourself'
  | 'key-points';
export type CmsBlockType = 'heading' | 'paragraph' | 'checklist' | 'callout' | 'cta' | 'banner';
export type CmsBlockTone = 'default' | 'info' | 'success' | 'warning';
export type CustomPagePlacement = 'home' | 'more' | 'hidden';

export interface QuestionOption {
  label: string;
  text: string;
}

export interface Question {
  id: string;
  subject: Subject;
  exam_type: ExamType;
  year: number | null;
  question_text: string;
  options: QuestionOption[];
  correct_answer: string;
  explanation: string;
  difficulty: Difficulty;
  topic: string | null;
  created_at: string;
}

export interface QuestionDraft {
  subject: Subject;
  exam_type: ExamType;
  year: number | null;
  question_text: string;
  options: QuestionOption[];
  correct_answer: string;
  explanation: string;
  difficulty: Difficulty;
  topic: string | null;
}

export interface PracticeSession {
  id: string;
  user_id: string;
  subject: Subject | null;
  exam_type: ExamType | null;
  is_timed_exam: boolean;
  started_at: string;
  completed_at: string | null;
  total_questions: number;
  correct_answers: number;
  score_percentage: number;
}

export interface ActiveExamSession {
  session_id: string;
  subjects: Subject[];
  exam_type: ExamType | 'BOTH';
  exam_mode: 'standard' | 'jamb-structured';
  duration_minutes: number;
  question_ids: string[];
  answers: Record<string, string>;
  current_index: number;
  started_at: string;
}

export interface CustomPracticeSetup {
  subjects: Subject[];
  topics: string[];
  filter: 'ALL' | 'WAEC' | 'JAMB';
  count: number;
  updated_at: string;
}

export interface UserAnswer {
  id: string;
  session_id: string;
  question_id: string;
  selected_answer: string | null;
  is_correct: boolean;
  time_taken: number;
  answered_at: string;
}

export interface SubjectConfig {
  key: Subject;
  label: string;
  icon: string;
  color: string;
  gradientColors: [string, string];
  description: string;
}

export interface SyncOverview {
  totalQuestions: number;
  totalSessions: number;
  completedSessions: number;
  pendingQuestionSync: number;
  pendingConfigSync: number;
  pendingSessionSync: number;
  pendingAnswerSync: number;
  lastCompletedAt: string | null;
}

export interface UserPresenceRecord {
  user_id: string;
  email: string | null;
  display_name: string | null;
  last_seen_at: string;
  last_sync_at: string;
  total_completed_sessions: number;
  created_at: string;
}

export interface AdminUsageOverview {
  totalUsers: number;
  activeToday: number;
  totalCompletedSessions: number;
  recentUsers: UserPresenceRecord[];
}

export interface AdminOverview {
  sync: SyncOverview;
  questionsBySubject: Record<Subject, number>;
  sessionsBySubject: Record<Subject, number>;
  latestQuestions: Question[];
  usage?: AdminUsageOverview;
  totalLessons?: number;
  totalFlashcards?: number;
  totalCmsPages?: number;
  publishedCmsPages?: number;
  lastContentUpdateAt?: string | null;
}

export interface ReviewOverview {
  bookmarkedQuestions: Question[];
  bookmarkedLessons: Lesson[];
  bookmarkedFlashcards: Flashcard[];
  missedQuestions: Question[];
  totalBookmarks: number;
  totalLessonBookmarks: number;
  totalFlashcardBookmarks: number;
  totalMissed: number;
}

export interface MistakeBankItem {
  question: Question;
  missedCount: number;
  topic: string | null;
  subject: Subject;
  mastered: boolean;
}

export interface MistakeBankOverview {
  activeMistakes: MistakeBankItem[];
  masteredCount: number;
  weakTopics: TopicInsight[];
  focusMessage: string;
}

export interface TopicInsight {
  topic: string;
  subject: Subject;
  attempts: number;
  accuracy: number;
  missedCount: number;
  recommendedDifficulty: Difficulty;
}

export interface AchievementBadge {
  id: string;
  title: string;
  description: string;
  progress: number;
  target: number;
  earned: boolean;
}

export interface AdaptiveOverview {
  weakTopics: TopicInsight[];
  strongestTopics: TopicInsight[];
  achievements: AchievementBadge[];
  improvementPercentage: number;
  focusMessage: string;
}

export type ChallengeCadence = 'daily' | 'weekly';
export type ChallengeAccent = 'blue' | 'green' | 'amber' | 'violet';

export interface StudyChallenge {
  id: string;
  title: string;
  description: string;
  cadence: ChallengeCadence;
  progress: number;
  target: number;
  unit: string;
  earned: boolean;
  accent: ChallengeAccent;
  route?: string | null;
}

export interface ChallengeOverview {
  active: StudyChallenge[];
  completedCount: number;
  focusMessage: string;
}

export type LearningMapStageStatus = 'completed' | 'current' | 'next' | 'locked';

export interface LearningMapStage {
  id: string;
  title: string;
  description: string;
  progress: number;
  target: number;
  unit: string;
  status: LearningMapStageStatus;
  route?: string | null;
}

export interface LearningMapOverview {
  headline: string;
  completionPercentage: number;
  stages: LearningMapStage[];
}

export type StudyPracticeMode = 'new' | 'balanced' | 'study' | 'practice';

export interface StudyPracticeOverview {
  headline: string;
  message: string;
  mode: StudyPracticeMode;
  practiceSessions: number;
  mockExamSessions: number;
  questionsAnswered: number;
  studyActions: number;
  lessonBookmarks: number;
  flashcardBookmarks: number;
  weakTopicNotes: number;
  focusTopics: number;
  practiceShare: number;
  studyShare: number;
}

export interface WeakTopicNote {
  id: string;
  subject: Subject;
  topic: string;
  title: string;
  body: string;
  created_at: string;
  updated_at: string;
}

export interface FeedbackEntry {
  id: string;
  message: string;
  category: 'bug' | 'idea' | 'content' | 'experience';
  rating: number;
  created_at: string;
}

export interface CmsBlock {
  id: string;
  type: CmsBlockType;
  title: string;
  body: string;
  items?: string[];
  action_label?: string | null;
  action_route?: string | null;
  tone?: CmsBlockTone;
}

export interface CustomPage {
  id: string;
  title: string;
  slug: string;
  summary: string;
  icon: string;
  placement: CustomPagePlacement;
  published: boolean;
  show_in_navigation: boolean;
  blocks: CmsBlock[];
  created_at: string;
}

export interface CustomPageDraft {
  title: string;
  slug: string;
  summary: string;
  icon: string;
  placement: CustomPagePlacement;
  published: boolean;
  show_in_navigation: boolean;
  blocks: CmsBlock[];
}

export type EducationLessonType =
  | 'concept'
  | 'worked-example'
  | 'visual'
  | 'graph'
  | 'timeline'
  | 'coding';

export interface EducationLessonConfig {
  title: string;
  lesson_type: EducationLessonType;
  mode: LessonContentMode;
  supported_interactions: string[];
  supported_assessments: string[];
}

export interface EducationTopicConfig {
  title: string;
  lessons: EducationLessonConfig[];
}

export interface EducationSubjectConfig {
  subject: Subject;
  label: string;
  mode: LessonContentMode;
  topics: EducationTopicConfig[];
}

export interface EducationConfig {
  version: 1;
  subjects: EducationSubjectConfig[];
}

export interface AppPreferences {
  onboarding_completed: boolean;
  weekly_goal_sessions: number;
  display_name: string;
  profile_image_uri: string | null;
  app_name: string;
  app_title: string;
  app_slug: string;
  theme_preference: 'system' | 'light' | 'dark';
  haptics_enabled: boolean;
  auto_sync_enabled: boolean;
  show_study_tips: boolean;
  adaptive_focus_enabled: boolean;
  enabled_subjects: Subject[];
  exam_duration_minutes: number;
  exam_question_count: number;
  home_show_continue_learning: boolean;
  home_show_weekly_focus: boolean;
  home_show_study_planner: boolean;
  home_show_learning_hub: boolean;
  home_show_mock_exam_banner: boolean;
  home_show_recent_activity: boolean;
  feature_show_progress: boolean;
  feature_show_planner: boolean;
  feature_show_calculator: boolean;
  feature_show_flashcards: boolean;
  feature_show_about: boolean;
  feature_show_review: boolean;
  feature_show_feedback: boolean;
  content_release_version: string;
  content_release_notes: string;
  content_release_published_at: string | null;
  exam_target_date: string | null;
  study_session_minutes: number;
  short_break_minutes: number;
  reminder_enabled: boolean;
  reminder_time: string;
  study_days: string[];
  focus_topics: string;
  admin_default_tab: 'overview' | 'questions' | 'editor' | 'lessons' | 'flashcards' | 'manage';
  local_user_id?: string;
  cloud_user_id?: string | null;
  cloud_user_email?: string | null;
  cloud_access_token?: string | null;
  cloud_refresh_token?: string | null;
  cloud_auth_prompt_last_shown_at?: string | null;
  cloud_auth_prompt_dismissed_at?: string | null;
  feedback_prompt_last_shown_at?: string | null;
  feedback_prompt_dismissed_at?: string | null;
  feedback_prompt_completed_at?: string | null;
  bookmarked_lesson_ids?: string[];
  bookmarked_flashcard_ids?: string[];
  recovered_question_ids?: string[];
  weak_topic_notes?: WeakTopicNote[];
  cms_pages?: CustomPage[];
  education_config?: EducationConfig | null;
  active_exam_session?: ActiveExamSession | null;
  last_custom_practice_setup?: CustomPracticeSetup | null;
}

export interface StudyInsights {
  streakDays: number;
  sessionsThisWeek: number;
  weeklyGoal: number;
  weeklyGoalProgress: number;
  lastStudyDate: string | null;
}

export interface WeeklyReportOverview {
  headline: string;
  summary: string;
  sessionsThisWeek: number;
  weeklyGoal: number;
  weeklyGoalProgress: number;
  averageScoreThisWeek: number | null;
  averageScoreLastWeek: number | null;
  improvement: number;
  streakDays: number;
  targetRemaining: number;
  studiedToday: boolean;
  penaltyWarning: boolean;
}

export interface Lesson {
  id: string;
  subject: Subject;
  title: string;
  summary: string;
  topic: string;
  content: string;
  content_mode?: LessonContentMode;
  structured_content?: StructuredLessonContent | null;
  estimated_minutes: number;
  level: LessonLevel;
  is_featured: boolean;
  created_at: string;
}

export interface LessonDraft {
  subject: Subject;
  title: string;
  summary: string;
  topic: string;
  content: string;
  content_mode?: LessonContentMode;
  structured_content?: StructuredLessonContent | null;
  estimated_minutes: number;
  level: LessonLevel;
  is_featured: boolean;
}

export interface StructuredLessonMeta {
  chapter_title?: string;
  chapter_subtitle?: string;
  lesson_label?: string;
  lesson_type?: string;
  curriculum_path?: string[];
  supported_interactions?: string[];
  supported_assessments?: string[];
  lesson_index?: number;
  lesson_count?: number;
  progress_percent?: number;
}

export interface StructuredLessonBlockBase {
  id: string;
  type: LessonBlockType;
  title: string;
  accent?: string | null;
}

export interface DefinitionLessonBlock extends StructuredLessonBlockBase {
  type: 'definition' | 'explanation';
  body: string;
  callout?: string | null;
}

export interface NotationLessonBlock extends StructuredLessonBlockBase {
  type: 'notation';
  entries: Array<{
    symbol: string;
    meaning: string;
  }>;
}

export interface DiagramLessonBlock extends StructuredLessonBlockBase {
  type: 'diagram';
  body?: string | null;
  diagram_key?: string | null;
  labels?: string[] | null;
}

export type VisualLessonKind =
  | 'cartesian'
  | 'wave'
  | 'motion'
  | 'scatter'
  | 'histogram'
  | 'pie'
  | 'coordinate'
  | 'projectile'
  | 'growth'
  | 'algorithm'
  | 'flowchart'
  | 'vector'
  | 'matrix';

export interface VisualLessonBlock extends StructuredLessonBlockBase {
  type: 'graph' | 'chart' | 'simulation';
  body?: string | null;
  visual_kind: VisualLessonKind;
  equation?: string | null;
  axes?: {
    x: string;
    y: string;
  } | null;
  interactions?: string[] | null;
  highlights?: string[] | null;
}

export interface ProcessLessonBlock extends StructuredLessonBlockBase {
  type: 'process';
  steps: Array<{
    title?: string | null;
    body: string;
  }>;
}

export interface WorkedExampleLessonBlock extends StructuredLessonBlockBase {
  type: 'worked-example' | 'case-study';
  prompt: string;
  steps: Array<{
    title?: string | null;
    body: string;
  }>;
  result?: string | null;
}

export interface TryItYourselfLessonBlock extends StructuredLessonBlockBase {
  type: 'try-it-yourself';
  prompt: string;
  follow_up?: string | null;
  answer_lines?: string[] | null;
}

export interface KeyPointsLessonBlock extends StructuredLessonBlockBase {
  type: 'key-points';
  points: string[];
}

export type StructuredLessonBlock =
  | DefinitionLessonBlock
  | NotationLessonBlock
  | DiagramLessonBlock
  | VisualLessonBlock
  | ProcessLessonBlock
  | WorkedExampleLessonBlock
  | TryItYourselfLessonBlock
  | KeyPointsLessonBlock;

export interface StructuredLessonContent {
  version: 1;
  mode: LessonContentMode;
  meta?: StructuredLessonMeta | null;
  blocks: StructuredLessonBlock[];
}

export interface LearningOverview {
  totalLessons: number;
  featuredLessons: Lesson[];
  lessonsBySubject: Record<Subject, number>;
}

export interface Flashcard {
  id: string;
  subject: Subject;
  topic: string;
  prompt: string;
  answer: string;
  hint: string | null;
  difficulty: Difficulty;
  created_at: string;
}

export interface FlashcardDraft {
  subject: Subject;
  topic: string;
  prompt: string;
  answer: string;
  hint: string | null;
  difficulty: Difficulty;
}

export interface FlashcardOverview {
  totalCards: number;
  cardsBySubject: Record<Subject, number>;
  featuredCards: Flashcard[];
}

export const SUBJECT_KEYS: Subject[] = [
  'mathematics',
  'english',
  'igbo',
  'computer_science',
  'physics',
  'chemistry',
  'biology',
  'agricultural_science',
  'economics',
  'geography',
  'government',
  'civic_education',
  'literature',
  'commerce',
  'accounting',
  'christian_religious_studies',
];

export function createSubjectRecord<T>(initializer: T): Record<Subject, T> {
  return SUBJECT_KEYS.reduce((accumulator, subject) => {
    accumulator[subject] = initializer;
    return accumulator;
  }, {} as Record<Subject, T>);
}

export const SUBJECTS: SubjectConfig[] = [
  {
    key: 'mathematics',
    label: 'Mathematics',
    icon: 'calculator',
    color: '#1D4ED8',
    gradientColors: ['#1E3A5F', '#2563EB'],
    description: 'Algebra, geometry, statistics & more',
  },
  {
    key: 'english',
    label: 'English',
    icon: 'book',
    color: '#B45309',
    gradientColors: ['#78350F', '#D97706'],
    description: 'Grammar, vocabulary, comprehension',
  },
  {
    key: 'igbo',
    label: 'Igbo',
    icon: 'book',
    color: '#0F766E',
    gradientColors: ['#134E4A', '#14B8A6'],
    description: 'Asusu, omenala, agumagu & nghota',
  },
  {
    key: 'computer_science',
    label: 'Computer Science',
    icon: 'cpu',
    color: '#7C3AED',
    gradientColors: ['#312E81', '#8B5CF6'],
    description: 'Computing systems, logic, data, programming & digital tools',
  },
  {
    key: 'physics',
    label: 'Physics',
    icon: 'atom',
    color: '#0F766E',
    gradientColors: ['#0C4A6E', '#0EA5E9'],
    description: 'Mechanics, waves, electricity & more',
  },
  {
    key: 'chemistry',
    label: 'Chemistry',
    icon: 'flask',
    color: '#DC2626',
    gradientColors: ['#7F1D1D', '#DC2626'],
    description: 'Atoms, reactions, bonding & more',
  },
  {
    key: 'biology',
    label: 'Biology',
    icon: 'leaf',
    color: '#15803D',
    gradientColors: ['#14532D', '#22C55E'],
    description: 'Cells, ecology, genetics & life systems',
  },
  {
    key: 'agricultural_science',
    label: 'Agric Science',
    icon: 'sprout',
    color: '#65A30D',
    gradientColors: ['#365314', '#84CC16'],
    description: 'Crop science, livestock, soil & farm systems',
  },
  {
    key: 'economics',
    label: 'Economics',
    icon: 'chart',
    color: '#7C3AED',
    gradientColors: ['#4C1D95', '#8B5CF6'],
    description: 'Markets, demand, policy & national income',
  },
  {
    key: 'geography',
    label: 'Geography',
    icon: 'globe',
    color: '#0891B2',
    gradientColors: ['#164E63', '#06B6D4'],
    description: 'Maps, climate, landforms & human geography',
  },
  {
    key: 'government',
    label: 'Government',
    icon: 'shield',
    color: '#2563EB',
    gradientColors: ['#1E3A8A', '#3B82F6'],
    description: 'Constitutions, institutions, democracy & power',
  },
  {
    key: 'civic_education',
    label: 'Civic Education',
    icon: 'shield',
    color: '#0F766E',
    gradientColors: ['#134E4A', '#14B8A6'],
    description: 'Citizenship, rights, duties, values & public life',
  },
  {
    key: 'literature',
    label: 'Literature',
    icon: 'feather',
    color: '#C2410C',
    gradientColors: ['#7C2D12', '#EA580C'],
    description: 'Drama, prose, poetry & literary appreciation',
  },
  {
    key: 'commerce',
    label: 'Commerce',
    icon: 'briefcase',
    color: '#0F766E',
    gradientColors: ['#134E4A', '#14B8A6'],
    description: 'Trade, industry, transport & commercial life',
  },
  {
    key: 'accounting',
    label: 'Accounting',
    icon: 'receipt',
    color: '#1D4ED8',
    gradientColors: ['#172554', '#2563EB'],
    description: 'Ledgers, journals, balance sheets & control',
  },
  {
    key: 'christian_religious_studies',
    label: 'CRS',
    icon: 'book-heart',
    color: '#BE185D',
    gradientColors: ['#831843', '#EC4899'],
    description: 'Biblical themes, teachings, values & doctrine',
  },
];

export const EXAM_DURATION_MINUTES = 40;
export const EXAM_QUESTION_COUNT = 10;

export const SUBJECT_TOPIC_CATALOG: Record<Subject, string[]> = {
  mathematics: [
    'Number and Numeration',
    'Sets',
    'Fractions, Decimals and Percentages',
    'Approximations and Estimation',
    'Indices and Logarithms',
    'Algebra',
    'Linear Equations',
    'Quadratic Equations',
    'Variation',
    'Sequences and Series',
    'Mensuration',
    'Plane Geometry',
    'Coordinate Geometry',
    'Trigonometry',
    'Probability',
    'Statistics',
    'Bearing and Distances',
    'Calculus',
  ],
  english: [
    'Grammar',
    'Lexis and Structure',
    'Concord',
    'Sentence Patterns',
    'Registers',
    'Figures of Speech',
    'Comprehension',
    'Summary',
    'Oral English',
    'Vocabulary Development',
    'Idioms and Expressions',
    'Speech Sounds',
  ],
  igbo: [
    'Asusu Igbo',
    'Nghota',
    'Agumagu',
    'Omenala',
    'Nkaasusu',
    'Ilu',
    'Ndiiche',
    'Akuko Ife',
    'Nsoro Okwu',
    'Okwu Mbu na Okwu Nso',
  ],
  computer_science: [
    'History of Computing',
    'Computer Hardware',
    'Computer Software',
    'Data and Information',
    'Input and Output Devices',
    'Storage Devices',
    'Operating Systems',
    'Word Processing',
    'Spreadsheets',
    'Presentation Packages',
    'Database Concepts',
    'Computer Networks',
    'Internet and Communication',
    'Programming Logic',
    'Algorithms and Flowcharts',
    'BASIC Programming',
    'HTML and Web Basics',
    'Computer Ethics and Security',
  ],
  physics: [
    'Motion',
    'Forces',
    'Work, Energy and Power',
    'Machines',
    'Heat Energy',
    'Waves',
    'Sound',
    'Light',
    'Electricity',
    'Magnetism',
    'Electromagnetic Induction',
    'Atomic and Nuclear Physics',
    'Fields',
  ],
  chemistry: [
    'Particulate Nature of Matter',
    'Atomic Structure',
    'Periodic Table',
    'Chemical Bonding',
    'Stoichiometry',
    'States of Matter',
    'Energy Changes',
    'Rates of Reaction',
    'Chemical Equilibrium',
    'Acids, Bases and Salts',
    'Redox Reactions',
    'Electrolysis',
    'Metals and Their Compounds',
    'Non-metals and Their Compounds',
    'Organic Chemistry',
  ],
  biology: [
    'Cell Biology',
    'Organization of Life',
    'Nutrition',
    'Transport Systems',
    'Respiration',
    'Excretion',
    'Support and Movement',
    'Reproduction',
    'Growth and Development',
    'Genetics',
    'Evolution',
    'Ecology',
    'Conservation',
  ],
  agricultural_science: [
    'Meaning and Scope of Agriculture',
    'Agricultural Ecology',
    'Soil Science',
    'Land Preparation',
    'Crop Production',
    'Crop Improvement',
    'Livestock Management',
    'Animal Health',
    'Agricultural Economics',
    'Farm Tools and Machinery',
    'Forestry',
    'Fisheries',
    'Pests and Diseases',
  ],
  economics: [
    'Meaning and Scope of Economics',
    'Basic Economic Problems',
    'Demand and Supply',
    'Production',
    'Cost and Revenue',
    'Market Structures',
    'Business Organizations',
    'Money and Inflation',
    'Financial Institutions',
    'National Income',
    'Population',
    'Public Finance',
    'Economic Development and Planning',
    'International Trade',
  ],
  geography: [
    'Map Reading',
    'Earth and the Solar System',
    'Rocks and Landforms',
    'Weather and Climate',
    'Vegetation',
    'Soils',
    'Population',
    'Settlement',
    'Transportation',
    'Trade',
    'Industry',
    'Agriculture',
    'Regional Geography of Africa',
  ],
  government: [
    'Constitutional Principles',
    'Organs of Government',
    'Political Ideologies',
    'Democracy',
    'Citizenship',
    'Political Parties',
    'Electoral Process',
    'Public Administration',
    'Local Government',
    'Military Rule',
    'International Relations',
    'ECOWAS, AU and UN',
  ],
  civic_education: [
    'Citizenship',
    'Human Rights',
    'Rule of Law',
    'Democracy',
    'National Values',
    'Public Service',
    'Responsible Parenthood',
    'Traffic Regulations',
    'Consumer Rights',
    'HIV/AIDS and Social Issues',
    'Security Awareness',
  ],
  literature: [
    'Poetry',
    'Drama',
    'Prose',
    'Literary Devices',
    'Themes and Setting',
    'Characterization',
    'Plot and Structure',
    'Tone and Mood',
    'Appreciation and Interpretation',
  ],
  commerce: [
    'Occupation',
    'Trade',
    'Aids to Trade',
    'Banking',
    'Insurance',
    'Transportation',
    'Communication',
    'Warehousing',
    'Advertising',
    'Business Units',
    'Stock Exchange',
    'Consumer Protection',
  ],
  accounting: [
    'Nature and Scope of Accounting',
    'Principles of Double Entry',
    'Source Documents',
    'Books of Original Entry',
    'Ledgers',
    'Cash Book',
    'Bank Reconciliation',
    'Trial Balance',
    'Correction of Errors',
    'Depreciation',
    'Control Accounts',
    'Final Accounts',
    'Manufacturing Accounts',
    'Public Sector Accounting',
  ],
  christian_religious_studies: [
    'Creation',
    'Covenant',
    'Leadership',
    'Faith and Obedience',
    'Prophets',
    'Miracles',
    'Parables',
    'Teachings of Jesus',
    'Early Church',
    'Christian Living',
    'Persecution and Witness',
  ],
};
