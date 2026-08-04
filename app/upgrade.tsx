import { useCallback, useState } from 'react';
import { ScrollView, StyleSheet, Text, TouchableOpacity, View, useColorScheme } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { LinearGradient } from 'expo-linear-gradient';
import { useFocusEffect, useRouter } from 'expo-router';
import { ArrowLeft, ArrowRight, Crown, Sparkles, Target, TrendingUp, CheckCircle } from 'lucide-react-native';
import { getAppPreferences } from '@/lib/repository';
import { PREMIUM_FEATURES, FREE_FEATURES, isFeatureAvailable } from '@/lib/premiumFeatures';
import type { AppPreferences } from '@/types/database';

const BENEFITS = [
  {
    title: 'Deeper analytics',
    body: 'See stronger insight around study balance, focus patterns, and exam readiness.',
    icon: TrendingUp,
    color: '#2563EB',
    background: '#DBEAFE',
  },
  {
    title: 'Smarter focus plans',
    body: 'Turn weak topics and revision signals into more directed daily actions.',
    icon: Target,
    color: '#16A34A',
    background: '#DCFCE7',
  },
  {
    title: 'Priority product shaping',
    body: 'Tell us what premium workflows matter most before the package is finalized.',
    icon: Sparkles,
    color: '#7C3AED',
    background: '#F3E8FF',
  },
] as const;

export default function UpgradeScreen() {
  const router = useRouter();
  const systemScheme = useColorScheme();
  const [preferences, setPreferences] = useState<AppPreferences | null>(null);

  useFocusEffect(
    useCallback(() => {
      void getAppPreferences().then(setPreferences);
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

  return (
    <SafeAreaView style={[styles.safe, { backgroundColor: colors.screen }]}>
      <ScrollView style={styles.scroll} contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false}>
        <LinearGradient colors={['#08101F', '#14315E', '#2563EB']} style={styles.hero}>
          <TouchableOpacity style={styles.backBtn} onPress={() => router.back()} activeOpacity={0.85}>
            <ArrowLeft size={18} color="#fff" strokeWidth={2.2} />
          </TouchableOpacity>
          <View style={styles.heroBadge}>
            <Crown size={14} color="#F8FAFC" strokeWidth={2.2} />
            <Text style={styles.heroBadgeText}>StudyFlow Plus</Text>
          </View>
          <Text style={styles.title}>Upgrade is now a real product path, not a dead button</Text>
          <Text style={styles.sub}>
            This screen explains what Plus is meant to unlock today and gives you a real next step while the final premium layer is still being shaped.
          </Text>
        </LinearGradient>

        <View style={styles.content}>
          <View style={[styles.card, { backgroundColor: colors.card, borderColor: colors.border }]}>
            <Text style={[styles.sectionTitle, { color: colors.text }]}>What Plus is for</Text>
            <Text style={[styles.sectionText, { color: colors.muted }]}>
              Premium should add meaningful value, not decorative badges. The focus is stronger analytics, better planning intelligence, and guided exam coaching.
            </Text>

            <View style={styles.benefitStack}>
              {BENEFITS.map((benefit) => {
                const Icon = benefit.icon;
                return (
                  <View key={benefit.title} style={[styles.benefitCard, { backgroundColor: colors.cardSoft, borderColor: colors.border }]}>
                    <View style={[styles.benefitIcon, { backgroundColor: benefit.background }]}>
                      <Icon size={18} color={benefit.color} strokeWidth={2.2} />
                    </View>
                    <View style={styles.benefitBody}>
                      <Text style={[styles.benefitTitle, { color: colors.text }]}>{benefit.title}</Text>
                      <Text style={[styles.benefitText, { color: colors.muted }]}>{benefit.body}</Text>
                    </View>
                  </View>
                );
              })}
            </View>
          </View>

          <View style={[styles.card, { backgroundColor: colors.card, borderColor: colors.border }]}>
            <Text style={[styles.sectionTitle, { color: colors.text }]}>Current action</Text>
            <Text style={[styles.sectionText, { color: colors.muted }]}>
              Since billing is not live in this build yet, the honest next step is to tell us which premium surfaces matter most so we build the right thing.
            </Text>

            <TouchableOpacity style={styles.primaryBtn} onPress={() => router.push('/feedback')} activeOpacity={0.88}>
              <Text style={styles.primaryBtnText}>Send premium feedback</Text>
              <ArrowRight size={18} color="#FFFFFF" strokeWidth={2.2} />
            </TouchableOpacity>

            <TouchableOpacity style={[styles.secondaryBtn, { borderColor: colors.border, backgroundColor: colors.cardSoft }]} onPress={() => router.push('/study-balance')} activeOpacity={0.88}>
              <Text style={[styles.secondaryBtnText, { color: colors.text }]}>See the latest analytics direction</Text>
            </TouchableOpacity>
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
  hero: { padding: 24, paddingTop: 22, paddingBottom: 28, borderBottomLeftRadius: 28, borderBottomRightRadius: 28 },
  backBtn: {
    width: 40,
    height: 40,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'rgba(255,255,255,0.12)',
    marginBottom: 18,
  },
  heroBadge: {
    alignSelf: 'flex-start',
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    borderRadius: 999,
    backgroundColor: 'rgba(255,255,255,0.12)',
    paddingHorizontal: 12,
    paddingVertical: 8,
    marginBottom: 14,
  },
  heroBadgeText: { color: '#FFFFFF', fontSize: 12, fontWeight: '800', textTransform: 'uppercase', letterSpacing: 0.8 },
  title: { color: '#fff', fontSize: 29, fontWeight: '800', marginBottom: 10 },
  sub: { color: 'rgba(255,255,255,0.74)', fontSize: 15, lineHeight: 23, maxWidth: 520 },
  content: { padding: 20, gap: 18 },
  card: { borderRadius: 22, borderWidth: 1, padding: 18 },
  sectionTitle: { fontSize: 18, fontWeight: '800', marginBottom: 6 },
  sectionText: { fontSize: 14, lineHeight: 22, marginBottom: 14 },
  benefitStack: { gap: 12 },
  benefitCard: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 12,
    borderRadius: 18,
    borderWidth: 1,
    padding: 14,
  },
  benefitIcon: {
    width: 42,
    height: 42,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
  },
  benefitBody: { flex: 1, minWidth: 0 },
  benefitTitle: { fontSize: 15, fontWeight: '800', marginBottom: 4 },
  benefitText: { fontSize: 13, lineHeight: 20 },
  primaryBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    backgroundColor: '#1D4ED8',
    borderRadius: 16,
    paddingVertical: 14,
    marginBottom: 10,
  },
  primaryBtnText: { color: '#fff', fontSize: 14, fontWeight: '800' },
  secondaryBtn: {
    borderWidth: 1,
    borderRadius: 16,
    paddingVertical: 14,
    paddingHorizontal: 14,
    alignItems: 'center',
    justifyContent: 'center',
  },
  secondaryBtnText: { fontSize: 14, fontWeight: '700' },
});
