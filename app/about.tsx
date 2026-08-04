import { useCallback, useEffect, useState } from 'react';
import { Alert, ScrollView, StyleSheet, Text, TouchableOpacity, View, useColorScheme } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { LinearGradient } from 'expo-linear-gradient';
import { useFocusEffect, useRouter } from 'expo-router';
import { ArrowLeft, BookOpen, Database, ShieldCheck, Smartphone, WifiOff } from 'lucide-react-native';
import { getAppPreferences, getSyncOverview } from '@/lib/repository';
import type { AppPreferences, SyncOverview } from '@/types/database';
import ReleaseNotice from '@/components/ReleaseNotice';

const FEATURES = [
  {
    title: 'Study anywhere',
    text: 'Practice and mock exams remain available even when your connection drops.',
    icon: WifiOff,
    color: '#2563EB',
  },
  {
    title: 'Your progress stays local',
    text: 'Sessions, answers, bookmarks, and settings are stored on your device first.',
    icon: Database,
    color: '#059669',
  },
  {
    title: 'Sync when available',
    text: 'When internet is available, the app can refresh content and sync saved progress.',
    icon: ShieldCheck,
    color: '#D97706',
  },
  {
    title: 'Built for exam prep',
    text: 'Quick practice, mock exams, review, and progress tools work together as one study system.',
    icon: Smartphone,
    color: '#7C3AED',
  },
];

