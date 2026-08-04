import { useCallback, useState } from 'react';
import { ScrollView, StyleSheet, Text, TouchableOpacity, View, useColorScheme } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { LinearGradient } from 'expo-linear-gradient';
import { useFocusEffect, useRouter } from 'expo-router';
import { ArrowLeft, Flame, ShieldAlert, TrendingUp, Trophy } from 'lucide-react-native';
import { getAppPreferences, getWeeklyReportOverview } from '@/lib/repository';
import type { AppPreferences, WeeklyReportOverview } from '@/types/database';
import ProgressBar from '@/components/ProgressBar';

export default function WeeklyReportScreen() {
  const router = useRouter();
  const systemScheme = useColorScheme();
  const [report, setReport] = useState<WeeklyReportOverview | null>(null);
  const [preferences, setPreferences] = useState<AppPreferences | null>(null);

  useFocusEffect(
    useCallback(() => {
      void (async () => {
        const [prefs, weekly] = await Promise.all([getAppPreferences(), getWeeklyReportOverview()]);
        setPreferences(prefs);
        setReport(weekly);
      })();
    }, [])
  );

  const resolvedTheme =
    preferences?.theme_preference === 'system'
      ? systemScheme === 'dark' ? 'dark' : 'light'
      : preferences?.theme_preference;
  const isDark = resolvedTheme === 'dark';
  const colors = isDark
    ? { screen: '#07111F', card: '#101A2C', text: '#F8FAFC', muted: '#94A3B8', border: '#22314A' }
    : { screen: '#EAF0F8', card: '#FFFFFF', text: '#0F172A', muted: '#64748B', border: '#D9E2EC' };

  return (
    <SafeAreaView style={[styles.safe, { backgroundColor: colors.screen }]}>
      <ScrollView style={styles.scroll} showsVerticalScrollIndicator={false}>
        <LinearGradient colors={['#08101F', '#14315E', '#2563EB']} style={styles.hero}>
          <TouchableOpacity style={styles.backBtn} onPress={() => router.back()} activeOpacity={0.88}>
            <ArrowLeft size={18} color="#fff" strokeWidth={2.2} />
          </TouchableOpacity>
          <Text style={styles.eyebrow}>Accountability</Text>
          <Text style={styles.title}>Weekly Report</Text>
          <Text style={styles.sub}>{report?.headline ?? 'Loading your weekly performance report...'}</Text>
        </LinearGradient>

        <View style={styles.content}>
          <View style={[styles.summaryCard, { backgroundColor: colors.card }]}>
            <View style={styles.summaryTop}>
              <Trophy size={18} color="#F59E0B" strokeWidth={2.2} />
              <Text style={[styles.summaryTitle, { color: colors.text }]}>This week</Text>
            </View>
            <Text style={[styles.summaryText, { color: colors.muted }]}>{report?.summary ?? 'Preparing your weekly accountability summary...'}</Text>
            <View style={styles.progressWrap}>
              <ProgressBar current={report?.weeklyGoalProgress ?? 0} total={100} color="#2563EB" showLabel={false} />
            </View>
            <Text style={[styles.progressMeta, { color: colors.text }]}>
              {report?.sessionsThisWeek ?? 0}/{report?.weeklyGoal ?? 0} sessions completed
            </Text>
          </View>

          <View style={styles.statsRow}>
            <View style={[styles.statCard, { backgroundColor: colors.card }]}>
              <Flame size={18} color="#F97316" strokeWidth={2.2} />
              <Text style={[styles.statValue, { color: colors.text }]}>{report?.streakDays ?? 0}</Text>
              <Text style={[styles.statLabel, { color: colors.muted }]}>Streak</Text>
            </View>
            <View style={[styles.statCard, { backgroundColor: colors.card }]}>
              <TrendingUp size={18} color="#16A34A" strokeWidth={2.2} />
              <Text style={[styles.statValue, { color: colors.text }]}>
                {report?.averageScoreThisWeek == null ? '--' : `${report.averageScoreThisWeek}%`}
              </Text>
              <Text style={[styles.statLabel, { color: colors.muted }]}>This week avg</Text>
            </View>
          </View>

          <View style={styles.statsRow}>
            <View style={[styles.statCard, { backgroundColor: colors.card }]}>
              <TrendingUp size={18} color="#2563EB" strokeWidth={2.2} />
              <Text style={[styles.statValue, { color: colors.text }]}>
                {report?.improvement ? `${report.improvement >= 0 ? '+' : ''}${report.improvement}%` : '0%'}
              </Text>
              <Text style={[styles.statLabel, { color: colors.muted }]}>Week-on-week</Text>
            </View>
            <View style={[styles.statCard, { backgroundColor: colors.card }]}>
              <ShieldAlert size={18} color="#DC2626" strokeWidth={2.2} />
              <Text style={[styles.statValue, { color: colors.text }]}>{report?.targetRemaining ?? 0}</Text>
              <Text style={[styles.statLabel, { color: colors.muted }]}>Sessions left</Text>
            </View>
          </View>

          <View style={[styles.coachCard, { backgroundColor: colors.card, borderColor: report?.penaltyWarning ? 'rgba(220,38,38,0.35)' : colors.border }]}>
            <View style={styles.summaryTop}>
              <ShieldAlert size={18} color={report?.penaltyWarning ? '#DC2626' : '#16A34A'} strokeWidth={2.2} />
              <Text style={[styles.summaryTitle, { color: colors.text }]}>Coach accountability</Text>
            </View>
            <Text style={[styles.summaryText, { color: colors.muted }]}>
              {report?.penaltyWarning
                ? 'You have not studied today yet. If you skip today, your weekly target gets harder and your streak momentum weakens.'
                : 'You are currently on track. Keep protecting your streak and use any extra time on weak topics.'}
            </Text>
          </View>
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
  title: { color: '#fff', fontSize: 30, fontWeight: '800', marginBottom: 10 },
  sub: { color: 'rgba(255,255,255,0.74)', fontSize: 15, lineHeight: 23, maxWidth: 420 },
  content: { padding: 20, paddingBottom: 34, gap: 14 },
  summaryCard: { borderRadius: 22, padding: 18 },
  summaryTop: { flexDirection: 'row', alignItems: 'center', gap: 8, marginBottom: 10 },
  summaryTitle: { fontSize: 16, fontWeight: '800' },
  summaryText: { fontSize: 14, lineHeight: 22 },
  progressWrap: { marginTop: 14, marginBottom: 10 },
  progressMeta: { fontSize: 13, fontWeight: '800' },
  statsRow: { flexDirection: 'row', gap: 12 },
  statCard: { flex: 1, borderRadius: 20, padding: 16, gap: 8 },
  statValue: { fontSize: 24, fontWeight: '800' },
  statLabel: { fontSize: 12, fontWeight: '700', textTransform: 'uppercase', letterSpacing: 0.7 },
  coachCard: { borderRadius: 22, padding: 18, borderWidth: 1 },
});
