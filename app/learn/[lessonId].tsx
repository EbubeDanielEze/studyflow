import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
  useColorScheme,
  useWindowDimensions,
  Animated,
  type NativeScrollEvent,
  type NativeSyntheticEvent,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useLocalSearchParams, useRouter } from 'expo-router';
import {
  ArrowLeft,
  BookOpen,
  Bookmark as BookmarkIcon,
  Calculator,
  Check,
  Clock3,
  FlaskConical,
  ListOrdered,
  RotateCcw,
  Search,
  Sparkles,
  SquareCheckBig,
  Target,
} from 'lucide-react-native';
import { getLessonBlockEyebrow, isExampleLessonBlock } from '@/lib/lessonBlocks';
import { BREAKPOINTS } from '@/lib/responsiveDesign';
import {
  getAdaptiveOverview,
  getAppPreferences,
  getCustomPracticeQuestions,
  getLessonById,
  getLessons,
  getRecentCompletedSessions,
  toggleLessonBookmark,
} from '@/lib/repository';
import {
  getLessonProgress,
  markLessonComplete,
  recordLessonRead,
  type LessonProgressRecord,
} from '@/lib/lessonProgress';
import type { AdaptiveOverview, AppPreferences, Lesson, PracticeSession, StructuredLessonBlock } from '@/types/database';
import {
  DSBadge,
  DSButton,
  DSCard,
  DSEmptyState,
  DSIconButton,
  DSSegmentedControl,
  DSSheet,
  DSSkeleton,
  FadeInView,
  getDSTheme,
  layout as dsLayout,
  motion as dsMotion,
  space,
  type DSTheme,
} from '@/components/ds';
import { collectLessonNotes, normalizeLessonContent } from '@/components/lesson/normalize';
import {
  LessonEmptyState,
  LessonHero,
  LessonLabSection,
  LessonSectionRenderer,
} from '@/components/lesson/renderers';
import { AiTutorPanel } from '@/components/lesson/AiTutorPanel';
import { AdaptivePracticeCard } from '@/components/lesson/AdaptivePracticeCard';
import { OmniCalcSheet } from '@/components/lesson/OmniCalcSheet';
import { resolvePhysicsSimulation } from '@/lib/physicsSims';
import type { TutorContext } from '@/lib/aiTutor';

type LessonTab = 'learn' | 'examples' | 'notes';

interface OutlineEntry {
  id: string;
  title: string;
  eyebrow: string;
}

/**
 * Flagship lesson page — the future standard for all StudyFlow lessons.
 *
 * Composed entirely from the design system plus the learning-layer modules:
 *
 *   Learn -> structured textbook blocks (foundation first, no filler)
 *   See it -> worked examples, visual learning, interactive physics labs
 *   Test   -> adaptive practice routed from real learner data
 *   Tools  -> on-device AI Tutor + OmniCalc formula solver
 *   Track  -> per-lesson read progress + completion, persisted offline
 */
