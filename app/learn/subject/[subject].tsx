import { useCallback, useEffect, useMemo, useState } from 'react';
import { ScrollView, StyleSheet, Text, TouchableOpacity, View, useColorScheme } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { LinearGradient } from 'expo-linear-gradient';
import { useFocusEffect, useLocalSearchParams, useRouter } from 'expo-router';
import {
  ArrowLeft,
  Atom,
  BookOpen,
  BookText,
  Bookmark,
  BrainCircuit,
  Check,
  ChevronDown,
  ChevronRight,
  Cpu,
  FlaskConical,
  GraduationCap,
  Leaf,
  Microscope,
  NotebookTabs,
  Search,
  SquareFunction,
} from 'lucide-react-native';
import { compareLessonsByCurriculum } from '@/lib/catalogLessons';
import { getAppPreferences, getLessons } from '@/lib/repository';
import { SUBJECTS } from '@/types/database';
import type { AppPreferences, Lesson, Subject } from '@/types/database';

const SUBJECT_ICONS: Record<Subject, typeof SquareFunction> = {
  mathematics: SquareFunction,
  english: BookOpen,
  igbo: NotebookTabs,
  computer_science: Cpu,
  physics: Atom,
  chemistry: FlaskConical,
  biology: Microscope,
  agricultural_science: Leaf,
  economics: BrainCircuit,
  geography: GraduationCap,
  government: BookText,
  civic_education: BookText,
  literature: BookOpen,
  commerce: BookText,
  accounting: BookText,
  christian_religious_studies: GraduationCap,
};

