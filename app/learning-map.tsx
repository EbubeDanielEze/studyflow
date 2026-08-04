import { useCallback, useMemo, useState } from 'react';
import { ScrollView, StyleSheet, Text, TouchableOpacity, View, useColorScheme } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { LinearGradient } from 'expo-linear-gradient';
import { useFocusEffect, useRouter } from 'expo-router';
import { ArrowLeft, ArrowRight, BookOpenCheck, CheckCircle2, Compass, Lock, Target, Trophy } from 'lucide-react-native';
import { getAppPreferences, getLearningMapOverview } from '@/lib/repository';
import type { AppPreferences, LearningMapOverview, LearningMapStage } from '@/types/database';

function getStageAccent(status: LearningMapStage['status']) {
  switch (status) {
    case 'completed':
      return { color: '#22C55E', soft: 'rgba(34,197,94,0.16)' };
    case 'current':
      return { color: '#2E68FF', soft: 'rgba(46,104,255,0.16)' };
    case 'next':
      return { color: '#8B5CF6', soft: 'rgba(139,92,246,0.16)' };
    case 'locked':
    default:
      return { color: '#94A3B8', soft: 'rgba(148,163,184,0.14)' };
  }
}

function StageIcon({ status, color }: { status: LearningMapStage['status']; color: string }) {
  if (status === 'completed') return <CheckCircle2 size={18} color={color} strokeWidth={2.2} />;
  if (status === 'current') return <Target size={18} color={color} strokeWidth={2.2} />;
  if (status === 'next') return <Compass size={18} color={color} strokeWidth={2.2} />;
  return <Lock size={18} color={color} strokeWidth={2.2} />;
}

