import { useCallback, useMemo, useState } from 'react';
import { View, Text, ScrollView, StyleSheet, TouchableOpacity, useColorScheme, useWindowDimensions } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { LinearGradient } from 'expo-linear-gradient';
import { useFocusEffect, useRouter } from 'expo-router';
import { TrendingUp, Trophy, Flame, CircleAlert, CircleCheckBig, NotebookPen, PieChart, Settings, ShieldAlert, Award } from 'lucide-react-native';
import { getAdaptiveOverview, getAppPreferences, getCompletedSessions, getStudyPracticeOverview, getWeeklyReportOverview } from '@/lib/repository';
import { createHonestAdaptiveOverview, sanitizeMetricsForDisplay } from '@/lib/dataHonesty';
import { BADGE_CATALOG, getRecommendedBadges, getBadgeIcon } from '@/lib/badgesAndAchievements';
import { useResponsive } from '@/lib/responsiveDesign';
import { AdaptiveOverview, AppPreferences, PracticeSession, StudyPracticeOverview, SUBJECTS, Subject, WeeklyReportOverview } from '@/types/database';
import StatCard from '@/components/StatCard';
import ProgressBar from '@/components/ProgressBar';

interface SubjectStats {
  subject: Subject;
  sessions: number;
  avgScore: number;
  bestScore: number;
  totalQuestions: number;
}