export default function LessonDetailScreen() {
  const router = useRouter();
  const { lessonId } = useLocalSearchParams<{ lessonId: string }>();
  const systemScheme = useColorScheme();
  const { width } = useWindowDimensions();

  const isTabletUp = width >= BREAKPOINTS.TABLET;
  const isDesktop = width >= BREAKPOINTS.DESKTOP;

  const [lesson, setLesson] = useState<Lesson | null>(null);
  const [loading, setLoading] = useState(true);
  const [preferences, setPreferences] = useState<AppPreferences | null>(null);
  const [isBookmarked, setIsBookmarked] = useState(false);
  const [topicQuestionCount, setTopicQuestionCount] = useState(0);
  const [topicLessons, setTopicLessons] = useState<Lesson[]>([]);
  const [adaptiveOverview, setAdaptiveOverview] = useState<AdaptiveOverview | null>(null);
  const [recentSessions, setRecentSessions] = useState<PracticeSession[]>([]);
  const [progressRecord, setProgressRecord] = useState<LessonProgressRecord | null>(null);
  const [activeTab, setActiveTab] = useState<LessonTab>('learn');
  const [tutorOpen, setTutorOpen] = useState(false);
  const [calcOpen, setCalcOpen] = useState(false);
  const [nearTop, setNearTop] = useState(true);
  const [activeSectionId, setActiveSectionId] = useState<string | null>(null);

  const scrollRef = useRef<ScrollView>(null);
  const sectionOffsets = useRef<Record<string, number>>({});
  const sectionsHostY = useRef(0);
  const progressRef = useRef(0);
  /** Drives the header progress bar directly — no re-render per scroll frame. */
  const headerProgressAnim = useRef(new Animated.Value(0)).current;
  const recordedPercentRef = useRef(-1);
  const maxScrollRef = useRef(1);
  const nearTopRef = useRef(true);
  const activeSectionRef = useRef<string | null>(null);

  useEffect(() => {
    if (!lessonId) return;
    let cancelled = false;
    setLoading(true);

    void (async () => {
      try {
        const [prefs, lessonData, progress] = await Promise.all([
          getAppPreferences(),
          getLessonById(lessonId),
          getLessonProgress(lessonId),
        ]);
        if (cancelled) return;
        setPreferences(prefs);
        setLesson(lessonData);
        setProgressRecord(progress);
        setIsBookmarked(Boolean(lessonData && (prefs.bookmarked_lesson_ids ?? []).includes(lessonData.id)));

        if (!lessonData) {
          setTopicLessons([]);
          setTopicQuestionCount(0);
          return;
        }

        const [allSubjectLessons, topicQuestions, overview, sessions] = await Promise.all([
          getLessons(lessonData.subject),
          getCustomPracticeQuestions([lessonData.subject], [lessonData.topic], 'ALL', 50),
          getAdaptiveOverview(),
          getRecentCompletedSessions(12),
        ]);
        if (cancelled) return;

        setTopicLessons(
          allSubjectLessons
            .filter((item) => item.topic === lessonData.topic)
            .sort((a, b) => a.title.localeCompare(b.title)),
        );
        setTopicQuestionCount(topicQuestions.length);
        setAdaptiveOverview(overview);
        setRecentSessions(sessions);
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [lessonId]);

  const resolvedTheme =
    preferences?.theme_preference === 'system'
      ? systemScheme === 'dark'
        ? 'dark'
        : 'light'
      : preferences?.theme_preference ?? 'dark';
  const isDark = resolvedTheme === 'dark';
  const theme: DSTheme = getDSTheme(lesson?.subject ?? 'mathematics', isDark);

  const structuredContent = useMemo(() => (lesson ? normalizeLessonContent(lesson) : null), [lesson]);
  const noteLines = useMemo(
    () => (structuredContent ? collectLessonNotes(structuredContent) : []),
    [structuredContent],
  );

  const exampleBlocks = useMemo(
    () => (structuredContent?.blocks ?? []).filter((block) => isExampleLessonBlock(block)),
    [structuredContent],
  );

  const availableTabs = useMemo(() => {
    const tabs: LessonTab[] = ['learn'];
    if (exampleBlocks.length > 0) {
      tabs.push('examples');
    }
    tabs.push('notes');
    return tabs;
  }, [exampleBlocks.length]);

  useEffect(() => {
    if (!availableTabs.includes(activeTab)) {
      setActiveTab('learn');
    }
  }, [activeTab, availableTabs]);

  const labSimKey = useMemo(() => {
    if (!lesson || lesson.subject !== 'physics') return null;
    const hasSimulationBlock = (structuredContent?.blocks ?? []).some((block) => block.type === 'simulation');
    if (hasSimulationBlock) return null;
    return resolvePhysicsSimulation(lesson.title, lesson.topic);
  }, [lesson, structuredContent]);

  const tutorContext = useMemo<TutorContext | null>(
    () => (lesson && structuredContent ? { lesson, content: structuredContent } : null),
    [lesson, structuredContent],
  );

  const orderedTopicLessons = useMemo(
    () => (topicLessons.length > 0 ? topicLessons : lesson ? [lesson] : []),
    [lesson, topicLessons],
  );
  const currentLessonIndex = useMemo(
    () => orderedTopicLessons.findIndex((item) => item.id === lesson?.id),
    [lesson?.id, orderedTopicLessons],
  );
  const previousLesson = currentLessonIndex > 0 ? orderedTopicLessons[currentLessonIndex - 1] : null;
  const nextLesson =
    currentLessonIndex >= 0 && currentLessonIndex < orderedTopicLessons.length - 1
      ? orderedTopicLessons[currentLessonIndex + 1]
      : null;
  const lessonPosition = currentLessonIndex >= 0 ? currentLessonIndex + 1 : 1;
  const topicProgressPercent =
    structuredContent?.meta?.progress_percent ??
    (orderedTopicLessons.length > 0 ? Math.round((lessonPosition / orderedTopicLessons.length) * 100) : null);

  async function handleToggleBookmark() {
    if (!lesson) return;
    const next = await toggleLessonBookmark(lesson.id);
    setIsBookmarked(next);
  }

  const handleScroll = useCallback(
    (event: NativeSyntheticEvent<NativeScrollEvent>) => {
      const { contentOffset, contentSize, layoutMeasurement } = event.nativeEvent;
      const max = Math.max(1, contentSize.height - layoutMeasurement.height);
      maxScrollRef.current = max;
      const progress = Math.min(1, Math.max(0, contentOffset.y / max));

      // Drive the progress bar imperatively — no state churn per frame.
      if (Math.abs(progress - progressRef.current) > 0.002) {
        progressRef.current = progress;
        headerProgressAnim.setValue(progress);
      }

      // Only re-render when the "back at the top" boundary actually flips.
      const isNearTop = progress < 0.04;
      if (isNearTop !== nearTopRef.current) {
        nearTopRef.current = isNearTop;
        setNearTop(isNearTop);
      }

      const percent = Math.round(progress * 100);
      if (lessonId && Math.abs(percent - recordedPercentRef.current) >= 2) {
        recordedPercentRef.current = percent;
        void recordLessonRead(lessonId, percent).then((record) => {
          setProgressRecord((prev) => (prev?.completed ? prev : { ...record, completed: prev?.completed ?? false }));
        });
      }

      const y = contentOffset.y + 32;
      const entries = Object.entries(sectionOffsets.current).sort((a, b) => a[1] - b[1]);
      let current: string | null = null;
      for (const [id, offset] of entries) {
        if (offset <= y) current = id;
        else break;
      }
      if (current !== activeSectionRef.current) {
        activeSectionRef.current = current;
        setActiveSectionId(current);
      }
    },
    [headerProgressAnim, lessonId],
  );

  const jumpToSection = useCallback((id: string) => {
    const offset = sectionOffsets.current[id];
    if (typeof offset === 'number') {
      scrollRef.current?.scrollTo({ y: Math.max(0, offset - 12), animated: true });
    }
  }, []);

  const recordSection = useCallback((id: string, y: number) => {
    sectionOffsets.current[id] = sectionsHostY.current + y;
  }, []);

  const resumeReading = useCallback(() => {
    if (!progressRecord) return;
    scrollRef.current?.scrollTo({
      y: Math.max(0, (progressRecord.read_percent / 100) * maxScrollRef.current - 24),
      animated: true,
    });
  }, [progressRecord]);

  const handleMarkComplete = useCallback(async () => {
    if (!lessonId) return;
    const record = await markLessonComplete(lessonId);
    setProgressRecord(record);
  }, [lessonId]);

  /* Reference loading pattern: skeleton placeholders while content resolves,
     honest empty state only after loading has settled. */
  if (loading) {
    return (
      <SafeAreaView style={[styles.safe, { backgroundColor: theme.screen }]}>
        <View style={[styles.topBar, { backgroundColor: theme.shell, borderBottomColor: theme.border }]}>
          <View style={styles.topBarInner}>
            <DSSkeleton theme={theme} width={40} height={40} borderRadius={14} />
            <DSSkeleton theme={theme} width="46%" height={22} borderRadius={9} />
            <DSSkeleton theme={theme} width={88} height={40} borderRadius={14} />
          </View>
        </View>
        <View style={[styles.content, { paddingTop: 14 }, isTabletUp && styles.contentTablet]}>
          <DSSkeleton theme={theme} height={188} borderRadius={24} />
          <DSSkeleton theme={theme} height={64} borderRadius={20} />
          <DSSkeleton theme={theme} height={52} borderRadius={18} />
          <DSSkeleton theme={theme} height={150} borderRadius={20} />
          <DSSkeleton theme={theme} height={150} borderRadius={20} />
        </View>
      </SafeAreaView>
    );
  }

  if (!lesson || !structuredContent) {
    return (
      <SafeAreaView style={[styles.safe, { backgroundColor: theme.screen }]} edges={['top', 'left', 'right']}>
        <View style={styles.emptyWrap}>
          <DSEmptyState
            theme={theme}
            icon={BookOpen}
            title="Lesson unavailable"
            message="This lesson could not be found on this device. It may have been removed or archived."
            actionLabel="Back to lessons"
            onAction={() => router.back()}
          />
        </View>
      </SafeAreaView>
    );
  }

  const chapterLabel = structuredContent.meta?.chapter_subtitle ?? lesson.topic;
  const readingDensity = structuredContent.blocks.length;
  const lessonCountLabel = structuredContent.meta?.lesson_count
    ? `${lessonPosition} of ${structuredContent.meta.lesson_count}`
    : `${lessonPosition} of ${orderedTopicLessons.length || 1}`;
  const topSubtitle = structuredContent.meta?.chapter_title ?? chapterLabel;

  /* Sections (Learn tab receives the interactive physics lab before revision) */
  const labSectionId = 'physics-lab';
  const sectionNodes: { id: string; node: React.ReactNode }[] = [];
  const outlineEntries: OutlineEntry[] = [];

  if (activeTab !== 'notes') {
    const blocks: StructuredLessonBlock[] = activeTab === 'examples' ? exampleBlocks : structuredContent.blocks;
    let labInserted = false;

    blocks.forEach((block, index) => {
      if (activeTab === 'learn' && labSimKey && !labInserted && block.type === 'key-points') {
        sectionNodes.push({
          id: labSectionId,
          node: <LessonLabSection simKey={labSimKey} index={index} theme={theme} />,
        });
        outlineEntries.push({ id: labSectionId, title: 'Physics lab', eyebrow: 'Interactive lab' });
        labInserted = true;
      }
      sectionNodes.push({
        id: block.id,
        node: <LessonSectionRenderer block={block} index={index} theme={theme} />,
      });
      outlineEntries.push({
        id: block.id,
        title: block.title,
        eyebrow: getLessonBlockEyebrow(block.type),
      });
    });

    if (activeTab === 'learn' && labSimKey && !labInserted) {
      sectionNodes.push({
        id: labSectionId,
        node: <LessonLabSection simKey={labSimKey} index={sectionNodes.length} theme={theme} />,
      });
      outlineEntries.push({ id: labSectionId, title: 'Physics lab', eyebrow: 'Interactive lab' });
    }
  }

  const learningPathSteps: {
    key: string;
    label: string;
    icon: typeof BookOpen;
    active: boolean;
    disabled?: boolean;
    onPress: () => void;
  }[] = [
    {
      key: 'learn',
      label: 'Learn the idea',
      icon: BookOpen,
      active: activeTab === 'learn',
      onPress: () => setActiveTab('learn'),
    },
    {
      key: 'examples',
      label: 'See it work',
      icon: FlaskConical,
      active: activeTab === 'examples',
      disabled: exampleBlocks.length === 0,
      onPress: () => {
        if (exampleBlocks.length > 0) setActiveTab('examples');
      },
    },
    {
      key: 'test',
      label: 'Test yourself',
      icon: Target,
      active: false,
      onPress: () =>
        router.push({
          pathname: '/learn/session/[lessonId]',
          params: { lessonId: lesson.id, mode: 'practice' },
        } as any),
    },
  ];

  const showResumeChip =
    progressRecord !== null &&
    !progressRecord.completed &&
    progressRecord.read_percent >= 5 &&
    progressRecord.read_percent < 99 &&
    nearTop;

  /* ------------------------------------------------------------------ */
  /*  Layout blocks                                                      */
  /* ------------------------------------------------------------------ */

  const heroBlock = (
    <FadeInView delay={0}>
      <View style={{ gap: space.sm }}>
        <LessonHero
          subject={theme.subjectLabel}
          topic={lesson.topic}
          title={lesson.title}
          summary={lesson.summary}
          theme={theme}
          meta={{
            label: structuredContent.meta?.lesson_label ?? structuredContent.meta?.chapter_title ?? null,
            chapter: chapterLabel,
            progress: topicProgressPercent,
            countLabel: lessonCountLabel,
            minutes: lesson.estimated_minutes,
            sectionCount: readingDensity,
          }}
        />
        <View style={styles.heroChipsRow}>
          {progressRecord?.completed ? (
            <DSBadge theme={theme} label="Completed" color={theme.success} />
          ) : null}
          {!progressRecord?.completed && (progressRecord?.read_percent ?? 0) > 0 ? (
            <DSBadge theme={theme} label={`${progressRecord?.read_percent}% read`} color={theme.info} />
          ) : null}
          {labSimKey ? <DSBadge theme={theme} label="Interactive lab" color={theme.accent} /> : null}
        </View>
        {showResumeChip ? (
          <TouchableOpacity
            style={[styles.resumeChip, { backgroundColor: theme.infoSoft, borderColor: `${theme.info}44` }]}
            onPress={resumeReading}
            activeOpacity={0.88}
            accessibilityRole="button"
            accessibilityLabel={`Resume reading from ${progressRecord?.read_percent} percent`}
          >
            <RotateCcw size={13} color={theme.info} strokeWidth={2.4} />
            <Text style={[styles.resumeChipText, { color: theme.info }]}>
              Continue where you left off — {progressRecord?.read_percent}% read
            </Text>
          </TouchableOpacity>
        ) : null}
      </View>
    </FadeInView>
  );

  const pathStrip = (
    <FadeInView delay={dsMotion.stagger}>
      <View style={[styles.pathStrip, { backgroundColor: theme.shell, borderColor: theme.border }]}>
        {learningPathSteps.map((step, index) => {
          const Icon = step.icon;
          const activeColor = step.active ? theme.accent : step.disabled ? theme.muted : theme.text;
          return (
            <View key={step.key} style={styles.pathItemWrap}>
              <TouchableOpacity
                style={[
                  styles.pathItem,
                  {
                    backgroundColor: step.active ? theme.accentSoft : theme.shellRaised,
                    borderColor: step.active ? `${theme.accent}55` : theme.border,
                    opacity: step.disabled ? 0.55 : 1,
                  },
                ]}
                onPress={step.onPress}
                disabled={step.disabled}
                activeOpacity={0.88}
                accessibilityRole="button"
                accessibilityLabel={`Step ${index + 1}: ${step.label}`}
              >
                <View style={[styles.pathIconWrap, { backgroundColor: step.active ? theme.accent : theme.cardAlt }]}>
                  <Icon size={14} color={step.active ? '#FFFFFF' : activeColor} strokeWidth={2.2} />
                </View>
                <View style={styles.pathTextWrap}>
                  <Text style={[styles.pathStepLabel, { color: theme.muted }]}>{`Step ${index + 1}`}</Text>
                  <Text numberOfLines={1} style={[styles.pathLabel, { color: activeColor }]}>
                    {step.label}
                  </Text>
                </View>
              </TouchableOpacity>
              {index < learningPathSteps.length - 1 ? (
                <View style={[styles.pathConnector, { backgroundColor: theme.border }]} />
              ) : null}
            </View>
          );
        })}
      </View>
    </FadeInView>
  );

  const tabRow = (
    <FadeInView delay={dsMotion.stagger * 2}>
      <DSSegmentedControl
        theme={theme}
        options={availableTabs.map((tab) => ({ key: tab, label: tab.charAt(0).toUpperCase() + tab.slice(1) }))}
        value={activeTab}
        onChange={setActiveTab}
      />
    </FadeInView>
  );

  const metaStrip = (
    <FadeInView delay={dsMotion.stagger * 3}>
      <View style={[styles.lessonMetaStrip, { backgroundColor: theme.cardAlt, borderColor: theme.border }]}>
        <View style={styles.lessonMetaItem}>
          <Text style={[styles.lessonMetaLabel, { color: theme.muted }]}>Track</Text>
          <Text numberOfLines={1} style={[styles.lessonMetaValue, { color: theme.text }]}>
            {chapterLabel}
          </Text>
        </View>
        <View style={[styles.lessonMetaDivider, { backgroundColor: theme.border }]} />
        <View style={styles.lessonMetaItem}>
          <Text style={[styles.lessonMetaLabel, { color: theme.muted }]}>Reading</Text>
          <Text style={[styles.lessonMetaValue, { color: theme.text }]}>{`${lesson.estimated_minutes} min`}</Text>
        </View>
        <View style={[styles.lessonMetaDivider, { backgroundColor: theme.border }]} />
        <View style={styles.lessonMetaItem}>
          <Text style={[styles.lessonMetaLabel, { color: theme.muted }]}>Sections</Text>
          <Text style={[styles.lessonMetaValue, { color: theme.text }]}>{String(readingDensity)}</Text>
        </View>
      </View>
    </FadeInView>
  );

  /** Mobile-only quick access to the two lesson tools (desktop uses the sidebar). */
  const toolsRow = !isTabletUp ? (
    <FadeInView delay={dsMotion.stagger * 4}>
      <View style={styles.toolsRow}>
        <DSButton
          theme={theme}
          label="AI Tutor"
          icon={Sparkles}
          variant="ghost"
          size="sm"
          fullWidth
          onPress={() => setTutorOpen(true)}
          style={styles.toolFlex}
        />
        <DSButton
          theme={theme}
          label="OmniCalc"
          icon={Calculator}
          variant="secondary"
          size="sm"
          fullWidth
          onPress={() => setCalcOpen(true)}
          style={styles.toolFlex}
        />
      </View>
    </FadeInView>
  ) : null;

  const sectionsBlock =
    activeTab === 'notes' ? (
      noteLines.length > 0 ? (
        <View style={styles.notesGrid}>
          {noteLines.map((line, index) => (
            <FadeInView key={`${line.slice(0, 24)}-${index}`} delay={Math.min(index * dsMotion.stagger, 440)}>
              <View style={[styles.noteCard, { backgroundColor: theme.card, borderColor: theme.border, shadowColor: theme.shadow }]}>
                <View style={[styles.noteIndex, { backgroundColor: theme.accentSoft, borderColor: `${theme.accent}44` }]}>
                  <Text style={[styles.noteIndexText, { color: theme.accent }]}>{index + 1}</Text>
                </View>
                <Text style={[styles.noteText, { color: theme.text }]}>{line}</Text>
              </View>
            </FadeInView>
          ))}
        </View>
      ) : (
        <LessonEmptyState theme={theme} message="This lesson does not have revision notes yet." />
      )
    ) : sectionNodes.length > 0 ? (
      <View
        style={styles.sectionsHost}
        onLayout={(event) => {
          sectionsHostY.current = event.nativeEvent.layout.y;
        }}
      >
        {sectionNodes.map((section, index) => (
          <View key={section.id} onLayout={(event) => recordSection(section.id, event.nativeEvent.layout.y)}>
            <FadeInView delay={Math.min(index * dsMotion.stagger, 440)}>{section.node}</FadeInView>
          </View>
        ))}
      </View>
    ) : (
      <LessonEmptyState theme={theme} message="This lesson does not have material in this tab yet." />
    );

  const adaptiveCard = (
    <FadeInView delay={dsMotion.stagger}>
      <AdaptivePracticeCard
        theme={theme}
        lesson={lesson}
        adaptiveOverview={adaptiveOverview}
        recentSessions={recentSessions}
        topicQuestionCount={topicQuestionCount}
      />
    </FadeInView>
  );

  const nextStepCard = (
    <FadeInView delay={dsMotion.stagger * 2}>
      <DSCard theme={theme} elevated padding={space.lg} style={{ borderRadius: 24 }}>
        <View style={styles.topicActionHeader}>
          <View style={styles.topicActionCopy}>
            <Text style={[styles.topicActionTitle, { color: theme.text }]}>Test yourself</Text>
            <Text style={[styles.topicActionSub, { color: theme.muted }]}>
              {topicQuestionCount} topic question{topicQuestionCount === 1 ? '' : 's'} ready — the last step of this lesson
            </Text>
          </View>
        </View>
        <View style={styles.topicActionButtons}>
          <DSButton
            theme={theme}
            label="Practice"
            icon={BookOpen}
            variant="secondary"
            fullWidth
            onPress={() =>
              router.push({
                pathname: '/learn/session/[lessonId]',
                params: { lessonId: lesson.id, mode: 'practice' },
              } as any)
            }
            style={styles.toolFlex}
          />
          <DSButton
            theme={theme}
            label="Test"
            icon={SquareCheckBig}
            fullWidth
            onPress={() =>
              router.push({
                pathname: '/learn/session/[lessonId]',
                params: { lessonId: lesson.id, mode: 'test' },
              } as any)
            }
            style={styles.toolFlex}
          />
        </View>
        <DSButton
          theme={theme}
          label={progressRecord?.completed ? 'Completed' : 'Mark lesson as complete'}
          icon={Check}
          variant={progressRecord?.completed ? 'ghost' : 'secondary'}
          size="sm"
          fullWidth
          disabled={progressRecord?.completed}
          onPress={() => void handleMarkComplete()}
        />
      </DSCard>
    </FadeInView>
  );

  const footerNav = (
    <FadeInView delay={dsMotion.stagger * 3}>
      <View style={[styles.footerNavRow, { backgroundColor: theme.shell, borderColor: theme.border }]}>
        <DSButton
          theme={theme}
          label="Previous"
          icon={ArrowLeft}
          variant="secondary"
          fullWidth
          onPress={() => {
            if (previousLesson) {
              router.replace(`/learn/${previousLesson.id}` as any);
            } else {
              router.back();
            }
          }}
          style={styles.toolFlex}
        />
        <View style={styles.footerProgress}>
          <Clock3 size={15} color={theme.muted} strokeWidth={2.2} />
          <Text style={[styles.footerProgressText, { color: theme.text }]}>{lessonCountLabel}</Text>
        </View>
        <DSButton
          theme={theme}
          label="Next"
          variant="primary"
          fullWidth
          onPress={() => {
            if (nextLesson) {
              router.replace(`/learn/${nextLesson.id}` as any);
            } else {
              router.push({
                pathname: '/learn/session/[lessonId]',
                params: { lessonId: lesson.id, mode: 'practice' },
              } as any);
            }
          }}
          style={styles.toolFlex}
        />
      </View>
    </FadeInView>
  );

  const outlineCard =
    outlineEntries.length > 0 ? (
      <DSCard theme={theme} padding={space.md}>
        <View style={styles.outlineHeader}>
          <ListOrdered size={14} color={theme.accent} strokeWidth={2.2} />
          <Text style={[styles.outlineTitle, { color: theme.text }]}>On this page</Text>
        </View>
        <View style={styles.outlineList}>
          {outlineEntries.map((entry, index) => {
            const active = entry.id === activeSectionId;
            return (
              <TouchableOpacity
                key={entry.id}
                style={[styles.outlineItem, active && { backgroundColor: theme.accentSoft, borderColor: `${theme.accent}44` }]}
                onPress={() => jumpToSection(entry.id)}
                activeOpacity={0.85}
                accessibilityRole="button"
                accessibilityLabel={`Jump to ${entry.title}`}
              >
                <View
                  style={[
                    styles.outlineIndex,
                    {
                      backgroundColor: active ? theme.accent : theme.shellRaised,
                      borderColor: active ? theme.accent : theme.border,
                    },
                  ]}
                >
                  <Text style={[styles.outlineIndexText, { color: active ? '#FFFFFF' : theme.muted }]}>{index + 1}</Text>
                </View>
                <View style={styles.outlineTextWrap}>
                  <Text numberOfLines={1} style={[styles.outlineEyebrow, { color: active ? theme.accent : theme.muted }]}>
                    {entry.eyebrow}
                  </Text>
                  <Text numberOfLines={2} style={[styles.outlineItemTitle, { color: theme.text }]}>
                    {entry.title}
                  </Text>
                </View>
              </TouchableOpacity>
            );
          })}
        </View>
      </DSCard>
    ) : null;

  const omniCalcCard = (
    <DSCard theme={theme} padding={space.md}>
      <View style={styles.toolCardHeader}>
        <View style={[styles.toolCardIcon, { backgroundColor: theme.infoSoft, borderColor: `${theme.info}44` }]}>
          <Calculator size={15} color={theme.info} strokeWidth={2.2} />
        </View>
        <View style={styles.toolCardText}>
          <Text style={[styles.toolCardTitle, { color: theme.text }]}>OmniCalc</Text>
          <Text style={[styles.toolCardSub, { color: theme.muted }]}>Formula solver matched to this lesson</Text>
        </View>
      </View>
      <DSButton
        theme={theme}
        label="Open OmniCalc"
        onPress={() => setCalcOpen(true)}
        variant="secondary"
        size="sm"
        fullWidth
      />
    </DSCard>
  );

  /* ------------------------------------------------------------------ */
  /*  Header                                                             */
  /* ------------------------------------------------------------------ */

  const header = (
    <View style={[styles.topBar, { backgroundColor: theme.shell, borderBottomColor: theme.border }]}>
      <View style={[styles.topBarInner, isDesktop && styles.topBarInnerDesktop]}>
        <DSIconButton theme={theme} icon={ArrowLeft} onPress={() => router.back()} label="Back" size={20} />
        <View style={styles.topBarTitleWrap}>
          <Text numberOfLines={1} style={[styles.topBarTitle, { color: theme.accent }]}>
            {theme.subjectLabel}
          </Text>
          <Text numberOfLines={1} style={[styles.topBarSubtitle, { color: theme.muted }]}>
            {topSubtitle}
          </Text>
        </View>
        <View style={styles.topBarActions}>
          {!isTabletUp ? (
            <DSIconButton theme={theme} icon={Calculator} onPress={() => setCalcOpen(true)} label="Open OmniCalc" />
          ) : null}
          <DSIconButton theme={theme} icon={Search} onPress={() => router.push('/search' as any)} label="Search" />
          <TouchableOpacity
            style={[styles.iconBtn, { backgroundColor: theme.shellRaised, borderColor: theme.border }]}
            onPress={() => void handleToggleBookmark()}
            activeOpacity={0.88}
            accessibilityRole="button"
            accessibilityLabel={isBookmarked ? 'Remove bookmark' : 'Bookmark lesson'}
          >
            <BookmarkIcon
              size={18}
              color={isBookmarked ? theme.accent : theme.text}
              fill={isBookmarked ? theme.accent : 'transparent'}
              strokeWidth={2.1}
            />
          </TouchableOpacity>
        </View>
      </View>
      <View style={styles.headerProgressTrack} accessibilityElementsHidden importantForAccessibility="no">
        <Animated.View
          style={{
            height: '100%',
            backgroundColor: theme.accent,
            width: headerProgressAnim.interpolate({ inputRange: [0, 1], outputRange: ['0%', '100%'] }),
          }}
        />
      </View>
    </View>
  );

  /* ------------------------------------------------------------------ */
  /*  Main column                                                        */
  /* ------------------------------------------------------------------ */

  const mainColumn = (
    <ScrollView
      ref={scrollRef}
      style={styles.scroll}
      contentContainerStyle={styles.scrollContent}
      showsVerticalScrollIndicator={false}
      onScroll={handleScroll}
      scrollEventThrottle={48}
    >
      <View style={[styles.content, isTabletUp && styles.contentTablet, isDesktop && styles.contentDesktop]}>
        {heroBlock}
        {pathStrip}
        {tabRow}
        {metaStrip}
        {toolsRow}
        {sectionsBlock}
        {adaptiveCard}
        {nextStepCard}
        {footerNav}
      </View>
    </ScrollView>
  );

  /* ------------------------------------------------------------------ */
  /*  Layouts                                                            */
  /* ------------------------------------------------------------------ */

  return (
    <SafeAreaView style={[styles.safe, { backgroundColor: theme.screen }]} edges={['top', 'left', 'right']}>
      {header}

      {isTabletUp ? (
        <View style={styles.splitRow}>
          {mainColumn}
          <View
            style={[
              styles.sidebar,
              {
                width: isDesktop ? dsLayout.sidebarDesktop : dsLayout.sidebarTablet,
                borderLeftColor: theme.border,
                backgroundColor: theme.shell,
              },
            ]}
          >
            <View style={styles.sidebarTutor}>
              {tutorContext ? <AiTutorPanel theme={theme} context={tutorContext} fillHeight /> : null}
            </View>
            <ScrollView style={styles.sidebarBottom} contentContainerStyle={styles.sidebarBottomContent} showsVerticalScrollIndicator={false}>
              {omniCalcCard}
              {outlineCard}
              <View style={[styles.sidebarHintCard, { backgroundColor: theme.cardAlt, borderColor: theme.border }]}>
                <Sparkles size={13} color={theme.accent} strokeWidth={2.2} />
                <Text style={[styles.sidebarHintText, { color: theme.muted }]}>
                  Stuck on a step? Ask the tutor — it reads this exact lesson before answering.
                </Text>
              </View>
            </ScrollView>
          </View>
        </View>
      ) : (
        <View style={styles.mobileWrap}>{mainColumn}</View>
      )}

      {tutorContext ? (
        <AiTutorSheet theme={theme} visible={tutorOpen} onClose={() => setTutorOpen(false)} context={tutorContext} />
      ) : null}

      <OmniCalcSheet
        theme={theme}
        visible={calcOpen}
        onClose={() => setCalcOpen(false)}
        lessonTitle={lesson.title}
        topic={lesson.topic}
      />
    </SafeAreaView>
  );
}

/** Mobile tutor presentation: the DS sheet hosting the tutor panel. */
function AiTutorSheet({
  theme,
  visible,
  onClose,
  context,
}: {
  theme: DSTheme;
  visible: boolean;
  onClose: () => void;
  context: TutorContext;
}) {
  return (
    <DSSheet theme={theme} visible={visible} onClose={onClose} height="84%">
      {visible ? <AiTutorPanel theme={theme} context={context} onClose={onClose} fillHeight /> : null}
    </DSSheet>
  );
}

const styles = StyleSheet.create({
  safe: {
    flex: 1,
  },
  topBar: {
    borderBottomWidth: 1,
  },
  topBarInner: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 14,
    paddingVertical: 12,
    width: '100%',
  },
  topBarInnerDesktop: {
    alignSelf: 'center',
    maxWidth: dsLayout.pageMaxWidth,
  },
  topBarTitle: {
    textAlign: 'center',
    fontSize: 20,
    fontWeight: '800',
  },
  topBarTitleWrap: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 10,
    gap: 2,
  },
  topBarSubtitle: {
    fontSize: 11,
    fontWeight: '600',
  },
  topBarActions: {
    flexDirection: 'row',
    gap: 8,
    alignItems: 'center',
  },
  headerProgressTrack: {
    height: 2.5,
    width: '100%',
  },
  iconBtn: {
    width: 40,
    height: 40,
    borderRadius: 14,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  scroll: {
    flex: 1,
  },
  scrollContent: {
    paddingBottom: 32,
  },
  content: {
    paddingHorizontal: 14,
    paddingTop: 14,
    gap: 14,
  },
  contentTablet: {
    paddingHorizontal: 22,
    paddingTop: 18,
    gap: 16,
    alignSelf: 'center',
    width: '100%',
    maxWidth: dsLayout.contentMaxWidth,
  },
  contentDesktop: {
    maxWidth: dsLayout.readingMaxWidth,
  },
  mobileWrap: {
    flex: 1,
  },
  splitRow: {
    flex: 1,
    flexDirection: 'row',
  },
  sidebar: {
    borderLeftWidth: 1,
    padding: 12,
    gap: 12,
  },
  sidebarTutor: {
    flex: 1.25,
    minHeight: 260,
  },
  sidebarBottom: {
    flex: 1,
  },
  sidebarBottomContent: {
    gap: 12,
    paddingBottom: 8,
  },
  sidebarHintCard: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 8,
    borderWidth: 1,
    borderRadius: 16,
    padding: 12,
  },
  sidebarHintText: {
    flex: 1,
    fontSize: 12,
    lineHeight: 17,
    fontWeight: '600',
  },
  heroChipsRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  resumeChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 7,
    borderWidth: 1,
    borderRadius: 14,
    paddingHorizontal: 12,
    paddingVertical: 9,
  },
  resumeChipText: {
    fontSize: 12.5,
    fontWeight: '800',
  },
  pathStrip: {
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1,
    borderRadius: 20,
    padding: 10,
    gap: 8,
  },
  pathItemWrap: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  pathItem: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 9,
    borderWidth: 1,
    borderRadius: 15,
    paddingHorizontal: 10,
    paddingVertical: 9,
  },
  pathIconWrap: {
    width: 28,
    height: 28,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
  },
  pathTextWrap: {
    flex: 1,
    minWidth: 0,
    gap: 1,
  },
  pathStepLabel: {
    fontSize: 9.5,
    fontWeight: '800',
    textTransform: 'uppercase',
    letterSpacing: 0.6,
  },
  pathLabel: {
    fontSize: 12.5,
    fontWeight: '800',
  },
  pathConnector: {
    width: 10,
    height: 2,
    borderRadius: 1,
  },
  lessonMetaStrip: {
    borderWidth: 1,
    borderRadius: 18,
    paddingHorizontal: 14,
    paddingVertical: 12,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  lessonMetaItem: {
    flex: 1,
    minWidth: 0,
  },
  lessonMetaLabel: {
    fontSize: 11,
    fontWeight: '800',
    textTransform: 'uppercase',
    letterSpacing: 0.5,
    marginBottom: 4,
  },
  lessonMetaValue: {
    fontSize: 12,
    lineHeight: 18,
    fontWeight: '700',
  },
  lessonMetaDivider: {
    width: 1,
    alignSelf: 'stretch',
  },
  toolsRow: {
    flexDirection: 'row',
    gap: 10,
  },
  toolFlex: {
    flex: 1,
  },
  sectionsHost: {
    gap: 14,
  },
  notesGrid: {
    gap: 12,
  },
  noteCard: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 10,
    borderWidth: 1,
    borderRadius: 18,
    padding: 13,
    shadowOpacity: 0.08,
    shadowRadius: 14,
    shadowOffset: { width: 0, height: 6 },
    elevation: 1,
  },
  noteIndex: {
    width: 24,
    height: 24,
    borderRadius: 8,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 1,
  },
  noteIndexText: {
    fontSize: 11,
    fontWeight: '800',
  },
  noteText: {
    flex: 1,
    fontSize: 13.5,
    lineHeight: 20,
    fontWeight: '500',
  },
  outlineHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 7,
  },
  outlineTitle: {
    fontSize: 13.5,
    fontWeight: '800',
  },
  outlineList: {
    gap: 4,
  },
  outlineItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 9,
    paddingHorizontal: 8,
    paddingVertical: 7,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: 'transparent',
  },
  outlineIndex: {
    width: 22,
    height: 22,
    borderRadius: 8,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  outlineIndexText: {
    fontSize: 10.5,
    fontWeight: '800',
  },
  outlineTextWrap: {
    flex: 1,
    minWidth: 0,
    gap: 1,
  },
  outlineEyebrow: {
    fontSize: 9,
    fontWeight: '800',
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },
  outlineItemTitle: {
    fontSize: 12.5,
    lineHeight: 17,
    fontWeight: '700',
  },
  toolCardHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 9,
  },
  toolCardIcon: {
    width: 30,
    height: 30,
    borderRadius: 10,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  toolCardText: {
    flex: 1,
    minWidth: 0,
    gap: 1,
  },
  toolCardTitle: {
    fontSize: 13.5,
    fontWeight: '800',
  },
  toolCardSub: {
    fontSize: 11,
    fontWeight: '600',
  },
  topicActionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  topicActionCopy: {
    flex: 1,
    gap: 4,
  },
  topicActionTitle: {
    fontSize: 17,
    fontWeight: '800',
  },
  topicActionSub: {
    fontSize: 13,
    lineHeight: 20,
  },
  topicActionButtons: {
    flexDirection: 'row',
    gap: 10,
  },
  footerNavRow: {
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1,
    borderRadius: 22,
    padding: 10,
    gap: 10,
  },
  footerProgress: {
    minWidth: 76,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 4,
  },
  footerProgressText: {
    fontSize: 12,
    fontWeight: '700',
  },
  emptyWrap: {
    flex: 1,
    justifyContent: 'center',
    padding: 24,
  },
});
