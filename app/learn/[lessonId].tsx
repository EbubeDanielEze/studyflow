import { useEffect, useMemo, useState } from 'react';
import { ScrollView, StyleSheet, Text, TouchableOpacity, View, useColorScheme } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { ArrowLeft, Bookmark, Clock3, PlayCircle, Search, SquareCheckBig } from 'lucide-react-native';
import { isExampleLessonBlock, isVisualLessonBlock } from '@/lib/lessonBlocks';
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
  LessonNoteCard,
  LessonSectionRenderer,
} from '@/components/lesson/renderers';

type LessonTab = 'learn' | 'examples' | 'notes';

export default function LessonDetailScreen() {
  const router = useRouter();
  const { lessonId } = useLocalSearchParams<{ lessonId: string }>();
  const systemScheme = useColorScheme();
  const [lesson, setLesson] = useState<Lesson | null>(null);
  const [preferences, setPreferences] = useState<AppPreferences | null>(null);
  const [isBookmarked, setIsBookmarked] = useState(false);
  const [topicQuestionCount, setTopicQuestionCount] = useState(0);
  const [topicLessons, setTopicLessons] = useState<Lesson[]>([]);
  const [activeTab, setActiveTab] = useState<LessonTab>('learn');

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
          .sort((a, b) => a.title.localeCompare(b.title))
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
  const noteLines = useMemo(() => (structuredContent ? collectLessonNotes(structuredContent) : []), [structuredContent]);

  const visualBlocks = useMemo(
    () => (structuredContent?.blocks ?? []).filter((block) => isVisualLessonBlock(block)),
    [structuredContent]
  );
  const exampleBlocks = useMemo(
    () => (structuredContent?.blocks ?? []).filter((block) => isExampleLessonBlock(block)),
    [structuredContent]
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

  const orderedTopicLessons = useMemo(
    () =>
      topicLessons.length > 0
        ? topicLessons
        : lesson
          ? [lesson]
          : [],
    [lesson, topicLessons]
  );
  const currentLessonIndex = useMemo(
    () => orderedTopicLessons.findIndex((item) => item.id === lesson?.id),
    [lesson?.id, orderedTopicLessons]
  );
  const previousLesson = currentLessonIndex > 0 ? orderedTopicLessons[currentLessonIndex - 1] : null;
  const nextLesson = currentLessonIndex >= 0 && currentLessonIndex < orderedTopicLessons.length - 1 ? orderedTopicLessons[currentLessonIndex + 1] : null;
  const lessonPosition = currentLessonIndex >= 0 ? currentLessonIndex + 1 : 1;
  const topicProgressPercent =
    structuredContent?.meta?.progress_percent ??
    (orderedTopicLessons.length > 0 ? Math.round((lessonPosition / orderedTopicLessons.length) * 100) : null);

  async function handleToggleBookmark() {
    if (!lesson) return;
    const next = await toggleLessonBookmark(lesson.id);
    setIsBookmarked(next);
  }

  function renderSections(blocks: StructuredLessonBlock[]) {
    return blocks.length > 0 ? (
      blocks.map((block, index) => <LessonSectionRenderer key={block.id} block={block} index={index} theme={theme} />)
    ) : (
      <LessonEmptyState
        theme={theme}
        message="This lesson does not have material in this tab yet."
      />
    );
  }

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

  const tabBlocks = activeTab === 'examples' ? exampleBlocks : structuredContent.blocks;
  const chapterLabel = structuredContent.meta?.chapter_subtitle ?? lesson.topic;
  const readingDensity = structuredContent.blocks.length;
  const lessonCountLabel = structuredContent.meta?.lesson_count ? `${lessonPosition} of ${structuredContent.meta.lesson_count}` : `${lessonPosition} of ${orderedTopicLessons.length || 1}`;
  const topSubtitle = structuredContent.meta?.chapter_title ?? chapterLabel;

  return (
    <SafeAreaView style={[styles.safe, { backgroundColor: theme.screen }]}>
      <View style={[styles.topBar, { backgroundColor: theme.shell, borderBottomColor: theme.border }]}>
        <TouchableOpacity
          style={[styles.iconBtn, { backgroundColor: theme.shellRaised, borderColor: theme.border }]}
          onPress={() => router.back()}
          activeOpacity={0.88}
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
          <TouchableOpacity
            style={[styles.iconBtn, { backgroundColor: theme.shellRaised, borderColor: theme.border }]}
            onPress={() => router.push('/search' as any)}
            activeOpacity={0.88}
          >
            <Search size={18} color={theme.text} strokeWidth={2.1} />
          </TouchableOpacity>
          <TouchableOpacity
            style={[styles.iconBtn, { backgroundColor: theme.shellRaised, borderColor: theme.border }]}
            onPress={() => void handleToggleBookmark()}
            activeOpacity={0.88}
          >
            <Bookmark size={18} color={isBookmarked ? theme.accent : theme.text} fill={isBookmarked ? theme.accent : 'transparent'} strokeWidth={2.1} />
          </TouchableOpacity>
        </View>
      </View>

      <ScrollView style={styles.scroll} contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false}>
        <View style={styles.content}>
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

          <View style={[styles.lessonMetaStrip, { backgroundColor: theme.cardAlt, borderColor: theme.border }]}>
            <View style={styles.lessonMetaItem}>
              <Text style={[styles.lessonMetaLabel, { color: theme.muted }]}>Track</Text>
              <Text style={[styles.lessonMetaValue, { color: theme.text }]}>{chapterLabel}</Text>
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

          {activeTab === 'notes' ? <LessonNoteCard notes={noteLines} theme={theme} /> : renderSections(tabBlocks)}

          <View style={[styles.topicActionCard, { backgroundColor: theme.card, borderColor: theme.border }]}>
            <View style={styles.topicActionHeader}>
              <View style={styles.topicActionCopy}>
                <Text style={[styles.topicActionTitle, { color: theme.text }]}>Next step</Text>
                <Text style={[styles.topicActionSub, { color: theme.muted }]}>
                  {topicQuestionCount} topic question{topicQuestionCount === 1 ? '' : 's'} ready for this curriculum path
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
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: {
    flex: 1,
  },
  topBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 14,
    paddingVertical: 12,
    borderBottomWidth: 1,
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
  scroll: {
    flex: 1,
  },
  scrollContent: {
    paddingBottom: 24,
  },
  content: {
    paddingHorizontal: 14,
    paddingTop: 14,
    gap: 14,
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
