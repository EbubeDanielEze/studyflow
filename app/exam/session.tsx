import { useEffect, useState, useCallback, useRef } from 'react';
import { View, Text, ScrollView, StyleSheet, TouchableOpacity, ActivityIndicator, useColorScheme } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { ArrowLeft, ArrowRight, Flag, CircleCheck } from 'lucide-react-native';
import { completePracticeSession, createPracticeSession, getActiveExamSession, getAppPreferences, getExamQuestions, getJambExamQuestions, getQuestionsByIds, saveUserAnswer, updateActiveExamSession } from '@/lib/repository';
import { ActiveExamSession, AppPreferences, Question, Subject } from '@/types/database';
import QuestionCard from '@/components/QuestionCard';
import Timer from '@/components/Timer';
import ProgressBar from '@/components/ProgressBar';

export default function ExamSessionScreen() {
  const { subjects, examType, questionCount, durationMinutes, examMode, resume } = useLocalSearchParams<{
    subjects: string;
    examType: string;
    questionCount: string;
    durationMinutes: string;
    examMode?: string;
    resume?: string;
  }>();
  const router = useRouter();

  const [questions, setQuestions] = useState<Question[]>([]);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [answers, setAnswers] = useState<Record<string, string>>({});
  const [loading, setLoading] = useState(true);
  const [sessionId, setSessionId] = useState<string | null>(null);
  const [submitted, setSubmitted] = useState(false);
  const [preferences, setPreferences] = useState<AppPreferences | null>(null);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [activeSessionMeta, setActiveSessionMeta] = useState<ActiveExamSession | null>(null);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const submittingRef = useRef(false);
  const systemScheme = useColorScheme();

  const totalDuration = (activeSessionMeta?.duration_minutes ?? parseInt(durationMinutes || '40')) * 60;
  const elapsedSeconds = activeSessionMeta?.started_at
    ? Math.max(0, Math.floor((Date.now() - new Date(activeSessionMeta.started_at).getTime()) / 1000))
    : 0;
  const remainingDuration = Math.max(0, totalDuration - elapsedSeconds);
  const count = parseInt(questionCount || '10');
  const subjectList = (subjects || '').split(',').filter(Boolean) as Subject[];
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
      }
    : {
        screen: '#F1F5F9',
        surface: '#FFFFFF',
        soft: '#F1F5F9',
        text: '#0F172A',
        muted: '#64748B',
        border: '#E2E8F0',
      };

  useEffect(() => {
    void fetchQuestions();
  }, [subjects, examType, questionCount, durationMinutes, examMode, resume]);

  const fetchQuestions = async () => {
    setLoading(true);
    setLoadError(null);
    try {
      const [prefs, activeSession] = await Promise.all([getAppPreferences(), getActiveExamSession()]);
      setPreferences(prefs);
      const shouldResume = Boolean(activeSession && resume === '1');

      if (shouldResume && activeSession) {
        const data = await getQuestionsByIds(activeSession.question_ids);
        if (data.length > 0) {
          setQuestions(data as Question[]);
          setAnswers(activeSession.answers ?? {});
          setCurrentIndex(Math.min(activeSession.current_index ?? 0, Math.max(data.length - 1, 0)));
          setSessionId(activeSession.session_id);
          setActiveSessionMeta(activeSession);
          return;
        }
        await updateActiveExamSession(null);
      }

      const data =
        examMode === 'jamb-structured'
          ? await getJambExamQuestions(subjectList)
          : await getExamQuestions(subjectList, (examType as 'WAEC' | 'JAMB' | 'BOTH') || 'BOTH', count);
      if (data.length > 0) {
        setQuestions(data as Question[]);
        await createSession(data as Question[]);
      }
    } catch (error) {
      setLoadError(error instanceof Error ? error.message : 'The exam could not be prepared right now.');
    } finally {
      setLoading(false);
    }
  };

  const createSession = async (questionSet: Question[]) => {
    const createdSession = await createPracticeSession({
      subject: subjectList.length === 1 ? subjectList[0] : null,
      examType: examType !== 'BOTH' ? (examType as 'WAEC' | 'JAMB') : 'BOTH',
      isTimedExam: true,
      totalQuestions: questionSet.length,
    });
    const nextActiveSession: ActiveExamSession = {
      session_id: createdSession.id,
      subjects: subjectList,
      exam_type: ((examType as 'WAEC' | 'JAMB' | 'BOTH') || 'BOTH'),
      exam_mode: examMode === 'jamb-structured' ? 'jamb-structured' : 'standard',
      duration_minutes: parseInt(durationMinutes || '40'),
      question_ids: questionSet.map((question) => question.id),
      answers: {},
      current_index: 0,
      started_at: new Date().toISOString(),
    };
    setSessionId(createdSession.id);
    setActiveSessionMeta(nextActiveSession);
    await updateActiveExamSession(nextActiveSession);
  };

  const handleSelectAnswer = (answer: string) => {
    if (submitted) return;
    const nextAnswers = { ...answers, [questions[currentIndex].id]: answer };
    setAnswers(nextAnswers);
    const nextSession = sessionId
      ? {
          session_id: sessionId,
          subjects: activeSessionMeta?.subjects ?? subjectList,
          exam_type: activeSessionMeta?.exam_type ?? (((examType as 'WAEC' | 'JAMB' | 'BOTH') || 'BOTH')),
          exam_mode: activeSessionMeta?.exam_mode ?? (examMode === 'jamb-structured' ? 'jamb-structured' : 'standard'),
          duration_minutes: activeSessionMeta?.duration_minutes ?? parseInt(durationMinutes || '40'),
          question_ids: questions.map((question) => question.id),
          answers: nextAnswers,
          current_index: currentIndex,
          started_at: activeSessionMeta?.started_at ?? new Date().toISOString(),
        }
      : null;
    if (nextSession) {
      setActiveSessionMeta(nextSession);
      void updateActiveExamSession(nextSession);
    }
  };

  const handleSubmit = useCallback(async () => {
    if (submitted || submittingRef.current || !sessionId || questions.length === 0) return;
    submittingRef.current = true;
    setSubmitError(null);
    setSubmitted(true);

    try {
      const correct = questions.filter((q) => answers[q.id] === q.correct_answer).length;
      await Promise.all(
        questions.map((q) =>
          saveUserAnswer({
            sessionId,
            questionId: q.id,
            selectedAnswer: answers[q.id] || null,
            isCorrect: answers[q.id] === q.correct_answer,
          })
        )
      );
      await completePracticeSession(sessionId, correct, questions.length);
      await updateActiveExamSession(null);

      router.replace(`/results/${sessionId}` as any);
    } catch (error) {
      submittingRef.current = false;
      setSubmitted(false);
      setSubmitError(error instanceof Error ? error.message : 'Your exam could not be saved. Try submitting again.');
    }
  }, [submitted, sessionId, questions, answers]);

  const handleTimeUp = useCallback(() => {
    handleSubmit();
  }, [handleSubmit]);

  const answeredCount = Object.keys(answers).length;
  const currentQuestion = questions[currentIndex];

  if (loading) {
    return (
      <SafeAreaView style={[styles.safe, { backgroundColor: colors.screen }]}>
        <View style={styles.loadingContainer}>
          <ActivityIndicator size="large" color="#1D4ED8" />
          <Text style={[styles.loadingText, { color: colors.muted }]}>Preparing your exam...</Text>
        </View>
      </SafeAreaView>
    );
  }

  if (questions.length === 0) {
    return (
      <SafeAreaView style={[styles.safe, { backgroundColor: colors.screen }]}>
        <TouchableOpacity style={[styles.backBtn, { backgroundColor: colors.soft }]} onPress={() => router.back()}>
          <ArrowLeft size={20} color={colors.text} strokeWidth={2} />
        </TouchableOpacity>
        <View style={styles.emptyContainer}>
          <Text style={[styles.emptyTitle, { color: colors.text }]}>{loadError ? 'Exam unavailable' : 'No questions available'}</Text>
          <Text style={[styles.emptyText, { color: colors.muted }]}>
            {loadError ?? 'Please adjust your exam settings, add more content, or try a different subject mix.'}
          </Text>
          <TouchableOpacity
            style={styles.retryBtn}
            onPress={() => {
              void fetchQuestions();
            }}
            activeOpacity={0.85}
          >
            <Text style={styles.retryBtnText}>Try again</Text>
          </TouchableOpacity>
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={[styles.safe, { backgroundColor: colors.screen }]}>
      <View style={[styles.topBar, { backgroundColor: colors.surface, borderBottomColor: colors.border }]}>
        <View style={styles.topBarLeft}>
          <Flag size={18} color="#DC2626" strokeWidth={2} />
          <Text style={[styles.examLabel, { color: colors.text }]}>Mock Exam</Text>
        </View>
        <Timer
          totalSeconds={remainingDuration}
          onTimeUp={handleTimeUp}
          paused={submitted}
          isDark={isDark}
        />
        <Text style={[styles.answeredText, { color: colors.text }]}>{answeredCount}/{questions.length}</Text>
      </View>

      <View style={[styles.progressBarWrap, { backgroundColor: colors.surface, borderBottomColor: colors.border }]}>
        <ProgressBar
          current={currentIndex + 1}
          total={questions.length}
          color="#DC2626"
          showLabel={false}
        />
      </View>

      <View style={styles.questionNav}>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.questionNavContent}>
          {questions.map((q, idx) => {
            const isAnswered = !!answers[q.id];
            const isCurrent = idx === currentIndex;
            return (
              <TouchableOpacity
                key={q.id}
                style={[
                  styles.qNavDot,
                  { backgroundColor: colors.soft, borderColor: colors.border },
                  isCurrent && styles.qNavDotCurrent,
                  isAnswered && !isCurrent && styles.qNavDotAnswered,
                ]}
                onPress={() => {
                  setCurrentIndex(idx);
                  if (sessionId) {
                    const nextSession = {
                      session_id: sessionId,
                      subjects: activeSessionMeta?.subjects ?? subjectList,
                      exam_type: activeSessionMeta?.exam_type ?? (((examType as 'WAEC' | 'JAMB' | 'BOTH') || 'BOTH')),
                      exam_mode: activeSessionMeta?.exam_mode ?? (examMode === 'jamb-structured' ? 'jamb-structured' : 'standard'),
                      duration_minutes: activeSessionMeta?.duration_minutes ?? parseInt(durationMinutes || '40'),
                      question_ids: questions.map((question) => question.id),
                      answers,
                      current_index: idx,
                      started_at: activeSessionMeta?.started_at ?? new Date().toISOString(),
                    };
                    setActiveSessionMeta(nextSession);
                    void updateActiveExamSession(nextSession);
                  }
                }}
              >
                <Text style={[
                  styles.qNavDotText,
                  isCurrent && styles.qNavDotTextCurrent,
                  isAnswered && !isCurrent && styles.qNavDotTextAnswered,
                ]}>
                  {idx + 1}
                </Text>
              </TouchableOpacity>
            );
          })}
        </ScrollView>
      </View>

      {submitError ? (
        <View style={styles.submitErrorWrap}>
          <Text style={styles.submitErrorText}>{submitError}</Text>
          <TouchableOpacity onPress={() => void handleSubmit()} activeOpacity={0.85}>
            <Text style={styles.submitRetryText}>Try again</Text>
          </TouchableOpacity>
        </View>
      ) : null}

      <ScrollView style={styles.scroll} showsVerticalScrollIndicator={false}>
        <View style={styles.content}>
          <QuestionCard
            question={currentQuestion}
            questionNumber={currentIndex + 1}
            totalQuestions={questions.length}
            selectedAnswer={answers[currentQuestion.id] || null}
            showResult={false}
            onSelectAnswer={handleSelectAnswer}
            useScientificNotation
            isDark={isDark}
          />
        </View>
      </ScrollView>

      <View style={[styles.navBar, { backgroundColor: colors.surface, borderTopColor: colors.border }]}>
        <TouchableOpacity
          style={[styles.navBtn, { backgroundColor: colors.soft, borderColor: colors.border }, currentIndex === 0 && styles.navBtnDisabled]}
          onPress={() => {
            const nextIndex = currentIndex - 1;
            setCurrentIndex(nextIndex);
            if (sessionId) {
              const nextSession = {
                session_id: sessionId,
                subjects: activeSessionMeta?.subjects ?? subjectList,
                exam_type: activeSessionMeta?.exam_type ?? (((examType as 'WAEC' | 'JAMB' | 'BOTH') || 'BOTH')),
                exam_mode: activeSessionMeta?.exam_mode ?? (examMode === 'jamb-structured' ? 'jamb-structured' : 'standard'),
                duration_minutes: activeSessionMeta?.duration_minutes ?? parseInt(durationMinutes || '40'),
                question_ids: questions.map((question) => question.id),
                answers,
                current_index: nextIndex,
                started_at: activeSessionMeta?.started_at ?? new Date().toISOString(),
              };
              setActiveSessionMeta(nextSession);
              void updateActiveExamSession(nextSession);
            }
          }}
          disabled={currentIndex === 0}
          activeOpacity={0.7}
        >
          <ArrowLeft size={20} color={currentIndex === 0 ? '#CBD5E1' : colors.text} strokeWidth={2} />
          <Text style={[styles.navBtnText, { color: colors.text }, currentIndex === 0 && styles.navBtnTextDisabled]}>Prev</Text>
        </TouchableOpacity>

        {currentIndex < questions.length - 1 ? (
          <TouchableOpacity
            style={styles.nextBtn}
            onPress={() => {
              const nextIndex = currentIndex + 1;
              setCurrentIndex(nextIndex);
              if (sessionId) {
                const nextSession = {
                  session_id: sessionId,
                  subjects: activeSessionMeta?.subjects ?? subjectList,
                  exam_type: activeSessionMeta?.exam_type ?? (((examType as 'WAEC' | 'JAMB' | 'BOTH') || 'BOTH')),
                  exam_mode: activeSessionMeta?.exam_mode ?? (examMode === 'jamb-structured' ? 'jamb-structured' : 'standard'),
                  duration_minutes: activeSessionMeta?.duration_minutes ?? parseInt(durationMinutes || '40'),
                  question_ids: questions.map((question) => question.id),
                  answers,
                  current_index: nextIndex,
                  started_at: activeSessionMeta?.started_at ?? new Date().toISOString(),
                };
                setActiveSessionMeta(nextSession);
                void updateActiveExamSession(nextSession);
              }
            }}
            activeOpacity={0.85}
          >
            <Text style={styles.nextBtnText}>Next</Text>
            <ArrowRight size={20} color="#fff" strokeWidth={2} />
          </TouchableOpacity>
        ) : (
          <TouchableOpacity
            style={[styles.submitBtn, answeredCount < questions.length && styles.submitBtnPartial]}
            onPress={handleSubmit}
            activeOpacity={0.85}
          >
            <CircleCheck size={20} color="#fff" strokeWidth={2} />
            <Text style={styles.nextBtnText}>
              Submit {answeredCount < questions.length ? `(${answeredCount}/${questions.length})` : 'Exam'}
            </Text>
          </TouchableOpacity>
        )}
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: {
    flex: 1,
    backgroundColor: '#F1F5F9',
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
    fontWeight: '700',
    color: '#0F172A',
  },
  emptyText: {
    fontSize: 14,
    color: '#64748B',
    textAlign: 'center',
  },
  retryBtn: {
    marginTop: 12,
    backgroundColor: '#1D4ED8',
    paddingHorizontal: 18,
    paddingVertical: 12,
    borderRadius: 14,
  },
  retryBtnText: {
    color: '#fff',
    fontSize: 14,
    fontWeight: '700',
  },
  backBtn: {
    margin: 16,
    width: 40,
    height: 40,
    borderRadius: 12,
    backgroundColor: '#F1F5F9',
    alignItems: 'center',
    justifyContent: 'center',
  },
  topBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingVertical: 12,
    backgroundColor: '#fff',
    borderBottomWidth: 1,
    borderBottomColor: '#E2E8F0',
  },
  topBarLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  examLabel: {
    fontSize: 15,
    fontWeight: '700',
    color: '#0F172A',
  },
  answeredText: {
    fontSize: 13,
    fontWeight: '600',
    color: '#64748B',
  },
  progressBarWrap: {
    paddingHorizontal: 16,
    paddingVertical: 8,
    backgroundColor: '#fff',
  },
  displayToggleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: 10,
  },
  displayToggleTitle: {
    color: '#475569',
    fontSize: 13,
    fontWeight: '700',
  },
  questionNav: {
    backgroundColor: '#fff',
    paddingBottom: 10,
    borderBottomWidth: 1,
    borderBottomColor: '#E2E8F0',
  },
  questionNavContent: {
    paddingHorizontal: 16,
    gap: 6,
    flexDirection: 'row',
  },
  qNavDot: {
    width: 32,
    height: 32,
    borderRadius: 10,
    backgroundColor: '#F1F5F9',
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1.5,
    borderColor: '#E2E8F0',
  },
  qNavDotCurrent: {
    backgroundColor: '#EFF6FF',
    borderColor: '#2563EB',
  },
  qNavDotAnswered: {
    backgroundColor: '#ECFDF5',
    borderColor: '#059669',
  },
  qNavDotText: {
    fontSize: 12,
    fontWeight: '600',
    color: '#64748B',
  },
  qNavDotTextCurrent: {
    color: '#1D4ED8',
  },
  qNavDotTextAnswered: {
    color: '#059669',
  },
  scroll: {
    flex: 1,
  },
  content: {
    padding: 16,
    paddingBottom: 24,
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
  submitErrorWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
    paddingHorizontal: 16,
    paddingVertical: 10,
    backgroundColor: '#FEF2F2',
    borderBottomWidth: 1,
    borderBottomColor: '#FECACA',
  },
  submitErrorText: {
    flex: 1,
    color: '#991B1B',
    fontSize: 12,
    lineHeight: 18,
  },
  submitRetryText: {
    color: '#B91C1C',
    fontSize: 12,
    fontWeight: '800',
  },
  navBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderRadius: 12,
    backgroundColor: '#F1F5F9',
    borderWidth: 1.5,
    borderColor: '#E2E8F0',
  },
  navBtnDisabled: {
    opacity: 0.4,
  },
  navBtnText: {
    fontSize: 14,
    fontWeight: '600',
    color: '#0F172A',
  },
  navBtnTextDisabled: {
    color: '#CBD5E1',
  },
  nextBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 20,
    paddingVertical: 11,
    borderRadius: 12,
    backgroundColor: '#1D4ED8',
  },
  submitBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 20,
    paddingVertical: 11,
    borderRadius: 12,
    backgroundColor: '#059669',
  },
  submitBtnPartial: {
    backgroundColor: '#D97706',
  },
  nextBtnText: {
    fontSize: 14,
    fontWeight: '700',
    color: '#fff',
  },
});