export default function LearningMapScreen() {
  const router = useRouter();
  const systemScheme = useColorScheme();
  const [preferences, setPreferences] = useState<AppPreferences | null>(null);
  const [overview, setOverview] = useState<LearningMapOverview | null>(null);

  useFocusEffect(
    useCallback(() => {
      void (async () => {
        const [prefs, nextOverview] = await Promise.all([getAppPreferences(), getLearningMapOverview()]);
        setPreferences(prefs);
        setOverview(nextOverview);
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
        line: 'rgba(148,163,184,0.16)',
      }
    : {
        screen: '#EAF0F8',
        card: '#FFFFFF',
        cardSoft: '#F8FAFC',
        text: '#0F172A',
        muted: '#64748B',
        border: '#D9E2EC',
        line: 'rgba(15,23,42,0.08)',
      };

  const currentStage = useMemo(
    () => overview?.stages.find((stage) => stage.status === 'current') ?? overview?.stages[0] ?? null,
    [overview]
  );

  const openStage = (stage: LearningMapStage) => {
    if (stage.route) {
      router.push(stage.route as any);
    }
  };

  return (
    <SafeAreaView style={[styles.safe, { backgroundColor: colors.screen }]}>
      <ScrollView style={styles.scroll} showsVerticalScrollIndicator={false}>
        <LinearGradient colors={['#08101F', '#14315E', '#2563EB']} style={styles.hero}>
          <TouchableOpacity style={styles.backBtn} onPress={() => router.back()} activeOpacity={0.88}>
            <ArrowLeft size={18} color="#FFFFFF" strokeWidth={2.2} />
          </TouchableOpacity>
          <Text style={styles.eyebrow}>Learning Map</Text>
          <Text style={styles.title}>See the path from practice habit to exam readiness</Text>
          <Text style={styles.sub}>
            {overview?.headline ?? 'Follow the stages, strengthen weak areas, and move from scattered effort to a guided study system.'}
          </Text>

          <View style={styles.heroStats}>
            <View style={styles.heroStatCard}>
              <Text style={styles.heroStatValue}>{overview?.completionPercentage ?? 0}%</Text>
              <Text style={styles.heroStatLabel}>Map completion</Text>
            </View>
            <View style={styles.heroStatCard}>
              <Text style={styles.heroStatValue}>{currentStage?.title ?? 'Starting point'}</Text>
              <Text style={styles.heroStatLabel}>Current stage</Text>
            </View>
          </View>
        </LinearGradient>

        <View style={styles.content}>
          <View style={[styles.summaryCard, { backgroundColor: colors.card, borderColor: colors.border }]}>
            <View style={styles.summaryHeader}>
              <View style={[styles.summaryIcon, { backgroundColor: 'rgba(46,104,255,0.16)' }]}>
                <BookOpenCheck size={20} color="#2E68FF" strokeWidth={2.2} />
              </View>
              <View style={{ flex: 1 }}>
                <Text style={[styles.summaryTitle, { color: colors.text }]}>Your next guided move</Text>
                <Text style={[styles.summaryText, { color: colors.muted }]}>
                  {currentStage ? currentStage.description : 'Open practice, review, or planner to begin building your map.'}
                </Text>
              </View>
            </View>
          </View>

          <View style={styles.stageStack}>
            {(overview?.stages ?? []).map((stage, index, list) => {
              const accent = getStageAccent(stage.status);
              const progress = stage.target > 0 ? Math.min(100, Math.round((stage.progress / stage.target) * 100)) : 0;
              const isLast = index === list.length - 1;
              return (
                <View key={stage.id} style={styles.stageRow}>
                  <View style={styles.rail}>
                    <View style={[styles.railDot, { backgroundColor: accent.soft, borderColor: `${accent.color}40` }]}>
                      <StageIcon status={stage.status} color={accent.color} />
                    </View>
                    {!isLast ? <View style={[styles.railLine, { backgroundColor: colors.line }]} /> : null}
                  </View>

                  <TouchableOpacity
                    style={[styles.stageCard, { backgroundColor: colors.card, borderColor: colors.border }]}
                    onPress={() => openStage(stage)}
                    activeOpacity={0.88}
                  >
                    <View style={styles.stageTop}>
                      <View style={{ flex: 1 }}>
                        <Text style={[styles.stageTitle, { color: colors.text }]}>{stage.title}</Text>
                        <Text style={[styles.stageDescription, { color: colors.muted }]}>{stage.description}</Text>
                      </View>
                      <Text style={[styles.stageStatus, { color: accent.color }]}>{stage.status}</Text>
                    </View>

                    <View style={styles.progressRow}>
                      <View style={[styles.progressTrack, { backgroundColor: colors.cardSoft }]}>
                        <View style={[styles.progressFill, { width: `${progress}%`, backgroundColor: accent.color }]} />
                      </View>
                      <Text style={[styles.progressLabel, { color: colors.muted }]}>
                        {stage.progress}/{stage.target} {stage.unit}
                      </Text>
                    </View>

                    <View style={styles.stageFooter}>
                      <View style={[styles.stagePill, { backgroundColor: accent.soft }]}>
                        <Trophy size={14} color={accent.color} strokeWidth={2.2} />
                        <Text style={[styles.stagePillText, { color: accent.color }]}>
                          {stage.status === 'completed' ? 'Done' : stage.status === 'current' ? 'Current focus' : stage.status === 'next' ? 'Up next' : 'Locked'}
                        </Text>
                      </View>
                      {stage.route ? <ArrowRight size={16} color={colors.text} strokeWidth={2.2} /> : null}
                    </View>
                  </TouchableOpacity>
                </View>
              );
            })}
          </View>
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
    gap: 16,
  },
  summaryCard: {
    borderWidth: 1,
    borderRadius: 24,
    padding: 18,
  },
  summaryHeader: {
    flexDirection: 'row',
    gap: 14,
    alignItems: 'flex-start',
  },
  summaryIcon: {
    width: 48,
    height: 48,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
  },
  summaryTitle: {
    fontSize: 18,
    fontWeight: '800',
    marginBottom: 4,
  },
  summaryText: {
    fontSize: 14,
    lineHeight: 21,
  },
  stageStack: {
    gap: 0,
  },
  stageRow: {
    flexDirection: 'row',
    gap: 14,
  },
  rail: {
    width: 28,
    alignItems: 'center',
  },
  railDot: {
    width: 28,
    height: 28,
    borderRadius: 999,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
    zIndex: 1,
  },
  railLine: {
    width: 2,
    flex: 1,
    marginTop: 6,
    marginBottom: -6,
  },
  stageCard: {
    flex: 1,
    borderWidth: 1,
    borderRadius: 24,
    padding: 18,
    marginBottom: 14,
    gap: 12,
  },
  stageTop: {
    flexDirection: 'row',
    gap: 12,
    alignItems: 'flex-start',
  },
  stageTitle: {
    fontSize: 17,
    fontWeight: '800',
    marginBottom: 4,
  },
  stageDescription: {
    fontSize: 14,
    lineHeight: 21,
  },
  stageStatus: {
    fontSize: 12,
    fontWeight: '800',
    textTransform: 'capitalize',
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
    minWidth: 72,
    textAlign: 'right',
    fontSize: 12,
    fontWeight: '700',
  },
  stageFooter: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: 12,
  },
  stagePill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    borderRadius: 999,
    paddingHorizontal: 12,
    paddingVertical: 8,
  },
  stagePillText: {
    fontSize: 12,
    fontWeight: '700',
  },
});
