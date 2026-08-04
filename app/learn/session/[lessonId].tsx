import { useEffect, useMemo, useState } from 'react';
import { ActivityIndicator, ScrollView, StyleSheet, Text, TouchableOpacity, View, useColorScheme } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { LinearGradient } from 'expo-linear-gradient';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { ArrowLeft, ArrowRight, CircleCheck, RotateCcw, SlidersHorizontal } from 'lucide-react-native';
import {
  completePracticeSession,
  createPracticeSession,
  getAppPreferences,
  getCustomPracticeQuestions,
  getLessonById,
  saveUserAnswer,
} from '@/lib/repository';
import { SUBJECTS } from '@/types/database';
import type { AppPreferences, Lesson, Question } from '@/types/database';
import QuestionCard from '@/components/QuestionCard';
import ExplanationPanel from '@/components/ExplanationPanel';
import ProgressBar from '@/components/ProgressBar';

type TopicSessionMode = 'practice' | 'test';

export default function TopicSessionScreen() {
  const router = useRouter();
  const { lessonId, mode = 'practice' } = useLocalSearchParams<{ lessonId: string; mode?: TopicSessionMode }>();
  const [preferences, setPreferences] = useState<AppPreferences | null>(null);
  const [lesson, setLesson] = useState<Lesson | null>(null);
  const [questions, setQuestions] = useState<Question[]>([]);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [selectedAnswer, setSelectedAnswer] = useState<string | null>(null);
  const [showExplanation, setShowExplanation] = useState(false);
  const [answers, setAnswers] = useState<Record<string, string>>({});
  const [sessionId, setSessionId] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const systemScheme = useColorScheme();

  const desiredCount = mode === 'test' ? 20 : 10;

  useEffect(() => {
    if (!lessonId) return;
    void loadSession();
  }, [lessonId, mode]);

  const loadSession = async () => {
    setLoading(true);
    setCurrentIndex(0);
    setSelectedAnswer(null);
    setShowExplanation(false);
    setAnswers({});
    setSessionId(null);

    const [prefs, lessonData] = await Promise.all([getAppPreferences(), getLessonById(lessonId)]);
    setPreferences(prefs);
    setLesson(lessonData);

    if (!lessonData) {
      setQuestions([]);
      setLoading(false);
      return;
    }

    const data = await getCustomPracticeQuestions([lessonData.subject], [lessonData.topic], 'ALL', desiredCount);
    setQuestions(data);

    if (data.length > 0) {
      const session = await createPracticeSession({
        subject: lessonData.subject,
        examType: 'ALL',
        isTimedExam: false,
        totalQuestions: data.length,
      });
      setSessionId(session.id);
    }

    setLoading(false);
  };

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
        shell: '#0D1730',
        card: '#101A2C',
        soft: '#162235',
        text: '#F8FAFC',
        muted: '#94A3B8',
        border: '#22314A',
        coachBg: '#3B240A',
        coachBorder: '#B45309',
        coachText: '#FCD34D',
      }
    : {
        screen: '#EEF4FB',
        shell: '#FFFFFF',
        card: '#FFFFFF',
        soft: '#F8FAFC',
        text: '#0F172A',
        muted: '#64748B',
        border: '#D9E2EC',
        coachBg: '#FFF7ED',
        coachBorder: '#FDBA74',
        coachText: '#B45309',
      };

  const currentQuestion = questions[currentIndex];
  const subjectLabel = lesson ? SUBJECTS.find((item) => item.key === lesson.subject)?.label ?? lesson.subject : 'Subject';
  const answeredCount = Object.keys(answers).length;
  const accuracy = useMemo(() => {
    if (answeredCount === 0) return 0;
    const correct = questions.filter((item) => answers[item.id] === item.correct_answer).length;
    return Math.round((correct / answeredCount) * 100);
  }, [answeredCount, answers, questions]);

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
    if (!sessionId || !lesson) return;
    const correct = questions.filter((item) => answers[item.id] === item.correct_answer).length;
    await completePracticeSession(sessionId, correct, questions.length);
    router.replace({
      pathname: '/results/[sessionId]',
      params: {
        sessionId,
        source: mode === 'test' ? 'topic_test' : 'topic_practice',
        lessonId: lesson.id,
        subjects: lesson.subject,
        topics: lesson.topic,
        filter: 'ALL',
        count: String(desiredCount),
      },
    } as any);
  };

  if (loading) {
    return (
      <SafeAreaView style={[styles.safe, { backgroundColor: colors.screen }]}>
        <View style={styles.loadingContainer}>
          <ActivityIndicator size="large" color="#2563EB" />
          <Text style={[styles.loadingText, { color: colors.muted }]}>Preparing your topic session...</Text>
        </View>
      </SafeAreaView>
    );
  }

  if (!lesson || questions.length === 0 || !currentQuestion) {
    return (
      <SafeAreaView style={[styles.safe, { backgroundColor: colors.screen }]}>
        <View style={styles.loadingContainer}>
          <Text style={[styles.emptyTitle, { color: colors.text }]}>Topic session unavailable</Text>
          <Text style={[styles.loadingText, { color: colors.muted }]}>
            This topic does not have enough material yet. Try another topic or come back after more content is added.
          </Text>
          <TouchableOpacity style={styles.primaryBtn} onPress={() => router.back()} activeOpacity={0.88}>
            <Text style={styles.primaryBtnText}>Back to Topic</Text>
          </TouchableOpacity>
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={[styles.safe, { backgroundColor: colors.screen }]}>
      <View style={[styles.topBar, { backgroundColor: colors.shell, borderBottomColor: colors.border }]}>
        <TouchableOpacity style={[styles.iconBtn, { backgroundColor: colors.soft, borderColor: colors.border }]} onPress={() => router.back()} activeOpacity={0.85}>
          <ArrowLeft size={20} color={colors.text} strokeWidth={2.1} />
        </TouchableOpacity>
        <View style={styles.titleStack}>
          <View style={styles.subjectTitleRow}>
            <View style={styles.subjectDot} />
            <Text style={[styles.screenTitle, { color: colors.text }]}>{subjectLabel}</Text>
          </View>
        </View>
        <TouchableOpacity style={[styles.iconBtn, { backgroundColor: colors.soft, borderColor: colors.border }]} onPress={() => void loadSession()} activeOpacity={0.85}>
          {mode === 'test' ? (
            <RotateCcw size={20} color={colors.text} strokeWidth={2.1} />
          ) : (
            <SlidersHorizontal size={20} color={colors.text} strokeWidth={2.1} />
          )}
        </TouchableOpacity>
      </View>

      <View style={[styles.heroShell, { backgroundColor: colors.shell, borderBottomColor: colors.border }]}>
        <Text style={[styles.modeTitle, { color: colors.text }]}>{mode === 'test' ? 'Test' : 'Practice'}</Text>
        <Text style={[styles.topicTitle, { color: colors.text }]}>{lesson.topic}</Text>
        <Text style={[styles.topicEyebrow, { color: colors.muted }]}>{`Question ${currentIndex + 1} of ${questions.length}`}</Text>
        <ProgressBar current={currentIndex + 1} total={questions.length} color="#A855F7" showLabel={false} />
        <View style={styles.metricRow}>
          <Text style={[styles.metricInline, { color: colors.text }]}>{answeredCount}/{questions.length}</Text>
          <Text style={[styles.metricInlineLabel, { color: colors.muted }]}>answered</Text>
          <View style={[styles.metricSeparator, { backgroundColor: colors.border }]} />
          <Text style={[styles.metricInline, { color: colors.text }]}>{accuracy}%</Text>
          <Text style={[styles.metricInlineLabel, { color: colors.muted }]}>accuracy</Text>
        </View>
        <View style={[styles.coachStrip, { backgroundColor: colors.coachBg, borderColor: colors.coachBorder }]}>
          <Text style={[styles.coachTitle, { color: colors.coachText }]}>{mode === 'test' ? 'Topic Test' : 'Practice Coach'}</Text>
          <Text style={[styles.coachText, { color: colors.text }]}>
            {mode === 'test'
              ? 'Complete this topic set, then review only the steps you missed.'
              : 'Answer first, then unlock the topic explanation before moving on.'}
          </Text>
        </View>
      </View>

      <ScrollView style={styles.scroll} showsVerticalScrollIndicator={false}>
        <View style={styles.content}>
          <QuestionCard
            question={currentQuestion}
            questionNumber={currentIndex + 1}
            totalQuestions={questions.length}
            selectedAnswer={selectedAnswer}
            showResult={showExplanation}
            onSelectAnswer={handleSelectAnswer}
            useScientificNotation
            isDark={isDark}
            variant="topic-practice"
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

      <View style={[styles.navBar, { backgroundColor: colors.shell, borderTopColor: colors.border }]}>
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
          activeOpacity={0.8}
        >
          <ArrowLeft size={18} color={currentIndex === 0 ? '#CBD5E1' : colors.text} strokeWidth={2.1} />
          <Text style={[styles.navBtnText, { color: colors.text }, currentIndex === 0 && styles.navBtnTextDisabled]}>Previous</Text>
        </TouchableOpacity>

        {selectedAnswer ? (
          currentIndex < questions.length - 1 ? (
            <TouchableOpacity style={styles.nextBtn} onPress={handleNext} activeOpacity={0.88}>
              <Text style={styles.nextBtnText}>Next</Text>
              <ArrowRight size={18} color="#FFFFFF" strokeWidth={2.1} />
            </TouchableOpacity>
          ) : (
            <TouchableOpacity style={styles.finishBtn} onPress={finishSession} activeOpacity={0.88}>
              <CircleCheck size={18} color="#FFFFFF" strokeWidth={2.1} />
              <Text style={styles.nextBtnText}>{mode === 'test' ? 'Finish Test' : 'Finish Practice'}</Text>
            </TouchableOpacity>
          )
        ) : (
          <Text style={[styles.hintText, { color: colors.muted }]}>Select an answer to unlock review</Text>
        )}
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1 },
  loadingContainer: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: 24, gap: 12 },
  loadingText: { fontSize: 14, lineHeight: 22, textAlign: 'center' },
  emptyTitle: { fontSize: 22, fontWeight: '800', textAlign: 'center' },
  topBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 14,
    paddingVertical: 12,
    borderBottomWidth: 1,
  },
  iconBtn: {
    width: 40,
    height: 40,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
  },
  screenTitle: {
    fontSize: 18,
    fontWeight: '800',
  },
  titleStack: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  subjectTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  subjectDot: {
    width: 12,
    height: 12,
    borderRadius: 6,
    backgroundColor: '#2563EB',
  },
  heroShell: {
    paddingHorizontal: 14,
    paddingTop: 10,
    paddingBottom: 14,
    borderBottomWidth: 1,
    gap: 10,
  },
  modeTitle: {
    fontSize: 28,
    fontWeight: '800',
  },
  topicTitle: {
    fontSize: 18,
    fontWeight: '600',
    lineHeight: 24,
  },
  topicEyebrow: {
    fontSize: 13,
    fontWeight: '600',
  },
  metricRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  metricInline: {
    fontSize: 16,
    fontWeight: '800',
  },
  metricInlineLabel: {
    fontSize: 13,
    fontWeight: '600',
  },
  metricSeparator: {
    width: 1,
    height: 14,
    marginHorizontal: 2,
  },
  coachStrip: {
    borderWidth: 1,
    borderRadius: 18,
    paddingHorizontal: 16,
    paddingVertical: 14,
    gap: 6,
  },
  coachTitle: {
    fontSize: 16,
    fontWeight: '800',
  },
  coachText: {
    fontSize: 14,
    lineHeight: 22,
  },
  scroll: { flex: 1 },
  content: {
    paddingHorizontal: 14,
    paddingTop: 14,
    gap: 14,
    paddingBottom: 24,
  },
  navBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 14,
    paddingVertical: 14,
    borderTopWidth: 1,
    gap: 12,
  },
  navBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    borderWidth: 1,
    borderRadius: 16,
    paddingHorizontal: 16,
    paddingVertical: 12,
  },
  navBtnDisabled: {
    opacity: 0.45,
  },
  navBtnText: {
    fontSize: 16,
    fontWeight: '800',
  },
  navBtnTextDisabled: {
    color: '#CBD5E1',
  },
  nextBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: '#2563EB',
    borderRadius: 16,
    paddingHorizontal: 18,
    paddingVertical: 12,
  },
  finishBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: '#2563EB',
    borderRadius: 16,
    paddingHorizontal: 18,
    paddingVertical: 12,
  },
  nextBtnText: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: '800',
  },
  hintText: {
    flex: 1,
    textAlign: 'center',
    fontSize: 14,
    fontWeight: '600',
  },
  primaryBtn: {
    marginTop: 8,
    backgroundColor: '#2563EB',
    borderRadius: 16,
    paddingHorizontal: 18,
    paddingVertical: 12,
  },
  primaryBtnText: {
    color: '#FFFFFF',
    fontSize: 15,
    fontWeight: '800',
  },
});