export default function SubjectLearningScreen() {
  const { subject } = useLocalSearchParams<{ subject: Subject }>();
  const router = useRouter();
  const systemScheme = useColorScheme();
  const [preferences, setPreferences] = useState<AppPreferences | null>(null);
  const [lessons, setLessons] = useState<Lesson[]>([]);
  const [openTopics, setOpenTopics] = useState<Record<string, boolean>>({});
  const [activeView, setActiveView] = useState<'topics' | 'bookmarks'>('topics');

  const loadData = useCallback(async () => {
    if (!subject) return;
    const [prefs, subjectLessons] = await Promise.all([getAppPreferences(), getLessons(subject)]);
    setPreferences(prefs);
    setLessons(subjectLessons);
    setOpenTopics((prev) => {
      if (Object.keys(prev).length > 0) return prev;
      const firstTopic = subjectLessons[0]?.topic;
      return firstTopic ? { [firstTopic]: true } : {};
    });
  }, [subject]);

  useEffect(() => {
    void loadData();
  }, [loadData]);

  useFocusEffect(
    useCallback(() => {
      void loadData();
    }, [loadData])
  );

  const resolvedTheme =
    preferences?.theme_preference === 'system'
      ? systemScheme === 'dark'
        ? 'dark'
        : 'light'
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
      }
    : {
        screen: '#EEF4FB',
        card: '#FFFFFF',
        cardSoft: '#F8FAFC',
        text: '#0F172A',
        muted: '#64748B',
        border: '#D9E2EC',
      };

  const subjectInfo = SUBJECTS.find((item) => item.key === subject);
  const SubjectIcon = subject ? SUBJECT_ICONS[subject] ?? BookText : BookText;
  const bookmarkedSet = new Set(preferences?.bookmarked_lesson_ids ?? []);
  const topicGroups = useMemo(() => {
    const lessonMap = new Map<string, Lesson[]>();
    lessons.forEach((lesson) => {
      const current = lessonMap.get(lesson.topic) ?? [];
      current.push(lesson);
      lessonMap.set(lesson.topic, current);
    });

    const orderedTopics = Array.from(lessonMap.keys()).sort((a, b) => a.localeCompare(b));

    return orderedTopics.map((topic) => {
      const topicLessons = (lessonMap.get(topic) ?? []).sort(compareLessonsByCurriculum);
      const completion =
        topicLessons.length > 0
          ? Math.round((topicLessons.filter((lesson) => bookmarkedSet.has(lesson.id)).length / topicLessons.length) * 100)
          : 0;
      return { topic, lessons: topicLessons, completion };
    });
  }, [bookmarkedSet, lessons, subject]);

  const totalCompletion =
    topicGroups.length > 0
      ? Math.round((topicGroups.filter((group) => group.completion > 0).length / topicGroups.length) * 100)
      : 0;
  const nextLesson = lessons.find((lesson) => !bookmarkedSet.has(lesson.id)) ?? lessons[0] ?? null;
  const bookmarkedLessons = lessons.filter((item) => bookmarkedSet.has(item.id));

  return (
    <SafeAreaView style={[styles.safe, { backgroundColor: colors.screen }]}>
      <ScrollView style={styles.scroll} contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false}>
        <View style={styles.topBar}>
          <TouchableOpacity style={[styles.topBtn, { backgroundColor: colors.card, borderColor: colors.border }]} onPress={() => router.back()} activeOpacity={0.88}>
            <ArrowLeft size={18} color={colors.text} strokeWidth={2.2} />
          </TouchableOpacity>
          <Text style={[styles.screenTitle, { color: colors.text }]}>{subjectInfo?.label ?? 'Subject'}</Text>
          <TouchableOpacity
            style={[styles.topBtn, { backgroundColor: colors.card, borderColor: colors.border }]}
            onPress={() => router.push({ pathname: '/search', params: { scope: 'subject', subject } } as any)}
            activeOpacity={0.88}
          >
            <Search size={18} color={colors.text} strokeWidth={2.2} />
          </TouchableOpacity>
        </View>

        <LinearGradient colors={['#7C3AED', '#A855F7']} style={styles.heroCard}>
          <View style={styles.heroContent}>
            <View style={styles.heroTopRow}>
              <View style={styles.heroBody}>
                <Text style={styles.heroTitle}>{subjectInfo?.label ?? 'Subject'}</Text>
                <Text style={styles.heroMeta}>{`${topicGroups.length} Chapters • ${totalCompletion}% Completed`}</Text>
              </View>
              <View style={styles.heroIconTile}>
                <SubjectIcon size={28} color="#FFFFFF" strokeWidth={2.2} />
              </View>
            </View>
            <View style={styles.heroTrack}>
              <View style={[styles.heroFill, { width: `${totalCompletion}%` }]} />
            </View>
            <TouchableOpacity
              style={styles.heroContinue}
              onPress={() => {
                if (nextLesson) router.push(`/learn/${nextLesson.id}` as any);
              }}
              activeOpacity={0.88}
            >
              <Text style={styles.heroContinueText}>Continue Learning</Text>
              <ChevronRight size={16} color="#FFFFFF" strokeWidth={2.2} />
            </TouchableOpacity>
          </View>
        </LinearGradient>

        <View style={styles.tabRow}>
          <TouchableOpacity style={activeView === 'topics' ? styles.tabChipActive : styles.tabChip} onPress={() => setActiveView('topics')} activeOpacity={0.88}>
            <Text style={activeView === 'topics' ? styles.tabActive : [styles.tabMuted, { color: colors.muted }]}>Chapters</Text>
          </TouchableOpacity>
          <TouchableOpacity style={activeView === 'bookmarks' ? styles.tabChipActive : styles.tabChip} onPress={() => setActiveView('bookmarks')} activeOpacity={0.88}>
            <Text style={activeView === 'bookmarks' ? styles.tabActive : [styles.tabMuted, { color: colors.muted }]}>Bookmarks</Text>
          </TouchableOpacity>
        </View>

        {activeView === 'topics' ? (
        <View style={styles.topicStack}>
          {topicGroups.map((group, index) => {
            const open = !!openTopics[group.topic];
            const accent = subjectInfo?.color ?? '#8B5CF6';
            return (
              <View key={group.topic} style={[styles.topicCard, { backgroundColor: colors.card, borderColor: open ? `${accent}66` : colors.border }]}>
                <TouchableOpacity
                  style={styles.topicHeader}
                  onPress={() => setOpenTopics((prev) => ({ ...prev, [group.topic]: !prev[group.topic] }))}
                  activeOpacity={0.9}
                >
                  <View style={styles.topicMain}>
                    <View style={[styles.topicIcon, { backgroundColor: `${accent}18` }]}>
                      <Bookmark size={18} color={accent} strokeWidth={2.1} />
                    </View>
                    <View style={styles.topicBody}>
                      <Text style={[styles.topicTitle, { color: colors.text }]}>{group.topic}</Text>
                      <Text style={[styles.topicMeta, { color: colors.muted }]}>{group.lessons.length} Subtopics</Text>
                      <View style={[styles.topicTrack, { backgroundColor: `${accent}22` }]}>
                        <View style={[styles.topicFill, { width: `${group.completion}%`, backgroundColor: accent }]} />
                      </View>
                    </View>
                  </View>

                  <View style={styles.topicRight}>
                    <View style={[styles.progressRing, { borderColor: `${accent}22` }]}>
                      <View
                        style={[
                          styles.progressRingArc,
                          {
                            borderTopColor: accent,
                            borderRightColor: accent,
                            transform: [{ rotate: `${Math.max(10, group.completion * 3.6)}deg` }],
                          },
                        ]}
                      />
                      <Text style={[styles.progressRingText, { color: colors.text }]}>{group.completion}%</Text>
                    </View>
                    {open ? (
                      <ChevronDown size={18} color={colors.muted} strokeWidth={2.2} />
                    ) : (
                      <ChevronRight size={18} color={colors.muted} strokeWidth={2.2} />
                    )}
                  </View>
                </TouchableOpacity>

                {open ? (
                  <View style={styles.lessonList}>
                    {group.lessons.map((lesson) => {
                      const completed = bookmarkedSet.has(lesson.id);
                      return (
                        <TouchableOpacity
                          key={lesson.id}
                          style={[
                            styles.lessonRow,
                            {
                              backgroundColor: completed ? `${accent}12` : colors.cardSoft,
                              borderColor: completed ? `${accent}33` : colors.border,
                            },
                          ]}
                          onPress={() => router.push(`/learn/${lesson.id}` as any)}
                          activeOpacity={0.9}
                        >
                          <View style={[styles.lessonBullet, completed ? styles.lessonBulletDone : { borderColor: colors.muted }]}>
                            {completed ? <Check size={12} color="#22C55E" strokeWidth={2.8} /> : null}
                          </View>
                          <View style={styles.lessonBody}>
                            <Text style={[styles.lessonTitle, { color: completed ? accent : colors.text }]}>
                              {lesson.title}
                            </Text>
                            <Text style={[styles.lessonSummary, { color: colors.muted }]} numberOfLines={2}>
                              {lesson.summary}
                            </Text>
                          </View>
                          {completed ? <Check size={16} color="#22C55E" strokeWidth={2.6} /> : null}
                          <ChevronRight size={16} color={colors.muted} strokeWidth={2.2} />
                        </TouchableOpacity>
                      );
                    })}
                  </View>
                ) : null}
              </View>
            );
          })}
        </View>
        ) : (
          <View style={styles.bookmarkTopicStack}>
            {bookmarkedLessons.length > 0 ? (
              bookmarkedLessons.map((lesson) => (
                <TouchableOpacity
                  key={`bookmarked-${lesson.id}`}
                  style={[styles.bookmarkCard, { backgroundColor: colors.card, borderColor: colors.border }]}
                  onPress={() => router.push(`/learn/${lesson.id}` as any)}
                  activeOpacity={0.9}
                >
                  <View style={styles.bookmarkCardBody}>
                    <Text style={[styles.bookmarkCardTitle, { color: colors.text }]} numberOfLines={1}>
                      {lesson.title}
                    </Text>
                    <Text style={[styles.bookmarkCardSub, { color: colors.muted }]} numberOfLines={1}>
                      {lesson.topic}
                    </Text>
                  </View>
                  <ChevronRight size={16} color={colors.muted} strokeWidth={2.2} />
                </TouchableOpacity>
              ))
            ) : (
              <View style={[styles.emptyBookmarkCard, { backgroundColor: colors.card, borderColor: colors.border }]}>
                <Text style={[styles.emptyBookmarkTitle, { color: colors.text }]}>No bookmarked lessons yet</Text>
                <Text style={[styles.emptyBookmarkText, { color: colors.muted }]}>
                  Save any lesson from this subject and it will appear here for quick return.
                </Text>
              </View>
            )}
          </View>
        )}

        {bookmarkedLessons.length > 0 && activeView === 'topics' ? (
          <View style={styles.bookmarkSection}>
            <Text style={[styles.bookmarkSectionTitle, { color: colors.text }]}>Bookmarked lessons</Text>
            <View style={styles.bookmarkList}>
              {bookmarkedLessons.slice(0, 3).map((lesson) => (
                <TouchableOpacity
                  key={`bookmark-${lesson.id}`}
                  style={[styles.bookmarkCard, { backgroundColor: colors.card, borderColor: colors.border }]}
                  onPress={() => router.push(`/learn/${lesson.id}` as any)}
                  activeOpacity={0.9}
                >
                  <View style={styles.bookmarkCardBody}>
                    <Text style={[styles.bookmarkCardTitle, { color: colors.text }]} numberOfLines={1}>
                      {lesson.title}
                    </Text>
                    <Text style={[styles.bookmarkCardSub, { color: colors.muted }]} numberOfLines={1}>
                      {lesson.topic}
                    </Text>
                  </View>
                  <ChevronRight size={16} color={colors.muted} strokeWidth={2.2} />
                </TouchableOpacity>
              ))}
            </View>
          </View>
        ) : null}
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1 },
  scroll: { flex: 1 },
  scrollContent: { padding: 16, paddingBottom: 28 },
  topBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 18,
  },
  topBtn: {
    width: 42,
    height: 42,
    borderRadius: 16,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  screenTitle: {
    fontSize: 22,
    fontWeight: '800',
  },
  heroCard: {
    borderRadius: 24,
    padding: 20,
    marginBottom: 18,
  },
  heroContent: {
    minHeight: 144,
    justifyContent: 'center',
  },
  heroTopRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    gap: 14,
    marginBottom: 18,
  },
  heroBody: {
    flex: 1,
    minWidth: 0,
  },
  heroTitle: {
    color: '#FFFFFF',
    fontSize: 26,
    fontWeight: '800',
    marginBottom: 6,
  },
  heroMeta: {
    color: 'rgba(255,255,255,0.78)',
    fontSize: 13,
  },
  heroIconTile: {
    width: 62,
    height: 62,
    borderRadius: 18,
    backgroundColor: 'rgba(255,255,255,0.14)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  heroTrack: {
    height: 6,
    borderRadius: 999,
    backgroundColor: 'rgba(255,255,255,0.2)',
    overflow: 'hidden',
    marginBottom: 14,
  },
  heroFill: {
    height: '100%',
    borderRadius: 999,
    backgroundColor: '#FFFFFF',
  },
  heroContinue: {
    alignSelf: 'flex-start',
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderRadius: 999,
    backgroundColor: 'rgba(255,255,255,0.14)',
  },
  heroContinueText: {
    color: '#FFFFFF',
    fontSize: 13,
    fontWeight: '800',
  },
  tabRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 18,
    marginBottom: 18,
    borderBottomWidth: 1,
    borderBottomColor: '#22314A',
  },
  tabChipActive: {
    paddingHorizontal: 10,
  },
  tabChip: {
    paddingHorizontal: 10,
  },
  tabActive: {
    color: '#A855F7',
    fontSize: 14,
    fontWeight: '800',
    borderBottomWidth: 2,
    borderBottomColor: '#A855F7',
    paddingBottom: 10,
  },
  tabMuted: {
    fontSize: 14,
    fontWeight: '700',
    paddingBottom: 10,
  },
  topicStack: {
    gap: 12,
  },
  topicCard: {
    borderRadius: 20,
    borderWidth: 1,
    padding: 14,
  },
  topicHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
  },
  topicMain: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    flex: 1,
    minWidth: 0,
  },
  topicIcon: {
    width: 44,
    height: 44,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  topicBody: {
    flex: 1,
    minWidth: 0,
  },
  topicTitle: {
    fontSize: 16,
    fontWeight: '800',
    marginBottom: 3,
  },
  topicMeta: {
    fontSize: 12,
    marginBottom: 8,
  },
  topicTrack: {
    height: 5,
    borderRadius: 999,
    overflow: 'hidden',
  },
  topicFill: {
    height: '100%',
    borderRadius: 999,
  },
  graphPill: {
    alignSelf: 'flex-start',
    marginTop: 10,
    borderWidth: 1,
    borderRadius: 999,
    paddingHorizontal: 10,
    paddingVertical: 5,
  },
  graphPillText: {
    fontSize: 11,
    fontWeight: '800',
  },
  topicRight: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  progressRing: {
    width: 56,
    height: 56,
    borderRadius: 28,
    borderWidth: 5,
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
    position: 'relative',
  },
  progressRingArc: {
    position: 'absolute',
    width: 56,
    height: 56,
    borderRadius: 28,
    borderWidth: 5,
    borderColor: 'transparent',
  },
  progressRingText: {
    fontSize: 11,
    fontWeight: '800',
  },
  lessonList: {
    marginTop: 14,
    gap: 10,
  },
  lessonRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    borderRadius: 18,
    borderWidth: 1,
    padding: 12,
  },
  lessonBullet: {
    width: 20,
    height: 20,
    borderRadius: 10,
    borderWidth: 1.5,
    alignItems: 'center',
    justifyContent: 'center',
  },
  lessonBulletDone: {
    borderColor: '#22C55E',
    backgroundColor: 'rgba(34,197,94,0.1)',
  },
  lessonBody: {
    flex: 1,
    minWidth: 0,
  },
  lessonTitle: {
    fontSize: 14,
    fontWeight: '700',
    marginBottom: 4,
  },
  lessonSummary: {
    fontSize: 12,
    lineHeight: 18,
  },
  bookmarkSection: {
    marginTop: 22,
  },
  bookmarkSectionTitle: {
    fontSize: 18,
    fontWeight: '800',
    marginBottom: 12,
  },
  bookmarkList: {
    gap: 10,
  },
  bookmarkTopicStack: {
    gap: 10,
  },
  graphTopicStack: {
    gap: 12,
  },
  graphTopicCard: {
    borderWidth: 1,
    borderRadius: 22,
    padding: 14,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
  },
  graphPreviewBox: {
    width: 82,
    height: 82,
    borderRadius: 18,
    borderWidth: 1,
    overflow: 'hidden',
    justifyContent: 'center',
    alignItems: 'center',
    position: 'relative',
  },
  graphPreviewCurve: {
    width: 54,
    height: 54,
    borderWidth: 2.5,
    borderTopLeftRadius: 24,
    borderBottomRightRadius: 24,
    borderTopRightRadius: 8,
    borderBottomLeftRadius: 8,
    transform: [{ rotate: '-28deg' }],
    opacity: 0.9,
  },
  graphPreviewPoint: {
    position: 'absolute',
    width: 8,
    height: 8,
    borderRadius: 4,
    right: 18,
    top: 20,
  },
  graphPreviewPointSecondary: {
    position: 'absolute',
    width: 7,
    height: 7,
    borderRadius: 3.5,
    left: 18,
    bottom: 24,
    opacity: 0.7,
  },
  graphTopicBody: {
    flex: 1,
    minWidth: 0,
  },
  graphTopicTitle: {
    fontSize: 17,
    fontWeight: '800',
    marginBottom: 4,
  },
  graphTopicSub: {
    fontSize: 13,
    lineHeight: 20,
    marginBottom: 10,
  },
  graphTopicMetaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
  },
  graphTopicMeta: {
    fontSize: 12,
    fontWeight: '700',
  },
  bookmarkCard: {
    borderWidth: 1,
    borderRadius: 18,
    padding: 14,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  bookmarkCardBody: {
    flex: 1,
    minWidth: 0,
  },
  bookmarkCardTitle: {
    fontSize: 15,
    fontWeight: '800',
    marginBottom: 3,
  },
  bookmarkCardSub: {
    fontSize: 12,
    lineHeight: 18,
  },
  emptyBookmarkCard: {
    borderWidth: 1,
    borderRadius: 20,
    padding: 18,
    gap: 8,
  },
  emptyBookmarkTitle: {
    fontSize: 16,
    fontWeight: '800',
  },
  emptyBookmarkText: {
    fontSize: 13,
    lineHeight: 21,
  },
});
