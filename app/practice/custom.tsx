import { useEffect, useMemo, useState } from 'react';
import { ActivityIndicator, ScrollView, StyleSheet, Text, TouchableOpacity, View, useColorScheme } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { ArrowLeft, ArrowRight, CircleCheck, Layers3, RotateCcw } from 'lucide-react-native';
import { completePracticeSession, createPracticeSession, getAppPreferences, getCustomPracticeQuestions, saveUserAnswer } from '@/lib/repository';
import { AppPreferences, Question, SUBJECTS, Subject } from '@/types/database';
import QuestionCard from '@/components/QuestionCard';
import ExplanationPanel from '@/components/ExplanationPanel';
import ProgressBar from '@/components/ProgressBar';

type PracticeFilter = 'ALL' | 'WAEC' | 'JAMB';

export default function CustomPracticeScreen() {
  const router = useRouter();
  const params = useLocalSearchParams<{
    subjects: string;
    topics: string;
    filter: string;
    count: string;
    lessonId?: string;
    source?: string;
  }>();
  const subjectList = (params.subjects || '').split(',').filter(Boolean) as Subject[];
  const topicList = (params.topics || '').split(',').filter(Boolean);
  const filter = (params.filter as PracticeFilter) || 'ALL';
  const questionCount = Math.max(1, Number(params.count || 10));

  const [preferences, setPreferences] = useState<AppPreferences | null>(null);
  const [questions, setQuestions] = useState<Question[]>([]);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [selectedAnswer, setSelectedAnswer] = useState<string | null>(null);
  const [showExplanation, setShowExplanation] = useState(false);
  const [answers, setAnswers] = useState<Record<string, string>>({});
  const [loading, setLoading] = useState(true);
  const [sessionId, setSessionId] = useState<string | null>(null);
  const systemScheme = useColorScheme();

  const resolvedTheme =
    preferences?.theme_preference === 'system'
      ? systemScheme === 'dark' ? 'dark' : 'light'
      : preferences?.theme_preference;
  const isDark = resolvedTheme === 'dark';
  const colors = isDark
    ? { screen: '#07111F', surface: '#101A2C', soft: '#162235', text: '#F8FAFC', muted: '#94A3B8', border: '#22314A' }
    : { screen: '#EAF0F8', surface: '#FFFFFF', soft: '#F1F5F9', text: '#0F172A', muted: '#64748B', border: '#E2E8F0' };

  const currentQuestion = questions[currentIndex];
  const answeredCount = Object.keys(answers).length;
  const accuracy = useMemo(() => {
    if (answeredCount === 0) return 0;
    const correct = questions.filter((item) => answers[item.id] === item.correct_answer).length;
    return Math.round((correct / answeredCount) * 100);
  }, [answeredCount, answers, questions]);

  useEffect(() => {
    void fetchQuestions();
  }, []);

  const fetchQuestions = async () => {
    setLoading(true);
    setCurrentIndex(0);
    setSelectedAnswer(null);
    setShowExplanation(false);
    setAnswers({});
    setSessionId(null);

    const [prefs, data] = await Promise.all([
      getAppPreferences(),
      getCustomPracticeQuestions(subjectList, topicList, filter, questionCount),
    ]);
    setPreferences(prefs);
    setQuestions(data);
    if (data.length > 0) {
      const session = await createPracticeSession({
        subject: subjectList.length === 1 ? subjectList[0] : null,
        examType: filter === 'ALL' ? 'ALL' : filter,
        isTimedExam: false,
        totalQuestions: data.length,
      });
      setSessionId(session.id);
    }
    setLoading(false);
  };

  const handleSelectAnswer = async (answer: string) => {
    if (!currentQuestion || answers[currentQuestion.id]) return;
    setSelectedAnswer(answer);
    setShowExplanation(true);
    setAnswers((prev) => ({ ...prev, [currentQuestion.id]: answer }));

    if (sessionId) {
      await saveUserAnswer({
        sessionId,
        questionId: currentQuestion.id,
        selectedAnswer: answer,
        isCorrect: answer === currentQuestion.correct_answer,
      });
    }
  };

  const handleNext = async () => {
    if (currentIndex < questions.length - 1) {
      const nextIndex = currentIndex + 1;
      setCurrentIndex(nextIndex);
      const nextQuestion = questions[nextIndex];
      const prevAnswer = answers[nextQuestion.id];
      setSelectedAnswer(prevAnswer || null);
      setShowExplanation(!!prevAnswer);
    } else {
      await finishSession();
    }
  };

  const finishSession = async () => {
    if (!sessionId) return;
    const correct = questions.filter((item) => answers[item.id] === item.correct_answer).length;
    await completePracticeSession(sessionId, correct, questions.length);
    router.replace({
      pathname: '/results/[sessionId]',
      params: {
        sessionId,
        source: params.source ?? 'mixed_practice',
        lessonId: params.lessonId,
        subjects: params.subjects,
        topics: params.topics,
        filter,
        count: String(questionCount),
      },
    } as any);
  };

  if (loading) {
    return (
      <SafeAreaView style={[styles.safe, { backgroundColor: colors.screen }]}>
        <View style={styles.loadingContainer}>
          <ActivityIndicator size="large" color="#7C3AED" />
          <Text style={[styles.loadingText, { color: colors.muted }]}>Building your mixed quiz...</Text>
        </View>
      </SafeAreaView>
    );
  }

  if (questions.length === 0 || !currentQuestion) {
    return (
      <SafeAreaView style={[styles.safe, { backgroundColor: colors.screen }]}>
        <TouchableOpacity style={[styles.backBtn, { backgroundColor: colors.soft }]} onPress={() => router.back()}>
          <ArrowLeft size={20} color={colors.text} strokeWidth={2} />
        </TouchableOpacity>
        <View style={styles.loadingContainer}>
          <Text style={[styles.emptyTitle, { color: colors.text }]}>No matching questions found</Text>
          <Text style={[styles.loadingText, { color: colors.muted }]}>Try a broader mix of subjects or topics.</Text>
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={[styles.safe, { backgroundColor: colors.screen }]}>
      <View style={[styles.topBar, { backgroundColor: colors.surface, borderBottomColor: colors.border }]}>
        <TouchableOpacity style={[styles.backBtn, { backgroundColor: colors.soft }]} onPress={() => router.back()} activeOpacity={0.7}>
          <ArrowLeft size={20} color={colors.text} strokeWidth={2} />
        </TouchableOpacity>
        <View style={styles.titleWrap}>
          <Layers3 size={18} color="#7C3AED" strokeWidth={2.2} />
          <Text style={[styles.subjectLabel, { color: colors.text }]}>Mixed Practice</Text>
        </View>
        <TouchableOpacity style={[styles.backBtn, { backgroundColor: colors.soft }]} onPress={() => void fetchQuestions()} activeOpacity={0.75}>
          <RotateCcw size={18} color={colors.muted} strokeWidth={2.1} />
        </TouchableOpacity>
      </View>

      <View style={[styles.progressShell, { backgroundColor: colors.surface, borderBottomColor: colors.border }]}>
        <ProgressBar current={currentIndex + 1} total={questions.length} color="#7C3AED" showLabel={false} />
        <View style={styles.topicsWrap}>
          <Text style={[styles.metaText, { color: colors.muted }]}>
            {subjectList.length > 0 ? `${subjectList.length} subject${subjectList.length === 1 ? '' : 's'}` : 'All subjects'}
          </Text>
          <Text style={[styles.metaText, { color: colors.muted }]}>
            {topicList.length > 0 ? `${topicList.length} topic${topicList.length === 1 ? '' : 's'}` : 'All topics'}
          </Text>
        </View>
      </View>

      <ScrollView style={styles.scroll} showsVerticalScrollIndicator={false}>
        <View style={styles.content}>
          <View style={[styles.summaryCard, { backgroundColor: colors.surface }]}>
            <Text style={[styles.summaryValue, { color: colors.text }]}>{answeredCount}/{questions.length}</Text>
            <Text style={[styles.summaryLabel, { color: colors.muted }]}>Answered</Text>
            <Text style={[styles.summaryValue, { color: colors.text, marginTop: 12 }]}>{accuracy}%</Text>
            <Text style={[styles.summaryLabel, { color: colors.muted }]}>Accuracy</Text>
          </View>

          <QuestionCard
            question={currentQuestion}
            questionNumber={currentIndex + 1}
            totalQuestions={questions.length}
            selectedAnswer={selectedAnswer}
            showResult={showExplanation}
            onSelectAnswer={handleSelectAnswer}
            useScientificNotation
            isDark={isDark}
          />

          {showExplanation ? (
            <ExplanationPanel
              explanation={currentQuestion.explanation}
              isCorrect={selectedAnswer === currentQuestion.correct_answer}
              useScientificNotation
              isDark={isDark}
            />
          ) : null}
        </View>
      </ScrollView>

      <View style={[styles.navBar, { backgroundColor: colors.surface, borderTopColor: colors.border }]}>
        <TouchableOpacity
          style={[styles.navBtn, { backgroundColor: colors.soft, borderColor: colors.border }, currentIndex === 0 && styles.navBtnDisabled]}
          onPress={() => {
            if (currentIndex === 0) return;
            const nextIndex = currentIndex - 1;
            setCurrentIndex(nextIndex);
            const prevQuestion = questions[nextIndex];
            const prevAnswer = answers[prevQuestion.id];
            setSelectedAnswer(prevAnswer || null);
            setShowExplanation(!!prevAnswer);
          }}
          disabled={currentIndex === 0}
          activeOpacity={0.7}
        >
          <ArrowLeft size={20} color={currentIndex === 0 ? '#CBD5E1' : colors.text} strokeWidth={2} />
          <Text style={[styles.navBtnText, { color: colors.text }, currentIndex === 0 && styles.navBtnTextDisabled]}>Previous</Text>
        </TouchableOpacity>

        {selectedAnswer ? (
          currentIndex < questions.length - 1 ? (
            <TouchableOpacity style={styles.nextBtn} onPress={handleNext} activeOpacity={0.85}>
              <Text style={styles.nextBtnText}>Next</Text>
              <ArrowRight size={20} color="#fff" strokeWidth={2} />
            </TouchableOpacity>
          ) : (
            <TouchableOpacity style={styles.finishBtn} onPress={finishSession} activeOpacity={0.85}>
              <CircleCheck size={20} color="#fff" strokeWidth={2} />
              <Text style={styles.nextBtnText}>Finish</Text>
            </TouchableOpacity>
          )
        ) : (
          <Text style={[styles.loadingText, { color: colors.muted, flex: 1, textAlign: 'center' }]}>Select an answer to continue</Text>
        )}
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1 },
  scroll: { flex: 1 },
  loadingContainer: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: 12, padding: 24 },
  loadingText: { fontSize: 14, lineHeight: 22 },
  emptyTitle: { fontSize: 20, fontWeight: '800' },
  topBar: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 16, paddingVertical: 12, borderBottomWidth: 1 },
  backBtn: { width: 40, height: 40, borderRadius: 12, alignItems: 'center', justifyContent: 'center' },
  titleWrap: { flex: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8 },
  subjectLabel: { fontSize: 16, fontWeight: '800' },
  progressShell: { paddingHorizontal: 16, paddingTop: 12, paddingBottom: 14, borderBottomWidth: 1 },
  displayToggleRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginTop: 10 },
  topicsWrap: { flexDirection: 'row', justifyContent: 'space-between', marginTop: 10, gap: 10 },
  metaText: { fontSize: 12, fontWeight: '700' },
  content: { padding: 16, paddingBottom: 24, gap: 14 },
  summaryCard: { borderRadius: 18, padding: 16 },
  summaryValue: { fontSize: 18, fontWeight: '800' },
  summaryLabel: { fontSize: 12, fontWeight: '700', textTransform: 'uppercase', letterSpacing: 0.6 },
  navBar: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 16, paddingVertical: 14, borderTopWidth: 1, gap: 10 },
  navBtn: { flexDirection: 'row', alignItems: 'center', gap: 6, paddingHorizontal: 14, paddingVertical: 10, borderRadius: 14, borderWidth: 1.5 },
  navBtnDisabled: { opacity: 0.4 },
  navBtnText: { fontSize: 14, fontWeight: '700' },
  navBtnTextDisabled: { color: '#CBD5E1' },
  nextBtn: { flexDirection: 'row', alignItems: 'center', gap: 6, paddingHorizontal: 20, paddingVertical: 11, borderRadius: 14, backgroundColor: '#7C3AED' },
  finishBtn: { flexDirection: 'row', alignItems: 'center', gap: 6, paddingHorizontal: 20, paddingVertical: 11, borderRadius: 14, backgroundColor: '#059669' },
  nextBtnText: { fontSize: 14, fontWeight: '800', color: '#fff' },
});
