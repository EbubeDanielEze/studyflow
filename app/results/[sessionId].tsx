import { useEffect, useMemo, useState } from 'react';
import { ActivityIndicator, ScrollView, StyleSheet, Text, TouchableOpacity, View, useColorScheme, useWindowDimensions } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { LinearGradient } from 'expo-linear-gradient';
import { useLocalSearchParams, useRouter } from 'expo-router';
import {
  ArrowLeft,
  BookOpen,
  ChevronDown,
  ChevronUp,
  CircleCheck,
  CircleX,
  Flame,
  Home,
  RotateCcw,
  Sparkles,
  Target,
  Trophy,
} from 'lucide-react-native';
import { getAppPreferences, getSessionResults, saveQuestionBookmarks } from '@/lib/repository';
import { SUBJECTS } from '@/types/database';
import type { AppPreferences, PracticeSession, Question, UserAnswer } from '@/types/database';
import ExplanationPanel from '@/components/ExplanationPanel';
import { formatScientificText } from '@/lib/mathText';

interface AnswerWithQuestion extends UserAnswer {
  question: Question;
}

export default function ResultsScreen() {
  const {
    sessionId,
    source,
    lessonId,
    subjects,
    topics,
    filter: sourceFilter,
    count: sourceCount,
    subject: sourceSubjectParam,
  } = useLocalSearchParams<{
    sessionId: string;
    source?: string;
    lessonId?: string;
    subjects?: string;
    topics?: string;
    filter?: string;
    count?: string;
    subject?: string;
  }>();
  const router = useRouter();
  const systemScheme = useColorScheme();
  const { width } = useWindowDimensions();

  const [session, setSession] = useState<PracticeSession | null>(null);
  const [answers, setAnswers] = useState<AnswerWithQuestion[]>([]);
  const [loading, setLoading] = useState(true);
  const [expandedId, setExpandedId] = useState<string | null>(null);
  const [reviewFilter, setReviewFilter] = useState<'all' | 'correct' | 'incorrect'>('all');
  const [preferences, setPreferences] = useState<AppPreferences | null>(null);
  const [saveState, setSaveState] = useState<'idle' | 'saving' | 'saved'>('idle');
  const [loadError, setLoadError] = useState(false);
  const [saveError, setSaveError] = useState(false);

  useEffect(() => {
    void fetchResults();
  }, [sessionId]);

  const fetchResults = async () => {
    setLoading(true);
    setLoadError(false);
    try {
      const [result, prefs] = await Promise.all([getSessionResults(sessionId), getAppPreferences()]);
      setSession(result.session);
      setAnswers(result.answers.filter((answer) => answer.question) as AnswerWithQuestion[]);
      setPreferences(prefs);
    } catch {
      setLoadError(true);
    } finally {
      setLoading(false);
    }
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
        card: '#101A2C',
        cardSoft: '#162235',
        text: '#F8FAFC',
        muted: '#94A3B8',
        divider: '#22314A',
        reviewCorrect: '#052E26',
        reviewWrong: '#3A1015',
        reviewBadgeCorrect: '#D1FAE5',
        reviewBadgeWrong: '#FEE2E2',
        actionSoft: '#162235',
        actionSoftText: '#93C5FD',
      }
    : {
        screen: '#EAF0F8',
        card: '#FFFFFF',
        cardSoft: '#F8FAFC',
        text: '#0F172A',
        muted: '#64748B',
        divider: '#E2E8F0',
        reviewCorrect: '#F0FDF4',
        reviewWrong: '#FEF2F2',
        reviewBadgeCorrect: '#DCFCE7',
        reviewBadgeWrong: '#FEE2E2',
        actionSoft: '#EFF6FF',
        actionSoftText: '#1D4ED8',
      };

  const subjectConfig = SUBJECTS.find((item) => item.key === session?.subject);
  const wrongAnswers = answers.filter((item) => !item.is_correct);
  const correctAnswers = answers.filter((item) => item.is_correct);
  const score = session ? Math.round(session.score_percentage) : 0;
  const isTopicFlow = source === 'topic_practice' || source === 'topic_test';
  const topicLabel = topics?.split(',').map((item) => item.trim()).filter(Boolean)[0] ?? null;
  const topicAccuracy = Math.round((correctAnswers.length / Math.max(1, answers.length)) * 100);

  const grade = useMemo(() => {
    if (score >= 80) return { label: 'Excellent!', grad: ['#059669', '#047857'] as [string, string] };
    if (score >= 70) return { label: 'Good Pass!', grad: ['#0891B2', '#0369A1'] as [string, string] };
    if (score >= 50) return { label: 'Average', grad: ['#D97706', '#B45309'] as [string, string] };
    return { label: 'Keep Practicing', grad: ['#DC2626', '#B91C1C'] as [string, string] };
  }, [score]);

  const copyDeck = useMemo(() => {
    if (isTopicFlow) {
      const topicTitle = topicLabel ?? 'this topic';
      return {
        summaryTitle: source === 'topic_test' ? 'Topic Test Summary' : 'Topic Practice Summary',
        summaryText:
          source === 'topic_test'
            ? `This result belongs only to ${topicTitle}. Use it to decide whether to return to Learn, repeat Practice, or move into the next topic.`
            : `This result belongs only to ${topicTitle}. Revisit the taught method, tighten the weak steps, then repeat this topic practice.`,
        weakLabel: 'Steps to revisit',
        reviewCueTitle: 'Stay inside this topic until the method feels natural',
        reviewCueText:
          source === 'topic_test'
            ? 'Go back to the lesson notes, correct the weak steps, then retake this topic test only after the process feels clear.'
            : 'Read the explanation cards again, correct the weak steps, then repeat this topic practice before moving on.',
      };
    }

    if (score >= 80) {
      return {
        summaryTitle: 'Coach Summary',
        summaryText: 'You are exam-ready. Keep rotating through mixed mock exams to maintain speed and consistency.',
        weakLabel: 'Concepts to review',
        reviewCueTitle: 'Focus next on your missed questions',
        reviewCueText: 'Review these explanations now while the mistakes are still fresh, then repeat the subject to lock in the corrections.',
      };
    }
    if (score >= 60) {
      return {
        summaryTitle: 'Coach Summary',
        summaryText: 'You are close. Review missed explanations now, then do one more focused subject session before your next exam.',
        weakLabel: 'Concepts to review',
        reviewCueTitle: 'Focus next on your missed questions',
        reviewCueText: 'Review these explanations now while the mistakes are still fresh, then repeat the subject to lock in the corrections.',
      };
    }
    return {
      summaryTitle: 'Coach Summary',
      summaryText: 'Focus on correction, not speed. Review all wrong answers and return to short subject practice before another mock exam.',
      weakLabel: 'Concepts to review',
      reviewCueTitle: 'Focus next on your missed questions',
      reviewCueText: 'Review these explanations now while the mistakes are still fresh, then repeat the subject to lock in the corrections.',
    };
  }, [isTopicFlow, score, source, topicLabel]);

  const resultContext = useMemo(() => {
    if (!session) {
      return {
        secondaryLabel: 'Go Home',
        primaryLabel: 'Start New Exam',
        onSecondary: () => router.replace('/(tabs)/' as any),
        onPrimary: () => router.replace('/(tabs)/exam' as any),
      };
    }

    if (isTopicFlow && lessonId) {
      return {
        secondaryLabel: 'Back to Topic',
        primaryLabel: source === 'topic_test' ? 'Retake Topic Test' : 'Retake Topic Practice',
        onSecondary: () => router.replace(`/learn/${lessonId}` as any),
        onPrimary: () =>
          router.replace({
            pathname: '/learn/session/[lessonId]',
            params: { lessonId, mode: source === 'topic_test' ? 'test' : 'practice' },
          } as any),
      };
    }

    if (source === 'subject_practice' && session.subject) {
      const retryFilter = sourceFilter ?? (session.exam_type === 'WAEC' || session.exam_type === 'JAMB' ? session.exam_type : 'ALL');
      return {
        secondaryLabel: 'Back to Subject',
        primaryLabel: 'Practice Again',
        onSecondary: () =>
          router.replace({
            pathname: '/practice/[subject]',
            params: { subject: session.subject, filter: retryFilter },
          } as any),
        onPrimary: () =>
          router.replace({
            pathname: '/practice/[subject]',
            params: { subject: session.subject, filter: retryFilter },
          } as any),
      };
    }

    if (session.is_timed_exam) {
      return {
        secondaryLabel: 'Mock Exams',
        primaryLabel: 'Try Again',
        onSecondary: () => router.replace('/(tabs)/exam' as any),
        onPrimary: () => router.replace('/(tabs)/exam' as any),
      };
    }

    return {
      secondaryLabel: sourceSubjectParam ? 'Back to Subject' : 'Go Home',
      primaryLabel: 'Try Again',
      onSecondary: () =>
        sourceSubjectParam
          ? router.replace({
              pathname: '/practice/[subject]',
              params: { subject: sourceSubjectParam, filter: sourceFilter ?? 'ALL' },
            } as any)
          : router.replace('/(tabs)/' as any),
      onPrimary: () =>
        router.replace({
          pathname: '/practice/custom',
          params: {
            subjects,
            topics,
            filter: sourceFilter ?? 'ALL',
            count: sourceCount ?? '10',
          },
        } as any),
    };
  }, [isTopicFlow, lessonId, router, session, source, sourceCount, sourceFilter, sourceSubjectParam, subjects, topics]);

  const filteredAnswers = useMemo(() => {
    if (reviewFilter === 'correct') return correctAnswers;
    if (reviewFilter === 'incorrect') return wrongAnswers;
    return answers;
  }, [answers, correctAnswers, reviewFilter, wrongAnswers]);

  const handleSaveMissedQuestions = async () => {
    if (wrongAnswers.length === 0 || saveState === 'saving') return;
    setSaveState('saving');
    setSaveError(false);
    try {
      await saveQuestionBookmarks(wrongAnswers.map((item) => item.question_id));
      setSaveState('saved');
    } catch {
      setSaveState('idle');
      setSaveError(true);
    }
  };

  if (loading) {
    return (
      <SafeAreaView style={[styles.safe, { backgroundColor: colors.screen }]}>
        <View style={styles.loadingContainer}>
          <ActivityIndicator size="large" color="#1D4ED8" />
        </View>
      </SafeAreaView>
    );
  }

  if (loadError || !session) {
    return (
      <SafeAreaView style={[styles.safe, { backgroundColor: colors.screen }]}>
        <View style={styles.missingWrap}>
          <TouchableOpacity style={[styles.backChip, { backgroundColor: colors.card }]} onPress={() => router.back()} activeOpacity={0.85}>
            <ArrowLeft size={18} color={colors.text} strokeWidth={2.2} />
            <Text style={[styles.backChipText, { color: colors.text }]}>Back</Text>
          </TouchableOpacity>
          <View style={[styles.missingCard, { backgroundColor: colors.card }]}>
            <Text style={[styles.missingTitle, { color: colors.text }]}>{loadError ? 'Could not load result' : 'Result not available'}</Text>
            <Text style={[styles.missingText, { color: colors.muted }]}> 
              {loadError ? 'There was a problem loading this result. Check your connection and try again.' : 'This session could not be found. It may have been cleared, never finished, or opened from an invalid link.'}
            </Text>
            {loadError ? <TouchableOpacity style={styles.retryButton} onPress={() => void fetchResults()}><Text style={styles.retryButtonText}>Try again</Text></TouchableOpacity> : null}
          </View>
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={[styles.safe, { backgroundColor: colors.screen }]}>
      <ScrollView style={styles.scroll} showsVerticalScrollIndicator={false}>
        {isTopicFlow ? (
          <View style={styles.topicResultHeroWrap}>
            <View style={[styles.topicResultHeroCard, { backgroundColor: colors.card, borderColor: colors.divider }]}>
              <View style={styles.topicResultTrophyWrap}>
                <Trophy size={64} color="#FBBF24" strokeWidth={1.8} />
              </View>
              <Text style={[styles.topicResultCongrats, { color: colors.text }]}>Great Job!</Text>
              <Text style={styles.topicResultMode}>{source === 'topic_test' ? 'Topic Test Complete' : 'Topic Practice Complete'}</Text>
              <Text style={[styles.topicResultCongratsSub, { color: colors.muted }]}>
                {source === 'topic_test'
                  ? `You've completed the ${topicLabel ?? 'topic'} test.`
                  : `You've completed the ${topicLabel ?? 'topic'} practice session.`}
              </Text>

              <View style={styles.topicScoreGrid}>
                <View style={[styles.topicScoreCard, { backgroundColor: colors.cardSoft, borderColor: colors.divider }]}>
                  <Text style={[styles.topicScoreLabel, { color: colors.muted }]}>Score</Text>
                  <Text style={[styles.topicScoreValue, { color: colors.text }]}>{correctAnswers.length} / {session.total_questions}</Text>
                </View>
                <View style={[styles.topicScoreCard, { backgroundColor: colors.cardSoft, borderColor: colors.divider }]}>
                  <Text style={[styles.topicScoreLabel, { color: colors.muted }]}>Percentage</Text>
                  <Text style={[styles.topicScoreValue, { color: '#8B5CF6' }]}>{topicAccuracy}%</Text>
                </View>
              </View>

              <View style={styles.topicPerformanceRow}>
                <View style={styles.topicPerformanceItem}>
                  <CircleCheck size={16} color="#22C55E" strokeWidth={2.2} />
                  <Text style={[styles.topicPerformanceText, { color: colors.text }]}>Correct</Text>
                  <Text style={[styles.topicPerformanceNumber, { color: '#22C55E' }]}>{correctAnswers.length}</Text>
                </View>
                <View style={styles.topicPerformanceItem}>
                  <CircleX size={16} color="#EF4444" strokeWidth={2.2} />
                  <Text style={[styles.topicPerformanceText, { color: colors.text }]}>Incorrect</Text>
                  <Text style={[styles.topicPerformanceNumber, { color: '#EF4444' }]}>{wrongAnswers.length}</Text>
                </View>
              </View>

              <View style={[styles.topicHeroActions, { borderTopColor: colors.divider }]}>
                <TouchableOpacity
                  style={[styles.topicHeroActionSecondary, { backgroundColor: colors.cardSoft, borderColor: colors.divider }]}
                  onPress={resultContext.onSecondary}
                  activeOpacity={0.85}
                >
                  <Text style={[styles.topicHeroActionSecondaryText, { color: colors.text }]}>{resultContext.secondaryLabel}</Text>
                </TouchableOpacity>
                <TouchableOpacity style={styles.topicHeroActionPrimary} onPress={resultContext.onPrimary} activeOpacity={0.85}>
                  <Text style={styles.topicHeroActionPrimaryText}>{resultContext.primaryLabel}</Text>
                </TouchableOpacity>
              </View>
            </View>
          </View>
        ) : (
          <LinearGradient colors={grade.grad} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={styles.hero}>
            <View style={styles.trophyCircle}>
              <Trophy size={40} color="#fff" strokeWidth={1.5} />
            </View>
            <Text style={styles.gradeLabel}>{grade.label}</Text>
            <Text style={styles.scoreText}>{score}%</Text>
            <Text style={styles.scoreSub}>{session.correct_answers} out of {session.total_questions} correct</Text>
            <View style={styles.heroBadges}>
              {subjectConfig ? (
                <View style={styles.heroBadge}>
                  <Text style={styles.heroBadgeText}>{subjectConfig.label}</Text>
                </View>
              ) : null}
              <View style={styles.heroBadge}>
                <Text style={styles.heroBadgeText}>{session.is_timed_exam ? 'Mock Exam' : 'Practice'}</Text>
              </View>
            </View>
          </LinearGradient>
        )}

        <View style={styles.content}>
          {!isTopicFlow ? (
            <View style={[styles.statsRow, { backgroundColor: colors.card }]}>
              <View style={styles.statItem}>
                <Target size={20} color="#1D4ED8" strokeWidth={2} />
                <Text style={[styles.statValue, { color: colors.text }]}>{correctAnswers.length}</Text>
                <Text style={[styles.statLabel, { color: colors.muted }]}>Correct</Text>
              </View>
              <View style={[styles.statDivider, { backgroundColor: colors.divider }]} />
              <View style={styles.statItem}>
                <CircleX size={20} color="#DC2626" strokeWidth={2} />
                <Text style={[styles.statValue, { color: colors.text }]}>{wrongAnswers.length}</Text>
                <Text style={[styles.statLabel, { color: colors.muted }]}>Wrong</Text>
              </View>
              <View style={[styles.statDivider, { backgroundColor: colors.divider }]} />
              <View style={styles.statItem}>
                <BookOpen size={20} color="#D97706" strokeWidth={2} />
                <Text style={[styles.statValue, { color: colors.text }]}>{session.total_questions}</Text>
                <Text style={[styles.statLabel, { color: colors.muted }]}>Total</Text>
              </View>
            </View>
          ) : null}

          <View style={[styles.coachCard, { backgroundColor: colors.card }]}>
            <View style={styles.coachHeader}>
              <Sparkles size={18} color="#1D4ED8" strokeWidth={2.2} />
              <Text style={[styles.coachTitle, { color: colors.text }]}>{copyDeck.summaryTitle}</Text>
            </View>
            <Text style={[styles.coachText, { color: colors.muted }]}>{copyDeck.summaryText}</Text>
          </View>

          {isTopicFlow ? (
            <View style={[styles.topicPathCard, { backgroundColor: colors.cardSoft, borderColor: colors.divider }]}>
              <Text style={[styles.topicPathEyebrow, { color: colors.muted }]}>Return path</Text>
              <Text style={[styles.topicPathTitle, { color: colors.text }]}>{topicLabel ?? 'Topic'} learning flow</Text>
              <Text style={[styles.topicPathText, { color: colors.muted }]}>
                Go back to Learn, review the method, then continue through Practice or Test from the same topic page.
              </Text>
            </View>
          ) : null}

          <View style={styles.breakdownRow}>
            <View style={[styles.breakdownCard, { backgroundColor: colors.card }]}>
              <Flame size={18} color="#059669" strokeWidth={2.2} />
              <Text style={[styles.breakdownValue, { color: colors.text }]}>{topicAccuracy}%</Text>
              <Text style={[styles.breakdownLabel, { color: colors.muted }]}>Accuracy</Text>
            </View>
            <View style={[styles.breakdownCard, { backgroundColor: colors.card }]}>
              <CircleX size={18} color="#DC2626" strokeWidth={2.2} />
              <Text style={[styles.breakdownValue, { color: colors.text }]}>{wrongAnswers.length}</Text>
              <Text style={[styles.breakdownLabel, { color: colors.muted }]}>{copyDeck.weakLabel}</Text>
            </View>
          </View>

          {wrongAnswers.length > 0 ? (
            <View style={[styles.reviewCueCard, { backgroundColor: colors.card }]}>
              <Text style={[styles.reviewCueTitle, { color: colors.text }]}>{copyDeck.reviewCueTitle}</Text>
              <Text style={[styles.reviewCueText, { color: colors.muted }]}>{copyDeck.reviewCueText}</Text>
              {saveError ? <Text style={styles.saveErrorText}>Could not save these questions. Try again.</Text> : null}
              <View style={styles.reviewCueActions}>
                <TouchableOpacity
                  style={[styles.reviewActionSecondary, width < 420 && styles.reviewActionStacked, { backgroundColor: colors.actionSoft }]}
                  onPress={() => void handleSaveMissedQuestions()}
                  activeOpacity={0.85}
                  disabled={saveState === 'saving' || saveState === 'saved'}
                >
                  <Text style={[styles.reviewActionSecondaryText, { color: colors.actionSoftText }]}>
                    {saveState === 'saving' ? 'Saving...' : saveState === 'saved' ? 'Saved to Review' : 'Save Missed Questions'}
                  </Text>
                </TouchableOpacity>
                <TouchableOpacity
                  style={[styles.reviewActionPrimary, width < 420 && styles.reviewActionStacked]}
                  onPress={() => router.push('/review')}
                  activeOpacity={0.85}
                >
                  <Text style={styles.reviewActionPrimaryText}>Open Review Hub</Text>
                </TouchableOpacity>
              </View>
            </View>
          ) : null}

          {answers.length > 0 ? (
            <>
              <View style={styles.reviewHeaderRow}>
                <Text style={[styles.sectionTitle, { color: colors.text }]}>{isTopicFlow ? 'Review Answers' : 'Question Review'}</Text>
              </View>
              <Text style={[styles.sectionHint, { color: colors.muted }]}>
                {isTopicFlow
                  ? 'Filter your answers, then open each one to review the method and correction.'
                  : 'Open any question to see the explanation and correct answer.'}
              </Text>

              {isTopicFlow ? (
                <View style={[styles.filterTabsWrap, { backgroundColor: colors.card }]}>
                  <TouchableOpacity style={[styles.filterTab, reviewFilter === 'all' && styles.filterTabActive]} onPress={() => setReviewFilter('all')} activeOpacity={0.88}>
                    <Text style={[styles.filterTabText, reviewFilter === 'all' && styles.filterTabTextActive]}>All ({answers.length})</Text>
                  </TouchableOpacity>
                  <TouchableOpacity style={[styles.filterTab, reviewFilter === 'correct' && styles.filterTabActive]} onPress={() => setReviewFilter('correct')} activeOpacity={0.88}>
                    <Text style={[styles.filterTabText, reviewFilter === 'correct' && styles.filterTabTextActive]}>Correct ({correctAnswers.length})</Text>
                  </TouchableOpacity>
                  <TouchableOpacity style={[styles.filterTab, reviewFilter === 'incorrect' && styles.filterTabActive]} onPress={() => setReviewFilter('incorrect')} activeOpacity={0.88}>
                    <Text style={[styles.filterTabText, reviewFilter === 'incorrect' && styles.filterTabTextActive]}>Incorrect ({wrongAnswers.length})</Text>
                  </TouchableOpacity>
                </View>
              ) : null}

              {filteredAnswers.map((item, idx) => {
                const isExpanded = expandedId === item.id;
                return (
                  <View key={item.id} style={[styles.reviewCard, { backgroundColor: item.is_correct ? colors.reviewCorrect : colors.reviewWrong }]}>
                    <TouchableOpacity style={styles.reviewHeader} onPress={() => setExpandedId(isExpanded ? null : item.id)} activeOpacity={0.78}>
                      <View style={[styles.reviewBadge, { backgroundColor: item.is_correct ? colors.reviewBadgeCorrect : colors.reviewBadgeWrong }]}>
                        {item.is_correct ? (
                          <CircleCheck size={18} color="#059669" strokeWidth={2} />
                        ) : (
                          <CircleX size={18} color="#DC2626" strokeWidth={2} />
                        )}
                      </View>
                      <Text style={[styles.reviewQ, { color: colors.text }]} numberOfLines={isExpanded ? undefined : 2}>
                        Q{idx + 1}. {formatScientificText(item.question?.question_text ?? '')}
                      </Text>
                      {isExpanded ? (
                        <ChevronUp size={18} color={colors.muted} strokeWidth={2} />
                      ) : (
                        <ChevronDown size={18} color={colors.muted} strokeWidth={2} />
                      )}
                    </TouchableOpacity>

                    {isExpanded ? (
                      <View style={styles.reviewExpanded}>
                        <View style={styles.answerRow}>
                          <Text style={[styles.answerLabel, { color: colors.muted }]}>Your answer:</Text>
                          <Text style={[styles.answerValue, item.is_correct ? styles.answerCorrect : styles.answerWrong]}>
                            {item.selected_answer ? `Option ${item.selected_answer}` : 'Not answered'}
                          </Text>
                        </View>
                        {!item.is_correct ? (
                          <View style={styles.answerRow}>
                            <Text style={[styles.answerLabel, { color: colors.muted }]}>Correct answer:</Text>
                            <Text style={[styles.answerValue, styles.answerCorrect]}>Option {item.question?.correct_answer}</Text>
                          </View>
                        ) : null}
                        {item.question ? <ExplanationPanel explanation={item.question.explanation} isCorrect={item.is_correct} isDark={isDark} /> : null}
                      </View>
                    ) : null}
                  </View>
                );
              })}
            </>
          ) : null}

          {!isTopicFlow ? (
            <View style={styles.actionsRow}>
              <TouchableOpacity style={[styles.actionBtn, { backgroundColor: colors.card }]} onPress={resultContext.onSecondary} activeOpacity={0.85}>
                <Home size={20} color={colors.actionSoftText} strokeWidth={2} />
                <Text style={[styles.actionBtnText, { color: colors.actionSoftText }]}>{resultContext.secondaryLabel}</Text>
              </TouchableOpacity>
              <TouchableOpacity style={[styles.actionBtn, styles.actionBtnPrimary]} onPress={resultContext.onPrimary} activeOpacity={0.85}>
                <RotateCcw size={20} color="#fff" strokeWidth={2} />
                <Text style={[styles.actionBtnText, styles.actionBtnTextPrimary]}>{resultContext.primaryLabel}</Text>
              </TouchableOpacity>
            </View>
          ) : null}
        </View>
      </ScrollView>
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
  },
  missingWrap: {
    flex: 1,
    padding: 20,
    justifyContent: 'center',
    gap: 14,
  },
  backChip: {
    alignSelf: 'flex-start',
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderRadius: 999,
  },
  backChipText: {
    fontSize: 14,
    fontWeight: '800',
  },
  missingCard: {
    borderRadius: 24,
    padding: 22,
    gap: 12,
  },
  missingTitle: {
    fontSize: 22,
    fontWeight: '800',
  },
  missingText: {
    fontSize: 14,
    lineHeight: 22,
  },
  retryButton: {
    alignSelf: 'flex-start',
    backgroundColor: '#1D4ED8',
    borderRadius: 14,
    paddingHorizontal: 18,
    paddingVertical: 11,
  },
  retryButtonText: {
    color: '#FFFFFF',
    fontSize: 14,
    fontWeight: '800',
  },
  scroll: {
    flex: 1,
  },
  hero: {
    alignItems: 'center',
    padding: 32,
    gap: 8,
    borderBottomLeftRadius: 30,
    borderBottomRightRadius: 30,
  },
  trophyCircle: {
    width: 80,
    height: 80,
    borderRadius: 40,
    backgroundColor: 'rgba(255,255,255,0.18)',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 8,
  },
  gradeLabel: {
    color: 'rgba(255,255,255,0.9)',
    fontSize: 18,
    fontWeight: '800',
    letterSpacing: 0.5,
  },
  scoreText: {
    color: '#fff',
    fontSize: 64,
    fontWeight: '800',
    lineHeight: 72,
  },
  scoreSub: {
    color: 'rgba(255,255,255,0.78)',
    fontSize: 15,
  },
  heroBadges: {
    flexDirection: 'row',
    gap: 8,
    marginTop: 4,
  },
  heroBadge: {
    backgroundColor: 'rgba(255,255,255,0.18)',
    paddingHorizontal: 14,
    paddingVertical: 6,
    borderRadius: 999,
  },
  heroBadgeText: {
    color: '#fff',
    fontSize: 13,
    fontWeight: '700',
  },
  content: {
    padding: 20,
    paddingTop: 24,
    paddingBottom: 30,
  },
  topicResultHeroWrap: {
    paddingHorizontal: 20,
    paddingTop: 22,
  },
  topicResultHeroCard: {
    borderRadius: 26,
    borderWidth: 1,
    padding: 24,
    alignItems: 'center',
  },
  topicResultTrophyWrap: {
    marginBottom: 16,
  },
  topicResultCongrats: {
    fontSize: 28,
    fontWeight: '800',
    marginBottom: 4,
  },
  topicResultMode: {
    color: '#8B5CF6',
    fontSize: 13,
    fontWeight: '800',
    marginBottom: 6,
    textTransform: 'uppercase',
    letterSpacing: 0.6,
  },
  topicResultCongratsSub: {
    fontSize: 15,
    lineHeight: 22,
    marginBottom: 18,
    textAlign: 'center',
  },
  topicScoreGrid: {
    width: '100%',
    flexDirection: 'row',
    gap: 12,
    marginBottom: 16,
  },
  topicScoreCard: {
    flex: 1,
    borderWidth: 1,
    borderRadius: 18,
    padding: 16,
    alignItems: 'center',
    gap: 6,
  },
  topicScoreLabel: {
    fontSize: 12,
    fontWeight: '700',
    textTransform: 'uppercase',
    letterSpacing: 0.6,
  },
  topicScoreValue: {
    fontSize: 28,
    fontWeight: '800',
  },
  topicPerformanceRow: {
    width: '100%',
    flexDirection: 'row',
    justifyContent: 'space-around',
    gap: 12,
  },
  topicPerformanceItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  topicPerformanceText: {
    fontSize: 14,
    fontWeight: '700',
  },
  topicPerformanceNumber: {
    fontSize: 24,
    fontWeight: '800',
  },
  topicHeroActions: {
    width: '100%',
    flexDirection: 'row',
    gap: 12,
    marginTop: 18,
    paddingTop: 18,
    borderTopWidth: 1,
  },
  topicHeroActionSecondary: {
    flex: 1,
    borderRadius: 16,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 14,
    paddingHorizontal: 12,
  },
  topicHeroActionSecondaryText: {
    fontSize: 14,
    fontWeight: '800',
  },
  topicHeroActionPrimary: {
    flex: 1,
    borderRadius: 16,
    backgroundColor: '#7C3AED',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 14,
    paddingHorizontal: 12,
  },
  topicHeroActionPrimaryText: {
    color: '#FFFFFF',
    fontSize: 14,
    fontWeight: '800',
  },
  statsRow: {
    flexDirection: 'row',
    borderRadius: 18,
    padding: 20,
    justifyContent: 'space-around',
    marginBottom: 16,
  },
  statItem: {
    alignItems: 'center',
    gap: 4,
    flex: 1,
  },
  statValue: {
    fontSize: 24,
    fontWeight: '800',
  },
  statLabel: {
    fontSize: 11,
    fontWeight: '700',
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },
  statDivider: {
    width: 1,
    height: 48,
  },
  coachCard: {
    borderRadius: 20,
    padding: 16,
    marginBottom: 14,
  },
  coachHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginBottom: 10,
  },
  coachTitle: {
    fontSize: 16,
    fontWeight: '800',
  },
  coachText: {
    fontSize: 14,
    lineHeight: 22,
  },
  topicPathCard: {
    borderWidth: 1,
    borderRadius: 18,
    padding: 16,
    marginBottom: 14,
  },
  topicPathEyebrow: {
    fontSize: 11,
    fontWeight: '800',
    textTransform: 'uppercase',
    letterSpacing: 0.8,
    marginBottom: 6,
  },
  topicPathTitle: {
    fontSize: 18,
    fontWeight: '800',
    marginBottom: 6,
  },
  topicPathText: {
    fontSize: 14,
    lineHeight: 22,
  },
  breakdownRow: {
    flexDirection: 'row',
    gap: 12,
    marginBottom: 14,
  },
  breakdownCard: {
    flex: 1,
    borderRadius: 18,
    padding: 16,
    gap: 8,
  },
  breakdownValue: {
    fontSize: 24,
    fontWeight: '800',
  },
  breakdownLabel: {
    fontSize: 12,
    fontWeight: '700',
    textTransform: 'uppercase',
    letterSpacing: 0.6,
  },
  reviewCueCard: {
    borderRadius: 18,
    padding: 16,
    marginBottom: 18,
  },
  reviewCueTitle: {
    fontSize: 15,
    fontWeight: '800',
    marginBottom: 6,
  },
  reviewCueText: {
    fontSize: 14,
    lineHeight: 22,
  },
  saveErrorText: {
    color: '#DC2626',
    fontSize: 13,
    fontWeight: '700',
    marginTop: 10,
  },
  reviewCueActions: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 10,
    marginTop: 14,
  },
  reviewActionSecondary: {
    flex: 1,
    borderRadius: 14,
    paddingVertical: 12,
    paddingHorizontal: 14,
    alignItems: 'center',
    justifyContent: 'center',
    minHeight: 72,
  },
  reviewActionSecondaryText: {
    fontSize: 13,
    fontWeight: '800',
    textAlign: 'center',
    lineHeight: 20,
  },
  reviewActionPrimary: {
    flex: 1,
    borderRadius: 14,
    backgroundColor: '#1D4ED8',
    paddingVertical: 12,
    paddingHorizontal: 14,
    alignItems: 'center',
    justifyContent: 'center',
    minHeight: 72,
  },
  reviewActionPrimaryText: {
    color: '#fff',
    fontSize: 13,
    fontWeight: '800',
    textAlign: 'center',
    lineHeight: 20,
  },
  reviewActionStacked: {
    minWidth: '100%',
  },
  reviewHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: '800',
    marginBottom: 4,
  },
  sectionHint: {
    fontSize: 12,
    marginBottom: 14,
  },
  filterTabsWrap: {
    flexDirection: 'row',
    gap: 8,
    borderRadius: 18,
    padding: 6,
    marginBottom: 14,
  },
  filterTab: {
    flex: 1,
    borderRadius: 14,
    paddingVertical: 10,
    paddingHorizontal: 10,
    alignItems: 'center',
    justifyContent: 'center',
  },
  filterTabActive: {
    backgroundColor: '#7C3AED',
  },
  filterTabText: {
    fontSize: 12,
    fontWeight: '800',
    color: '#64748B',
    textAlign: 'center',
  },
  filterTabTextActive: {
    color: '#FFFFFF',
  },
  reviewCard: {
    borderRadius: 18,
    marginBottom: 10,
    overflow: 'hidden',
    borderLeftWidth: 4,
  },
  reviewHeader: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    padding: 14,
    gap: 10,
  },
  reviewBadge: {
    width: 32,
    height: 32,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
    flexShrink: 0,
  },
  reviewQ: {
    flex: 1,
    fontSize: 14,
    lineHeight: 21,
    fontWeight: '600',
  },
  reviewExpanded: {
    paddingHorizontal: 14,
    paddingBottom: 16,
    borderTopWidth: 1,
    borderTopColor: '#F1F5F9',
    paddingTop: 12,
    gap: 8,
  },
  answerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  answerLabel: {
    fontSize: 13,
    fontWeight: '600',
  },
  answerValue: {
    fontSize: 13,
    fontWeight: '800',
  },
  answerCorrect: {
    color: '#059669',
  },
  answerWrong: {
    color: '#DC2626',
  },
  actionsRow: {
    flexDirection: 'row',
    gap: 12,
    marginTop: 20,
  },
  actionBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    padding: 16,
    borderRadius: 18,
    borderWidth: 2,
    borderColor: '#BFDBFE',
  },
  actionBtnPrimary: {
    backgroundColor: '#1D4ED8',
    borderColor: '#1D4ED8',
  },
  actionBtnText: {
    fontSize: 15,
    fontWeight: '800',
  },
  actionBtnTextPrimary: {
    color: '#fff',
  },
});
