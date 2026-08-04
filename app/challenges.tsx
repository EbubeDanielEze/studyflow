import { useCallback, useMemo, useState } from 'react';
import { Alert, ScrollView, StyleSheet, Text, TouchableOpacity, View, useColorScheme } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { LinearGradient } from 'expo-linear-gradient';
import { useFocusEffect, useRouter } from 'expo-router';
import { ArrowLeft, ArrowRight, BookOpenCheck, Flame, NotebookPen, Target, Trophy } from 'lucide-react-native';
import { getAppPreferences, getChallengeOverview } from '@/lib/repository';
import type { AppPreferences, ChallengeOverview, StudyChallenge } from '@/types/database';

function getChallengeAccent(accent: StudyChallenge['accent']) {
  switch (accent) {
    case 'green':
      return { color: '#22C55E', soft: 'rgba(34,197,94,0.14)' };
    case 'amber':
      return { color: '#F59E0B', soft: 'rgba(245,158,11,0.14)' };
    case 'violet':
      return { color: '#8B5CF6', soft: 'rgba(139,92,246,0.14)' };
    case 'blue':
    default:
      return { color: '#2E68FF', soft: 'rgba(46,104,255,0.14)' };
  }
}

function ChallengeIcon({ challengeId, color }: { challengeId: string; color: string }) {
  if (challengeId === 'daily-session') return <Flame size={18} color={color} strokeWidth={2.2} />;
  if (challengeId === 'score-target') return <Target size={18} color={color} strokeWidth={2.2} />;
  if (challengeId === 'weak-topic-note') return <NotebookPen size={18} color={color} strokeWidth={2.2} />;
  return <BookOpenCheck size={18} color={color} strokeWidth={2.2} />;
}

