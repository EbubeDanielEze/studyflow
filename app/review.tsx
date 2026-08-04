import { useCallback, useState } from 'react';
import { ActivityIndicator, ScrollView, StyleSheet, Text, TouchableOpacity, View, useColorScheme } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { LinearGradient } from 'expo-linear-gradient';
import { useFocusEffect, useRouter } from 'expo-router';
import { ArrowLeft, Bookmark, Brain, CircleAlert, BookOpen, ChevronDown, ChevronUp, NotebookPen, RotateCcw } from 'lucide-react-native';
import { getAppPreferences, getMistakeBankOverview, getReviewOverview, toggleFlashcardBookmark, toggleLessonBookmark, toggleQuestionBookmark } from '@/lib/repository';
import { formatScientificText } from '@/lib/mathText';
import type { AppPreferences, Flashcard, Lesson, MistakeBankOverview, Question, ReviewOverview } from '@/types/database';
import ExplanationPanel from '@/components/ExplanationPanel';

export default function ReviewScreen() {
  const router = useRouter();
  const systemScheme = useColorScheme();
  const [review, setReview] = useState<ReviewOverview | null>(null);
  const [expandedId, setExpandedId] = useState<string | null>(null);
  const [preferences, setPreferences] = useState<AppPreferences | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [mistakeBank, setMistakeBank] = useState<MistakeBankOverview | null>(null);

  const loadReview = async () => {
    setLoading(true);
    setError(null);
    try {
      const [data, prefs, mistakeData] = await Promise.all([getReviewOverview(), getAppPreferences(), getMistakeBankOverview()]);
      setReview(data);
      setPreferences(prefs);
      setMistakeBank(mistakeData);
    } catch {
      setError('Your review items could not be loaded. Check your connection and try again.');
    } finally {
      setLoading(false);
    }
  };

  const refreshAfterBookmark = async (toggle: () => Promise<unknown>) => {
    try {
      await toggle();
      await loadReview();
    } catch {
      setError('That item could not be updated. Try again.');
    }
  };

  useFocusEffect(
    useCallback(() => {
      void loadReview();
    }, [])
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
        cardAlt: '#162235',
        text: '#F8FAFC',
        muted: '#94A3B8',
        border: '#22314A',
        soft: '#0F172A',
        tag: '#20314A',
        tagText: '#BFDBFE',
      }
    : {
        screen: '#EAF0F8',
        card: '#FFFFFF',
        cardAlt: '#F8FAFC',
        text: '#0F172A',
        muted: '#64748B',
        border: '#E2E8F0',
        soft: '#FFFFFF',
        tag: '#EFF6FF',
        tagText: '#1D4ED8',
      };

  const renderQuestionCard = (question: Question, type: 'bookmark' | 'missed') => {
    const isExpanded = expandedId === question.id;
    return (
      <View key={`${type}-${question.id}`} style={[styles.questionCard, { backgroundColor: colors.card }]}>
        <TouchableOpacity
          style={styles.questionHeader}
          onPress={() => setExpandedId(isExpanded ? null : question.id)}
          activeOpacity={0.8}
        >
          <View style={styles.questionMeta}>
            <Text style={[styles.questionTag, { backgroundColor: colors.tag, color: colors.tagText }]}>{question.subject}</Text>
            <Text style={[styles.questionTag, { backgroundColor: colors.tag, color: colors.tagText }]}>{question.exam_type}</Text>
          </View>
          <Text style={[styles.questionText, { color: colors.text }]} numberOfLines={isExpanded ? undefined : 2}>
            {formatScientificText(question.question_text)}
          </Text>
          {isExpanded ? (
            <ChevronUp size={18} color={colors.muted} strokeWidth={2} />
          ) : (
            <ChevronDown size={18} color={colors.muted} strokeWidth={2} />
          )}
        </TouchableOpacity>
        {isExpanded && (
          <View style={[styles.questionExpanded, { borderTopColor: colors.border }]}>
            <View style={styles.optionList}>
              {question.options.map((option) => (
                <Text key={option.label} style={[styles.optionText, { color: colors.muted }]}>
                  {option.label}. {formatScientificText(option.text)}
                </Text>
              ))}
            </View>
            <Text style={styles.correctAnswer}>Correct answer: {question.correct_answer}</Text>
            <ExplanationPanel explanation={question.explanation} isCorrect={type === 'bookmark'} isDark={isDark} />
            <TouchableOpacity
              style={[styles.bookmarkBtn, { backgroundColor: isDark ? '#1E3A8A' : '#EFF6FF' }]}
              onPress={() => {
                void refreshAfterBookmark(() => toggleQuestionBookmark(question.id));
              }}
              activeOpacity={0.85}
            >
              <Bookmark size={16} color={isDark ? '#DBEAFE' : '#1D4ED8'} strokeWidth={2.2} />
              <Text style={[styles.bookmarkBtnText, { color: isDark ? '#DBEAFE' : '#1D4ED8' }]}>
                {type === 'bookmark' ? 'Remove Bookmark' : 'Save to Bookmarks'}
              </Text>
            </TouchableOpacity>
          </View>
        )}
      </View>
    );
  };

  const renderLessonCard = (lesson: Lesson) => (
    <View key={lesson.id} style={[styles.savedCard, { backgroundColor: colors.card }]}>
      <View style={styles.savedMeta}>
        <Text style={[styles.questionTag, { backgroundColor: colors.tag, color: colors.tagText }]}>{lesson.subject}</Text>
        <Text style={[styles.questionTag, { backgroundColor: colors.tag, color: colors.tagText }]}>{lesson.topic}</Text>
      </View>
      <Text style={[styles.savedTitle, { color: colors.text }]}>{lesson.title}</Text>
      <Text style={[styles.savedBody, { color: colors.muted }]}>{lesson.summary}</Text>
      <View style={styles.savedActions}>
        <TouchableOpacity
          style={[styles.secondaryBtn, { backgroundColor: colors.cardAlt, borderColor: colors.border }]}
          onPress={() => router.push(`/learn/${lesson.id}` as any)}
          activeOpacity={0.85}
        >
          <Text style={[styles.secondaryBtnText, { color: colors.text }]}>Open lesson</Text>
        </TouchableOpacity>
        <TouchableOpacity
          style={[styles.secondaryBtn, { backgroundColor: isDark ? '#1E3A8A' : '#EFF6FF', borderColor: isDark ? '#1E3A8A' : '#BFDBFE' }]}
          onPress={() => {
            void refreshAfterBookmark(() => toggleLessonBookmark(lesson.id));
          }}
          activeOpacity={0.85}
        >
          <Text style={[styles.bookmarkBtnText, { color: isDark ? '#DBEAFE' : '#1D4ED8' }]}>Remove</Text>
        </TouchableOpacity>
      </View>
    </View>
  );

  const renderFlashcardCard = (card: Flashcard) => (
    <View key={card.id} style={[styles.savedCard, { backgroundColor: colors.card }]}>
      <View style={styles.savedMeta}>
        <Text style={[styles.questionTag, { backgroundColor: colors.tag, color: colors.tagText }]}>{card.subject}</Text>
        <Text style={[styles.questionTag, { backgroundColor: colors.tag, color: colors.tagText }]}>{card.topic}</Text>
      </View>
      <Text style={[styles.savedTitle, { color: colors.text }]}>{card.prompt}</Text>
      <Text style={[styles.savedBody, { color: colors.muted }]} numberOfLines={2}>
        {card.answer}
      </Text>
      <View style={styles.savedActions}>
        <TouchableOpacity
          style={[styles.secondaryBtn, { backgroundColor: colors.cardAlt, borderColor: colors.border }]}
          onPress={() => router.push('/flashcards')}
          activeOpacity={0.85}
        >
          <Text style={[styles.secondaryBtnText, { color: colors.text }]}>Open deck</Text>
        </TouchableOpacity>
        <TouchableOpacity
          style={[styles.secondaryBtn, { backgroundColor: isDark ? '#1E3A8A' : '#EFF6FF', borderColor: isDark ? '#1E3A8A' : '#BFDBFE' }]}
          onPress={() => {
            void refreshAfterBookmark(() => toggleFlashcardBookmark(card.id));
          }}
          activeOpacity={0.85}
        >
          <Text style={[styles.bookmarkBtnText, { color: isDark ? '#DBEAFE' : '#1D4ED8' }]}>Remove</Text>
        </TouchableOpacity>
      </View>
    </View>
  );

  if (loading) {
    return (
      <SafeAreaView style={[styles.safe, { backgroundColor: colors.screen }]}>
        <View style={styles.loadingWrap}>
          <ActivityIndicator size="large" color="#1D4ED8" />
          <Text style={[styles.loadingText, { color: colors.muted }]}>Loading your saved revision items...</Text>
        </View>
      </SafeAreaView>
    );
  }

  if (error) {
    return (
      <SafeAreaView style={[styles.safe, { backgroundColor: colors.screen }]}>
        <View style={styles.loadingWrap}>
          <CircleAlert size={30} color="#DC2626" strokeWidth={2} />
          <Text style={[styles.errorTitle, { color: colors.text }]}>Review unavailable</Text>
          <Text style={[styles.loadingText, { color: colors.muted }]}>{error}</Text>
          <TouchableOpacity style={styles.retryButton} onPress={() => void loadReview()} activeOpacity={0.85}>
            <Text style={styles.retryButtonText}>Try again</Text>
          </TouchableOpacity>
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={[styles.safe, { backgroundColor: colors.screen }]}>
      <ScrollView style={styles.scroll} showsVerticalScrollIndicator={false}>
        <LinearGradient colors={['#08101F', '#14315E', '#2563EB']} style={styles.hero}>
          <TouchableOpacity style={styles.backBtn} onPress={() => router.back()} activeOpacity={0.8}>
            <ArrowLeft size={18} color="#fff" strokeWidth={2.2} />
          </TouchableOpacity>
          <Text style={styles.eyebrow}>Review</Text>
          <Text style={styles.title}>Revision Hub</Text>
          <Text style={styles.sub}>Return to saved questions and missed concepts without waiting for another full session.</Text>
        </LinearGradient>

        <View style={styles.content}>
          <TouchableOpacity style={[styles.recoveryCard, { backgroundColor: colors.card, borderColor: colors.border }]} onPress={() => router.push('/mistake-bank')} activeOpacity={0.88}>
            <View style={styles.recoveryHeader}>
              <RotateCcw size={18} color="#D97706" strokeWidth={2.2} />
              <Text style={[styles.recoveryTitle, { color: colors.text }]}>Fix My Mistakes</Text>
            </View>
            <Text style={[styles.recoveryText, { color: colors.muted }]}>
              {mistakeBank?.focusMessage ?? 'Turn every wrong answer into a recovery loop until mastery.'}
            </Text>
            <Text style={styles.recoveryMeta}>
              {mistakeBank?.activeMistakes.length ?? 0} active mistakes • {mistakeBank?.masteredCount ?? 0} recovered
            </Text>
          </TouchableOpacity>

          <View style={styles.summaryRow}>
            <View style={[styles.summaryCard, { backgroundColor: colors.card }]}>
              <Bookmark size={18} color="#1D4ED8" strokeWidth={2.2} />
              <Text style={[styles.summaryValue, { color: colors.text }]}>{review?.totalBookmarks ?? 0}</Text>
              <Text style={[styles.summaryLabel, { color: colors.muted }]}>All saved</Text>
            </View>
            <View style={[styles.summaryCard, { backgroundColor: colors.card }]}>
              <CircleAlert size={18} color="#DC2626" strokeWidth={2.2} />
              <Text style={[styles.summaryValue, { color: colors.text }]}>{review?.totalMissed ?? 0}</Text>
              <Text style={[styles.summaryLabel, { color: colors.muted }]}>Missed Questions</Text>
            </View>
            <View style={[styles.summaryCard, { backgroundColor: colors.card }]}>
              <NotebookPen size={18} color="#059669" strokeWidth={2.2} />
              <Text style={[styles.summaryValue, { color: colors.text }]}>{review?.totalLessonBookmarks ?? 0}</Text>
              <Text style={[styles.summaryLabel, { color: colors.muted }]}>Saved lessons</Text>
            </View>
            <View style={[styles.summaryCard, { backgroundColor: colors.card }]}>
              <Brain size={18} color="#7C3AED" strokeWidth={2.2} />
              <Text style={[styles.summaryValue, { color: colors.text }]}>{review?.totalFlashcardBookmarks ?? 0}</Text>
              <Text style={[styles.summaryLabel, { color: colors.muted }]}>Saved cards</Text>
            </View>
          </View>

          <View style={styles.sectionBlock}>
            <View style={styles.sectionHeader}>
              <Bookmark size={18} color="#1D4ED8" strokeWidth={2.2} />
              <Text style={[styles.sectionTitle, { color: colors.text }]}>Saved Questions</Text>
            </View>
            {(review?.bookmarkedQuestions ?? []).length > 0 ? (
              review?.bookmarkedQuestions.map((question) => renderQuestionCard(question, 'bookmark'))
            ) : (
              <Text style={[styles.emptyText, { color: colors.muted, backgroundColor: colors.card }]}>No bookmarks yet. Save strong revision questions from results or this screen.</Text>
            )}
          </View>

          <View style={styles.sectionBlock}>
            <View style={styles.sectionHeader}>
              <NotebookPen size={18} color="#059669" strokeWidth={2.2} />
              <Text style={[styles.sectionTitle, { color: colors.text }]}>Saved Lessons</Text>
            </View>
            {(review?.bookmarkedLessons ?? []).length > 0 ? (
              review?.bookmarkedLessons.map((lesson) => renderLessonCard(lesson))
            ) : (
              <Text style={[styles.emptyText, { color: colors.muted, backgroundColor: colors.card }]}>No saved lessons yet. Bookmark lesson notes you want to revisit quickly.</Text>
            )}
          </View>

          <View style={styles.sectionBlock}>
            <View style={styles.sectionHeader}>
              <Brain size={18} color="#7C3AED" strokeWidth={2.2} />
              <Text style={[styles.sectionTitle, { color: colors.text }]}>Saved Flashcards</Text>
            </View>
            {(review?.bookmarkedFlashcards ?? []).length > 0 ? (
              review?.bookmarkedFlashcards.map((card) => renderFlashcardCard(card))
            ) : (
              <Text style={[styles.emptyText, { color: colors.muted, backgroundColor: colors.card }]}>No saved flashcards yet. Save cards that deserve repeated recall practice.</Text>
            )}
          </View>

          <View style={styles.sectionBlock}>
            <View style={styles.sectionHeader}>
              <BookOpen size={18} color="#D97706" strokeWidth={2.2} />
              <Text style={[styles.sectionTitle, { color: colors.text }]}>Missed Questions</Text>
            </View>
            {(review?.missedQuestions ?? []).length > 0 ? (
              review?.missedQuestions.map((question) => renderQuestionCard(question, 'missed'))
            ) : (
              <Text style={[styles.emptyText, { color: colors.muted, backgroundColor: colors.card }]}>No missed-question history yet. Complete more sessions to build this revision list.</Text>
            )}
          </View>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1 },
  scroll: { flex: 1 },
  loadingWrap: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 12,
    padding: 24,
  },
  loadingText: {
    fontSize: 14,
    lineHeight: 22,
  },
  errorTitle: {
    fontSize: 18,
    fontWeight: '800',
    marginTop: 14,
  },
  retryButton: {
    marginTop: 16,
    backgroundColor: '#1D4ED8',
    borderRadius: 14,
    paddingHorizontal: 20,
    paddingVertical: 12,
  },
  retryButtonText: {
    color: '#fff',
    fontSize: 14,
    fontWeight: '800',
  },
  hero: {
    padding: 24,
    paddingTop: 22,
    paddingBottom: 28,
    borderBottomLeftRadius: 28,
    borderBottomRightRadius: 28,
  },
  backBtn: {
    width: 40,
    height: 40,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'rgba(255,255,255,0.12)',
    marginBottom: 18,
  },
  eyebrow: {
    color: '#BFDBFE',
    fontSize: 12,
    fontWeight: '800',
    textTransform: 'uppercase',
    letterSpacing: 1,
    marginBottom: 8,
  },
  title: {
    color: '#fff',
    fontSize: 30,
    fontWeight: '800',
    marginBottom: 10,
  },
  sub: {
    color: 'rgba(255,255,255,0.74)',
    fontSize: 15,
    lineHeight: 23,
    maxWidth: 360,
  },
  content: {
    padding: 20,
    paddingBottom: 34,
  },
  recoveryCard: {
    borderRadius: 20,
    borderWidth: 1,
    padding: 16,
    marginBottom: 16,
  },
  recoveryHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginBottom: 10,
  },
  recoveryTitle: {
    fontSize: 16,
    fontWeight: '800',
  },
  recoveryText: {
    fontSize: 14,
    lineHeight: 22,
    marginBottom: 8,
  },
  recoveryMeta: {
    color: '#D97706',
    fontSize: 13,
    fontWeight: '800',
  },
  summaryRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 12,
    marginBottom: 18,
  },
  summaryCard: {
    minWidth: '47%',
    flexGrow: 1,
    borderRadius: 20,
    padding: 16,
    gap: 8,
  },
  summaryValue: {
    fontSize: 24,
    fontWeight: '800',
  },
  summaryLabel: {
    fontSize: 12,
    fontWeight: '700',
    textTransform: 'uppercase',
    letterSpacing: 0.7,
  },
  sectionBlock: {
    marginBottom: 20,
  },
  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginBottom: 12,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: '800',
  },
  savedCard: {
    borderRadius: 18,
    marginBottom: 10,
    padding: 14,
  },
  savedMeta: {
    flexDirection: 'row',
    gap: 8,
    marginBottom: 8,
    flexWrap: 'wrap',
  },
  savedTitle: {
    fontSize: 15,
    lineHeight: 22,
    fontWeight: '800',
    marginBottom: 6,
  },
  savedBody: {
    fontSize: 13,
    lineHeight: 20,
  },
  savedActions: {
    flexDirection: 'row',
    gap: 10,
    marginTop: 14,
  },
  secondaryBtn: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 14,
    borderWidth: 1,
    paddingVertical: 12,
  },
  secondaryBtnText: {
    fontSize: 14,
    fontWeight: '800',
  },
  emptyText: {
    fontSize: 14,
    lineHeight: 22,
    borderRadius: 18,
    padding: 16,
  },
  questionCard: {
    borderRadius: 18,
    marginBottom: 10,
    overflow: 'hidden',
  },
  questionHeader: {
    padding: 14,
  },
  questionMeta: {
    flexDirection: 'row',
    gap: 8,
    marginBottom: 8,
    flexWrap: 'wrap',
  },
  questionTag: {
    fontSize: 11,
    fontWeight: '800',
    textTransform: 'uppercase',
    letterSpacing: 0.7,
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 999,
  },
  questionText: {
    fontSize: 14,
    lineHeight: 21,
    fontWeight: '700',
    marginBottom: 8,
  },
  questionExpanded: {
    borderTopWidth: 1,
    padding: 14,
  },
  optionList: {
    marginBottom: 10,
  },
  optionText: {
    fontSize: 14,
    lineHeight: 21,
    marginBottom: 4,
  },
  correctAnswer: {
    color: '#059669',
    fontSize: 13,
    fontWeight: '800',
    marginBottom: 8,
  },
  bookmarkBtn: {
    marginTop: 12,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    paddingVertical: 12,
    borderRadius: 14,
  },
  bookmarkBtnText: {
    fontSize: 14,
    fontWeight: '800',
  },
});
