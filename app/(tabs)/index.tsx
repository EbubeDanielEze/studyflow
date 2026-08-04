import { useCallback, useEffect, useMemo, useState } from 'react';
import { Image, ScrollView, StyleSheet, Text, TouchableOpacity, View, useColorScheme, useWindowDimensions } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { LinearGradient } from 'expo-linear-gradient';
import { useFocusEffect, useRouter } from 'expo-router';
import Svg, { Circle } from 'react-native-svg';
import {
  ArrowRight,
  Bell,
  ChartColumn,
  Clock3,
  Flame,
  Goal,
  GraduationCap,
  List,
  Medal,
  Settings,
  Target,
  Trophy,
  Zap,
} from 'lucide-react-native';
import {
  getChallengeOverview,
  getAdaptiveOverview,
  getAppPreferences,
  getLearningOverview,
  getRecentCompletedSessions,
  getStudyInsights,
} from '@/lib/repository';
import { createHonestAdaptiveOverview, validateHomePageHonesty } from '@/lib/dataHonesty';
import { useResponsive, BREAKPOINTS } from '@/lib/responsiveDesign';
import OnlinePromptModal from '@/components/OnlinePromptModal';
import type { AdaptiveOverview, AppPreferences, ChallengeOverview, LearningOverview, PracticeSession, StudyInsights, StudyChallenge, TopicInsight } from '@/types/database';

const READINESS_STROKE = 12;
const HERO_RING_DESKTOP = 168;
const HERO_RING_MOBILE = 144;

type FocusTopicCard = {
  topic: string;
  subject?: string | null;
  recommendedDifficulty?: string | null;
  missedCount?: number;
};

function clamp(value: number, min: number, max: number) {
  return Math.max(min, Math.min(max, value));
}

function formatSubject(value?: string | null) {
  if (!value) return 'WAEC';
  return value.charAt(0).toUpperCase() + value.slice(1);
}

function formatDifficulty(value?: string | null) {
  if (!value) return 'Focus';
  return value.charAt(0).toUpperCase() + value.slice(1);
}

function formatDayLabel(value?: string | null) {
  const normalized = value?.trim().slice(0, 3).toLowerCase();
  const match = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'].find((day) => day.toLowerCase() === normalized);
  return match ?? null;
}

function getTimeOfDayGreeting(date = new Date()) {
  const hour = date.getHours();
  if (hour < 12) return 'Good morning';
  if (hour < 17) return 'Good afternoon';
  return 'Good evening';
}

function Ring({
  size,
  value,
  accent,
  label,
  valueColor,
  labelColor,
  trackColor,
  valueStyle,
  labelStyle,
}: {
  size: number;
  value: number;
  accent: string;
  label: string;
  valueColor: string;
  labelColor: string;
  trackColor: string;
  valueStyle?: any;
  labelStyle?: any;
}) {
  const radius = (size - READINESS_STROKE) / 2;
  const circumference = 2 * Math.PI * radius;
  const offset = circumference - (value / 100) * circumference;

  return (
    <View style={styles.ringWrap}>
      <Svg width={size} height={size}>
        <Circle cx={size / 2} cy={size / 2} r={radius} stroke={trackColor} strokeWidth={READINESS_STROKE} fill="none" />
        <Circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          stroke={accent}
          strokeWidth={READINESS_STROKE}
          strokeLinecap="round"
          strokeDasharray={circumference}
          strokeDashoffset={offset}
          fill="none"
          rotation="-90"
          origin={`${size / 2}, ${size / 2}`}
        />
      </Svg>
      <View style={styles.ringCenter}>
        <Text style={[styles.ringValue, valueStyle, { color: valueColor }]}>{value}%</Text>
        <Text style={[styles.ringLabel, labelStyle, { color: labelColor }]}>{label}</Text>
      </View>
    </View>
  );
}

