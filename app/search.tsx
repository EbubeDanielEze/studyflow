import { useCallback, useMemo, useState } from 'react';
import { ActivityIndicator, ScrollView, StyleSheet, Text, TextInput, TouchableOpacity, View, useColorScheme } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { LinearGradient } from 'expo-linear-gradient';
import { useFocusEffect, useLocalSearchParams, useRouter } from 'expo-router';
import { ArrowLeft, BookOpen, BookText, Brain, FileText, Search as SearchIcon } from 'lucide-react-native';
import { getAllFlashcards, getAllQuestions, getAppPreferences, getCustomPages, getLessons } from '@/lib/repository';
import { SUBJECTS } from '@/types/database';
import { searchStudyContent, type SearchResult } from '@/lib/search';
import type { AppPreferences, CustomPage, Flashcard, Lesson, Question, Subject } from '@/types/database';

function iconForKind(kind: SearchResult['kind']) {
  switch (kind) {
    case 'page':
      return FileText;
    case 'lesson':
      return BookText;
    case 'flashcard':
      return Brain;
    default:
      return BookOpen;
  }
}

export default function SearchScreen() {
  const router = useRouter();
  const {
    scope = 'global',
    subject,
    topic,
    lessonId,
  } = useLocalSearchParams<{
    scope?: 'global' | 'learn' | 'subject' | 'lesson';
    subject?: Subject;
    topic?: string;
    lessonId?: string;
  }>();
  const systemScheme = useColorScheme();
  const [query, setQuery] = useState('');
  const [preferences, setPreferences] = useState<AppPreferences | null>(null);
  const [pages, setPages] = useState<CustomPage[]>([]);
  const [lessons, setLessons] = useState<Lesson[]>([]);
  const [flashcards, setFlashcards] = useState<Flashcard[]>([]);
  const [questions, setQuestions] = useState<Question[]>([]);
  const [loading, setLoading] = useState(true);

  useFocusEffect(
    useCallback(() => {
      void (async () => {
        setLoading(true);
        const [prefs, allPages, allLessons, allFlashcards, allQuestions] = await Promise.all([
          getAppPreferences(),
          getCustomPages({ publishedOnly: true }),
          getLessons(),
          getAllFlashcards(),
          getAllQuestions(),
        ]);
        setPreferences(prefs);
        setPages(allPages);
        setLessons(allLessons);
        setFlashcards(allFlashcards);
        setQuestions(allQuestions);
        setLoading(false);
      })();
    }, [])
  );

  const resolvedTheme =
    preferences?.theme_preference === 'system'
      ? systemScheme === 'dark'
        ? 'dark'
        : 'light'
      : preferences?.theme_preference;
  const isDark = resolvedTheme === 'dark';
  const colors = isDark
    ? { screen: '#07111F', card: '#101A2C', text: '#F8FAFC', muted: '#94A3B8', border: '#22314A', input: '#0F172A' }
    : { screen: '#EAF0F8', card: '#FFFFFF', text: '#0F172A', muted: '#64748B', border: '#D9E2EC', input: '#FFFFFF' };

  const filteredContent = useMemo(() => {
    if (scope === 'learn') {
      return {
        pages: [] as CustomPage[],
        lessons,
        flashcards: [] as Flashcard[],
        questions: [] as Question[],
      };
    }

    if (scope === 'subject' && subject) {
      return {
        pages: [] as CustomPage[],
        lessons: lessons.filter((item) => item.subject === subject),
        flashcards: flashcards.filter((item) => item.subject === subject),
        questions: questions.filter((item) => item.subject === subject),
      };
    }

    if (scope === 'lesson' && lessonId) {
      const activeLesson = lessons.find((item) => item.id === lessonId);
      if (!activeLesson) {
        return {
          pages: [] as CustomPage[],
          lessons: [] as Lesson[],
          flashcards: [] as Flashcard[],
          questions: [] as Question[],
        };
      }

      return {
        pages: [] as CustomPage[],
        lessons: lessons.filter(
          (item) => item.subject === activeLesson.subject || item.topic === activeLesson.topic
        ),
        flashcards: flashcards.filter(
          (item) => item.subject === activeLesson.subject || item.topic === activeLesson.topic
        ),
        questions: questions.filter(
          (item) => item.subject === activeLesson.subject || item.topic === activeLesson.topic
        ),
      };
    }

    return { pages, lessons, flashcards, questions };
  }, [flashcards, lessonId, lessons, pages, questions, scope, subject]);

  const scopeCopy = useMemo(() => {
    if (scope === 'learn') {
      return {
        eyebrow: 'Learn search',
        title: 'Search subjects and topics',
        sub: 'Search only inside the Learn flow so you can jump straight into the right subject or lesson path.',
        placeholder: 'Search subject names, topics, or lesson titles...',
        empty: 'Try a subject like mathematics or a topic like trigonometry.',
      };
    }

    if (scope === 'subject' && subject) {
      const subjectLabel = SUBJECTS.find((item) => item.key === subject)?.label ?? subject;
      return {
        eyebrow: 'Subject search',
        title: `Search ${subjectLabel}`,
        sub: `Search only within ${subjectLabel} topics, lessons, flashcards, and questions.`,
        placeholder: `Search ${subjectLabel} topics or lesson units...`,
        empty: `Try a topic inside ${subjectLabel}.`,
      };
    }

    if (scope === 'lesson') {
      return {
        eyebrow: 'Lesson search',
        title: topic ? `Search ${topic}` : 'Search this lesson path',
        sub: 'Search only inside this lesson context so you stay within the same topic and subject path.',
        placeholder: 'Search this topic, method, or related subject idea...',
        empty: 'Try the lesson topic, method name, or a key formula.',
      };
    }

    return {
      eyebrow: 'Discovery',
      title: 'Smart Search',
      sub: 'Search across custom pages, lessons, flashcards, and question content from one place.',
      placeholder: 'Search topics, formulas, lesson titles, revision pages...',
      empty: 'Try a broader keyword or topic name.',
    };
  }, [scope, subject, topic]);

  const results = useMemo(
    () =>
      searchStudyContent({
        query,
        pages: filteredContent.pages,
        lessons: filteredContent.lessons,
        flashcards: filteredContent.flashcards,
        questions: filteredContent.questions,
      }),
    [filteredContent.flashcards, filteredContent.lessons, filteredContent.pages, filteredContent.questions, query]
  );

  return (
    <SafeAreaView style={[styles.safe, { backgroundColor: colors.screen }]}>
      <ScrollView style={styles.scroll} showsVerticalScrollIndicator={false}>
        <LinearGradient colors={['#08101F', '#14315E', '#2563EB']} style={styles.hero}>
          <TouchableOpacity style={styles.backBtn} onPress={() => router.back()} activeOpacity={0.88}>
            <ArrowLeft size={18} color="#fff" strokeWidth={2.2} />
          </TouchableOpacity>
          <Text style={styles.eyebrow}>{scopeCopy.eyebrow}</Text>
          <Text style={styles.title}>{scopeCopy.title}</Text>
          <Text style={styles.sub}>{scopeCopy.sub}</Text>
        </LinearGradient>

        <View style={styles.content}>
          <View style={[styles.searchWrap, { backgroundColor: colors.card, borderColor: colors.border }]}>
            <SearchIcon size={18} color={colors.muted} strokeWidth={2.2} />
            <TextInput
              value={query}
              onChangeText={setQuery}
              style={[styles.searchInput, { color: colors.text }]}
              placeholder={scopeCopy.placeholder}
              placeholderTextColor={colors.muted}
            />
          </View>

          {loading ? (
            <View style={[styles.emptyCard, { backgroundColor: colors.card }]}>
              <ActivityIndicator size="small" color="#1D4ED8" />
              <Text style={[styles.emptyTitle, { color: colors.text, marginTop: 10 }]}>Preparing search</Text>
              <Text style={[styles.emptyText, { color: colors.muted }]}>
                Loading lessons, flashcards, questions, and learner-facing pages.
              </Text>
            </View>
          ) : !query.trim() ? (
            <View style={[styles.emptyCard, { backgroundColor: colors.card }]}>
              <Text style={[styles.emptyTitle, { color: colors.text }]}>Start typing</Text>
              <Text style={[styles.emptyText, { color: colors.muted }]}>
                {scopeCopy.empty}
              </Text>
            </View>
          ) : results.length === 0 ? (
            <View style={[styles.emptyCard, { backgroundColor: colors.card }]}>
              <Text style={[styles.emptyTitle, { color: colors.text }]}>No results</Text>
              <Text style={[styles.emptyText, { color: colors.muted }]}>Try a broader keyword that still fits this page context.</Text>
            </View>
          ) : (
            results.map((result) => {
              const Icon = iconForKind(result.kind);
              return (
                <TouchableOpacity
                  key={`${result.kind}-${result.id}`}
                  style={[styles.resultCard, { backgroundColor: colors.card, borderColor: colors.border }]}
                  onPress={() => router.push(result.route as any)}
                  activeOpacity={0.88}
                >
                  <View style={styles.resultTop}>
                    <View style={styles.resultIcon}>
                      <Icon size={16} color="#1D4ED8" strokeWidth={2.2} />
                    </View>
                    <View style={{ flex: 1 }}>
                      <Text style={[styles.resultTitle, { color: colors.text }]} numberOfLines={2}>
                        {result.title}
                      </Text>
                      <Text style={[styles.resultSubtitle, { color: colors.muted }]}>{result.subtitle}</Text>
                    </View>
                  </View>
                  <Text style={[styles.resultBody, { color: colors.muted }]} numberOfLines={3}>
                    {result.body}
                  </Text>
                </TouchableOpacity>
              );
            })
          )}
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1 },
  scroll: { flex: 1 },
  hero: { padding: 24, paddingTop: 22, paddingBottom: 28, borderBottomLeftRadius: 28, borderBottomRightRadius: 28 },
  backBtn: { width: 40, height: 40, borderRadius: 14, alignItems: 'center', justifyContent: 'center', backgroundColor: 'rgba(255,255,255,0.12)', marginBottom: 18 },
  eyebrow: { color: '#BFDBFE', fontSize: 12, fontWeight: '800', textTransform: 'uppercase', letterSpacing: 1, marginBottom: 8 },
  title: { color: '#FFFFFF', fontSize: 30, fontWeight: '800', marginBottom: 10 },
  sub: { color: 'rgba(255,255,255,0.76)', fontSize: 15, lineHeight: 23 },
  content: { padding: 20, paddingBottom: 34, gap: 14 },
  searchWrap: { borderWidth: 1, borderRadius: 18, paddingHorizontal: 14, paddingVertical: 12, flexDirection: 'row', alignItems: 'center', gap: 10 },
  searchInput: { flex: 1, fontSize: 15 },
  emptyCard: { borderRadius: 22, padding: 20 },
  emptyTitle: { fontSize: 18, fontWeight: '800', marginBottom: 6 },
  emptyText: { fontSize: 14, lineHeight: 22 },
  resultCard: { borderRadius: 22, borderWidth: 1, padding: 16, gap: 10 },
  resultTop: { flexDirection: 'row', alignItems: 'flex-start', gap: 12 },
  resultIcon: { width: 36, height: 36, borderRadius: 12, alignItems: 'center', justifyContent: 'center', backgroundColor: '#DBEAFE' },
  resultTitle: { fontSize: 15, lineHeight: 22, fontWeight: '800' },
  resultSubtitle: { fontSize: 12, lineHeight: 18, marginTop: 2 },
  resultBody: { fontSize: 13, lineHeight: 21 },
});
