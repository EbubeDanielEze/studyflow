import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Modal,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
  useColorScheme,
  useWindowDimensions,
  type NativeScrollEvent,
  type NativeSyntheticEvent,
} from 'react-native';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import { useLocalSearchParams, useRouter } from 'expo-router';
import {
  ArrowLeft,
  BookOpen,
  Bookmark,
  Clock3,
  FlaskConical,
  ListOrdered,
  PlayCircle,
  Search,
  Sparkles,
  SquareCheckBig,
  Target,
} from 'lucide-react-native';
import { getLessonBlockEyebrow, isExampleLessonBlock } from '@/lib/lessonBlocks';
import { BREAKPOINTS } from '@/lib/responsiveDesign';
import {
  getAppPreferences,
  getCustomPracticeQuestions,
  getLessonById,
  getLessons,
  toggleLessonBookmark,
} from '@/lib/repository';
import type { AppPreferences, Lesson, StructuredLessonBlock } from '@/types/database';
import { getLessonTheme } from '@/components/lesson/design';
import { collectLessonNotes, normalizeLessonContent } from '@/components/lesson/normalize';
import {
  LessonEmptyState,
  LessonHero,
  LessonLabSection,
  LessonNoteCard,
  LessonSectionRenderer,
} from '@/components/lesson/renderers';
import { AiTutorPanel } from '@/components/lesson/AiTutorPanel';
import { resolvePhysicsSimulation } from '@/components/lesson/simulations';
import type { TutorContext } from '@/lib/aiTutor';

type LessonTab = 'learn' | 'examples' | 'notes';

interface OutlineEntry {
  id: string;
  title: string;
  eyebrow: string;
}

/**
 * Redesigned lesson page following the StudyFlow teaching philosophy:
 *
 *  1. Learn the idea   -> textbook-style structured blocks, foundation first
 *  2. See it work      -> worked examples + interactive physics labs
 *  3. Test yourself    -> one-tap practice / test from the same screen
 *
 * The AI tutor travels with the learner: a docked panel on tablet/desktop
 * and a slide-up sheet on phones, so help is one tap away in every layout.
 */
