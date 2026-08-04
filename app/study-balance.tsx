import { useCallback, useState } from 'react';
import { ScrollView, StyleSheet, Text, TouchableOpacity, View, useColorScheme } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { LinearGradient } from 'expo-linear-gradient';
import { useFocusEffect, useRouter } from 'expo-router';
import { ArrowLeft, ArrowRight, BookMarked, ClipboardList, NotebookPen, PieChart, Settings, Target, Lock } from 'lucide-react-native';
import { getAppPreferences, getStudyPracticeOverview } from '@/lib/repository';
import { isFeatureAvailable, getFeatureUpgradeMessage } from '@/lib/premiumFeatures';
import type { AppPreferences, StudyPracticeOverview } from '@/types/database';

export default function StudyBalanceScreen() {
  const router = useRouter();
  const systemScheme = useColorScheme();
  const [preferences, setPreferences] = useState<AppPreferences | null>(null);
  const [overview, setOverview] = useState<StudyPracticeOverview | null>(null);

  useFocusEffect(
    useCallback(() => {
      void (async () => {
        const [prefs, nextOverview] = await Promise.all([getAppPreferences(), getStudyPracticeOverview()]);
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
        accent: '#60A5FA',
      }
    : {
        screen: '#EAF0F8',
        card: '#FFFFFF',
        cardSoft: '#F8FAFC',
        text: '#0F172A',
        muted: '#64748B',
        border: '#D9E2EC',
        accent: '#2563EB',
      };

  const studyShare = overview?.studyShare ?? 0;
  const practiceShare = overview?.practiceShare ?? 0;
  const hasData = overview?.mode !== 'new';

  const laneCards = [
    {
      title: 'Study signals',
      value: `${studyShare}%`,
      accent: '#16A34A',
      detail: `${overview?.studyActions ?? 0} actions`,
      caption: `${overview?.lessonBookmarks ?? 0} lesson bookmarks • ${overview?.flashcardBookmarks ?? 0} flashcards`,
    },
    {
      title: 'Practice signals',
      value: `${practiceShare}%`,
      accent: '#2563EB',
      detail: `${(overview?.practiceSessions ?? 0) + (overview?.mockExamSessions ?? 0)} sessions`,
      caption: `${overview?.questionsAnswered ?? 0} questions answered`,
    },
  ];

  const actions = [
    {
      title: 'Open Review',
      description: 'Strengthen saved explanations, bookmarks, and weak-question recovery.',
      icon: ClipboardList,
      route: '/review',
    },
    {
      title: 'Write Weak Notes',
      description: 'Capture what to remember before the next focused subject run.',
      icon: NotebookPen,
      route: '/weak-notes',
    },
    {
      title: 'Practice Now',
      description: 'Turn preparation into answered questions and live performance data.',
      icon: Target,
      route: '/practice',
    },
  ];

  return (
    <SafeAreaView style={[styles.safe, { backgroundColor: colors.screen }]}>
      <ScrollView style={styles.scroll} contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false}>
        <LinearGradient colors={['#08101F', '#14315E', '#2563EB']} style={styles.hero}>
          <View style={styles.heroTopRow}>
            <View style={styles.heroLeftGroup}>
              <TouchableOpacity style={styles.heroBackBtn} onPress={() => router.back()} activeOpacity={0.88}>
                <ArrowLeft size={18} color="#FFFFFF" strokeWidth={2.2} />
              </TouchableOpacity>
              <View style={styles.heroBadge}>
                <PieChart size={14} color="#F8FAFC" strokeWidth={2.2} />
                <Text style={styles.heroBadgeText}>Study balance</Text>
              </View>
            </View>
            <TouchableOpacity style={styles.heroIconBtn} onPress={() => router.push('/settings')} activeOpacity={0.88}>
              <Settings size={18} color="#FFFFFF" strokeWidth={2.2} />
            </TouchableOpacity>
          </View>

          <Text style={styles.heroTitle}>{overview?.headline ?? 'Loading your rhythm...'}</Text>
          <Text style={styles.heroSub}>
            {overview?.message ??
              'This view compares real preparation signals with answered practice so the app can coach what comes next.'}
          </Text>

          <View style={styles.heroValueRow}>
            <View style={styles.heroRingCard}>
              <Text style={styles.heroRingValue}>{studyShare}%</Text>
              <Text style={styles.heroRingLabel}>Study</Text>
            </View>
            <View style={styles.heroRingCard}>
              <Text style={styles.heroRingValue}>{practiceShare}%</Text>
              <Text style={styles.heroRingLabel}>Practice</Text>
            </View>
          </View>
        </LinearGradient>

        <View style={styles.content}>
          <View style={[styles.sectionCard, { backgroundColor: colors.card, borderColor: colors.border }]}>
            <Text style={[styles.sectionTitle, { color: colors.text }]}>Current split</Text>
            <Text style={[styles.sectionSub, { color: colors.muted }]}>
              {hasData
                ? 'This ratio updates from your real sessions, notes, bookmarks, and focus setup.'
                : 'New users will see this unlock automatically after the first real study or practice activity.'}
            </Text>

            <View style={styles.laneRow}>
              {laneCards.map((lane) => (
                <View key={lane.title} style={[styles.laneCard, { backgroundColor: colors.cardSoft, borderColor: colors.border }]}>
                  <Text style={[styles.laneTitle, { color: colors.text }]}>{lane.title}</Text>
                  <Text style={[styles.laneValue, { color: lane.accent }]}>{lane.value}</Text>
                  <Text style={[styles.laneMeta, { color: colors.text }]}>{lane.detail}</Text>
                  <Text style={[styles.laneCaption, { color: colors.muted }]}>{lane.caption}</Text>
                </View>
              ))}
            </View>
          </View>

          <View style={[styles.sectionCard, { backgroundColor: colors.card, borderColor: colors.border }]}>
            <Text style={[styles.sectionTitle, { color: colors.text }]}>What counts as study</Text>
            <View style={styles.metricStack}>
              <View style={[styles.metricRow, { backgroundColor: colors.cardSoft, borderColor: colors.border }]}>
                <BookMarked size={18} color="#16A34A" strokeWidth={2.2} />
                <View style={styles.metricTextWrap}>
                  <Text style={[styles.metricTitle, { color: colors.text }]}>Lesson bookmarks</Text>
                  <Text style={[styles.metricText, { color: colors.muted }]}>
                    {overview?.lessonBookmarks ?? 0} saved lesson anchors for revision.
                  </Text>
                </View>
              </View>
              <View style={[styles.metricRow, { backgroundColor: colors.cardSoft, borderColor: colors.border }]}>
                <BookMarked size={18} color="#7C3AED" strokeWidth={2.2} />
                <View style={styles.metricTextWrap}>
                  <Text style={[styles.metricTitle, { color: colors.text }]}>Flashcard bookmarks</Text>
                  <Text style={[styles.metricText, { color: colors.muted }]}>
                    {overview?.flashcardBookmarks ?? 0} saved flashcards ready for quick recall.
                  </Text>
                </View>
              </View>
              <View style={[styles.metricRow, { backgroundColor: colors.cardSoft, borderColor: colors.border }]}>
                <NotebookPen size={18} color="#EA580C" strokeWidth={2.2} />
                <View style={styles.metricTextWrap}>
                  <Text style={[styles.metricTitle, { color: colors.text }]}>Recovery notes and focus topics</Text>
                  <Text style={[styles.metricText, { color: colors.muted }]}>
                    {(overview?.weakTopicNotes ?? 0) + (overview?.focusTopics ?? 0)} signals from weak-topic notes and saved focus targets.
                  </Text>
                </View>
              </View>
            </View>
          </View>

          <View style={[styles.sectionCard, { backgroundColor: colors.card, borderColor: colors.border }]}>
            <Text style={[styles.sectionTitle, { color: colors.text }]}>Next best move</Text>
            <Text style={[styles.sectionSub, { color: colors.muted }]}>
              Use the current balance to decide whether you need more preparation or more answered practice.
            </Text>

            <View style={styles.actionStack}>
              {actions.map((item) => {
                const Icon = item.icon;
                return (
                  <TouchableOpacity
                    key={item.title}
                    style={[styles.actionCard, { backgroundColor: colors.cardSoft, borderColor: colors.border }]}
                    onPress={() => router.push(item.route as any)}
                    activeOpacity={0.88}
                  >
                    <View style={styles.actionIconWrap}>
                      <Icon size={18} color={colors.accent} strokeWidth={2.2} />
                    </View>
                    <View style={styles.actionBody}>
                      <Text numberOfLines={1} style={[styles.actionTitle, { color: colors.text }]}>{item.title}</Text>
                      <Text numberOfLines={2} style={[styles.actionText, { color: colors.muted }]}>{item.description}</Text>
                    </View>
                    <ArrowRight size={18} color={colors.muted} strokeWidth={2.2} />
                  </TouchableOpacity>
                );
              })}
            </View>
          </View>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1 },
  scroll: { flex: 1 },
  scrollContent: { paddingBottom: 34 },
  hero: {
    padding: 24,
    paddingTop: 24,
    paddingBottom: 28,
    borderBottomLeftRadius: 30,
    borderBottomRightRadius: 30,
  },
  heroTopRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
    marginBottom: 18,
  },
  heroLeftGroup: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    flex: 1,
    minWidth: 0,
  },
  heroBackBtn: {
    width: 40,
    height: 40,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'rgba(255,255,255,0.12)',
  },
  heroBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    borderRadius: 999,
    backgroundColor: 'rgba(255,255,255,0.12)',
    paddingHorizontal: 12,
    paddingVertical: 8,
  },
  heroBadgeText: {
    color: '#FFFFFF',
    fontSize: 12,
    fontWeight: '800',
    textTransform: 'uppercase',
    letterSpacing: 0.8,
  },
  heroIconBtn: {
    width: 40,
    height: 40,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'rgba(255,255,255,0.12)',
  },
  heroTitle: {
    color: '#FFFFFF',
    fontSize: 28,
    lineHeight: 34,
    fontWeight: '800',
    marginBottom: 10,
  },
  heroSub: {
    color: 'rgba(255,255,255,0.78)',
    fontSize: 15,
    lineHeight: 23,
  },
  heroValueRow: {
    flexDirection: 'row',
    gap: 12,
    marginTop: 18,
  },
  heroRingCard: {
    flex: 1,
    borderRadius: 18,
    backgroundColor: 'rgba(255,255,255,0.12)',
    padding: 16,
  },
  heroRingValue: {
    color: '#FFFFFF',
    fontSize: 30,
    fontWeight: '800',
    marginBottom: 4,
  },
  heroRingLabel: {
    color: '#BFDBFE',
    fontSize: 13,
    fontWeight: '700',
  },
  content: {
    padding: 20,
    gap: 18,
  },
  sectionCard: {
    borderRadius: 24,
    borderWidth: 1,
    padding: 16,
    gap: 14,
  },
  sectionTitle: {
    fontSize: 19,
    fontWeight: '800',
  },
  sectionSub: {
    fontSize: 13,
    lineHeight: 20,
    marginTop: -4,
  },
  laneRow: {
    gap: 12,
  },
  laneCard: {
    borderRadius: 18,
    borderWidth: 1,
    padding: 16,
    gap: 6,
  },
  laneTitle: {
    fontSize: 14,
    fontWeight: '700',
  },
  laneValue: {
    fontSize: 30,
    fontWeight: '800',
  },
  laneMeta: {
    fontSize: 13,
    fontWeight: '700',
  },
  laneCaption: {
    fontSize: 12,
    lineHeight: 18,
  },
  metricStack: {
    gap: 10,
  },
  metricRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 12,
    borderRadius: 18,
    borderWidth: 1,
    padding: 14,
  },
  metricTextWrap: {
    flex: 1,
    minWidth: 0,
  },
  metricTitle: {
    fontSize: 15,
    fontWeight: '800',
  },
  metricText: {
    fontSize: 13,
    lineHeight: 20,
    marginTop: 3,
  },
  actionStack: {
    gap: 10,
  },
  actionCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    borderRadius: 18,
    borderWidth: 1,
    padding: 14,
  },
  actionIconWrap: {
    width: 40,
    height: 40,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'rgba(37,99,235,0.12)',
  },
  actionBody: {
    flex: 1,
    minWidth: 0,
  },
  actionTitle: {
    fontSize: 15,
    fontWeight: '800',
  },
  actionText: {
    fontSize: 13,
    lineHeight: 20,
    marginTop: 3,
  },
});
