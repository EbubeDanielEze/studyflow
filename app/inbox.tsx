import { useCallback, useMemo, useState } from 'react';
import { ScrollView, StyleSheet, Text, TouchableOpacity, View, useColorScheme } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { LinearGradient } from 'expo-linear-gradient';
import { useFocusEffect, useRouter } from 'expo-router';
import { ArrowLeft, Bell, CalendarClock, CircleAlert, CircleCheckBig, Flame, GraduationCap, Target } from 'lucide-react-native';
import { getAdaptiveOverview, getAppPreferences, getChallengeOverview, getRecentCompletedSessions, getStudyInsights } from '@/lib/repository';
import { createHonestAdaptiveOverview } from '@/lib/dataHonesty';
import type { AdaptiveOverview, AppPreferences, ChallengeOverview, PracticeSession, StudyInsights } from '@/types/database';

type InboxItem = {
  id: string;
  title: string;
  body: string;
  tone: 'info' | 'warning' | 'success';
  route?: string;
  action?: string;
};

function getToneColor(tone: InboxItem['tone']) {
  if (tone === 'warning') return '#F59E0B';
  if (tone === 'success') return '#22C55E';
  return '#2E68FF';
}

function getToneIcon(tone: InboxItem['tone']) {
  if (tone === 'warning') return CircleAlert;
  if (tone === 'success') return CircleCheckBig;
  return Bell;
}

