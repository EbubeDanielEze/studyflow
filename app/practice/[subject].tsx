import { useEffect, useMemo, useState } from 'react';
import { View, Text, ScrollView, StyleSheet, TouchableOpacity, ActivityIndicator, useColorScheme } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { ArrowLeft, ArrowRight, CircleCheck, RotateCcw, Sparkles } from 'lucide-react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { completePracticeSession, createPracticeSession, getAdaptiveOverview, getAppPreferences, getPracticeQuestions, saveUserAnswer } from '@/lib/repository';
import { AdaptiveOverview, AppPreferences, Difficulty, SUBJECTS, Question, Subject } from '@/types/database';
import QuestionCard from '@/components/QuestionCard';
import ExplanationPanel from '@/components/ExplanationPanel';
import ProgressBar from '@/components/ProgressBar';

export default function PracticeSubjectScreen() {
  const { subject, filter } = useLocalSearchParams<{ subject: Subject; filter: string }>();
  const router = useRouter();

  const [questions, setQuestions] = useState<Question[]>([]);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [selectedAnswer, setSelectedAnswer] = useState<string | null>(null);
  const [showExplanation, setShowExplanation] = useState(false);
  const [answers, setAnswers] = useState<Record<string, string>>({});
  const [loading, setLoading] = useState(true);
  const [sessionId, setSessionId] = useState<string | null>(null);
  const [prioritizeWeakTopics, setPrioritizeWeakTopics] = useState(true);
  const [adaptiveOverview, setAdaptiveOverview] = useState<AdaptiveOverview | null>(null);
  const [preferences, setPreferences] = useState<AppPreferences | null>(null);
  const systemScheme = useColorScheme();

  const subjectConfig = SUBJECTS.find((item) => item.key === subject);
  const currentQuestion = questions[currentIndex];
  const weakTopics = useMemo(
    () => adaptiveOverview?.weakTopics.filter((item) => item.subject === subject).slice(0, 2) ?? [],
    [adaptiveOverview, subject]
  );
  const answeredCount = Object.keys(answers).length;
  const accuracy = useMemo(() => {
    if (answeredCount === 0) return 0;
    const correct = questions.filter((item) => answers[item.id] === item.correct_answer).length;
    return Math.round((correct / answeredCount) * 100);
  }, [answeredCount, answers, questions]);
  const resolvedTheme =
    preferences?.theme_preference === 'system'
      ? systemScheme === 'dark' ? 'dark' : 'light'
      : preferences?.theme_preference;
  const isDark = resolvedTheme === 'dark';
  const colors = isDark
    ? {
        screen: '#07111F',
        surface: '#101A2C',
        soft: '#162235',
        text: '#F8FAFC',
        muted: '#94A3B8',
        border: '#22304A',
        hero: ['#07111F', '#0D1D38', '#132C52'] as [string, string, string],
        coachBg: '#2B1A07',
        coachBorder: '#7C2D12',
        coachText: '#FDE68A',
      }
    : {
        screen: '#EAF0F8',
        surface: '#FFFFFF',
        soft: '#F1F5F9',
        text: '#0F172A',
        muted: '#64748B',
        border: '#E2E8F0',
        hero: ['#F8FBFF', '#EEF4FF', '#DCEAFE'] as [string, string, string],
        coachBg: '#FFF7ED',
        coachBorder: '#FED7AA',
        coachText: '#7C2D12',
      };

  useEffect(() => {
    void fetchQuestions();
  }, []);

  const fetchQuestions = async () => {
    setLoading(true);
    setSessionId(null);
    setCurrentIndex(0);
    setSelectedAnswer(null);
    setShowExplanation(false);
    setAnswers({});

    const [data, overview, prefs] = await Promise.all([
      getPracticeQuestions(subject, (filter as 'ALL' | 'WAEC' | 'JAMB') || 'ALL'),
      getAdaptiveOverview(),
      getAppPreferences(),
    ]);

    const effectiveAdaptiveMode = prefs.adaptive_focus_enabled;
    let nextQuestions = [...(data as Question[])];

    if (effectiveAdaptiveMode) {
      const weakTopicSet = new Set(
        overview.weakTopics.filter((item) => item.subject === subject).map((item) => item.topic.toLowerCase())
      );
      nextQuestions.sort((a, b) => {
        const aWeak = a.topic && weakTopicSet.has(a.topic.toLowerCase()) ? 1 : 0;
        const bWeak = b.topic && weakTopicSet.has(b.topic.toLowerCase()) ? 1 : 0;
        if (aWeak !== bWeak) {
          return bWeak - aWeak;
        }
        return Math.random() - 0.5;
      });
    }

    setAdaptiveOverview(overview);
    setPreferences(prefs);
    setPrioritizeWeakTopics(effectiveAdaptiveMode);
    setQuestions(nextQuestions);
    if (nextQuestions.length > 0) {
      await createSession(nextQuestions.length);
    }
    setLoading(false);
  };

  const createSession = async (total: number) => {
    const data = await createPracticeSession({
      subject,
      examType: filter !== 'ALL' ? (filter as 'WAEC' | 'JAMB') : 'ALL',
      isTimedExam: false,
      totalQuestions: total,
    });
    setSessionId(data.id);
  };

  const handleSelectAnswer = async (answer: string) => {
    if (answers[currentQuestion.id]) return;
    setSelectedAnswer(answer);
    setShowExplanation(true);
    const newAnswers = { ...answers, [currentQuestion.id]: answer };
    setAnswers(newAnswers);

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
      setCurrentIndex(currentIndex + 1);
      const nextQ = questions[currentIndex + 1];
      const prev = answers[nextQ?.id];
      setSelectedAnswer(prev || null);
      setShowExplanation(!!prev);
    } else {
      await finishSession();
    }
  };

  const handlePrev = () => {
    if (currentIndex > 0) {
      setCurrentIndex(currentIndex - 1);
      const prevQ = questions[currentIndex - 1];
      const prev = answers[prevQ?.id];
      setSelectedAnswer(prev || null);
      setShowExplanation(!!prev);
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
        source: 'subject_practice',
        subject,
        filter,
      },
    } as any);
  };

  const handleRestart = () => {
    void fetchQuestions();
  };

  if (loading) {
    return (
      <SafeAreaView style={[styles.safe, { backgroundColor: colors.screen }]}>
        <View style={styles.loadingContainer}>
          <ActivityIndicator size="large" color="#1D4ED8" />
          <Text style={[styles.loadingText, { color: colors.muted }]}>Loading questions...</Text>
        </View>
      </SafeAreaView>
    );
  }

  if (questions.length === 0) {
    return (
      <SafeAreaView style={[styles.safe, { backgroundColor: colors.screen }]}>
        <TouchableOpacity style={[styles.backBtn, { backgroundColor: colors.soft }]} onPress={() => router.replace('/practice' as any)}>
          <ArrowLeft size={20} color={colors.text} strokeWidth={2} />
        </TouchableOpacity>
        <View style={styles.emptyContainer}>
          <Text style={[styles.emptyTitle, { color: colors.text }]}>No questions found</Text>
          <Text style={[styles.emptyText, { color: colors.muted }]}>Try a different filter or check back later.</Text>
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={[styles.safe, { backgroundColor: colors.screen }]}>
      <LinearGradient colors={colors.hero} style={[styles.progressShell, { borderBottomColor: colors.border }]}>
        <View style={styles.topBar}>
          <TouchableOpacity style={[styles.backBtn, { backgroundColor: colors.soft, borderColor: colors.border }]} onPress={() => router.replace('/practice' as any)} activeOpacity={0.7}>
            <ArrowLeft size={22} color={colors.text} strokeWidth={2} />
          </TouchableOpacity>
          <View style={styles.topBarCenter}>
            <View style={[styles.subjectDot, { backgroundColor: subjectConfig?.color || '#1D4ED8' }]} />
            <Text style={[styles.subjectLabel, { color: colors.text }]}>{subjectConfig?.label}</Text>
          </View>
          <TouchableOpacity style={[styles.restartBtn, { backgroundColor: colors.soft, borderColor: colors.border }]} onPress={handleRestart} activeOpacity={0.75}>
            <RotateCcw size={22} color={colors.text} strokeWidth={2.1} />
          </TouchableOpacity>
        </View>

        <View style={styles.progressBarWrap}>
          <ProgressBar current={currentIndex + 1} total={questions.length} color={subjectConfig?.color || '#1D4ED8'} showLabel={false} />
        </View>
        <View style={styles.displayToggleRow}>
          <Text style={[styles.displayToggleTitle, { color: colors.muted }]}>
            {prioritizeWeakTopics ? 'Adaptive focus is on from Settings' : 'Adaptive focus is off in Settings'}
          </Text>
        </View>
        <View style={styles.progressSummary}>
          <View style={[styles.summaryPill, { backgroundColor: colors.surface, borderColor: colors.border }]}>
            <Text style={[styles.summaryPillValue, { color: colors.text }]}>{currentIndex + 1}/{questions.length}</Text>
            <Text style={[styles.summaryPillLabel, { color: colors.muted }]}>Progress</Text>
          </View>
          <View style={[styles.summaryPill, { backgroundColor: colors.surface, borderColor: colors.border }]}>
            <Text style={[styles.summaryPillValue, { color: colors.text }]}>{accuracy}%</Text>
            <Text style={[styles.summaryPillLabel, { color: colors.muted }]}>Accuracy</Text>
          </View>
        </View>
      </LinearGradient>

      <ScrollView style={styles.scroll} showsVerticalScrollIndicator={false}>
        <View style={styles.content}>
          <View style={[styles.coachCard, { backgroundColor: colors.coachBg, borderColor: colors.coachBorder }]}>
            <View style={styles.coachHeader}>
              <View style={styles.coachIconWrap}>
                <Sparkles size={18} color="#F59E0B" strokeWidth={2.2} />
              </View>
              <Text style={[styles.coachTitle, { color: isDark ? '#FDE68A' : '#9A3412' }]}>Practice Coach</Text>
            </View>
            <Text style={[styles.coachText, { color: colors.coachText }]}>
              {showExplanation
                ? selectedAnswer === currentQuestion.correct_answer
                  ? 'Nice. Read the explanation anyway so you lock in why the answer works.'
                  : 'Slow down and study the explanation before moving on. The correction matters more than the score.'
                : weakTopics[0]
                  ? `You have been missing ${weakTopics[0].topic}. This round is steering you back there so you can rebuild confidence.`
                  : 'Answer first, then use the explanation to strengthen understanding before you continue.'}
            </Text>
            {weakTopics.length > 0 && (
              <View style={styles.weakTopicRow}>
                {weakTopics.map((item) => (
                  <View key={`${item.subject}-${item.topic}`} style={[styles.weakTopicPill, { backgroundColor: isDark ? '#3A2811' : '#FFFFFF' }]}>
                    <Text style={[styles.weakTopicPillText, { color: isDark ? '#FDE68A' : '#C2410C' }]}>
                      {item.topic} · {item.recommendedDifficulty}
                    </Text>
                  </View>
                ))}
              </View>
            )}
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

          {showExplanation && (
            <ExplanationPanel
              explanation={currentQuestion.explanation}
              isCorrect={selectedAnswer === currentQuestion.correct_answer}
              useScientificNotation
              isDark={isDark}
            />
          )}
        </View>
      </ScrollView>

      <View style={[styles.navBar, { backgroundColor: colors.surface, borderTopColor: colors.border }]}>
        <TouchableOpacity
          style={[styles.navBtn, { backgroundColor: colors.soft, borderColor: colors.border }, currentIndex === 0 && styles.navBtnDisabled]}
          onPress={handlePrev}
          disabled={currentIndex === 0}
          activeOpacity={0.7}
        >
          <ArrowLeft size={20} color={currentIndex === 0 ? '#CBD5E1' : colors.text} strokeWidth={2} />
          <Text style={[styles.navBtnText, { color: colors.text }, currentIndex === 0 && styles.navBtnTextDisabled]}>Previous</Text>
        </TouchableOpacity>

        {!selectedAnswer && <Text style={[styles.selectHint, { color: colors.muted }]}>Select an answer to unlock review</Text>}

        {selectedAnswer && (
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
        )}
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: {
    flex: 1,
    backgroundColor: '#EAF0F8',
  },
  loadingContainer: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 14,
  },
  loadingText: {
    color: '#64748B',
    fontSize: 15,
  },
  emptyContainer: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    padding: 32,
  },
  emptyTitle: {
    fontSize: 20,
    fontWeight: '800',
    color: '#0F172A',
  },
  emptyText: {
    fontSize: 14,
    color: '#64748B',
    textAlign: 'center',
  },
  topBar: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 14,
  },
  backBtn: {
    width: 54,
    height: 54,
    borderRadius: 18,
    backgroundColor: '#F1F5F9',
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
  },
  restartBtn: {
    width: 54,
    height: 54,
    borderRadius: 18,
    backgroundColor: '#F8FAFC',
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
  },
  topBarCenter: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  subjectDot: {
    width: 10,
    height: 10,
    borderRadius: 5,
  },
  subjectLabel: {
    fontSize: 18,
    fontWeight: '800',
    color: '#0F172A',
  },
  progressShell: {
    paddingHorizontal: 16,
    paddingTop: 8,
    paddingBottom: 18,
    borderBottomWidth: 1,
  },
  progressSummary: {
    flexDirection: 'row',
    gap: 10,
  },
  progressBarWrap: {
    marginBottom: 12,
  },
  displayToggleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'flex-start',
    marginBottom: 16,
    paddingHorizontal: 2,
  },
  displayToggleTitle: {
    color: '#475569',
    fontSize: 15,
    fontWeight: '600',
  },
  summaryPill: {
    flex: 1,
    borderRadius: 18,
    backgroundColor: '#F8FAFC',
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderWidth: 1,
  },
  summaryPillValue: {
    color: '#0F172A',
    fontSize: 24,
    fontWeight: '800',
    marginBottom: 2,
  },
  summaryPillLabel: {
    color: '#64748B',
    fontSize: 12,
    fontWeight: '700',
    textTransform: 'uppercase',
    letterSpacing: 0.7,
  },
  scroll: {
    flex: 1,
  },
  content: {
    paddingHorizontal: 16,
    paddingVertical: 16,
    paddingBottom: 24,
  },
  coachCard: {
    backgroundColor: '#FFF7ED',
    borderRadius: 20,
    padding: 18,
    borderWidth: 1,
    borderColor: '#FED7AA',
    marginBottom: 14,
  },
  coachHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginBottom: 8,
  },
  coachIconWrap: {
    width: 40,
    height: 40,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'rgba(245,158,11,0.14)',
  },
  coachTitle: {
    color: '#9A3412',
    fontSize: 16,
    fontWeight: '800',
  },
  coachText: {
    color: '#7C2D12',
    fontSize: 16,
    lineHeight: 29,
  },
  weakTopicRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    marginTop: 12,
  },
  weakTopicPill: {
    borderRadius: 999,
    backgroundColor: '#FFFFFF',
    paddingHorizontal: 12,
    paddingVertical: 8,
  },
  weakTopicPillText: {
    color: '#C2410C',
    fontSize: 12,
    fontWeight: '700',
  },
  navBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingVertical: 14,
    backgroundColor: '#fff',
    borderTopWidth: 1,
    borderTopColor: '#E2E8F0',
  },
  navBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderRadius: 14,
    backgroundColor: '#F1F5F9',
    borderWidth: 1.5,
    borderColor: '#E2E8F0',
  },
  navBtnDisabled: {
    opacity: 0.4,
  },
  navBtnText: {
    fontSize: 14,
    fontWeight: '700',
    color: '#0F172A',
  },
  navBtnTextDisabled: {
    color: '#CBD5E1',
  },
  selectHint: {
    fontSize: 13,
    color: '#94A3B8',
    fontStyle: 'italic',
    flex: 1,
    textAlign: 'center',
    paddingHorizontal: 12,
  },
  nextBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 20,
    paddingVertical: 11,
    borderRadius: 14,
    backgroundColor: '#1D4ED8',
  },
  finishBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 20,
    paddingVertical: 11,
    borderRadius: 14,
    backgroundColor: '#059669',
  },
  nextBtnText: {
    fontSize: 14,
    fontWeight: '800',
    color: '#fff',
  },
});