export default function AboutScreen() {
  const router = useRouter();
  const [sync, setSync] = useState<SyncOverview | null>(null);
  const [preferences, setPreferences] = useState<AppPreferences | null>(null);
  const systemScheme = useColorScheme();

  useEffect(() => {
    void Promise.all([getSyncOverview(), getAppPreferences()]).then(([syncData, prefs]) => {
      setSync(syncData);
      setPreferences(prefs);
    }).catch(() => Alert.alert('About unavailable', 'App information could not be loaded right now.'));
  }, []);

  useFocusEffect(
    useCallback(() => {
      void Promise.all([getSyncOverview(), getAppPreferences()]).then(([syncData, prefs]) => {
        setSync(syncData);
        setPreferences(prefs);
      }).catch(() => Alert.alert('About unavailable', 'App information could not be loaded right now.'));
    }, [])
  );

  const resolvedTheme =
    preferences?.theme_preference === 'system'
      ? systemScheme === 'dark' ? 'dark' : 'light'
      : preferences?.theme_preference;
  const isDark = resolvedTheme === 'dark';
  const colors = isDark
    ? {
        screen: '#07111F',
        card: '#101A2C',
        text: '#F8FAFC',
        muted: '#94A3B8',
        border: '#22314A',
      }
    : {
        screen: '#EAF0F8',
        card: '#FFFFFF',
        text: '#0F172A',
        muted: '#64748B',
        border: '#EEF2F7',
      };

  return (
    <SafeAreaView style={[styles.safe, { backgroundColor: colors.screen }]}>
      <ScrollView style={styles.scroll} showsVerticalScrollIndicator={false}>
        <LinearGradient colors={['#08101F', '#14315E', '#2563EB']} style={styles.hero}>
          <TouchableOpacity style={styles.backBtn} onPress={() => router.back()} activeOpacity={0.8}>
            <ArrowLeft size={18} color="#fff" strokeWidth={2.2} />
          </TouchableOpacity>
          <Text style={styles.eyebrow}>About</Text>
          <Text style={styles.title}>{preferences?.app_title || 'StudyFlow by ZeeFlow'}</Text>
          <Text style={styles.sub}>
            This app is built to help you practice consistently, keep learning offline, and come back to your weak areas later.
          </Text>
        </LinearGradient>

        <View style={styles.content}>
          <ReleaseNotice
            preferences={preferences}
            textColor={colors.text}
            mutedColor={colors.muted}
            cardColor={colors.card}
            borderColor={colors.border}
          />

          <View style={[styles.statusCard, { backgroundColor: colors.card }]}>
            <Text style={[styles.sectionTitle, { color: colors.text }]}>Your current app snapshot</Text>
            <View style={[styles.statusRow, { borderTopColor: colors.border }]}>
              <Text style={[styles.statusLabel, { color: colors.muted }]}>Question bank</Text>
              <Text style={[styles.statusValue, { color: colors.text }]}>{sync?.totalQuestions ?? 0}</Text>
            </View>
            <View style={[styles.statusRow, { borderTopColor: colors.border }]}>
              <Text style={[styles.statusLabel, { color: colors.muted }]}>Completed sessions</Text>
              <Text style={[styles.statusValue, { color: colors.text }]}>{sync?.completedSessions ?? 0}</Text>
            </View>
            <View style={[styles.statusRow, { borderTopColor: colors.border }]}>
              <Text style={[styles.statusLabel, { color: colors.muted }]}>Pending sync items</Text>
              <Text style={[styles.statusValue, { color: colors.text }]}>
                {(sync?.pendingQuestionSync ?? 0) + (sync?.pendingConfigSync ?? 0) + (sync?.pendingSessionSync ?? 0) + (sync?.pendingAnswerSync ?? 0)}
              </Text>
            </View>
            <View style={[styles.statusRow, { borderTopColor: colors.border }]}>
              <Text style={[styles.statusLabel, { color: colors.muted }]}>Synced release</Text>
              <Text style={[styles.statusValue, { color: colors.text }]}>{preferences?.content_release_version ?? '1.0.0'}</Text>
            </View>
          </View>

          <View>
            <Text style={[styles.sectionTitle, { color: colors.text }]}>What the app helps you do</Text>
            {FEATURES.map((feature) => {
              const Icon = feature.icon;
              return (
                <View key={feature.title} style={[styles.featureCard, { backgroundColor: colors.card }]}>
                  <View style={[styles.featureIcon, { backgroundColor: `${feature.color}14` }]}>
                    <Icon size={20} color={feature.color} strokeWidth={2} />
                  </View>
                  <View style={{ flex: 1 }}>
                    <Text style={[styles.featureTitle, { color: colors.text }]}>{feature.title}</Text>
                    <Text style={[styles.featureText, { color: colors.muted }]}>{feature.text}</Text>
                  </View>
                </View>
              );
            })}
          </View>

          <View style={[styles.infoCard, { backgroundColor: colors.card }]}>
            <View style={styles.infoHeader}>
              <BookOpen size={18} color="#2563EB" strokeWidth={2.2} />
              <Text style={[styles.infoTitle, { color: colors.text }]}>Why offline matters</Text>
            </View>
            <Text style={[styles.infoText, { color: colors.muted }]}>
              Many students do not always have stable internet. This app keeps your questions, results, and review flow working first, then syncs later when a connection is available.
            </Text>
          </View>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: {
    flex: 1,
  },
  scroll: {
    flex: 1,
  },
  hero: {
    padding: 24,
    paddingTop: 22,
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
    marginBottom: 18,
  },
  eyebrow: {
    color: '#BFDBFE',
    fontSize: 12,
    fontWeight: '800',
    textTransform: 'uppercase',
    letterSpacing: 1,
    marginBottom: 8,
  },
  title: {
    color: '#fff',
    fontSize: 30,
    fontWeight: '800',
    marginBottom: 10,
  },
  sub: {
    color: 'rgba(255,255,255,0.74)',
    fontSize: 15,
    lineHeight: 23,
    maxWidth: 360,
  },
  content: {
    padding: 20,
    gap: 16,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: '800',
    marginBottom: 12,
  },
  statusCard: {
    borderRadius: 22,
    padding: 18,
    shadowColor: '#0F172A',
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.05,
    shadowRadius: 12,
    elevation: 2,
  },
  statusRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingVertical: 8,
    borderTopWidth: 1,
  },
  statusLabel: {
    fontSize: 14,
  },
  statusValue: {
    fontSize: 15,
    fontWeight: '800',
  },
  featureCard: {
    flexDirection: 'row',
    gap: 14,
    borderRadius: 20,
    padding: 16,
    marginBottom: 12,
    shadowColor: '#0F172A',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.04,
    shadowRadius: 10,
    elevation: 1,
  },
  featureIcon: {
    width: 44,
    height: 44,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
  },
  featureTitle: {
    fontSize: 15,
    fontWeight: '800',
    marginBottom: 4,
  },
  featureText: {
    fontSize: 13,
    lineHeight: 20,
  },
  infoCard: {
    borderRadius: 22,
    padding: 18,
    marginBottom: 24,
  },
  infoHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    marginBottom: 10,
  },
  infoTitle: {
    fontSize: 16,
    fontWeight: '800',
  },
  infoText: {
    fontSize: 14,
    lineHeight: 22,
  },
});