export default function LessonDetailScreen() {
  const router = useRouter();
  const { lessonId } = useLocalSearchParams<{ lessonId: string }>();
  const systemScheme = useColorScheme();
  const { width } = useWindowDimensions();
  const insets = useSafeAreaInsets();

  const isTabletUp = width >= BREAKPOINTS.TABLET;
  const isDesktop = width >= BREAKPOINTS.DESKTOP;

  const [lesson, setLesson] = useState<Lesson | null>(null);
  const [preferences, setPreferences] = useState<AppPreferences | null>(null);
  const [isBookmarked, setIsBookmarked] = useState(false);
  const [topicQuestionCount, setTopicQuestionCount] = useState(0);
  const [topicLessons, setTopicLessons] = useState<Lesson[]>([]);
  const [activeTab, setActiveTab] = useState<LessonTab>('learn');
  const [tutorOpen, setTutorOpen] = useState(false);
  const [readProgress, setReadProgress] = useState(0);
  const [activeSectionId, setActiveSectionId] = useState<string | null>(null);

  const scrollRef = useRef<ScrollView>(null);
  const sectionOffsets = useRef<Record<string, number>>({});
  const sectionsHostY = useRef(0);
  const progressRef = useRef(0);
  const activeSectionRef = useRef<string | null>(null);

  useEffect(() => {
    if (!lessonId) return;

    void (async () => {
      const [prefs, lessonData] = await Promise.all([getAppPreferences(), getLessonById(lessonId)]);
      setPreferences(prefs);
      setLesson(lessonData);
      setIsBookmarked(Boolean(lessonData && (prefs.bookmarked_lesson_ids ?? []).includes(lessonData.id)));

      if (!lessonData) {
        setTopicLessons([]);
        setTopicQuestionCount(0);
        return;
      }

      const [allSubjectLessons, topicQuestions] = await Promise.all([
        getLessons(lessonData.subject),
        getCustomPracticeQuestions([lessonData.subject], [lessonData.topic], 'ALL', 50),
      ]);

      setTopicLessons(
        allSubjectLessons
          .filter((item) => item.topic === lessonData.topic)
          .sort((a, b) => a.title.localeCompare(b.title)),
      );
      setTopicQuestionCount(topicQuestions.length);
    })();
  }, [lessonId]);

  const resolvedTheme =
    preferences?.theme_preference === 'system'
      ? systemScheme === 'dark'
        ? 'dark'
        : 'light'
      : preferences?.theme_preference ?? 'dark';
  const isDark = resolvedTheme === 'dark';
  const theme = getLessonTheme(lesson, isDark);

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

  // Interactive physics lab: attach the simulation that matches this lesson
  // when the content does not already carry its own simulation block.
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

  const handleScroll = useCallback((event: NativeSyntheticEvent<NativeScrollEvent>) => {
    const { contentOffset, contentSize, layoutMeasurement } = event.nativeEvent;
    const max = Math.max(1, contentSize.height - layoutMeasurement.height);
    const progress = Math.min(1, Math.max(0, contentOffset.y / max));
    if (Math.abs(progress - progressRef.current) > 0.004) {
      progressRef.current = progress;
      setReadProgress(progress);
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
  }, []);

  const jumpToSection = useCallback((id: string) => {
    const offset = sectionOffsets.current[id];
    if (typeof offset === 'number') {
      scrollRef.current?.scrollTo({ y: Math.max(0, offset - 12), animated: true });
    }
  }, []);

  const recordSection = useCallback((id: string, y: number) => {
    sectionOffsets.current[id] = sectionsHostY.current + y;
  }, []);

  if (!lesson || !structuredContent) {
    return (
      <SafeAreaView style={[styles.safe, { backgroundColor: theme.screen }]}>
        <View style={styles.emptyWrap}>
          <Text style={[styles.emptyTitle, { color: theme.text }]}>Lesson unavailable</Text>
          <TouchableOpacity
            style={[styles.emptyBtn, { backgroundColor: theme.accent }]}
            onPress={() => router.back()}
            activeOpacity={0.88}
          >
            <Text style={styles.emptyBtnText}>Back</Text>
          </TouchableOpacity>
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

  /* Build the section sequence (Learn tab gets the interactive lab injected
     right before revision, so the flow stays: idea -> model -> practice). */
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

  const heroBlock = (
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
  );

  const pathStrip = (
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
  );

  const tabRow = (
    <View style={[styles.tabRow, { backgroundColor: theme.shell, borderColor: theme.border }]}>
      {availableTabs.map((tab) => {
        const active = tab === activeTab;
        const label = tab.charAt(0).toUpperCase() + tab.slice(1);
        return (
          <TouchableOpacity
            key={tab}
            style={[styles.tabBtn, active && { backgroundColor: theme.accentSoft }]}
            onPress={() => setActiveTab(tab)}
            activeOpacity={0.88}
          >
            <Text style={[styles.tabText, { color: active ? theme.accent : theme.muted }]}>{label}</Text>
          </TouchableOpacity>
        );
      })}
    </View>
  );

  const metaStrip = (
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
  );

  const sectionsBlock =
    activeTab === 'notes' ? (
      <LessonNoteCard notes={noteLines} theme={theme} />
    ) : sectionNodes.length > 0 ? (
      <View
        style={styles.sectionsHost}
        onLayout={(event) => {
          sectionsHostY.current = event.nativeEvent.layout.y;
        }}
      >
        {sectionNodes.map((section) => (
          <View
            key={section.id}
            onLayout={(event) => recordSection(section.id, event.nativeEvent.layout.y)}
          >
            {section.node}
          </View>
        ))}
      </View>
    ) : (
      <LessonEmptyState theme={theme} message="This lesson does not have material in this tab yet." />
    );

  const nextStepCard = (
    <View style={[styles.topicActionCard, { backgroundColor: theme.card, borderColor: theme.border }]}>
      <View style={styles.topicActionHeader}>
        <View style={styles.topicActionCopy}>
          <Text style={[styles.topicActionTitle, { color: theme.text }]}>Test yourself</Text>
          <Text style={[styles.topicActionSub, { color: theme.muted }]}>
            {topicQuestionCount} topic question{topicQuestionCount === 1 ? '' : 's'} ready — the last step of this lesson
          </Text>
        </View>
      </View>
      <View style={styles.topicActionButtons}>
        <TouchableOpacity
          style={[styles.secondaryActionBtn, { backgroundColor: theme.shellRaised, borderColor: theme.border }]}
          onPress={() =>
            router.push({
              pathname: '/learn/session/[lessonId]',
              params: { lessonId: lesson.id, mode: 'practice' },
            } as any)
          }
          activeOpacity={0.88}
        >
          <PlayCircle size={16} color={theme.text} strokeWidth={2.2} />
          <Text style={[styles.secondaryActionText, { color: theme.text }]}>Practice</Text>
        </TouchableOpacity>
        <TouchableOpacity
          style={[styles.primaryActionBtn, { backgroundColor: theme.accentStrong }]}
          onPress={() =>
            router.push({
              pathname: '/learn/session/[lessonId]',
              params: { lessonId: lesson.id, mode: 'test' },
            } as any)
          }
          activeOpacity={0.88}
        >
          <SquareCheckBig size={16} color="#FFFFFF" strokeWidth={2.2} />
          <Text style={styles.primaryActionText}>Test</Text>
        </TouchableOpacity>
      </View>
    </View>
  );

  const footerNav = (
    <View style={[styles.footerNavRow, { backgroundColor: theme.shell, borderColor: theme.border }]}>
      <TouchableOpacity
        style={[styles.footerBtn, { backgroundColor: theme.shellRaised, borderColor: theme.border }]}
        onPress={() => {
          if (previousLesson) {
            router.replace(`/learn/${previousLesson.id}` as any);
          } else {
            router.back();
          }
        }}
        activeOpacity={0.88}
      >
        <ArrowLeft size={16} color={theme.text} strokeWidth={2.2} />
        <Text style={[styles.footerBtnText, { color: theme.text }]}>Previous</Text>
      </TouchableOpacity>
      <View style={styles.footerProgress}>
        <Clock3 size={15} color={theme.muted} strokeWidth={2.2} />
        <Text style={[styles.footerProgressText, { color: theme.text }]}>{lessonCountLabel}</Text>
      </View>
      <TouchableOpacity
        style={[styles.footerPrimaryBtn, { backgroundColor: theme.accentStrong }]}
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
        activeOpacity={0.88}
      >
        <Text style={styles.footerPrimaryBtnText}>Next</Text>
      </TouchableOpacity>
    </View>
  );

  const outlineCard =
    outlineEntries.length > 0 ? (
      <View style={[styles.outlineCard, { backgroundColor: theme.card, borderColor: theme.border }]}>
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
                style={[
                  styles.outlineItem,
                  active && { backgroundColor: theme.accentSoft, borderColor: `${theme.accent}44` },
                ]}
                onPress={() => jumpToSection(entry.id)}
                activeOpacity={0.85}
              >
                <View
                  style={[
                    styles.outlineIndex,
                    { backgroundColor: active ? theme.accent : theme.shellRaised, borderColor: active ? theme.accent : theme.border },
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
      </View>
    ) : null;

  /* ------------------------------------------------------------------ */
  /*  Header                                                             */
  /* ------------------------------------------------------------------ */

  const header = (
    <View style={[styles.topBar, { backgroundColor: theme.shell, borderBottomColor: theme.border }]}>
      <View style={[styles.topBarInner, isDesktop && styles.topBarInnerDesktop]}>
        <TouchableOpacity
          style={[styles.iconBtn, { backgroundColor: theme.shellRaised, borderColor: theme.border }]}
          onPress={() => router.back()}
          activeOpacity={0.88}
          accessibilityLabel="Back"
        >
          <ArrowLeft size={20} color={theme.text} strokeWidth={2.1} />
        </TouchableOpacity>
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
            <TouchableOpacity
              style={[styles.iconBtn, { backgroundColor: theme.accentSoft, borderColor: `${theme.accent}44` }]}
              onPress={() => setTutorOpen(true)}
              activeOpacity={0.88}
              accessibilityLabel="Open AI tutor"
            >
              <Sparkles size={18} color={theme.accent} strokeWidth={2.1} />
            </TouchableOpacity>
          ) : null}
          <TouchableOpacity
            style={[styles.iconBtn, { backgroundColor: theme.shellRaised, borderColor: theme.border }]}
            onPress={() => router.push('/search' as any)}
            activeOpacity={0.88}
            accessibilityLabel="Search"
          >
            <Search size={18} color={theme.text} strokeWidth={2.1} />
          </TouchableOpacity>
          <TouchableOpacity
            style={[styles.iconBtn, { backgroundColor: theme.shellRaised, borderColor: theme.border }]}
            onPress={() => void handleToggleBookmark()}
            activeOpacity={0.88}
            accessibilityLabel="Bookmark lesson"
          >
            <Bookmark
              size={18}
              color={isBookmarked ? theme.accent : theme.text}
              fill={isBookmarked ? theme.accent : 'transparent'}
              strokeWidth={2.1}
            />
          </TouchableOpacity>
        </View>
      </View>
      <View style={[styles.readProgressTrack, { backgroundColor: theme.border }]}>
        <View style={[styles.readProgressFill, { backgroundColor: theme.accent, width: `${readProgress * 100}%` }]} />
      </View>
    </View>
  );

  /* ------------------------------------------------------------------ */
  /*  Main column (shared across layouts)                                */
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
        {sectionsBlock}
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
                width: isDesktop ? 392 : 336,
                borderLeftColor: theme.border,
                backgroundColor: theme.shell,
              },
            ]}
          >
            <View style={styles.sidebarTutor}>
              {tutorContext ? <AiTutorPanel theme={theme} context={tutorContext} fillHeight /> : null}
            </View>
            <ScrollView style={styles.sidebarBottom} contentContainerStyle={styles.sidebarBottomContent} showsVerticalScrollIndicator={false}>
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

      {!isTabletUp ? (
        <>
          <TouchableOpacity
            style={[styles.tutorFab, { backgroundColor: theme.accentStrong, shadowColor: theme.shadow, bottom: 22 + insets.bottom }]}
            onPress={() => setTutorOpen(true)}
            activeOpacity={0.9}
            accessibilityLabel="Open AI tutor"
          >
            <Sparkles size={18} color="#FFFFFF" strokeWidth={2.2} />
            <Text style={styles.tutorFabText}>Tutor</Text>
          </TouchableOpacity>

          <Modal visible={tutorOpen} animationType="slide" transparent onRequestClose={() => setTutorOpen(false)}>
            <View style={styles.tutorModalBackdrop}>
              <TouchableOpacity style={styles.tutorModalDismiss} activeOpacity={1} onPress={() => setTutorOpen(false)} />
              <View style={[styles.tutorSheet, { backgroundColor: theme.shell, borderColor: theme.border }]}>
                {tutorOpen && tutorContext ? (
                  <AiTutorPanel theme={theme} context={tutorContext} onClose={() => setTutorOpen(false)} fillHeight />
                ) : null}
              </View>
            </View>
          </Modal>
        </>
      ) : null}
    </SafeAreaView>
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
    maxWidth: 1440,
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
  },
  iconBtn: {
    width: 40,
    height: 40,
    borderRadius: 14,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  readProgressTrack: {
    height: 2.5,
    width: '100%',
  },
  readProgressFill: {
    height: '100%',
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
    maxWidth: 860,
  },
  contentDesktop: {
    maxWidth: 780,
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
  tabRow: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 6,
    borderWidth: 1,
    borderRadius: 18,
    gap: 6,
  },
  tabBtn: {
    flex: 1,
    minHeight: 40,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 10,
  },
  tabText: {
    fontSize: 13,
    fontWeight: '800',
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
  sectionsHost: {
    gap: 14,
  },
  outlineCard: {
    borderWidth: 1,
    borderRadius: 20,
    padding: 12,
    gap: 10,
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
  topicActionCard: {
    borderWidth: 1,
    borderRadius: 24,
    padding: 16,
    gap: 14,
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
  secondaryActionBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    borderWidth: 1,
    borderRadius: 16,
    paddingVertical: 14,
  },
  secondaryActionText: {
    fontSize: 14,
    fontWeight: '800',
  },
  primaryActionBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    borderRadius: 16,
    paddingVertical: 14,
  },
  primaryActionText: {
    color: '#FFFFFF',
    fontSize: 14,
    fontWeight: '800',
  },
  footerNavRow: {
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1,
    borderRadius: 22,
    padding: 10,
    gap: 10,
  },
  footerBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    borderWidth: 1,
    borderRadius: 16,
    paddingVertical: 14,
  },
  footerBtnText: {
    fontSize: 14,
    fontWeight: '800',
  },
  footerPrimaryBtn: {
    flex: 1,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 14,
  },
  footerPrimaryBtnText: {
    color: '#FFFFFF',
    fontSize: 14,
    fontWeight: '800',
  },
  footerProgress: {
    minWidth: 88,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 4,
  },
  footerProgressText: {
    fontSize: 12,
    fontWeight: '700',
  },
  tutorFab: {
    position: 'absolute',
    right: 16,
    bottom: 22,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 7,
    borderRadius: 999,
    paddingHorizontal: 16,
    paddingVertical: 13,
    shadowOpacity: 0.35,
    shadowRadius: 14,
    shadowOffset: { width: 0, height: 8 },
    elevation: 8,
  },
  tutorFabText: {
    color: '#FFFFFF',
    fontSize: 13.5,
    fontWeight: '800',
  },
  tutorModalBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(2, 6, 23, 0.55)',
    justifyContent: 'flex-end',
  },
  tutorModalDismiss: {
    flex: 1,
  },
  tutorSheet: {
    height: '84%',
    borderTopLeftRadius: 26,
    borderTopRightRadius: 26,
    borderWidth: 1,
    overflow: 'hidden',
    paddingTop: 4,
  },
  emptyWrap: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 24,
    gap: 12,
  },
  emptyTitle: {
    fontSize: 22,
    fontWeight: '800',
  },
  emptyBtn: {
    borderRadius: 16,
    paddingHorizontal: 18,
    paddingVertical: 12,
  },
  emptyBtnText: {
    color: '#FFFFFF',
    fontSize: 15,
    fontWeight: '800',
  },
});
