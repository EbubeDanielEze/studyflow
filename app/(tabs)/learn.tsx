import { useCallback, useEffect, useMemo, useState } from 'react';
import { ScrollView, StyleSheet, Text, TouchableOpacity, View, useColorScheme } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useFocusEffect, useRouter } from 'expo-router';
import {
  Atom,
  BookOpen,
  BookText,
  BrainCircuit,
  ChevronRight,
  Cpu,
  FlaskConical,
  GraduationCap,
  Leaf,
  Menu,
  Microscope,
  NotebookTabs,
  Search,
  SquareFunction,
} from 'lucide-react-native';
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

export default function LearnScreen() {
  const router = useRouter();
  const systemScheme = useColorScheme();
  const [preferences, setPreferences] = useState<AppPreferences | null>(null);
  const [lessons, setLessons] = useState<Lesson[]>([]);
  const [loadError, setLoadError] = useState<string | null>(null);

  const loadData = useCallback(async () => {
    setLoadError(null);
    try {
      const [prefs, allLessons] = await Promise.all([getAppPreferences(), getLessons()]);
      setPreferences(prefs);
      setLessons(allLessons);
    } catch {
      setLoadError('Lessons could not be loaded. Check your connection and try again.');
    }
  }, []);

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
        track: '#26364F',
      }
    : {
        screen: '#EEF4FB',
        card: '#FFFFFF',
        cardSoft: '#F8FAFC',
        text: '#0F172A',
        muted: '#64748B',
        border: '#D9E2EC',
        track: '#DCE5F0',
      };

  const enabledSubjects = preferences?.enabled_subjects ?? SUBJECTS.map((item) => item.key);
  const bookmarkedSet = new Set(preferences?.bookmarked_lesson_ids ?? []);

  const subjectCards = useMemo(() => {
    return SUBJECTS.filter((subject) => enabledSubjects.includes(subject.key))
      .map((subject) => {
        const subjectLessons = lessons.filter((lesson) => lesson.subject === subject.key);
        const topicSet = new Set(subjectLessons.map((lesson) => lesson.topic));
        const completedTopicSet = new Set(
          subjectLessons.filter((lesson) => bookmarkedSet.has(lesson.id)).map((lesson) => lesson.topic)
        );
        const total = topicSet.size;
        const completed = completedTopicSet.size;
        const completion = total > 0 ? Math.round((completed / total) * 100) : 0;
        return {
          ...subject,
          total,
          lessonUnits: subjectLessons.length,
          completion,
        };
      })
      .sort((a, b) => a.label.localeCompare(b.label));
  }, [bookmarkedSet, enabledSubjects, lessons]);

  const recentlyStudied = useMemo(() => {
    const bookmarkedLessons = lessons.filter((lesson) => bookmarkedSet.has(lesson.id));
    const source = bookmarkedLessons.length > 0 ? bookmarkedLessons : lessons.slice(0, 2);
    return source.slice(0, 2).map((lesson) => {
      const subject = SUBJECTS.find((item) => item.key === lesson.subject);
      const topicLessons = lessons.filter((item) => item.subject === lesson.subject && item.topic === lesson.topic);
      const completion =
        topicLessons.length > 0
          ? Math.round((topicLessons.filter((item) => bookmarkedSet.has(item.id)).length / topicLessons.length) * 100)
          : 0;
      return {
        lesson,
        subject,
        completion,
      };
    });
  }, [bookmarkedSet, lessons]);

  return (
    <SafeAreaView style={[styles.safe, { backgroundColor: colors.screen }]}>
      <ScrollView style={styles.scroll} contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false}>
        {loadError ? <View style={styles.errorBanner}><Text style={styles.errorBannerText}>{loadError}</Text><TouchableOpacity onPress={() => void loadData()}><Text style={styles.errorRetryText}>Retry</Text></TouchableOpacity></View> : null}
        <View style={styles.topBar}>
          <TouchableOpacity style={[styles.topBtn, { backgroundColor: colors.card, borderColor: colors.border }]} activeOpacity={0.88}>
            <Menu size={18} color={colors.text} strokeWidth={2.2} />
          </TouchableOpacity>
          <Text style={[styles.screenTitle, { color: colors.text }]}>Learn</Text>
          <TouchableOpacity
            style={[styles.topBtn, { backgroundColor: colors.card, borderColor: colors.border }]}
            onPress={() => router.push({ pathname: '/search', params: { scope: 'learn' } } as any)}
            activeOpacity={0.88}
          >
            <Search size={18} color={colors.text} strokeWidth={2.2} />
          </TouchableOpacity>
        </View>

        <View style={styles.sectionHeader}>
          <Text style={[styles.sectionTitle, { color: colors.text }]}>Choose a Subject</Text>
          <Text style={[styles.sectionCaption, { color: colors.muted }]}>Choose a subject to start learning.</Text>
        </View>

        <View style={styles.subjectList}>
          {subjectCards.map((subject) => {
            const Icon = SUBJECT_ICONS[subject.key] ?? BookText;
            return (
              <TouchableOpacity
                key={subject.key}
                style={[styles.subjectCard, { backgroundColor: colors.card, borderColor: colors.border }]}
                onPress={() => router.push(`/learn/subject/${subject.key}` as any)}
                activeOpacity={0.9}
              >
                <View style={[styles.subjectIconWrap, { backgroundColor: `${subject.color}18` }]}>
                  <Icon size={22} color={subject.color} strokeWidth={2.2} />
                </View>

                <View style={styles.subjectBody}>
                  <Text style={[styles.subjectTitle, { color: colors.text }]}>{subject.label}</Text>
                  <Text style={[styles.subjectSub, { color: colors.muted }]}>
                    {subject.key === 'computer_science'
                      ? 'Build logic, systems, and digital confidence'
                      : subject.key === 'physics'
                        ? 'Understand the physical world'
                        : subject.key === 'chemistry'
                          ? 'Discover substances and reactions'
                          : subject.key === 'biology'
                            ? 'Study living systems and processes'
                            : subject.key === 'english'
                              ? 'Improve your reading and writing'
                              : subject.key === 'mathematics'
                                ? 'Explore numbers, patterns, and shapes'
                                : `Study ${subject.label.toLowerCase()} with guided lessons`}
                  </Text>
                  <View style={styles.subjectMetaRow}>
                  <Text style={[styles.subjectMeta, { color: colors.muted }]}>{`${subject.total} Topics`}</Text>
                    <Text style={[styles.subjectMetaPercent, { color: colors.text }]}>{subject.completion}%</Text>
                  </View>
                  <View style={[styles.progressTrack, { backgroundColor: colors.track }]}>
                    <View style={[styles.progressFill, { width: `${subject.completion}%`, backgroundColor: subject.color }]} />
                  </View>
                </View>

                <ChevronRight size={18} color={colors.muted} strokeWidth={2.2} />
              </TouchableOpacity>
            );
          })}
        </View>

        <View style={[styles.recentHeader, recentlyStudied.length === 0 && styles.recentHeaderCollapsed]}>
          <Text style={[styles.recentTitle, { color: colors.text }]}>Recently Studied</Text>
          {recentlyStudied.length > 0 ? (
            <TouchableOpacity onPress={() => router.push('/review')} activeOpacity={0.88}>
              <Text style={styles.seeAll}>See all</Text>
            </TouchableOpacity>
          ) : null}
        </View>

        <View style={styles.recentList}>
          {recentlyStudied.map(({ lesson, subject, completion }) => {
            const Icon = subject ? SUBJECT_ICONS[subject.key] : BookText;
            const accent = subject?.color ?? '#7C3AED';
            return (
              <TouchableOpacity
                key={lesson.id}
                style={[styles.recentCard, { backgroundColor: colors.card, borderColor: colors.border }]}
                onPress={() => router.push(`/learn/${lesson.id}` as any)}
                activeOpacity={0.9}
              >
                <View style={[styles.recentIconWrap, { backgroundColor: `${accent}18` }]}>
                  <Icon size={20} color={accent} strokeWidth={2.2} />
                </View>
                <View style={styles.recentBody}>
                  <Text style={[styles.recentLessonTitle, { color: colors.text }]} numberOfLines={1}>
                    {lesson.title}
                  </Text>
                  <Text style={[styles.recentLessonSub, { color: colors.muted }]} numberOfLines={1}>
                    {subject?.label ?? lesson.subject}
                  </Text>
                  <View style={[styles.progressTrack, { backgroundColor: colors.track }]}>
                    <View style={[styles.progressFill, { width: `${Math.max(8, Math.min(100, completion || 40))}%`, backgroundColor: accent }]} />
                  </View>
                </View>
                <Text style={[styles.recentPercent, { color: colors.muted }]}>{completion || 40}%</Text>
              </TouchableOpacity>
            );
          })}
        </View>

      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  errorBanner: { marginBottom: 14, padding: 12, borderRadius: 14, backgroundColor: '#FEF2F2', borderWidth: 1, borderColor: '#FECACA', flexDirection: 'row', alignItems: 'center', gap: 10 },
  errorBannerText: { flex: 1, color: '#B91C1C', fontSize: 13, lineHeight: 19, fontWeight: '700' },
  errorRetryText: { color: '#1D4ED8', fontSize: 13, fontWeight: '800' },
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
    fontSize: 20,
    fontWeight: '800',
  },
  sectionHeader: {
    marginBottom: 14,
  },
  sectionTitle: {
    fontSize: 24,
    fontWeight: '800',
    marginBottom: 4,
  },
  sectionCaption: {
    fontSize: 13,
    lineHeight: 20,
  },
  subjectList: {
    gap: 12,
  },
  subjectCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
    borderRadius: 20,
    borderWidth: 1,
    paddingHorizontal: 14,
    paddingVertical: 13,
    minHeight: 92,
  },
  subjectIconWrap: {
    width: 52,
    height: 52,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
  },
  subjectBody: {
    flex: 1,
    minWidth: 0,
  },
  subjectTitle: {
    fontSize: 16,
    fontWeight: '800',
    marginBottom: 3,
  },
  subjectSub: {
    fontSize: 12,
    lineHeight: 17,
    marginBottom: 7,
  },
  subjectMetaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 8,
  },
  subjectMeta: {
    fontSize: 12,
    fontWeight: '600',
  },
  subjectMetaPercent: {
    fontSize: 12,
    fontWeight: '800',
  },
  progressTrack: {
    height: 6,
    borderRadius: 999,
    overflow: 'hidden',
  },
  progressFill: {
    height: '100%',
    borderRadius: 999,
  },
  recentHeader: {
    marginTop: 28,
    marginBottom: 12,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  recentHeaderCollapsed: {
    marginBottom: 0,
  },
  recentTitle: {
    fontSize: 20,
    fontWeight: '800',
  },
  seeAll: {
    color: '#A855F7',
    fontSize: 13,
    fontWeight: '700',
  },
  recentList: {
    gap: 12,
  },
  recentCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    borderWidth: 1,
    borderRadius: 20,
    paddingHorizontal: 14,
    paddingVertical: 13,
    minHeight: 84,
  },
  recentIconWrap: {
    width: 46,
    height: 46,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
  },
  recentBody: {
    flex: 1,
    minWidth: 0,
  },
  recentLessonTitle: {
    fontSize: 14,
    fontWeight: '800',
    marginBottom: 2,
  },
  recentLessonSub: {
    fontSize: 12,
    lineHeight: 18,
    marginBottom: 8,
  },
  recentPercent: {
    fontSize: 12,
    fontWeight: '700',
  },
});