export default function InboxScreen() {
  const router = useRouter();
  const systemScheme = useColorScheme();
  const [preferences, setPreferences] = useState<AppPreferences | null>(null);
  const [adaptive, setAdaptive] = useState<AdaptiveOverview | null>(null);
  const [insights, setInsights] = useState<StudyInsights | null>(null);
  const [challengeOverview, setChallengeOverview] = useState<ChallengeOverview | null>(null);
  const [sessions, setSessions] = useState<PracticeSession[]>([]);

  useFocusEffect(
    useCallback(() => {
      void (async () => {
        const [prefs, adaptiveOverview, studyInsights, challengeData, recent] = await Promise.all([
          getAppPreferences(),
          getAdaptiveOverview(),
          getStudyInsights(),
          getChallengeOverview(),
          getRecentCompletedSessions(3),
        ]);
        setPreferences(prefs);
        const honestAdaptive = createHonestAdaptiveOverview(adaptiveOverview, recent);
        setAdaptive(honestAdaptive);
        setInsights(studyInsights);
        setChallengeOverview(challengeData);
        setSessions(recent);
      })();
    }, [])
  );

  const resolvedTheme =
    preferences?.theme_preference === 'system'
      ? systemScheme === 'dark'
        ? 'dark'
        : 'light'
      : preferences?.theme_preference ?? (systemScheme === 'dark' ? 'dark' : 'light');
  const isDark = resolvedTheme === 'dark';

  const colors = isDark
    ? {
        screen: '#07111F',
        card: '#101A2C',
        soft: '#162235',
        text: '#F8FAFC',
        muted: '#94A3B8',
        border: '#22314A',
      }
    : {
        screen: '#EAF0F8',
        card: '#FFFFFF',
        soft: '#F8FAFC',
        text: '#0F172A',
        muted: '#64748B',
        border: '#D9E2EC',
      };

  const inboxItems = useMemo<InboxItem[]>(() => {
    const hasHistory = sessions.length > 0;
    const items: InboxItem[] = [];

    if (!hasHistory) {
      items.push({
        id: 'welcome',
        title: 'Start your first smart session',
        body: 'Take a first quiz or open one lesson so the app can unlock real weak-topic guidance, readiness, and continue-learning recommendations.',
        tone: 'info',
        route: '/practice',
        action: 'Start now',
      });
    }

    if (hasHistory && adaptive?.weakTopics[0]) {
      const weak = adaptive.weakTopics[0];
      items.push({
        id: 'weak-topic',
        title: `Weak topic detected in ${weak.subject}`,
        body: `${weak.topic} is currently dragging your accuracy. Run a focused practice block and review the explanation before your next mock exam.`,
        tone: 'warning',
        route: '/review',
        action: 'Review now',
      });
    }

    if (hasHistory && sessions[0]) {
      const latest = sessions[0];
      items.push({
        id: 'latest-session',
        title: `${Math.round(latest.score_percentage)}% in your latest session`,
        body: `Your recent ${latest.is_timed_exam ? 'mock exam' : 'practice session'} still has recovery room. Re-open it and tighten the weak areas while the mistakes are fresh.`,
        tone: latest.score_percentage >= 70 ? 'success' : 'warning',
        route: `/results/${latest.id}`,
        action: 'Open result',
      });
    }

    if ((insights?.streakDays ?? 0) === 0) {
      items.push({
        id: 'streak-risk',
        title: 'Build your momentum today',
        body: 'A short practice or lesson session today is enough to start your streak and unlock better coaching across the app.',
        tone: 'info',
        route: '/planner',
        action: 'Plan today',
      });
    } else {
      items.push({
        id: 'streak-live',
        title: `${insights?.streakDays ?? 0} day streak active`,
        body: 'Keep showing up today so your rhythm stays alive and your weekly goal doesn’t slip.',
        tone: 'success',
        route: '/planner',
        action: 'Keep going',
      });
    }

    if (challengeOverview?.active?.length) {
      const challenge = challengeOverview.active[0];
      items.push({
        id: 'challenge',
        title: challenge.title,
        body: `${challenge.description} Progress: ${challenge.progress}/${challenge.target} ${challenge.unit}.`,
        tone: challenge.earned ? 'success' : 'info',
        route: '/challenges',
        action: 'View challenge',
      });
    }

    if (!preferences?.reminder_enabled) {
      items.push({
        id: 'reminder',
        title: 'Turn on daily reminders',
        body: 'Your planner can now send a real device reminder each day, so you don’t have to remember your study rhythm manually.',
        tone: 'info',
        route: '/planner',
        action: 'Enable reminders',
      });
    }

    return items.slice(0, 6);
  }, [adaptive, challengeOverview?.active, insights?.streakDays, preferences?.reminder_enabled, sessions]);

  return (
    <SafeAreaView style={[styles.safe, { backgroundColor: colors.screen }]}>
      <ScrollView style={styles.scroll} contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
        <LinearGradient colors={['#08101F', '#14315E', '#2563EB']} style={styles.hero}>
          <TouchableOpacity style={styles.backBtn} onPress={() => router.back()} activeOpacity={0.88}>
            <ArrowLeft size={18} color="#FFFFFF" strokeWidth={2.2} />
          </TouchableOpacity>
          <Text style={styles.heroEyebrow}>Inbox</Text>
          <Text style={styles.heroTitle}>Live study signals, not fake alerts</Text>
          <Text style={styles.heroText}>
            This inbox changes with your real progress, weak topics, streak, and planner state, so new users do not see invented recommendations.
          </Text>
        </LinearGradient>

        <View style={[styles.summaryCard, { backgroundColor: colors.card, borderColor: colors.border }]}>
          <View style={styles.summaryIcon}>
            <Bell size={18} color="#2E68FF" strokeWidth={2.2} />
          </View>
          <View style={{ flex: 1 }}>
            <Text style={[styles.summaryTitle, { color: colors.text }]}>{inboxItems.length} live update{inboxItems.length === 1 ? '' : 's'}</Text>
            <Text style={[styles.summaryText, { color: colors.muted }]}>
              {sessions.length > 0 ? 'Your alerts are now driven by real usage.' : 'Your inbox will get smarter as soon as you start using the app.'}
            </Text>
          </View>
        </View>

        <View style={styles.stack}>
          {inboxItems.map((item) => {
            const accent = getToneColor(item.tone);
            const Icon = getToneIcon(item.tone);

            return (
              <TouchableOpacity
                key={item.id}
                style={[styles.card, { backgroundColor: colors.card, borderColor: colors.border }]}
                onPress={() => item.route && router.push(item.route as any)}
                activeOpacity={item.route ? 0.88 : 1}
              >
                <View style={[styles.cardIcon, { backgroundColor: `${accent}18` }]}>
                  <Icon size={18} color={accent} strokeWidth={2.2} />
                </View>
                <View style={styles.cardBody}>
                  <Text style={[styles.cardTitle, { color: colors.text }]}>{item.title}</Text>
                  <Text style={[styles.cardText, { color: colors.muted }]}>{item.body}</Text>
                  {item.action ? <Text style={[styles.cardAction, { color: accent }]}>{item.action}</Text> : null}
                </View>
              </TouchableOpacity>
            );
          })}
        </View>

        <View style={[styles.footerRow, { backgroundColor: colors.soft, borderColor: colors.border }]}>
          <View style={styles.footerItem}>
            <Target size={16} color="#2E68FF" strokeWidth={2.2} />
            <Text style={[styles.footerText, { color: colors.text }]}>Weak-topic alerts</Text>
          </View>
          <View style={styles.footerItem}>
            <Flame size={16} color="#F59E0B" strokeWidth={2.2} />
            <Text style={[styles.footerText, { color: colors.text }]}>Momentum cues</Text>
          </View>
          <View style={styles.footerItem}>
            <CalendarClock size={16} color="#16A34A" strokeWidth={2.2} />
            <Text style={[styles.footerText, { color: colors.text }]}>Planner reminders</Text>
          </View>
          <View style={styles.footerItem}>
            <GraduationCap size={16} color="#7C3AED" strokeWidth={2.2} />
            <Text style={[styles.footerText, { color: colors.text }]}>Study guidance</Text>
          </View>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1 },
  scroll: { flex: 1 },
  content: { paddingBottom: 28 },
  hero: {
    padding: 22,
    paddingTop: 20,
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
    marginBottom: 16,
  },
  heroEyebrow: {
    color: '#BFDBFE',
    fontSize: 12,
    fontWeight: '800',
    textTransform: 'uppercase',
    letterSpacing: 1,
    marginBottom: 8,
  },
  heroTitle: {
    color: '#FFFFFF',
    fontSize: 30,
    lineHeight: 38,
    fontWeight: '800',
    marginBottom: 10,
  },
  heroText: {
    color: 'rgba(255,255,255,0.76)',
    fontSize: 14,
    lineHeight: 22,
    maxWidth: 520,
  },
  summaryCard: {
    marginHorizontal: 20,
    marginTop: 20,
    borderWidth: 1,
    borderRadius: 22,
    padding: 16,
    flexDirection: 'row',
    gap: 12,
    alignItems: 'center',
  },
  summaryIcon: {
    width: 42,
    height: 42,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#DBEAFE',
  },
  summaryTitle: {
    fontSize: 15,
    fontWeight: '800',
    marginBottom: 4,
  },
  summaryText: {
    fontSize: 13,
    lineHeight: 20,
  },
  stack: {
    paddingHorizontal: 20,
    paddingTop: 16,
    gap: 12,
  },
  card: {
    borderWidth: 1,
    borderRadius: 22,
    padding: 16,
    flexDirection: 'row',
    gap: 12,
    alignItems: 'flex-start',
  },
  cardIcon: {
    width: 42,
    height: 42,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
  },
  cardBody: {
    flex: 1,
    minWidth: 0,
  },
  cardTitle: {
    fontSize: 16,
    lineHeight: 22,
    fontWeight: '800',
    marginBottom: 6,
  },
  cardText: {
    fontSize: 13,
    lineHeight: 20,
  },
  cardAction: {
    marginTop: 10,
    fontSize: 13,
    fontWeight: '800',
  },
  footerRow: {
    marginTop: 18,
    marginHorizontal: 20,
    borderWidth: 1,
    borderRadius: 22,
    padding: 16,
    gap: 12,
  },
  footerItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  footerText: {
    fontSize: 13,
    fontWeight: '700',
  },
});