export default function HomeScreen() {
  const router = useRouter();
  const systemScheme = useColorScheme();
  const { width, height } = useWindowDimensions();
  const responsive = useResponsive();
  const [recentSessions, setRecentSessions] = useState<PracticeSession[]>([]);
  const [preferences, setPreferences] = useState<AppPreferences | null>(null);
  const [insights, setInsights] = useState<StudyInsights | null>(null);
  const [adaptive, setAdaptive] = useState<AdaptiveOverview | null>(null);
  const [learningOverview, setLearningOverview] = useState<LearningOverview | null>(null);
  const [challengeOverview, setChallengeOverview] = useState<ChallengeOverview | null>(null);
  const [loadError, setLoadError] = useState<string | null>(null);

  const loadDashboard = useCallback(async () => {
    setLoadError(null);
    try {
      const [sessions, prefs, stats, adaptiveOverview, lessonsOverview, challenges] = await Promise.all([
        getRecentCompletedSessions(14), getAppPreferences(), getStudyInsights(), getAdaptiveOverview(), getLearningOverview(), getChallengeOverview(),
      ]);
    
    // Apply data honesty validation
    const honestAdaptive = createHonestAdaptiveOverview(adaptiveOverview, sessions);
    
    // Optional: Audit home page honesty (can log issues in development)
    const audit = validateHomePageHonesty({
      sessions,
      weakTopics: honestAdaptive.weakTopics,
      strongestTopic: honestAdaptive.strongestTopics?.[0] ?? null,
      achievements: honestAdaptive.achievements,
      studyInsights: stats,
    });
    
    if (!audit.isHonest && __DEV__) {
      console.warn('⚠️ Data honesty issues detected:', audit.issues);
    }
    
    setRecentSessions(sessions);
    setPreferences(prefs);
    setInsights(stats);
    setAdaptive(honestAdaptive);
    setLearningOverview(lessonsOverview);
      setChallengeOverview(challenges);
    } catch {
      setLoadError('Home data could not be loaded. Check your connection and try again.');
    }
  }, []);

  useEffect(() => {
    void loadDashboard();
  }, [loadDashboard]);

  useFocusEffect(
    useCallback(() => {
      void loadDashboard();
    }, [loadDashboard])
  );

  const resolvedTheme =
    preferences?.theme_preference === 'system'
      ? systemScheme === 'dark'
        ? 'dark'
        : 'light'
      : preferences?.theme_preference;
  const isDark = resolvedTheme === 'dark';
  const isLargeDesktop = width >= 1440;
  const isDesktop = width >= 1280 || (width >= 1180 && height >= 720);
  const isCompactDesktop = !isDesktop && width >= 980;
  const isTablet = width >= 760 && width < 980;
  const isMobile = width < 760;
  const isPhone = width < 480;
  const isNarrowPhone = width < 390;
  const isVeryNarrowPhone = width < 360;
  const isShortHeight = height < 820;
  const isVeryShortHeight = height < 700;
  const usesBottomNav = !isDesktop;
  const mobileRingSize = isVeryNarrowPhone ? 98 : isNarrowPhone ? 106 : 112;

  const colors = isDark
    ? {
        screen: '#040B18',
        panel: '#081424',
        card: '#0B162A',
        cardMuted: '#101D33',
        border: 'rgba(113,139,193,0.18)',
        text: '#F4F7FF',
        muted: '#9AA8C1',
        line: 'rgba(113,139,193,0.18)',
        blue: '#2E68FF',
        blueSoft: '#0E2E69',
        green: '#22C55E',
        amber: '#F59E0B',
        violet: '#7C5CFF',
        danger: '#FB7185',
      }
    : {
        screen: '#EEF3FB',
        panel: '#FFFFFF',
        card: '#FFFFFF',
        cardMuted: '#F6F9FF',
        border: 'rgba(46,104,255,0.12)',
        text: '#10203A',
        muted: '#6A7892',
        line: 'rgba(46,104,255,0.10)',
        blue: '#2E68FF',
        blueSoft: '#E8F0FF',
        green: '#16A34A',
        amber: '#EA580C',
        violet: '#6D4DFF',
        danger: '#E85574',
      };

  const displayName = preferences?.display_name?.trim() || 'Scholar';
  const timeGreeting = getTimeOfDayGreeting();
  const initials = displayName
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part.charAt(0).toUpperCase())
    .join('');
  const averageScore = recentSessions.length
    ? Math.round(recentSessions.reduce((sum, session) => sum + session.score_percentage, 0) / recentSessions.length)
    : 0;
  const totalQuestions = recentSessions.reduce((sum, session) => sum + session.total_questions, 0);
  const totalStudyMinutes = recentSessions.reduce((sum, session) => sum + Math.max(6, Math.round(session.total_questions * 1.25)), 0);
  const weakTopics = adaptive?.weakTopics ?? [];
  const strongestTopic = adaptive?.strongestTopics?.[0] ?? null;
  const primaryWeakTopic = weakTopics[0] ?? null;
  const activeExamSession = preferences?.active_exam_session ?? null;
  const spotlight = recentSessions[0] ?? null;
  const hasStudyHistory = recentSessions.length > 0;
  const hasAdaptiveSignals = weakTopics.length > 0 || Boolean(strongestTopic);
  const spotlightScore = spotlight ? Math.round(spotlight.score_percentage) : null;
  const weeklyGoal = insights?.weeklyGoal ?? preferences?.weekly_goal_sessions ?? 5;
  const weeklyProgress = clamp(insights?.weeklyGoalProgress ?? 0, 0, 100);
  const readinessScore = hasStudyHistory
    ? clamp(
        Math.round(
          averageScore * 0.54 +
            weeklyProgress * 0.18 +
            Math.min((insights?.streakDays ?? 0) * 10, 100) * 0.12 +
            (strongestTopic?.accuracy ?? 50) * 0.08 +
            ((adaptive?.improvementPercentage ?? 0) + 50) * 0.08
        ),
        18,
        96
      )
    : null;
  const heroSubject = primaryWeakTopic?.subject || spotlight?.subject ? formatSubject(primaryWeakTopic?.subject || spotlight?.subject) : null;
  const continueTitle = activeExamSession
    ? `${formatSubject(activeExamSession.subjects[0])} ${activeExamSession.exam_mode === 'jamb-structured' || activeExamSession.exam_type === 'JAMB' ? 'Mock Exam' : 'Practice Session'}`
    : spotlight
      ? `${formatSubject(spotlight.subject)} ${spotlight.is_timed_exam ? 'Mock Exam' : 'Practice Session'}`
      : 'Start Learning';
  const continueWeakAreas = weakTopics.length > 0 ? weakTopics.slice(0, 3).map((item) => item.topic).join(', ') : '';
  const plannerMessage = useMemo(() => {
    if (!preferences?.exam_target_date) return 'Set up your study plan';
    const target = new Date(`${preferences.exam_target_date}T00:00:00`);
    if (Number.isNaN(target.getTime())) return 'Set up your study plan';
    const now = new Date();
    const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    const diff = Math.ceil((target.getTime() - today.getTime()) / (1000 * 60 * 60 * 24));
    if (diff < 0) return 'Target date reached';
    return `${diff} day${diff === 1 ? '' : 's'} to go`;
  }, [preferences?.exam_target_date]);
  const dayNames = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
  const now = new Date();
  const todayIndex = (now.getDay() + 6) % 7;
  const todayName = dayNames[todayIndex];
  const weekDates = useMemo(() => {
    const base = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    const monday = new Date(base);
    monday.setDate(base.getDate() - todayIndex);
    return dayNames.map((day, index) => {
      const date = new Date(monday);
      date.setDate(monday.getDate() + index);
      return {
        day,
        dayOfMonth: date.getDate(),
        iso: date.toISOString().slice(0, 10),
      };
    });
  }, [now, todayIndex]);
  const focusTopics: FocusTopicCard[] = weakTopics.slice(0, 3);
  const achievements = adaptive?.achievements?.slice(0, 3) ?? [];
  const activeChallenges = challengeOverview?.active.slice(0, 3) ?? [];
  const heroHeadline = hasStudyHistory && readinessScore !== null && heroSubject
    ? `You're ${readinessScore}% ready for ${heroSubject}`
    : 'Study WAEC and JAMB with a smart daily flow';
  const heroBody = primaryWeakTopic
    ? `You've been struggling with ${primaryWeakTopic.topic}. Let's improve it now!`
    : hasStudyHistory && heroSubject
      ? `Keep your momentum moving in ${heroSubject} with one more focused study session today.`
      : 'Take your first quiz, explore lessons, and let the app build your real readiness, weak-topic guidance, and smart next steps from your activity.';
  const heroCtaLabel = primaryWeakTopic ? 'Continue Weak Topic' : hasStudyHistory ? 'Start Now' : 'Take First Quiz';
  const continueHint = activeExamSession || spotlight ? 'Pick up where you left off' : 'Nothing to continue yet';
  const continueBodyText = activeExamSession
    ? `${Object.keys(activeExamSession.answers ?? {}).length} of ${activeExamSession.question_ids.length} questions answered so far.`
    : spotlight
      ? `You scored ${spotlightScore}% in your last session.`
      : 'Take your first quiz or open lessons to unlock a real continue flow.';
  const lastStudyDateKey = insights?.lastStudyDate ? new Date(insights.lastStudyDate).toISOString().slice(0, 10) : null;
  const todayDateKey = now.toISOString().slice(0, 10);
  const studiedToday = lastStudyDateKey === todayDateKey;
  const hasFocusTopicsSaved = Boolean(preferences?.focus_topics?.trim());
  const hasWeakTopicNotes = (preferences?.weak_topic_notes?.length ?? 0) > 0;
  const savedFocusTopics = (preferences?.focus_topics ?? '')
    .split(',')
    .map((item) => item.trim())
    .filter(Boolean);
  const activeStudyDays = new Set((preferences?.study_days ?? []).map((item) => formatDayLabel(item)).filter(Boolean) as string[]);
  const sessionDaysThisWeek = new Set(
    recentSessions
      .map((session) => session.completed_at)
      .filter(Boolean)
      .map((value) => new Date(value as string))
      .filter((value) => !Number.isNaN(value.getTime()))
      .map((value) => value.toISOString().slice(0, 10))
  );
  const nextStudyDay = weekDates.find((item) => item.iso >= todayDateKey && activeStudyDays.has(item.day)) ?? null;
  const examPlanLabel = preferences?.exam_target_date ? plannerMessage : 'Set your exam date';
  const plannerItems = hasStudyHistory || activeExamSession
    ? [
        {
          key: 'session',
          title: activeExamSession
            ? `Resume your ${formatSubject(activeExamSession.subjects[0])} session`
            : studiedToday
            ? `Completed ${formatSubject(spotlight?.subject)} study today`
            : `Run ${formatSubject(spotlight?.subject)} ${spotlight?.is_timed_exam ? 'mock exam' : 'practice'} today`,
          done: activeExamSession ? false : studiedToday,
        },
        {
          key: 'weak-topic',
          title: primaryWeakTopic
            ? `Review ${primaryWeakTopic.topic} in ${formatSubject(primaryWeakTopic.subject)}`
            : strongestTopic
              ? `Keep ${strongestTopic.topic} strong`
              : 'Review your latest weak area',
          done: hasWeakTopicNotes,
        },
        {
          key: 'focus',
          title: hasFocusTopicsSaved
            ? `Focus saved: ${savedFocusTopics.slice(0, 2).join(', ')}`
            : nextStudyDay
              ? `Next study day: ${nextStudyDay.day}`
              : 'Save your focus topics',
          done: hasFocusTopicsSaved,
        },
        {
          key: 'planner',
          title: preferences?.reminder_enabled ? `Reminder set for ${preferences.reminder_time}` : examPlanLabel,
          done: Boolean(preferences?.reminder_enabled || preferences?.exam_target_date),
        },
      ]
    : [
        {
          key: 'first-quiz',
          title: `Take your first ${formatSubject(preferences?.enabled_subjects?.[0])} quiz`,
          done: hasStudyHistory,
        },
        {
          key: 'focus',
          title: hasFocusTopicsSaved ? `Focus saved: ${savedFocusTopics.slice(0, 2).join(', ')}` : 'Choose focus topics for your plan',
          done: hasFocusTopicsSaved,
        },
        {
          key: 'exam-date',
          title: preferences?.exam_target_date ? examPlanLabel : 'Add your exam date',
          done: Boolean(preferences?.exam_target_date),
        },
        {
          key: 'reminder',
          title: preferences?.reminder_enabled ? `Reminder set for ${preferences.reminder_time}` : 'Enable your daily reminder',
          done: Boolean(preferences?.reminder_enabled),
        },
      ];
  const completedPlannerItems = plannerItems.filter((item) => item.done).length;
  const plannerProgress = plannerItems.length > 0 ? Math.round((completedPlannerItems / plannerItems.length) * 100) : 0;

  const heroGradient: [string, string, string] = isDark
    ? ['#06152C', '#0A2250', '#163EAB']
    : ['#EDF4FF', '#DCE9FF', '#BFD4FF'];
  const heroTitleColor = isDark ? '#FFFFFF' : '#102652';
  const heroBodyColor = isDark ? '#CAD5EA' : '#48627F';
  const heroRingValueColor = isDark ? '#FFFFFF' : '#14366E';
  const heroRingLabelColor = isDark ? '#C8D5EC' : '#4A6485';
  const heroRingTrackColor = isDark ? 'rgba(113,139,193,0.18)' : 'rgba(46,104,255,0.16)';
  const heroCtaBackground = isDark ? 'rgba(255,255,255,0.06)' : 'rgba(255,255,255,0.56)';
  const heroCtaBorder = isDark ? 'rgba(148,163,184,0.18)' : 'rgba(46,104,255,0.16)';
  const heroCtaText = isDark ? '#FFFFFF' : '#17408B';

  const openWeakTopic = (topic?: TopicInsight | FocusTopicCard | null) => {
    if (!topic?.topic) {
      router.push('/practice');
      return;
    }
    const fallbackSubject = topic.subject ?? spotlight?.subject ?? primaryWeakTopic?.subject ?? 'mathematics';
    router.push({
      pathname: '/practice/custom',
      params: {
        subjects: fallbackSubject,
        topics: topic.topic,
        filter: spotlight?.exam_type ?? 'ALL',
        count: 10,
      },
    } as never);
  };

  const stats = [
    {
      key: 'score',
      icon: <Trophy size={18} color={colors.green} strokeWidth={2.2} />,
      value: hasStudyHistory ? `${averageScore}%` : '--',
      label: 'Avg Score',
      meta: adaptive?.improvementPercentage ? `↑ ${Math.abs(adaptive.improvementPercentage)}% this week` : 'Build your score',
      accent: colors.green,
      onPress: () => router.push('/progress'),
    },
    {
      key: 'practiced',
      icon: <ChartColumn size={18} color={colors.violet} strokeWidth={2.2} />,
      value: hasStudyHistory ? `${totalQuestions}` : '--',
      label: 'Practiced',
      meta: `↑ ${Math.max(weakTopics.length, 1)} focus topics`,
      accent: colors.violet,
      onPress: () => router.push('/practice'),
    },
    {
      key: 'streak',
      icon: <Flame size={18} color={colors.amber} strokeWidth={2.2} />,
      value: `${insights?.streakDays ?? 0}`,
      label: 'Day Streak',
      meta: (insights?.streakDays ?? 0) > 0 ? 'Keep it up!' : 'Start today',
      accent: colors.amber,
      onPress: () => router.push('/progress'),
    },
    {
      key: 'time',
      icon: <Clock3 size={18} color={colors.blue} strokeWidth={2.2} />,
      value: hasStudyHistory ? `${Math.floor(totalStudyMinutes / 60)}h ${Math.round(totalStudyMinutes % 60)}m` : '--',
      label: 'Time Studied',
      meta: `↑ ${Math.max(insights?.sessionsThisWeek ?? 0, 1)}h this week`,
      accent: colors.blue,
      onPress: () => router.push('/planner'),
    },
  ];

  const quickActions = [
    {
      key: 'practice',
      title: 'Quick Practice',
      sub: '5-10 quick questions',
      icon: <Zap size={18} color={colors.amber} strokeWidth={2.2} />,
      onPress: () => router.push('/practice'),
    },
    {
      key: 'playlist',
      title: 'Learning Map',
      sub: 'See your path',
      icon: <GraduationCap size={18} color={colors.violet} strokeWidth={2.2} />,
      onPress: () => router.push('/learning-map'),
    },
    {
      key: 'exam',
      title: 'Full Mock Exam',
      sub: 'Simulate real exam',
      icon: <Clock3 size={18} color={colors.blue} strokeWidth={2.2} />,
      onPress: () => router.push('/(tabs)/exam'),
    },
    {
      key: 'results',
      title: 'Past Results',
      sub: 'Review performance',
      icon: <ChartColumn size={18} color={colors.green} strokeWidth={2.2} />,
      onPress: () => router.push('/progress'),
    },
  ];

  const renderStatsCard = (mobile = false) => (
    <View style={[styles.statsCard, mobile && styles.statsCardMobile, { backgroundColor: colors.card, borderColor: colors.border }]}>
      {stats.map((item, index) => (
        <TouchableOpacity key={item.key} style={[styles.statItem, mobile && styles.statItemMobile]} onPress={item.onPress} activeOpacity={0.88}>
          <View style={[styles.statIconShell, mobile && styles.statIconShellMobile, { backgroundColor: `${item.accent}18` }]}>{item.icon}</View>
          <Text numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.78} style={[styles.statValue, mobile && styles.statValueMobile, { color: colors.text }]}>
            {mobile && item.key === 'time' ? item.value.replace(' ', '') : item.value}
          </Text>
          <Text numberOfLines={1} style={[styles.statLabel, mobile && styles.statLabelMobile, { color: colors.muted }]}>
            {mobile && item.key === 'time' ? 'Study Time' : mobile && item.key === 'streak' ? 'Streak' : item.label}
          </Text>
          <Text numberOfLines={mobile ? 2 : 1} style={[styles.statMeta, mobile && styles.statMetaMobile, { color: item.accent }]}>
            {mobile
              ? item.key === 'score'
                ? hasStudyHistory
                  ? `${adaptive?.improvementPercentage && adaptive.improvementPercentage > 0 ? '+' : ''}${adaptive?.improvementPercentage ?? 0}% week`
                  : 'No data yet'
                : item.key === 'practiced'
                  ? hasStudyHistory
                    ? `${weakTopics.length} topics`
                    : 'Start now'
                  : item.key === 'time'
                    ? hasStudyHistory
                      ? `${insights?.sessionsThisWeek ?? 0} sessions`
                      : 'Track time'
                    : (insights?.streakDays ?? 0) > 0
                      ? 'Keep it up'
                      : 'Start today'
              : item.key === 'score'
                ? hasStudyHistory
                  ? adaptive?.improvementPercentage
                    ? `${adaptive.improvementPercentage > 0 ? '+' : ''}${Math.abs(adaptive.improvementPercentage)}% this week`
                    : 'Keep improving'
                  : 'Take a quiz to unlock'
                : item.key === 'practiced'
                  ? hasStudyHistory
                    ? `${weakTopics.length} weak topics tracked`
                    : 'Start with one session'
                  : item.key === 'time'
                    ? hasStudyHistory
                      ? `${insights?.sessionsThisWeek ?? 0} sessions this week`
                      : 'Built from real usage'
                    : item.meta}
          </Text>
          {index < stats.length - 1 ? <View style={[styles.statDivider, mobile && styles.statDividerMobile, { backgroundColor: colors.line }]} /> : null}
        </TouchableOpacity>
      ))}
    </View>
  );

  const renderFocusCard = (mobile = false) => (
    <View style={[styles.focusCard, mobile && styles.focusCardMobile, { backgroundColor: colors.card, borderColor: colors.border }]}>
      <View style={[styles.focusHeader, mobile && styles.focusHeaderMobile]}>
        <View style={[styles.focusBadge, mobile && styles.focusBadgeMobile, { backgroundColor: `${colors.green}22` }]}>
          <Goal size={20} color={colors.green} strokeWidth={2.2} />
        </View>
        <View style={{ flex: 1 }}>
          <Text style={[styles.focusTitle, mobile && styles.focusTitleMobile, { color: colors.text }]}>Today&apos;s Focus</Text>
          <Text style={[styles.focusSub, mobile && styles.focusSubMobile, { color: colors.muted }]}>{hasAdaptiveSignals ? 'Recommended for you' : 'Unlocks after your first quiz'}</Text>
        </View>
        {mobile ? <ArrowRight size={18} color={colors.muted} strokeWidth={2.2} /> : null}
      </View>
      {focusTopics.length > 0 ? (
        <View style={[styles.focusList, mobile && styles.focusListMobile]}>
          {focusTopics.map((topic, index) => {
            const color = index === 0 ? '#F97316' : index === 1 ? '#F59E0B' : '#22C55E';
            const difficulty = index === 0 ? 'Weak' : index === 1 ? 'Medium' : 'Strong';
            const meta = `${difficulty} - ${Math.max(10, (topic.missedCount || 2) * 5)} questions`;
            return (
              <View key={`${topic.topic}-${index}`} style={[styles.focusRow, mobile && styles.focusRowMobile]}>
                <View style={[styles.focusDot, { borderColor: color }]} />
                <View style={{ flex: 1 }}>
                  <Text style={[styles.focusRowTitle, mobile && styles.focusRowTitleMobile, { color: colors.text }]}>{topic.topic}</Text>
                  <Text style={[styles.focusRowMeta, mobile && styles.focusRowMetaMobile, { color: colors.muted }]}>{meta}</Text>
                </View>
                <View style={styles.focusCircle} />
              </View>
            );
          })}
        </View>
      ) : (
        <Text style={[styles.emptyFocusText, { color: colors.muted }]}>
          Finish your first practice session and this area will start recommending weak topics, recovery work, and the next best study move automatically.
        </Text>
      )}
      <TouchableOpacity style={[styles.focusButton, mobile && styles.focusButtonMobile]} onPress={() => openWeakTopic(primaryWeakTopic ?? focusTopics[0])} activeOpacity={0.9}>
        <Zap size={16} color="#D1FAE5" strokeWidth={2.3} />
        <Text style={styles.focusButtonText}>{focusTopics.length > 0 ? 'Start Focus Session' : 'Take First Quiz'}</Text>
      </TouchableOpacity>
    </View>
  );

  const continueRoute = activeExamSession
    ? ({ pathname: '/exam/session', params: { resume: '1', durationMinutes: String(activeExamSession.duration_minutes) } } as const)
    : spotlight
      ? (`/results/${spotlight.id}` as const)
      : ('/learn' as const);

  const renderContinueCard = (mobile = false) => (
    <View style={[styles.continueCard, mobile && styles.continueCardMobile, { backgroundColor: colors.card, borderColor: colors.border }]}>
      <View style={[styles.continueHeader, mobile && styles.continueHeaderMobile]}>
        <View>
          <Text style={[styles.cardTitle, mobile && styles.cardTitleMobile, { color: colors.text }]}>Continue Learning</Text>
          <Text style={[styles.cardHint, mobile && styles.cardHintMobile, { color: colors.muted }]}>{continueHint}</Text>
        </View>
        {!mobile ? (
          <TouchableOpacity onPress={() => router.push('/review')} activeOpacity={0.88}>
            <Text style={styles.panelLink}>View all</Text>
          </TouchableOpacity>
        ) : null}
      </View>
      <View style={[styles.continueInner, mobile && styles.continueInnerMobile, { borderColor: colors.line }]}>
        <View style={[styles.continueIconShell, mobile && styles.continueIconShellMobile, { backgroundColor: `${colors.violet}22` }]}>
          <Target size={24} color={colors.violet} strokeWidth={2.2} />
        </View>
        <View style={[styles.continueContent, mobile && styles.continueContentMobile]}>
          <Text numberOfLines={mobile ? 1 : 2} style={[styles.continueMainTitle, mobile && styles.continueMainTitleMobile, { color: colors.text }]}>{continueTitle}</Text>
          <Text numberOfLines={1} style={[styles.continueSub, mobile && styles.continueSubMobile, { color: colors.muted }]}>
            {activeExamSession
              ? `${activeExamSession.question_ids.length} Questions - In progress`
              : spotlight
                ? `${spotlight.total_questions} Questions - ${spotlight.exam_type || 'Mixed Subjects'}`
                : 'No history yet'}
          </Text>
          <Text numberOfLines={1} style={[styles.continueBody, mobile && styles.continueBodyMobile, { color: colors.muted }]}>
            {continueBodyText}
          </Text>
          {continueWeakAreas ? (
            <Text numberOfLines={1} ellipsizeMode="tail" style={[styles.continueWeakLine, mobile && styles.continueWeakLineMobile, { color: colors.danger }]}>Review weak areas: {continueWeakAreas}</Text>
          ) : null}
        </View>
        <TouchableOpacity style={[styles.continueButton, mobile && styles.continueButtonMobile]} onPress={() => router.push(continueRoute as never)} activeOpacity={0.88}>
          <Text style={styles.continueButtonText}>{activeExamSession || spotlight ? 'Continue' : 'Start'}</Text>
          <ArrowRight size={16} color="#FFFFFF" strokeWidth={2.2} />
        </TouchableOpacity>
      </View>
      {mobile ? (
        <TouchableOpacity onPress={() => router.push('/review')} activeOpacity={0.88} style={styles.mobileViewAll}>
          <Text style={styles.panelLink}>View all</Text>
        </TouchableOpacity>
      ) : null}
    </View>
  );

  const renderCalendarCard = (mobile = false) => (
    <View style={[styles.calendarCard, mobile && styles.mobileCard, { backgroundColor: colors.card, borderColor: colors.border }]}>
      <View style={styles.cardHeader}>
        <Text style={[styles.cardTitle, { color: colors.text }]}>Study Calendar</Text>
        <TouchableOpacity onPress={() => router.push('/planner')} activeOpacity={0.88}>
          <Text style={styles.panelLink}>View all</Text>
        </TouchableOpacity>
      </View>

      <View style={[styles.dayRow, mobile && styles.dayRowMobile]}>
        {weekDates.map((item) => {
          const active = item.day === todayName;
          const scheduled = activeStudyDays.has(item.day);
          const completed = sessionDaysThisWeek.has(item.iso);
          return (
            <View
              key={item.iso}
              style={[
                styles.dayCell,
                mobile && styles.dayCellMobile,
                scheduled && styles.dayCellScheduled,
                active && styles.dayCellActive,
                completed && styles.dayCellCompleted,
              ]}
            >
              <Text style={[styles.dayLabel, { color: active ? '#DBEAFE' : colors.muted }]}>{item.day}</Text>
              <Text style={[styles.dayValue, { color: active ? '#FFFFFF' : colors.text }]}>{item.dayOfMonth}</Text>
            </View>
          );
        })}
      </View>

      <View style={styles.planHeader}>
        <Text style={[styles.planTitle, { color: colors.text }]}>Today&apos;s plan</Text>
        <Text style={[styles.planMeta, { color: colors.muted }]}>{`${completedPlannerItems}/${plannerItems.length} completed`}</Text>
      </View>
      <View style={styles.planList}>
        {plannerItems.map((item) => (
          <View key={item.key} style={styles.planRow}>
            <View style={[styles.planDot, item.done && styles.planDotDone]} />
            <Text style={[styles.planText, { color: item.done ? colors.muted : colors.text }]}>{item.title}</Text>
          </View>
        ))}
      </View>
      <View style={styles.calendarTrack}>
        <View style={[styles.calendarFill, { width: `${plannerProgress}%` }]} />
      </View>
    </View>
  );

  const renderMomentumCard = (mobile = false) => (
    <View style={[styles.momentumCard, mobile && styles.mobileCard, { backgroundColor: colors.cardMuted, borderColor: colors.border }]}>
      <Text style={[styles.cardTitle, { color: colors.text }]}>{hasStudyHistory ? 'Keep the streak alive!' : 'Build your momentum'}</Text>
      <Text style={[styles.momentumText, { color: colors.muted }]}>{hasStudyHistory ? 'Study today and keep your momentum going.' : 'Your streak, readiness, and coaching will start showing up after real study activity.'}</Text>
      <View style={[styles.momentumContent, mobile && styles.momentumContentMobile]}>
        <Text style={[styles.momentumHint, { color: colors.muted }]}>{plannerMessage}</Text>
        <View style={[styles.momentumRing, { borderColor: `${colors.amber}66` }]}>
          <Text style={[styles.momentumRingValue, { color: colors.text }]}>{hasStudyHistory ? (insights?.streakDays ?? 0) : 0}</Text>
          <Text style={[styles.momentumRingLabel, { color: colors.muted }]}>{hasStudyHistory ? 'Day' : 'Start'}</Text>
        </View>
      </View>
    </View>
  );

  const renderAchievementsCard = (mobile = false) => (
    <View style={[styles.achievementsCard, mobile && styles.mobileCard, { backgroundColor: colors.card, borderColor: colors.border }]}>
      <View style={styles.cardHeader}>
        <Text style={[styles.cardTitle, { color: colors.text }]}>Achievements</Text>
        <TouchableOpacity onPress={() => router.push('/progress')} activeOpacity={0.88}>
          <Text style={styles.panelLink}>View all</Text>
        </TouchableOpacity>
      </View>
      {achievements.length > 0 ? (
        <View style={[styles.badgesRow, mobile && styles.badgesRowMobile]}>
          {achievements.map((achievement, index) => {
            const accent = index === 0 ? colors.blue : index === 1 ? colors.violet : '#EAB308';
            return (
              <View key={achievement.id} style={styles.badgeItem}>
                <View style={[styles.badgeShell, { backgroundColor: `${accent}18`, borderColor: `${accent}40` }]}>
                  <Medal size={24} color={accent} strokeWidth={2.2} />
                </View>
                <Text style={[styles.badgeTitle, { color: colors.text }]}>{achievement.title}</Text>
                <Text style={[styles.badgeText, { color: colors.muted }]}>{achievement.description}</Text>
              </View>
            );
          })}
        </View>
      ) : (
        <Text style={[styles.challengeIntro, { color: colors.muted }]}>
          Your real achievements will appear after you complete quizzes, build a streak, and improve over time.
        </Text>
      )}
    </View>
  );

  const renderChallengesCard = (mobile = false) => {
    const challengeItems = activeChallenges.slice(0, mobile ? 2 : 3);
    const accentMap: Record<StudyChallenge['accent'], string> = {
      blue: colors.blue,
      green: colors.green,
      amber: colors.amber,
      violet: colors.violet,
    };

    return (
      <View style={[styles.challengesCard, mobile && styles.mobileCard, { backgroundColor: colors.card, borderColor: colors.border }]}>
        <View style={styles.cardHeader}>
          <Text style={[styles.cardTitle, { color: colors.text }]}>Challenges</Text>
          <TouchableOpacity onPress={() => router.push('/challenges')} activeOpacity={0.88}>
            <Text style={styles.panelLink}>View all</Text>
          </TouchableOpacity>
        </View>
        {challengeItems.length > 0 ? (
          <>
            <Text style={[styles.challengeIntro, { color: colors.muted }]}>
              {challengeOverview?.focusMessage ?? 'Daily and weekly missions keep your study momentum alive.'}
            </Text>
            <View style={styles.challengeStack}>
              {challengeItems.map((challenge) => {
                const accent = accentMap[challenge.accent];
                const progress = challenge.target > 0 ? Math.min(100, Math.round((challenge.progress / challenge.target) * 100)) : 0;
                return (
                  <TouchableOpacity
                    key={challenge.id}
                    style={[styles.challengeItem, { backgroundColor: colors.cardMuted, borderColor: colors.line }]}
                    onPress={() => challenge.route && router.push(challenge.route as any)}
                    activeOpacity={0.88}
                  >
                    <View style={styles.challengeTopRow}>
                      <Text style={[styles.challengeTitle, { color: colors.text }]}>{challenge.title}</Text>
                      <Text style={[styles.challengeMeta, { color: accent }]}>{challenge.progress}/{challenge.target} {challenge.unit}</Text>
                    </View>
                    <Text numberOfLines={1} style={[styles.challengeText, { color: colors.muted }]}>{challenge.description}</Text>
                    <View style={[styles.challengeTrack, { backgroundColor: colors.line }]}>
                      <View style={[styles.challengeFill, { width: `${progress}%`, backgroundColor: accent }]} />
                    </View>
                  </TouchableOpacity>
                );
              })}
            </View>
          </>
        ) : (
          <Text style={[styles.challengeIntro, { color: colors.muted }]}>
            Complete your first session and your real daily and weekly challenges will appear here automatically.
          </Text>
        )}
      </View>
    );
  };

  const renderMobileSectionHeader = (title: string, route?: string) => (
    <View style={[styles.mobileSectionHeader, isNarrowPhone && styles.mobileSectionHeaderNarrow]}>
      <Text style={[styles.mobileSectionTitle, isNarrowPhone && styles.mobileSectionTitleNarrow, { color: colors.text }]}>{title}</Text>
      {route ? (
        <TouchableOpacity onPress={() => router.push(route as never)} activeOpacity={0.88}>
          <Text style={styles.panelLink}>View all</Text>
        </TouchableOpacity>
      ) : <View />}
    </View>
  );

  return (
    <SafeAreaView style={[styles.safe, { backgroundColor: colors.screen }]}>
      <OnlinePromptModal />
      <ScrollView
        style={styles.scroll}
        contentContainerStyle={[
          styles.scrollContent,
          (isDesktop || isCompactDesktop) && styles.scrollContentDesktop,
          isVeryShortHeight && styles.scrollContentShort,
          usesBottomNav && styles.scrollContentWithBottomNav,
          isTablet && styles.scrollContentTabletNav,
        ]}
        showsVerticalScrollIndicator={false}
      >
        {loadError ? <View style={styles.errorBanner}><Text style={styles.errorBannerText}>{loadError}</Text><TouchableOpacity onPress={() => void loadDashboard()}><Text style={styles.errorRetryText}>Retry</Text></TouchableOpacity></View> : null}
        <View
          style={[
            styles.shell,
            (isDesktop || isCompactDesktop) && styles.shellDesktop,
            isCompactDesktop && styles.shellCompactDesktop,
            isTablet && styles.shellTablet,
            isMobile && styles.shellMobile,
          ]}
        >
          <View style={[styles.topBar, isMobile && styles.topBarMobile, isNarrowPhone && styles.topBarMobileNarrow]}>
            <View style={[styles.topBarLeft, isMobile && styles.topBarLeftMobile, isNarrowPhone && styles.topBarLeftMobileNarrow]}>
              {isMobile ? (
                <TouchableOpacity style={[styles.mobileMenuButton, { borderColor: colors.border }]} onPress={() => router.push('/more')} activeOpacity={0.88}>
                  <List size={20} color={colors.text} strokeWidth={2.2} />
                </TouchableOpacity>
              ) : null}
              <View style={[styles.greetingWrap, isNarrowPhone && styles.greetingWrapNarrow]}>
                <Text style={[styles.greeting, isMobile && styles.greetingMobile, { color: colors.text }]}>
                  {isMobile ? `${timeGreeting}, ${displayName}` : `${timeGreeting}, ${displayName} 👋`}
                </Text>
                {!isMobile ? <Text style={[styles.greetingSub, { color: colors.muted }]}>Keep going! Consistency today, success tomorrow.</Text> : null}
              </View>
            </View>
            <View style={[styles.topBarRight, isMobile && styles.topBarRightMobile, isNarrowPhone && styles.topBarRightMobileNarrow]}>
              {!isMobile ? (
                <View style={[styles.streakPill, { borderColor: isDark ? 'rgba(245,158,11,0.28)' : 'rgba(234,88,12,0.18)' }]}>
                  <Flame size={14} color="#FB923C" strokeWidth={2.2} />
                  <Text style={styles.streakPillText}>{insights?.streakDays ?? 0} day streak</Text>
                </View>
              ) : null}
              <TouchableOpacity
                style={[styles.circleButton, isMobile && styles.circleButtonMobile, { backgroundColor: colors.cardMuted, borderColor: colors.border }]}
                onPress={() => router.push('/inbox' as never)}
                activeOpacity={0.88}
              >
                <Bell size={18} color={colors.text} strokeWidth={2.2} />
              </TouchableOpacity>
              {!isMobile && !isVeryShortHeight ? (
                <TouchableOpacity style={[styles.circleButton, { backgroundColor: colors.cardMuted, borderColor: colors.border }]} onPress={() => router.push('/settings')} activeOpacity={0.88}>
                  <Settings size={18} color={colors.text} strokeWidth={2.2} />
                </TouchableOpacity>
              ) : null}
              <View style={[styles.avatarWrap, isMobile && styles.avatarWrapMobile, isNarrowPhone && styles.avatarWrapMobileNarrow]}>
                {preferences?.profile_image_uri ? <Image source={{ uri: preferences.profile_image_uri }} style={styles.avatarImage} /> : <Text style={styles.avatarText}>{initials || 'S'}</Text>}
              </View>
            </View>
          </View>

          {isDesktop ? (
            <View style={[styles.desktopGrid, isShortHeight && styles.desktopGridShort, isLargeDesktop && styles.desktopGridLarge]}>
              <View style={styles.mainColumn}>
                <View style={[styles.recommendationCard, isShortHeight && styles.recommendationCardShort, { backgroundColor: colors.card, borderColor: colors.border }]}>
                  <LinearGradient colors={heroGradient} style={styles.recommendationGradient}>
                    <View style={[styles.recommendationInner, isShortHeight && styles.recommendationInnerShort]}>
                      <View style={[styles.recommendationCopy, isLargeDesktop && styles.recommendationCopyLarge]}>
                        <Text style={[styles.recommendationEyebrow, { color: isDark ? '#BFDBFE' : '#2E68FF' }]}>Next smart step for you</Text>
                        <Text style={[styles.recommendationTitle, isShortHeight && styles.recommendationTitleShort, { color: heroTitleColor }]}>{hasStudyHistory ? (primaryWeakTopic ? 'Continue weak topics' : 'Keep the momentum going') : 'Start your first smart session'}</Text>
                        <Text style={[styles.recommendationText, { color: heroBodyColor }]}>{heroBody}</Text>
                        <TouchableOpacity
                          style={[styles.heroCta, { backgroundColor: heroCtaBackground, borderColor: heroCtaBorder }]}
                          onPress={() => openWeakTopic(primaryWeakTopic ?? focusTopics[0])}
                          activeOpacity={0.9}
                        >
                          <Text style={[styles.heroCtaText, { color: heroCtaText }]}>{heroCtaLabel}</Text>
                          <ArrowRight size={16} color={heroCtaText} strokeWidth={2.2} />
                        </TouchableOpacity>
                      </View>

                      <View style={[styles.recommendationArt, isShortHeight && styles.recommendationArtShort]}>
                        <View style={[styles.decorSquare, styles.decorSquareTop, { backgroundColor: `${colors.violet}22`, borderColor: `${colors.violet}55` }]} />
                        <View style={[styles.decorSquare, styles.decorSquareBottom, { backgroundColor: `${colors.blue}18`, borderColor: `${colors.blue}44` }]} />
                        <Ring
                          size={HERO_RING_DESKTOP}
                          value={spotlightScore ?? 0}
                          accent={colors.blue}
                          label={spotlightScore !== null ? 'Previous Score' : 'Ready to Start'}
                          valueColor={heroRingValueColor}
                          labelColor={heroRingLabelColor}
                          trackColor={heroRingTrackColor}
                        />
                      </View>
                    </View>
                  </LinearGradient>
                </View>

                {renderStatsCard()}

                <View style={[styles.lowerGrid, isShortHeight && styles.lowerGridShort]}>
                  <View style={styles.lowerWide}>{renderContinueCard()}</View>
                  <View style={styles.lowerNarrow}>{renderFocusCard()}</View>
                </View>

                <View style={[styles.quickActionsBar, { backgroundColor: colors.card, borderColor: colors.border }]}>
                  {quickActions.map((item, index) => (
                    <TouchableOpacity key={item.key} style={styles.quickActionItem} onPress={item.onPress} activeOpacity={0.88}>
                      <View style={[styles.quickActionIcon, { backgroundColor: `${colors.cardMuted}` }]}>{item.icon}</View>
                      <View style={{ flex: 1 }}>
                        <Text style={[styles.quickActionTitle, { color: colors.text }]}>{item.title}</Text>
                        <Text style={[styles.quickActionSub, { color: colors.muted }]}>{item.sub}</Text>
                      </View>
                      {index < quickActions.length - 1 ? <View style={[styles.quickDivider, { backgroundColor: colors.line }]} /> : null}
                    </TouchableOpacity>
                  ))}
                </View>
              </View>

              <View style={styles.asideColumn}>
                {renderCalendarCard()}
                {renderMomentumCard()}
                {renderAchievementsCard()}
                {renderChallengesCard()}
              </View>
            </View>
          ) : isCompactDesktop ? (
            <View style={styles.compactDesktopStack}>
              <View style={[styles.recommendationCard, styles.compactDesktopHero, { backgroundColor: colors.card, borderColor: colors.border }]}>
                <LinearGradient colors={heroGradient} style={styles.recommendationGradient}>
                  <View style={[styles.recommendationInner, styles.compactRecommendationInner]}>
                    <View style={styles.recommendationCopy}>
                      <Text style={[styles.recommendationEyebrow, { color: isDark ? '#BFDBFE' : '#2E68FF' }]}>Next smart step for you</Text>
                      <Text style={[styles.recommendationTitle, styles.recommendationTitleCompact, { color: heroTitleColor }]}>{hasStudyHistory ? (primaryWeakTopic ? 'Continue weak topics' : 'Keep the momentum going') : 'Start your first smart session'}</Text>
                      <Text style={[styles.recommendationText, { color: heroBodyColor }]}>{heroBody}</Text>
                      <TouchableOpacity
                        style={[styles.heroCta, { backgroundColor: heroCtaBackground, borderColor: heroCtaBorder }]}
                        onPress={() => openWeakTopic(primaryWeakTopic ?? focusTopics[0])}
                        activeOpacity={0.9}
                      >
                        <Text style={[styles.heroCtaText, { color: heroCtaText }]}>{heroCtaLabel}</Text>
                        <ArrowRight size={16} color={heroCtaText} strokeWidth={2.2} />
                      </TouchableOpacity>
                    </View>
                    <Ring
                      size={144}
                      value={spotlightScore ?? 0}
                      accent={colors.blue}
                      label={spotlightScore !== null ? 'Previous Score' : 'Ready to Start'}
                      valueColor={heroRingValueColor}
                      labelColor={heroRingLabelColor}
                      trackColor={heroRingTrackColor}
                    />
                  </View>
                </LinearGradient>
              </View>
              {renderStatsCard()}
              <View style={styles.compactDesktopTwoUp}>
                <View style={styles.compactDesktopWide}>{renderContinueCard()}</View>
                <View style={styles.compactDesktopNarrow}>{renderFocusCard()}</View>
              </View>
              <View style={styles.compactDesktopTwoUp}>
                <View style={styles.compactDesktopWide}>{renderCalendarCard()}</View>
                <View style={styles.compactDesktopNarrow}>{renderMomentumCard()}</View>
              </View>
              {renderAchievementsCard()}
              {renderChallengesCard()}
              <View style={[styles.quickActionsBar, { backgroundColor: colors.card, borderColor: colors.border }]}>
                {quickActions.map((item, index) => (
                  <TouchableOpacity key={item.key} style={styles.quickActionItem} onPress={item.onPress} activeOpacity={0.88}>
                    <View style={[styles.quickActionIcon, { backgroundColor: `${colors.cardMuted}` }]}>{item.icon}</View>
                    <View style={{ flex: 1 }}>
                      <Text style={[styles.quickActionTitle, { color: colors.text }]}>{item.title}</Text>
                      <Text style={[styles.quickActionSub, { color: colors.muted }]}>{item.sub}</Text>
                    </View>
                    {index < quickActions.length - 1 ? <View style={[styles.quickDivider, { backgroundColor: colors.line }]} /> : null}
                  </TouchableOpacity>
                ))}
              </View>
            </View>
          ) : isTablet ? (
            <>
              <View style={[styles.mobileHeroCard, styles.tabletHeroCard, { backgroundColor: colors.card, borderColor: colors.border }]}>
                <LinearGradient colors={heroGradient} style={styles.mobileHeroGradient}>
                  <View style={[styles.mobileHeroTop, styles.tabletHeroTop]}>
                    <View style={styles.mobileHeroCopy}>
                      <Text style={[styles.mobileHeroTitle, styles.tabletHeroTitle, { color: heroTitleColor }]}>{heroHeadline}</Text>
                      <Text style={[styles.mobileHeroBody, styles.tabletHeroBody, { color: heroBodyColor }]}>{heroBody}</Text>
                      <TouchableOpacity
                        style={[styles.heroCta, styles.heroCtaMobile, { backgroundColor: heroCtaBackground, borderColor: heroCtaBorder }]}
                        onPress={() => openWeakTopic(primaryWeakTopic ?? focusTopics[0])}
                        activeOpacity={0.9}
                      >
                        <Target size={17} color={heroCtaText} strokeWidth={2.2} />
                        <Text numberOfLines={1} style={[styles.heroCtaText, styles.heroCtaTextMobile, { color: heroCtaText }]}>
                          {heroCtaLabel}
                        </Text>
                        <ArrowRight size={16} color={heroCtaText} strokeWidth={2.2} />
                      </TouchableOpacity>
                    </View>
                    <Ring
                      size={156}
                      value={readinessScore ?? 0}
                      accent={colors.blue}
                      label={readinessScore !== null ? 'Overall Readiness' : 'Ready to Start'}
                      valueColor={heroRingValueColor}
                      labelColor={heroRingLabelColor}
                      trackColor={heroRingTrackColor}
                    />
                  </View>
                </LinearGradient>
              </View>
              {renderMobileSectionHeader("Today's Progress", '/progress')}
              {renderStatsCard(true)}
              {renderMobileSectionHeader('Smart Guidance')}
              <View style={styles.tabletPair}>
                <View style={styles.tabletPairItem}>{renderFocusCard(true)}</View>
                <View style={styles.tabletPairItem}>{renderContinueCard(true)}</View>
              </View>
              {renderMobileSectionHeader('Study Rhythm', '/planner')}
              <View style={styles.tabletPair}>
                <View style={styles.tabletPairItem}>{renderCalendarCard(true)}</View>
                <View style={styles.tabletPairItem}>{renderMomentumCard(true)}</View>
              </View>
              {renderMobileSectionHeader('Rewards', '/progress')}
              {renderAchievementsCard(true)}
              {renderChallengesCard(true)}
              {renderMobileSectionHeader('Quick Actions')}
              <View style={[styles.quickActionsBar, styles.quickActionsBarMobile, { backgroundColor: colors.card, borderColor: colors.border }]}>
                {quickActions.map((item) => (
                  <TouchableOpacity key={item.key} style={styles.quickActionItemMobile} onPress={item.onPress} activeOpacity={0.88}>
                    <View style={[styles.quickActionIcon, { backgroundColor: `${colors.cardMuted}` }]}>{item.icon}</View>
                    <View style={{ flex: 1 }}>
                      <Text style={[styles.quickActionTitle, { color: colors.text }]}>{item.title}</Text>
                      <Text style={[styles.quickActionSub, { color: colors.muted }]}>{item.sub}</Text>
                    </View>
                  </TouchableOpacity>
                ))}
              </View>
            </>
          ) : (
            <>
              <View style={[styles.mobileHeroCard, isNarrowPhone && styles.mobileHeroCardNarrow, { backgroundColor: colors.card, borderColor: colors.border }]}>
                <LinearGradient colors={heroGradient} style={styles.mobileHeroGradient}>
                  <View style={[styles.mobileHeroTop, isNarrowPhone && styles.mobileHeroTopNarrow]}>
                    <View style={[styles.mobileHeroCopy, isNarrowPhone && styles.mobileHeroCopyNarrow]}>
                      <Text style={[styles.mobileHeroTitle, isNarrowPhone && styles.mobileHeroTitleNarrow, { color: heroTitleColor }]}>{heroHeadline}</Text>
                      <Text style={[styles.mobileHeroBody, isNarrowPhone && styles.mobileHeroBodyNarrow, { color: heroBodyColor }]}>{heroBody}</Text>
                      <TouchableOpacity
                        style={[styles.heroCta, styles.heroCtaMobile, isNarrowPhone && styles.heroCtaMobileNarrow, { backgroundColor: heroCtaBackground, borderColor: heroCtaBorder }]}
                        onPress={() => openWeakTopic(primaryWeakTopic ?? focusTopics[0])}
                        activeOpacity={0.9}
                      >
                        <Target size={17} color={heroCtaText} strokeWidth={2.2} />
                        <Text numberOfLines={1} style={[styles.heroCtaText, styles.heroCtaTextMobile, isNarrowPhone && styles.heroCtaTextMobileNarrow, { color: heroCtaText }]}>
                          {heroCtaLabel}
                        </Text>
                        <ArrowRight size={16} color={heroCtaText} strokeWidth={2.2} />
                      </TouchableOpacity>
                    </View>
                    <Ring
                        size={mobileRingSize}
                        value={readinessScore ?? 0}
                        accent={colors.blue}
                        label={readinessScore !== null ? 'Overall Readiness' : 'Ready to Start'}
                        valueColor={heroRingValueColor}
                        labelColor={heroRingLabelColor}
                        trackColor={heroRingTrackColor}
                        valueStyle={[styles.ringValueMobile, isNarrowPhone && styles.ringValueMobileNarrow]}
                        labelStyle={[styles.ringLabelMobile, isNarrowPhone && styles.ringLabelMobileNarrow]}
                    />
                  </View>
                </LinearGradient>
              </View>

              {renderMobileSectionHeader("Today's Progress", '/progress')}

              {renderStatsCard(true)}
              {renderMobileSectionHeader('Smart Guidance')}
              {renderFocusCard(true)}
              {renderContinueCard(true)}
              {renderMobileSectionHeader('Study Rhythm', '/planner')}
              {renderCalendarCard(true)}
              {renderMomentumCard(true)}
              {renderMobileSectionHeader('Rewards', '/progress')}
              {renderAchievementsCard(true)}
              {renderChallengesCard(true)}
              {renderMobileSectionHeader('Quick Actions')}
              <View style={[styles.quickActionsBar, styles.quickActionsBarMobile, { backgroundColor: colors.card, borderColor: colors.border }]}>
                {quickActions.map((item) => (
                  <TouchableOpacity key={item.key} style={styles.quickActionItemMobile} onPress={item.onPress} activeOpacity={0.88}>
                    <View style={[styles.quickActionIcon, { backgroundColor: `${colors.cardMuted}` }]}>{item.icon}</View>
                    <View style={{ flex: 1 }}>
                      <Text style={[styles.quickActionTitle, { color: colors.text }]}>{item.title}</Text>
                      <Text style={[styles.quickActionSub, { color: colors.muted }]}>{item.sub}</Text>
                    </View>
                  </TouchableOpacity>
                ))}
              </View>
            </>
          )}
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  errorBanner: { marginHorizontal: 16, marginTop: 12, padding: 12, borderRadius: 14, backgroundColor: '#FEF2F2', borderWidth: 1, borderColor: '#FECACA', flexDirection: 'row', alignItems: 'center', gap: 10 },
  errorBannerText: { flex: 1, color: '#B91C1C', fontSize: 13, lineHeight: 19, fontWeight: '700' },
  errorRetryText: { color: '#1D4ED8', fontSize: 13, fontWeight: '800' },
  safe: { flex: 1 },
  scroll: { flex: 1 },
  scrollContent: { paddingBottom: 28 },
  scrollContentDesktop: { paddingBottom: 36 },
  scrollContentShort: { paddingBottom: 18 },
  scrollContentWithBottomNav: { paddingBottom: 124 },
  scrollContentTabletNav: { paddingBottom: 132 },
  shell: { padding: 18, gap: 18 },
  shellDesktop: { paddingHorizontal: 28, paddingTop: 22 },
  shellCompactDesktop: { paddingHorizontal: 22, paddingTop: 18 },
  shellTablet: { paddingHorizontal: 18, paddingTop: 18 },
  shellMobile: { paddingHorizontal: 14, paddingTop: 10, gap: 14 },
  topBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
  },
  topBarMobile: {
    gap: 8,
    marginBottom: 2,
  },
  topBarMobileNarrow: {
    gap: 6,
  },
  topBarLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  topBarLeftMobile: {
    gap: 10,
    flex: 1,
  },
  topBarLeftMobileNarrow: {
    gap: 8,
  },
  topBarRight: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  topBarRightMobile: {
    gap: 8,
  },
  topBarRightMobileNarrow: {
    gap: 6,
  },
  greetingWrap: {
    flexShrink: 1,
  },
  greetingWrapNarrow: {
    maxWidth: 188,
  },
  greeting: {
    fontSize: 18,
    fontWeight: '600',
    lineHeight: 24,
  },
  greetingMobile: {
    fontSize: 16,
    lineHeight: 21,
    fontWeight: '400',
  },
  greetingSub: {
    fontSize: 14,
    lineHeight: 20,
    marginTop: 4,
  },
  circleButton: {
    width: 46,
    height: 46,
    borderRadius: 23,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  circleButtonMobile: {
    width: 44,
    height: 44,
    borderRadius: 22,
  },
  mobileMenuButton: {
    width: 28,
    height: 28,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
  },
  streakPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    borderWidth: 1,
    borderRadius: 999,
    paddingHorizontal: 16,
    paddingVertical: 10,
    backgroundColor: 'rgba(15,23,42,0.2)',
  },
  streakPillText: {
    color: '#FDE68A',
    fontSize: 13,
    fontWeight: '800',
  },
  avatarWrap: {
    width: 58,
    height: 58,
    borderRadius: 29,
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
    backgroundColor: '#2E68FF',
  },
  avatarWrapMobile: {
    width: 50,
    height: 50,
    borderRadius: 25,
  },
  avatarWrapMobileNarrow: {
    width: 46,
    height: 46,
    borderRadius: 23,
  },
  avatarImage: {
    width: '100%',
    height: '100%',
  },
  avatarText: {
    color: '#FFFFFF',
    fontSize: 22,
    fontWeight: '800',
  },
  desktopGrid: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 24,
  },
  desktopGridShort: {
    gap: 18,
  },
  desktopGridLarge: {
    gap: 28,
  },
  mainColumn: {
    flex: 1.42,
    gap: 20,
  },
  asideColumn: {
    flex: 0.74,
    gap: 18,
  },
  recommendationCard: {
    borderWidth: 1,
    borderRadius: 28,
    overflow: 'hidden',
    minHeight: 254,
  },
  recommendationCardShort: {
    minHeight: 220,
  },
  recommendationGradient: {
    flex: 1,
  },
  recommendationInner: {
    flex: 1,
    flexDirection: 'row',
    justifyContent: 'space-between',
    gap: 22,
    padding: 28,
  },
  recommendationInnerShort: {
    padding: 22,
    gap: 16,
  },
  recommendationCopy: {
    flex: 1,
    maxWidth: 460,
  },
  recommendationCopyLarge: {
    maxWidth: 520,
  },
  recommendationEyebrow: {
    fontSize: 14,
    fontWeight: '600',
    marginBottom: 14,
  },
  recommendationTitle: {
    fontSize: 48,
    lineHeight: 54,
    fontWeight: '800',
    marginBottom: 14,
  },
  recommendationTitleShort: {
    fontSize: 40,
    lineHeight: 46,
  },
  recommendationTitleCompact: {
    fontSize: 38,
    lineHeight: 44,
  },
  recommendationText: {
    fontSize: 15,
    lineHeight: 24,
    marginBottom: 24,
  },
  heroCta: {
    alignSelf: 'flex-start',
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    borderWidth: 1,
    borderRadius: 18,
    paddingHorizontal: 18,
    paddingVertical: 14,
  },
  heroCtaMobile: {
    borderRadius: 17,
    alignSelf: 'stretch',
    width: '100%',
    minWidth: 0,
    maxWidth: 184,
    gap: 6,
    justifyContent: 'space-between',
    paddingHorizontal: 13,
    paddingVertical: 10,
  },
  heroCtaMobileNarrow: {
    maxWidth: 172,
    paddingHorizontal: 12,
    paddingVertical: 9,
  },
  heroCtaText: {
    fontSize: 15,
    fontWeight: '800',
  },
  heroCtaTextMobile: {
    flex: 1,
    fontSize: 12,
    lineHeight: 15,
  },
  heroCtaTextMobileNarrow: {
    fontSize: 11,
    lineHeight: 14,
  },
  recommendationArt: {
    width: 320,
    alignItems: 'center',
    justifyContent: 'center',
    position: 'relative',
  },
  recommendationArtShort: {
    width: 250,
  },
  decorSquare: {
    position: 'absolute',
    width: 72,
    height: 72,
    borderRadius: 22,
    borderWidth: 1,
  },
  decorSquareTop: {
    top: 24,
    left: 30,
    transform: [{ rotate: '15deg' }],
  },
  decorSquareBottom: {
    bottom: 28,
    right: 44,
  },
  ringWrap: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  ringCenter: {
    position: 'absolute',
    alignItems: 'center',
    justifyContent: 'center',
    width: '70%',
  },
  ringValue: {
    fontSize: 34,
    lineHeight: 38,
    fontWeight: '800',
  },
  ringValueMobile: {
    fontSize: 30,
    lineHeight: 34,
  },
  ringValueMobileNarrow: {
    fontSize: 26,
    lineHeight: 30,
  },
  ringLabel: {
    fontSize: 13,
    lineHeight: 18,
    textAlign: 'center',
    marginTop: 4,
  },
  ringLabelMobile: {
    fontSize: 11,
    lineHeight: 15,
    marginTop: 2,
  },
  ringLabelMobileNarrow: {
    fontSize: 10,
    lineHeight: 13,
  },
  statsCard: {
    borderWidth: 1,
    borderRadius: 28,
    paddingVertical: 16,
    paddingHorizontal: 10,
    flexDirection: 'row',
  },
  statsCardMobile: {
    borderRadius: 22,
    paddingVertical: 10,
    paddingHorizontal: 2,
  },
  statItem: {
    flex: 1,
    minWidth: 120,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 8,
    position: 'relative',
  },
  statItemMobile: {
    minWidth: 0,
    flex: 1,
    paddingHorizontal: 2,
    minHeight: 136,
  },
  statIconShellMobile: {
    width: 44,
    height: 44,
    borderRadius: 22,
    marginBottom: 8,
  },
  statIconShell: {
    width: 56,
    height: 56,
    borderRadius: 28,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 12,
  },
  statValue: {
    fontSize: 25,
    fontWeight: '800',
    marginBottom: 4,
  },
  statValueMobile: {
    fontSize: 17,
  },
  statLabel: {
    fontSize: 15,
    fontWeight: '600',
    marginBottom: 8,
  },
  statLabelMobile: {
    fontSize: 11,
    lineHeight: 14,
    marginBottom: 5,
  },
  statMeta: {
    fontSize: 13,
    fontWeight: '700',
    textAlign: 'center',
  },
  statMetaMobile: {
    fontSize: 10,
    lineHeight: 12,
    minHeight: 22,
  },
  statDivider: {
    position: 'absolute',
    top: 22,
    right: -1,
    width: 1,
    height: 100,
  },
  statDividerMobile: {
    top: 14,
    height: 74,
  },
  lowerGrid: {
    flexDirection: 'row',
    gap: 18,
    alignItems: 'stretch',
  },
  lowerGridShort: {
    gap: 14,
  },
  lowerWide: {
    flex: 1.15,
  },
  lowerNarrow: {
    flex: 0.85,
  },
  cardHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
    marginBottom: 16,
  },
  cardTitle: {
    fontSize: 19,
    fontWeight: '800',
    lineHeight: 24,
  },
  cardTitleMobile: {
    fontSize: 17,
    lineHeight: 22,
  },
  cardHint: {
    fontSize: 13,
    lineHeight: 18,
    marginTop: 4,
  },
  cardHintMobile: {
    fontSize: 12,
    lineHeight: 16,
    marginTop: 2,
  },
  panelLink: {
    color: '#2E68FF',
    fontSize: 14,
    fontWeight: '800',
  },
  calendarCard: {
    borderWidth: 1,
    borderRadius: 28,
    padding: 20,
  },
  mobileCard: {
    borderRadius: 24,
  },
  dayRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    gap: 8,
    marginBottom: 18,
  },
  dayRowMobile: {
    gap: 6,
  },
  dayCell: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    minHeight: 84,
    borderRadius: 18,
  },
  dayCellMobile: {
    minHeight: 66,
    borderRadius: 14,
  },
  dayCellScheduled: {
    backgroundColor: 'rgba(46,104,255,0.08)',
  },
  dayCellCompleted: {
    borderWidth: 1,
    borderColor: 'rgba(34,197,94,0.4)',
  },
  dayCellActive: {
    backgroundColor: '#2E68FF',
  },
  dayLabel: {
    fontSize: 12,
    fontWeight: '700',
    marginBottom: 4,
  },
  dayValue: {
    fontSize: 18,
    fontWeight: '800',
  },
  planHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 12,
  },
  planTitle: {
    fontSize: 15,
    fontWeight: '800',
  },
  planMeta: {
    fontSize: 13,
    fontWeight: '700',
  },
  planList: {
    gap: 12,
    marginBottom: 16,
  },
  planRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  planDot: {
    width: 16,
    height: 16,
    borderRadius: 999,
    borderWidth: 2,
    borderColor: '#64748B',
  },
  planDotDone: {
    backgroundColor: '#22C55E',
    borderColor: '#22C55E',
  },
  planText: {
    flex: 1,
    fontSize: 14,
    lineHeight: 20,
  },
  calendarTrack: {
    height: 6,
    borderRadius: 999,
    backgroundColor: 'rgba(148,163,184,0.14)',
    overflow: 'hidden',
  },
  calendarFill: {
    height: '100%',
    borderRadius: 999,
    backgroundColor: '#22C55E',
  },
  momentumCard: {
    borderWidth: 1,
    borderRadius: 28,
    padding: 20,
  },
  momentumText: {
    fontSize: 14,
    lineHeight: 20,
    marginTop: 4,
    marginBottom: 16,
  },
  momentumContent: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 16,
  },
  momentumContentMobile: {
    alignItems: 'flex-start',
  },
  momentumHint: {
    flex: 1,
    fontSize: 13,
    lineHeight: 20,
    fontWeight: '700',
  },
  momentumRing: {
    width: 112,
    height: 112,
    borderRadius: 56,
    borderWidth: 8,
    alignItems: 'center',
    justifyContent: 'center',
  },
  momentumRingValue: {
    fontSize: 32,
    fontWeight: '800',
  },
  momentumRingLabel: {
    fontSize: 13,
    fontWeight: '700',
  },
  achievementsCard: {
    borderWidth: 1,
    borderRadius: 28,
    padding: 20,
  },
  challengesCard: {
    borderWidth: 1,
    borderRadius: 28,
    padding: 20,
  },
  challengeIntro: {
    fontSize: 13,
    lineHeight: 19,
    marginTop: -2,
    marginBottom: 14,
  },
  challengeStack: {
    gap: 10,
  },
  challengeItem: {
    borderWidth: 1,
    borderRadius: 18,
    paddingHorizontal: 14,
    paddingVertical: 12,
    gap: 8,
  },
  challengeTopRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
  },
  challengeTitle: {
    flex: 1,
    fontSize: 14,
    fontWeight: '800',
  },
  challengeMeta: {
    fontSize: 12,
    fontWeight: '700',
  },
  challengeText: {
    fontSize: 12,
    lineHeight: 18,
  },
  challengeTrack: {
    height: 8,
    borderRadius: 999,
    overflow: 'hidden',
  },
  challengeFill: {
    height: '100%',
    borderRadius: 999,
  },
  badgesRow: {
    flexDirection: 'row',
    gap: 12,
  },
  badgesRowMobile: {
    flexWrap: 'wrap',
  },
  badgeItem: {
    flex: 1,
    alignItems: 'center',
  },
  badgeShell: {
    width: 92,
    height: 92,
    borderRadius: 28,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 12,
  },
  badgeTitle: {
    fontSize: 15,
    fontWeight: '800',
    textAlign: 'center',
    marginBottom: 6,
  },
  badgeText: {
    fontSize: 13,
    lineHeight: 19,
    textAlign: 'center',
  },
  focusCard: {
    borderWidth: 1,
    borderRadius: 28,
    padding: 20,
    minHeight: 100,
  },
  focusCardMobile: {
    borderRadius: 24,
    padding: 15,
  },
  focusHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    marginBottom: 16,
  },
  focusBadge: {
    width: 50,
    height: 50,
    borderRadius: 25,
    alignItems: 'center',
    justifyContent: 'center',
  },
  focusHeaderMobile: {
    gap: 10,
    marginBottom: 14,
  },
  focusBadgeMobile: {
    width: 44,
    height: 44,
    borderRadius: 22,
  },
  focusTitle: {
    fontSize: 18,
    lineHeight: 24,
    fontWeight: '800',
  },
  focusTitleMobile: {
    fontSize: 17,
    lineHeight: 22,
  },
  focusSub: {
    fontSize: 13,
    lineHeight: 18,
    marginTop: 2,
  },
  focusSubMobile: {
    fontSize: 12,
    lineHeight: 16,
  },
  emptyFocusText: {
    fontSize: 13,
    lineHeight: 20,
    marginBottom: 16,
  },
  focusList: {
    gap: 14,
    marginBottom: 18,
  },
  focusListMobile: {
    gap: 12,
    marginBottom: 14,
  },
  focusRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  focusRowMobile: {
    gap: 10,
  },
  focusDot: {
    width: 18,
    height: 18,
    borderRadius: 999,
    borderWidth: 2,
  },
  focusRowTitle: {
    fontSize: 15,
    lineHeight: 20,
    fontWeight: '700',
    marginBottom: 2,
  },
  focusRowTitleMobile: {
    fontSize: 14,
    lineHeight: 18,
  },
  focusRowMeta: {
    fontSize: 13,
    lineHeight: 18,
  },
  focusRowMetaMobile: {
    fontSize: 12,
    lineHeight: 16,
  },
  focusCircle: {
    width: 20,
    height: 20,
    borderRadius: 999,
    borderWidth: 2,
    borderColor: '#64748B',
  },
  focusButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    backgroundColor: '#2F9E5B',
    borderRadius: 16,
    paddingVertical: 15,
    marginTop: 'auto',
  },
  focusButtonMobile: {
    borderRadius: 14,
    paddingVertical: 13,
  },
  focusButtonText: {
    color: '#ECFDF5',
    fontSize: 15,
    fontWeight: '800',
  },
  continueCard: {
    borderWidth: 1,
    borderRadius: 28,
    padding: 20,
  },
  continueCardMobile: {
    borderRadius: 24,
    padding: 15,
  },
  continueHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
    marginBottom: 16,
  },
  continueHeaderMobile: {
    marginBottom: 14,
  },
  continueInner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 16,
    borderWidth: 1,
    borderRadius: 22,
    padding: 16,
  },
  continueInnerMobile: {
    flexDirection: 'column',
    alignItems: 'flex-start',
    gap: 12,
    padding: 14,
  },
  continueIconShell: {
    width: 68,
    height: 68,
    borderRadius: 22,
    alignItems: 'center',
    justifyContent: 'center',
  },
  continueIconShellMobile: {
    width: 58,
    height: 58,
    borderRadius: 18,
  },
  continueContent: {
    flex: 1,
    minWidth: 0,
  },
  continueContentMobile: {
    width: '100%',
  },
  continueMainTitle: {
    fontSize: 18,
    lineHeight: 24,
    fontWeight: '800',
    marginBottom: 4,
  },
  continueMainTitleMobile: {
    fontSize: 17,
    lineHeight: 22,
  },
  continueSub: {
    fontSize: 13,
    lineHeight: 18,
    marginBottom: 10,
  },
  continueSubMobile: {
    fontSize: 12,
    lineHeight: 16,
    marginBottom: 8,
  },
  continueBody: {
    fontSize: 14,
    lineHeight: 21,
  },
  continueBodyMobile: {
    fontSize: 13,
    lineHeight: 18,
  },
  continueWeakLine: {
    fontSize: 14,
    lineHeight: 22,
    fontWeight: '600',
    marginTop: 12,
  },
  continueWeakLineMobile: {
    fontSize: 13,
    lineHeight: 18,
    marginTop: 10,
  },
  continueButton: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    borderRadius: 16,
    backgroundColor: '#2E68FF',
    paddingHorizontal: 18,
    paddingVertical: 14,
  },
  continueButtonMobile: {
    alignSelf: 'stretch',
    justifyContent: 'center',
    paddingVertical: 13,
  },
  continueButtonText: {
    color: '#FFFFFF',
    fontSize: 15,
    fontWeight: '800',
  },
  mobileViewAll: {
    alignSelf: 'flex-end',
    marginTop: 14,
  },
  quickActionsBar: {
    borderWidth: 1,
    borderRadius: 28,
    paddingVertical: 8,
    paddingHorizontal: 12,
    flexDirection: 'row',
  },
  quickActionsBarMobile: {
    flexDirection: 'column',
    borderRadius: 24,
    gap: 8,
    paddingVertical: 12,
  },
  quickActionItem: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingHorizontal: 10,
    position: 'relative',
  },
  quickActionIcon: {
    width: 44,
    height: 44,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
  },
  quickActionTitle: {
    fontSize: 15,
    lineHeight: 20,
    fontWeight: '800',
    marginBottom: 2,
  },
  quickActionSub: {
    fontSize: 13,
    lineHeight: 18,
  },
  quickDivider: {
    position: 'absolute',
    top: 12,
    right: -1,
    width: 1,
    height: 48,
  },
  quickActionItemMobile: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingHorizontal: 8,
    paddingVertical: 6,
  },
  mobileHeroCard: {
    borderWidth: 1,
    borderRadius: 22,
    overflow: 'hidden',
  },
  mobileHeroCardNarrow: {
    borderRadius: 20,
  },
  tabletHeroCard: {
    borderRadius: 28,
  },
  mobileHeroGradient: {
    flex: 1,
  },
  mobileHeroTop: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    gap: 6,
    paddingHorizontal: 14,
    paddingTop: 14,
    paddingBottom: 12,
  },
  mobileHeroTopNarrow: {
    gap: 4,
    paddingHorizontal: 12,
    paddingTop: 12,
    paddingBottom: 10,
  },
  tabletHeroTop: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: 24,
  },
  mobileHeroCopy: {
    flex: 1,
    minWidth: 0,
    maxWidth: 184,
  },
  mobileHeroCopyNarrow: {
    maxWidth: 168,
  },
  mobileHeroTitle: {
    fontSize: 24,
    lineHeight: 29,
    fontWeight: '800',
    maxWidth: 144,
    marginBottom: 7,
    letterSpacing: -0.8,
  },
  mobileHeroTitleNarrow: {
    fontSize: 22,
    lineHeight: 27,
    maxWidth: 136,
    marginBottom: 6,
  },
  mobileHeroBody: {
    fontSize: 12,
    lineHeight: 17,
    maxWidth: 136,
    marginBottom: 9,
  },
  mobileHeroBodyNarrow: {
    fontSize: 11,
    lineHeight: 16,
    maxWidth: 126,
    marginBottom: 8,
  },
  tabletHeroTitle: {
    maxWidth: 360,
  },
  tabletHeroBody: {
    maxWidth: 360,
  },
  mobileSectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: 6,
  },
  mobileSectionHeaderNarrow: {
    marginTop: 4,
  },
  mobileSectionTitle: {
    fontSize: 17,
    lineHeight: 22,
    fontWeight: '800',
  },
  mobileSectionTitleNarrow: {
    fontSize: 16,
    lineHeight: 20,
  },
  compactDesktopStack: {
    gap: 18,
  },
  compactDesktopHero: {
    minHeight: 220,
  },
  compactRecommendationInner: {
    alignItems: 'center',
    padding: 22,
  },
  compactDesktopTwoUp: {
    flexDirection: 'row',
    gap: 16,
    alignItems: 'stretch',
  },
  compactDesktopWide: {
    flex: 1.06,
  },
  compactDesktopNarrow: {
    flex: 0.94,
  },
  tabletPair: {
    flexDirection: 'row',
    gap: 14,
    alignItems: 'stretch',
  },
  tabletPairItem: {
    flex: 1,
  },
});