export default function ProgressScreen() {
  const router = useRouter();
  const { width } = useWindowDimensions();
  const responsive = useResponsive();
  const [sessions, setSessions] = useState<PracticeSession[]>([]);
  const [subjectStats, setSubjectStats] = useState<SubjectStats[]>([]);
  const [overallStats, setOverallStats] = useState({ totalSessions: 0, avgScore: 0, bestScore: 0, totalQuestions: 0 });
  const [loading, setLoading] = useState(true);
  const [preferences, setPreferences] = useState<AppPreferences | null>(null);
  const [adaptiveOverview, setAdaptiveOverview] = useState<AdaptiveOverview | null>(null);
  const [studyPracticeOverview, setStudyPracticeOverview] = useState<StudyPracticeOverview | null>(null);
  const [weeklyReport, setWeeklyReport] = useState<WeeklyReportOverview | null>(null);
  const [loadError, setLoadError] = useState<string | null>(null);
  const systemScheme = useColorScheme();

  useFocusEffect(
    useCallback(() => {
      void (async () => {
        setLoadError(null);
        try {
          const [data, prefs, adaptive, studyPractice, weekly] = await Promise.all([
            getCompletedSessions(), getAppPreferences(), getAdaptiveOverview(), getStudyPracticeOverview(), getWeeklyReportOverview(),
          ]);
        
        // Apply data honesty validation
        const honestAdaptive = createHonestAdaptiveOverview(adaptive, data);
        
        setPreferences(prefs);
        setAdaptiveOverview(honestAdaptive);
        setStudyPracticeOverview(studyPractice);
        setWeeklyReport(weekly);
        setSessions(data);
        computeStats(data);
          setLoading(false);
        } catch {
          setLoadError('Progress data could not be loaded. Check your connection and try again.');
          setLoading(false);
        }
      })();
    }, [])
  );

  const computeStats = (data: PracticeSession[]) => {
    if (data.length === 0) {
      setOverallStats({ totalSessions: 0, avgScore: 0, bestScore: 0, totalQuestions: 0 });
      setSubjectStats([]);
      return;
    }

    const totalSessions = data.length;
    const totalQuestions = data.reduce((sum, item) => sum + item.total_questions, 0);
    const avgScore = Math.round(data.reduce((sum, item) => sum + item.score_percentage, 0) / totalSessions);
    const bestScore = Math.round(Math.max(...data.map((item) => item.score_percentage)));
    setOverallStats({ totalSessions, avgScore, bestScore, totalQuestions });

    setSubjectStats(
      SUBJECTS.map((subjectConfig) => {
        const subjectSessions = data.filter((item) => item.subject === subjectConfig.key);
        if (subjectSessions.length === 0) {
          return { subject: subjectConfig.key, sessions: 0, avgScore: 0, bestScore: 0, totalQuestions: 0 };
        }

        return {
          subject: subjectConfig.key,
          sessions: subjectSessions.length,
          avgScore: Math.round(subjectSessions.reduce((sum, item) => sum + item.score_percentage, 0) / subjectSessions.length),
          bestScore: Math.round(Math.max(...subjectSessions.map((item) => item.score_percentage))),
          totalQuestions: subjectSessions.reduce((sum, item) => sum + item.total_questions, 0),
        };
      })
    );
  };

  const recentScores = useMemo(() => sessions.slice(0, 4).map((item) => Math.round(item.score_percentage)), [sessions]);
  const trend = useMemo(() => (recentScores.length < 2 ? 0 : recentScores[0] - recentScores[recentScores.length - 1]), [recentScores]);
  const strongestSubject = useMemo(
    () => [...subjectStats].filter((item) => item.sessions > 0).sort((a, b) => b.avgScore - a.avgScore)[0] ?? null,
    [subjectStats]
  );
  const weakestSubject = useMemo(
    () => [...subjectStats].filter((item) => item.sessions > 0).sort((a, b) => a.avgScore - b.avgScore)[0] ?? null,
    [subjectStats]
  );

  const getGradeColor = (score: number) => {
    if (score >= 80) return '#059669';
    if (score >= 70) return '#0891B2';
    if (score >= 50) return '#D97706';
    return '#DC2626';
  };

  const resolvedTheme =
    preferences?.theme_preference === 'system'
      ? systemScheme === 'dark' ? 'dark' : 'light'
      : preferences?.theme_preference;
  const isDark = resolvedTheme === 'dark';
  const colors = isDark
    ? { screen: '#07111F', card: '#101A2C', text: '#F8FAFC', muted: '#94A3B8', soft: '#162235' }
    : { screen: '#EAF0F8', card: '#FFFFFF', text: '#0F172A', muted: '#64748B', soft: '#F8FAFC' };

  return (
    <SafeAreaView style={[styles.safe, { backgroundColor: colors.screen }]}>
      <ScrollView style={styles.scroll} showsVerticalScrollIndicator={false}>
        {loadError ? <View style={styles.errorBanner}><Text style={styles.errorBannerText}>{loadError}</Text><TouchableOpacity onPress={() => router.replace('/progress')}><Text style={styles.errorRetryText}>Retry</Text></TouchableOpacity></View> : null}
        <LinearGradient colors={['#0B1220', '#12315E', '#2563EB']} style={styles.hero}>
          <View style={styles.heroTop}>
            <View style={styles.heroHeader}>
              <TrendingUp size={28} color="#fff" strokeWidth={2} />
              <View>
                <Text style={styles.title}>Progress Hub</Text>
                <Text style={styles.subtitle}>Insights, trends, and next-study guidance</Text>
              </View>
            </View>
            <TouchableOpacity style={styles.heroSettings} onPress={() => router.push('/settings')} activeOpacity={0.88}>
              <Settings size={18} color="#fff" strokeWidth={2.2} />
            </TouchableOpacity>
          </View>

          <View style={styles.heroInsights}>
            <View style={styles.heroInsightCard}>
              <Text style={styles.heroInsightLabel}>Average score</Text>
              <Text style={styles.heroInsightValue}>{overallStats.avgScore}%</Text>
            </View>
            <View style={styles.heroInsightCard}>
              <Text style={styles.heroInsightLabel}>Recent trend</Text>
              <Text style={styles.heroInsightValue}>{trend >= 0 ? `+${trend}` : trend}%</Text>
            </View>
            <View style={styles.heroInsightCard}>
              <Text style={styles.heroInsightLabel}>Sessions</Text>
              <Text style={styles.heroInsightValue}>{overallStats.totalSessions}</Text>
            </View>
          </View>
        </LinearGradient>

        {loading ? (
          <View style={[styles.stateCard, { backgroundColor: colors.card }]}>
            <Text style={[styles.stateText, { color: colors.muted }]}>Loading your stats...</Text>
          </View>
        ) : sessions.length === 0 ? (
          <View style={[styles.stateCard, { backgroundColor: colors.card }]}>
            <Trophy size={48} color="#CBD5E1" strokeWidth={1.5} />
            <Text style={[styles.emptyTitle, { color: colors.text }]}>No data yet</Text>
            <Text style={[styles.stateText, { color: colors.muted }]}>Complete practice sessions or mock exams to unlock progress insights.</Text>
          </View>
        ) : (
          <View style={styles.content}>
            <Text style={[styles.sectionTitle, { color: colors.text }]}>Overall Performance</Text>
            <View style={styles.statsRow}>
              <StatCard label="Sessions" value={overallStats.totalSessions} accent="#2563EB" subtitle="Attempts logged" />
              <StatCard label="Average" value={`${overallStats.avgScore}%`} accent="#059669" subtitle="Current level" />
            </View>
            <View style={styles.statsRow}>
              <StatCard label="Best" value={`${overallStats.bestScore}%`} accent="#D97706" subtitle="Top score" />
              <StatCard label="Questions" value={overallStats.totalQuestions} accent="#7C3AED" subtitle="Solved so far" />
            </View>

            <View style={styles.coachRow}>
              <View style={[styles.coachCard, { backgroundColor: colors.card }]}>
                <View style={styles.coachHeader}>
                  <CircleCheckBig size={20} color="#059669" strokeWidth={2.2} />
                  <Text style={[styles.coachTitle, { color: colors.text }]}>Strongest Area</Text>
                </View>
                <Text style={[styles.coachValue, { color: colors.text }]}>
                  {strongestSubject ? SUBJECTS.find((item) => item.key === strongestSubject.subject)?.label : 'No data yet'}
                </Text>
                <Text style={[styles.coachMeta, { color: colors.muted }]}>
                  {strongestSubject ? `${strongestSubject.avgScore}% average across ${strongestSubject.sessions} sessions` : 'Start practicing to unlock guidance'}
                </Text>
              </View>

              <View style={[styles.coachCard, { backgroundColor: colors.card }]}>
                <View style={styles.coachHeader}>
                  <CircleAlert size={20} color="#DC2626" strokeWidth={2.2} />
                  <Text style={[styles.coachTitle, { color: colors.text }]}>Needs Attention</Text>
                </View>
                <Text style={[styles.coachValue, { color: colors.text }]}>
                  {weakestSubject ? SUBJECTS.find((item) => item.key === weakestSubject.subject)?.label : 'No data yet'}
                </Text>
                <Text style={[styles.coachMeta, { color: colors.muted }]}>
                  {weakestSubject ? `${weakestSubject.avgScore}% average. Prioritize this subject next.` : 'Keep practicing to generate a recommendation'}
                </Text>
              </View>
            </View>

            <View style={[styles.recommendationCard, { backgroundColor: colors.card }]}>
              <View style={styles.recommendationHeader}>
                <Flame size={18} color="#D97706" strokeWidth={2.2} />
                <Text style={[styles.recommendationTitle, { color: colors.text }]}>Coach Recommendation</Text>
              </View>
              <Text style={[styles.recommendationText, { color: colors.muted }]}>
                {adaptiveOverview?.focusMessage ??
                  (weakestSubject
                    ? `Run your next focused practice in ${SUBJECTS.find((item) => item.key === weakestSubject.subject)?.label}. Aim for two short sessions before the next mock exam to raise your baseline.`
                    : 'Start with one focused subject practice, then move into a timed mock exam to build a performance baseline.')}
              </Text>
            </View>

            <TouchableOpacity style={[styles.recommendationCard, { backgroundColor: colors.card }]} onPress={() => router.push('/study-balance')} activeOpacity={0.88}>
              <View style={styles.recommendationHeader}>
                <PieChart size={18} color="#2563EB" strokeWidth={2.2} />
                <Text style={[styles.recommendationTitle, { color: colors.text }]}>Study vs Practice</Text>
              </View>
              <Text style={[styles.coachValue, { color: colors.text, marginBottom: 8 }]}>
                {studyPracticeOverview?.headline ?? 'Loading your balance...'}
              </Text>
              <Text style={[styles.recommendationText, { color: colors.muted }]}>
                {studyPracticeOverview?.message ??
                  'This compares real study preparation signals with answered sessions so new users do not see invented ratios.'}
              </Text>
              <View style={styles.studyBalanceRow}>
                <Text style={[styles.studyBalanceMeta, { color: '#16A34A' }]}>Study {studyPracticeOverview?.studyShare ?? 0}%</Text>
                <Text style={[styles.studyBalanceMeta, { color: '#2563EB' }]}>Practice {studyPracticeOverview?.practiceShare ?? 0}%</Text>
              </View>
            </TouchableOpacity>

            <TouchableOpacity style={[styles.recommendationCard, { backgroundColor: colors.card }]} onPress={() => router.push('/weekly-report')} activeOpacity={0.88}>
              <View style={styles.recommendationHeader}>
                <ShieldAlert size={18} color={weeklyReport?.penaltyWarning ? '#DC2626' : '#16A34A'} strokeWidth={2.2} />
                <Text style={[styles.recommendationTitle, { color: colors.text }]}>Weekly Accountability</Text>
              </View>
              <Text style={[styles.coachValue, { color: colors.text, marginBottom: 8 }]}>
                {weeklyReport?.headline ?? 'Loading your weekly report...'}
              </Text>
              <Text style={[styles.recommendationText, { color: colors.muted }]}>
                {weeklyReport?.summary ?? 'This report turns your streak, weekly goal, and recent scores into a real accountability check.'}
              </Text>
            </TouchableOpacity>

            {adaptiveOverview && (
              <>
                <View style={styles.statsRow}>
                  <StatCard
                    label="Improvement"
                    value={`${adaptiveOverview.improvementPercentage >= 0 ? '+' : ''}${adaptiveOverview.improvementPercentage}%`}
                    accent={adaptiveOverview.improvementPercentage >= 0 ? '#2563EB' : '#DC2626'}
                    subtitle="Compared with earlier sessions"
                  />
                  <StatCard
                    label="Badges"
                    value={adaptiveOverview.achievements.filter((item) => item.earned).length}
                    accent="#D97706"
                    subtitle="Achievements unlocked"
                  />
                </View>

                <View style={styles.coachRow}>
                  <View style={[styles.coachCard, { backgroundColor: colors.card }]}>
                    <View style={styles.coachHeader}>
                      <CircleAlert size={20} color="#D97706" strokeWidth={2.2} />
                      <Text style={[styles.coachTitle, { color: colors.text }]}>Weak Topic</Text>
                    </View>
                    <Text style={[styles.coachValue, { color: colors.text }]}>
                      {adaptiveOverview.weakTopics[0]?.topic ?? 'Still learning'}
                    </Text>
                    <Text style={[styles.coachMeta, { color: colors.muted }]}>
                      {adaptiveOverview.weakTopics[0]
                        ? `${adaptiveOverview.weakTopics[0].accuracy}% accuracy in ${SUBJECTS.find((item) => item.key === adaptiveOverview.weakTopics[0]?.subject)?.label}.`
                        : 'Complete more questions to unlock topic-level guidance.'}
                    </Text>
                  </View>

                  <View style={[styles.coachCard, { backgroundColor: colors.card }]}>
                    <View style={styles.coachHeader}>
                      <CircleCheckBig size={20} color="#2563EB" strokeWidth={2.2} />
                      <Text style={[styles.coachTitle, { color: colors.text }]}>Best Topic</Text>
                    </View>
                    <Text style={[styles.coachValue, { color: colors.text }]}>
                      {adaptiveOverview.strongestTopics[0]?.topic ?? 'Build momentum'}
                    </Text>
                    <Text style={[styles.coachMeta, { color: colors.muted }]}>
                      {adaptiveOverview.strongestTopics[0]
                        ? `${adaptiveOverview.strongestTopics[0].accuracy}% accuracy. Keep this strong while you rebuild weaker topics.`
                        : 'Your strongest topics will appear here once you have enough answers logged.'}
                    </Text>
                  </View>
                </View>

                <TouchableOpacity
                  style={[styles.noteCta, { backgroundColor: colors.card }]}
                  onPress={() =>
                    router.push({
                      pathname: '/weak-notes',
                      params: adaptiveOverview.weakTopics[0]
                        ? {
                            subject: adaptiveOverview.weakTopics[0].subject,
                            topic: adaptiveOverview.weakTopics[0].topic,
                          }
                        : undefined,
                    } as any)
                  }
                  activeOpacity={0.88}
                >
                  <View style={styles.noteCtaIcon}>
                    <NotebookPen size={18} color="#1D4ED8" strokeWidth={2.2} />
                  </View>
                  <View style={{ flex: 1 }}>
                    <Text style={[styles.noteCtaTitle, { color: colors.text }]}>Write a weak-topic recovery note</Text>
                    <Text style={[styles.noteCtaText, { color: colors.muted }]}>
                      Save the exact reminder you want to see before the next focused practice block.
                    </Text>
                  </View>
                </TouchableOpacity>

                <Text style={[styles.sectionTitle, { color: colors.text }]}>Achievements</Text>
                <View style={styles.badgeRow}>
                  {adaptiveOverview.achievements.map((badge) => (
                    <View key={badge.id} style={[styles.badgeCard, { backgroundColor: colors.card }]}>
                      <Text style={[styles.badgeTitle, { color: colors.text }]}>{badge.title}</Text>
                      <Text style={[styles.badgeMeta, { color: colors.muted }]}>{badge.description}</Text>
                      <Text style={[styles.badgeProgress, { color: badge.earned ? '#059669' : '#2563EB' }]}>
                        {badge.earned ? 'Unlocked' : `${badge.progress}/${badge.target}`}
                      </Text>
                    </View>
                  ))}
                </View>
              </>
            )}

            <Text style={[styles.sectionTitle, { color: colors.text }]}>By Subject</Text>
            {SUBJECTS.map((subjectConfig) => {
              const stat = subjectStats.find((item) => item.subject === subjectConfig.key);
              return (
                <View key={subjectConfig.key} style={[styles.subjectCard, { backgroundColor: colors.card }]}>
                  <View style={styles.subjectHeader}>
                    <View style={[styles.subjectDot, { backgroundColor: subjectConfig.color }]} />
                    <Text style={[styles.subjectName, { color: colors.text }]}>{subjectConfig.label}</Text>
                  </View>
                  {stat && stat.sessions > 0 ? (
                    <>
                      <View style={styles.subjectMeta}>
                        <Text style={[styles.metaText, { color: colors.muted }]}>{stat.sessions} sessions</Text>
                        <Text style={[styles.metaDot, { color: colors.muted }]}>•</Text>
                        <Text style={[styles.metaText, { color: colors.muted }]}>{stat.totalQuestions} questions</Text>
                        <Text style={[styles.metaDot, { color: colors.muted }]}>•</Text>
                        <Text style={[styles.metaText, { color: colors.muted }]}>Best: {stat.bestScore}%</Text>
                      </View>
                      <View style={styles.barRow}>
                        <Text style={[styles.barLabel, { color: colors.text }]}>Avg {stat.avgScore}%</Text>
                        <View style={{ flex: 1 }}>
                          <ProgressBar current={stat.avgScore} total={100} color={getGradeColor(stat.avgScore)} showLabel={false} />
                        </View>
                      </View>
                    </>
                  ) : (
                    <Text style={[styles.noDataText, { color: colors.muted }]}>No practice sessions yet</Text>
                  )}
                </View>
              );
            })}
          </View>
        )}
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  errorBanner: { margin: 16, marginBottom: 0, padding: 12, borderRadius: 14, backgroundColor: '#FEF2F2', borderWidth: 1, borderColor: '#FECACA', flexDirection: 'row', alignItems: 'center', gap: 10 },
  errorBannerText: { flex: 1, color: '#B91C1C', fontSize: 13, lineHeight: 19, fontWeight: '700' },
  errorRetryText: { color: '#1D4ED8', fontSize: 13, fontWeight: '800' },
  safe: { flex: 1 },
  scroll: { flex: 1 },
  hero: { padding: 20, paddingTop: 24, paddingBottom: 26, borderBottomLeftRadius: 28, borderBottomRightRadius: 28 },
  heroTop: { flexDirection: 'row', alignItems: 'flex-start', justifyContent: 'space-between', marginBottom: 18 },
  heroHeader: { flexDirection: 'row', alignItems: 'center', gap: 14 },
  heroSettings: {
    width: 40,
    height: 40,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'rgba(255,255,255,0.12)',
  },
  title: { fontSize: 28, fontWeight: '800', color: '#fff' },
  subtitle: { fontSize: 14, color: 'rgba(255,255,255,0.72)', marginTop: 2 },
  heroInsights: { flexDirection: 'row', gap: 10 },
  heroInsightCard: { flex: 1, borderRadius: 18, padding: 14, backgroundColor: 'rgba(255,255,255,0.1)' },
  heroInsightLabel: { color: 'rgba(255,255,255,0.7)', fontSize: 11, textTransform: 'uppercase', letterSpacing: 0.8, fontWeight: '700', marginBottom: 8 },
  heroInsightValue: { color: '#fff', fontSize: 24, fontWeight: '800' },
  stateCard: { borderRadius: 22, padding: 32, margin: 20, alignItems: 'center', gap: 10 },
  stateText: { fontSize: 14, lineHeight: 22, textAlign: 'center' },
  emptyTitle: { fontSize: 18, fontWeight: '800' },
  content: { padding: 20, paddingTop: 22 },
  sectionTitle: { fontSize: 18, fontWeight: '800', marginBottom: 12 },
  statsRow: { flexDirection: 'row', marginHorizontal: -4, marginBottom: 10 },
  coachRow: { flexDirection: 'row', gap: 12, marginBottom: 16, marginTop: 6 },
  coachCard: { flex: 1, borderRadius: 20, padding: 16 },
  coachHeader: { flexDirection: 'row', alignItems: 'center', gap: 8, marginBottom: 10 },
  coachTitle: { fontSize: 13, fontWeight: '800', textTransform: 'uppercase', letterSpacing: 0.7 },
  coachValue: { fontSize: 17, fontWeight: '800', marginBottom: 6 },
  coachMeta: { fontSize: 13, lineHeight: 20 },
  recommendationCard: { borderRadius: 22, padding: 18, marginBottom: 18 },
  noteCta: {
    flexDirection: 'row',
    gap: 12,
    borderRadius: 20,
    padding: 16,
    marginBottom: 18,
    alignItems: 'center',
  },
  noteCtaIcon: {
    width: 42,
    height: 42,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#DBEAFE',
  },
  noteCtaTitle: { fontSize: 15, fontWeight: '800', marginBottom: 4 },
  noteCtaText: { fontSize: 13, lineHeight: 20 },
  recommendationHeader: { flexDirection: 'row', alignItems: 'center', gap: 8, marginBottom: 10 },
  recommendationTitle: { fontSize: 15, fontWeight: '800' },
  recommendationText: { fontSize: 14, lineHeight: 22 },
  studyBalanceRow: { flexDirection: 'row', alignItems: 'center', gap: 14, marginTop: 12, flexWrap: 'wrap' },
  studyBalanceMeta: { fontSize: 13, fontWeight: '800' },
  badgeRow: { gap: 12, marginBottom: 18 },
  badgeCard: { borderRadius: 18, padding: 16 },
  badgeTitle: { fontSize: 15, fontWeight: '800', marginBottom: 6 },
  badgeMeta: { fontSize: 13, lineHeight: 20, marginBottom: 10 },
  badgeProgress: { fontSize: 13, fontWeight: '800' },
  subjectCard: { borderRadius: 20, padding: 16, marginBottom: 12 },
  subjectHeader: { flexDirection: 'row', alignItems: 'center', gap: 10, marginBottom: 10 },
  subjectDot: { width: 10, height: 10, borderRadius: 10 },
  subjectName: { fontSize: 16, fontWeight: '800' },
  subjectMeta: { flexDirection: 'row', alignItems: 'center', gap: 6, marginBottom: 10, flexWrap: 'wrap' },
  metaText: { fontSize: 12, fontWeight: '700' },
  metaDot: { fontSize: 12, fontWeight: '700' },
  barRow: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  barLabel: { width: 64, fontSize: 13, fontWeight: '700' },
  noDataText: { fontSize: 13, lineHeight: 20 },
});