export default function ChallengesScreen() {
  const router = useRouter();
  const systemScheme = useColorScheme();
  const [preferences, setPreferences] = useState<AppPreferences | null>(null);
  const [challengeOverview, setChallengeOverview] = useState<ChallengeOverview | null>(null);

  useFocusEffect(
    useCallback(() => {
      void (async () => {
        try {
          const [prefs, overview] = await Promise.all([getAppPreferences(), getChallengeOverview()]);
          setPreferences(prefs);
          setChallengeOverview(overview);
        } catch {
          Alert.alert('Challenges unavailable', 'Challenges could not be loaded. Check your connection and try again.');
        }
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
    ? {
        screen: '#07111F',
        card: '#101A2C',
        cardSoft: '#162235',
        text: '#F8FAFC',
        muted: '#94A3B8',
        border: '#22314A',
      }
    : {
        screen: '#EAF0F8',
        card: '#FFFFFF',
        cardSoft: '#F8FAFC',
        text: '#0F172A',
        muted: '#64748B',
        border: '#D9E2EC',
      };

  const completedCount = challengeOverview?.completedCount ?? 0;
  const totalCount = challengeOverview?.active.length ?? 0;
  const nextChallenge = useMemo(
    () => challengeOverview?.active.find((item) => !item.earned) ?? challengeOverview?.active[0] ?? null,
    [challengeOverview]
  );

  const openChallenge = (challenge: StudyChallenge) => {
    if (challenge.route) {
      router.push(challenge.route as any);
    }
  };

  return (
    <SafeAreaView style={[styles.safe, { backgroundColor: colors.screen }]}>
      <ScrollView style={styles.scroll} showsVerticalScrollIndicator={false}>
        <LinearGradient colors={['#08101F', '#14315E', '#2563EB']} style={styles.hero}>
          <TouchableOpacity style={styles.backBtn} onPress={() => router.back()} activeOpacity={0.88}>
            <ArrowLeft size={18} color="#FFFFFF" strokeWidth={2.2} />
          </TouchableOpacity>
          <Text style={styles.eyebrow}>Challenges</Text>
          <Text style={styles.title}>Small missions that keep your study momentum alive</Text>
          <Text style={styles.sub}>
            {challengeOverview?.focusMessage ?? 'Complete focused study missions to build consistency and turn progress into a habit.'}
          </Text>

          <View style={styles.heroStats}>
            <View style={styles.heroStatCard}>
              <Text style={styles.heroStatValue}>{completedCount}/{Math.max(totalCount, 1)}</Text>
              <Text style={styles.heroStatLabel}>Completed today</Text>
            </View>
            <View style={styles.heroStatCard}>
              <Text style={styles.heroStatValue}>{nextChallenge?.title ?? 'Ready'}</Text>
              <Text style={styles.heroStatLabel}>Next challenge</Text>
            </View>
          </View>
        </LinearGradient>

        <View style={styles.content}>
          {(challengeOverview?.active ?? []).map((challenge) => {
            const accent = getChallengeAccent(challenge.accent);
            const progress = challenge.target > 0 ? Math.min(100, Math.round((challenge.progress / challenge.target) * 100)) : 0;
            return (
              <View key={challenge.id} style={[styles.card, { backgroundColor: colors.card, borderColor: colors.border }]}>
                <View style={styles.cardHeader}>
                  <View style={[styles.iconShell, { backgroundColor: accent.soft, borderColor: `${accent.color}35` }]}>
                    <ChallengeIcon challengeId={challenge.id} color={accent.color} />
                  </View>
                  <View style={{ flex: 1 }}>
                    <View style={styles.cardTitleRow}>
                      <Text style={[styles.cardTitle, { color: colors.text }]}>{challenge.title}</Text>
                      <Text style={[styles.cardCadence, { color: challenge.cadence === 'daily' ? '#60A5FA' : '#22C55E' }]}>{challenge.cadence}</Text>
                    </View>
                    <Text style={[styles.cardText, { color: colors.muted }]}>{challenge.description}</Text>
                  </View>
                </View>

                <View style={styles.progressRow}>
                  <View style={[styles.progressTrack, { backgroundColor: colors.cardSoft }]}>
                    <View style={[styles.progressFill, { width: `${progress}%`, backgroundColor: accent.color }]} />
                  </View>
                  <Text style={[styles.progressLabel, { color: colors.muted }]}>
                    {challenge.progress}/{challenge.target} {challenge.unit}
                  </Text>
                </View>

                <View style={styles.footerRow}>
                  <View style={[styles.statusPill, { backgroundColor: challenge.earned ? 'rgba(34,197,94,0.14)' : colors.cardSoft }]}>
                    <Trophy size={14} color={challenge.earned ? '#22C55E' : accent.color} strokeWidth={2.2} />
                    <Text style={[styles.statusPillText, { color: challenge.earned ? '#22C55E' : colors.text }]}>
                      {challenge.earned ? 'Completed' : 'In progress'}
                    </Text>
                  </View>

                  <TouchableOpacity style={[styles.openBtn, { borderColor: colors.border }]} onPress={() => openChallenge(challenge)} activeOpacity={0.88}>
                    <Text style={[styles.openBtnText, { color: colors.text }]}>Open</Text>
                    <ArrowRight size={16} color={colors.text} strokeWidth={2.2} />
                  </TouchableOpacity>
                </View>
              </View>
            );
          })}
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1 },
  scroll: { flex: 1 },
  hero: {
    paddingHorizontal: 22,
    paddingTop: 18,
    paddingBottom: 26,
    gap: 12,
  },
  backBtn: {
    width: 38,
    height: 38,
    borderRadius: 999,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'rgba(255,255,255,0.12)',
  },
  eyebrow: {
    color: '#BFDBFE',
    fontSize: 13,
    fontWeight: '700',
    letterSpacing: 1,
    textTransform: 'uppercase',
  },
  title: {
    color: '#FFFFFF',
    fontSize: 30,
    fontWeight: '800',
    lineHeight: 36,
  },
  sub: {
    color: '#D6E3FA',
    fontSize: 15,
    lineHeight: 23,
  },
  heroStats: {
    flexDirection: 'row',
    gap: 12,
    marginTop: 8,
  },
  heroStatCard: {
    flex: 1,
    borderRadius: 18,
    paddingHorizontal: 16,
    paddingVertical: 14,
    backgroundColor: 'rgba(255,255,255,0.1)',
    gap: 4,
  },
  heroStatValue: {
    color: '#FFFFFF',
    fontSize: 20,
    fontWeight: '800',
  },
  heroStatLabel: {
    color: '#D6E3FA',
    fontSize: 12,
    fontWeight: '600',
  },
  content: {
    paddingHorizontal: 18,
    paddingVertical: 18,
    gap: 14,
  },
  card: {
    borderWidth: 1,
    borderRadius: 24,
    padding: 18,
    gap: 14,
  },
  cardHeader: {
    flexDirection: 'row',
    gap: 14,
    alignItems: 'flex-start',
  },
  iconShell: {
    width: 52,
    height: 52,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
  },
  cardTitleRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    gap: 12,
    alignItems: 'center',
  },
  cardTitle: {
    fontSize: 18,
    fontWeight: '800',
    flex: 1,
  },
  cardCadence: {
    fontSize: 12,
    fontWeight: '700',
    textTransform: 'uppercase',
  },
  cardText: {
    fontSize: 14,
    lineHeight: 21,
    marginTop: 4,
  },
  progressRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  progressTrack: {
    flex: 1,
    height: 10,
    borderRadius: 999,
    overflow: 'hidden',
  },
  progressFill: {
    height: '100%',
    borderRadius: 999,
  },
  progressLabel: {
    minWidth: 74,
    textAlign: 'right',
    fontSize: 12,
    fontWeight: '700',
  },
  footerRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: 12,
  },
  statusPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    borderRadius: 999,
    paddingHorizontal: 12,
    paddingVertical: 8,
  },
  statusPillText: {
    fontSize: 12,
    fontWeight: '700',
  },
  openBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    borderWidth: 1,
    borderRadius: 999,
    paddingHorizontal: 14,
    paddingVertical: 10,
  },
  openBtnText: {
    fontSize: 13,
    fontWeight: '700',
  },
});
