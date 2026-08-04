import { useCallback, useState } from 'react';
import { ActivityIndicator, ScrollView, StyleSheet, Text, TouchableOpacity, View, useColorScheme } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { LinearGradient } from 'expo-linear-gradient';
import { useFocusEffect, useRouter } from 'expo-router';
import { ArrowLeft, CheckCircle2, CircleAlert, RotateCcw, Target } from 'lucide-react-native';
import { getAppPreferences, getMistakeBankOverview, toggleRecoveredQuestion } from '@/lib/repository';
import { formatScientificText } from '@/lib/mathText';
import type { AppPreferences, MistakeBankOverview } from '@/types/database';

export default function MistakeBankScreen() {
  const router = useRouter();
  const systemScheme = useColorScheme();
  const [overview, setOverview] = useState<MistakeBankOverview | null>(null);
  const [preferences, setPreferences] = useState<AppPreferences | null>(null);
  const [loading, setLoading] = useState(true);

  const load = async () => {
    setLoading(true);
    const [prefs, data] = await Promise.all([getAppPreferences(), getMistakeBankOverview()]);
    setPreferences(prefs);
    setOverview(data);
    setLoading(false);
  };

  useFocusEffect(
    useCallback(() => {
      void load();
    }, [])
  );

  const resolvedTheme =
    preferences?.theme_preference === 'system'
      ? systemScheme === 'dark' ? 'dark' : 'light'
      : preferences?.theme_preference;
  const isDark = resolvedTheme === 'dark';
  const colors = isDark
    ? { screen: '#07111F', card: '#101A2C', soft: '#162235', text: '#F8FAFC', muted: '#94A3B8', border: '#22314A' }
    : { screen: '#EAF0F8', card: '#FFFFFF', soft: '#F8FAFC', text: '#0F172A', muted: '#64748B', border: '#D9E2EC' };

  return (
    <SafeAreaView style={[styles.safe, { backgroundColor: colors.screen }]}>
      <ScrollView style={styles.scroll} showsVerticalScrollIndicator={false}>
        <LinearGradient colors={['#08101F', '#14315E', '#2563EB']} style={styles.hero}>
          <TouchableOpacity style={styles.backBtn} onPress={() => router.back()} activeOpacity={0.88}>
            <ArrowLeft size={18} color="#fff" strokeWidth={2.2} />
          </TouchableOpacity>
          <Text style={styles.eyebrow}>Recovery Loop</Text>
          <Text style={styles.title}>Mistake Bank</Text>
          <Text style={styles.sub}>Every wrong answer stays here until you actively work it back into mastery.</Text>
        </LinearGradient>

        {loading ? (
          <View style={[styles.stateCard, { backgroundColor: colors.card }]}>
            <ActivityIndicator size="large" color="#1D4ED8" />
            <Text style={[styles.stateText, { color: colors.muted }]}>Loading your mistake bank...</Text>
          </View>
        ) : (
          <View style={styles.content}>
            <View style={styles.summaryRow}>
              <View style={[styles.summaryCard, { backgroundColor: colors.card }]}>
                <CircleAlert size={18} color="#DC2626" strokeWidth={2.2} />
                <Text style={[styles.summaryValue, { color: colors.text }]}>{overview?.activeMistakes.length ?? 0}</Text>
                <Text style={[styles.summaryLabel, { color: colors.muted }]}>Active mistakes</Text>
              </View>
              <View style={[styles.summaryCard, { backgroundColor: colors.card }]}>
                <CheckCircle2 size={18} color="#16A34A" strokeWidth={2.2} />
                <Text style={[styles.summaryValue, { color: colors.text }]}>{overview?.masteredCount ?? 0}</Text>
                <Text style={[styles.summaryLabel, { color: colors.muted }]}>Recovered</Text>
              </View>
            </View>

            <View style={[styles.focusCard, { backgroundColor: colors.card }]}>
              <View style={styles.focusHeader}>
                <Target size={18} color="#1D4ED8" strokeWidth={2.2} />
                <Text style={[styles.focusTitle, { color: colors.text }]}>Coach Focus</Text>
              </View>
              <Text style={[styles.focusText, { color: colors.muted }]}>
                {overview?.focusMessage ?? 'Your active mistakes will appear here once you begin answering questions.'}
              </Text>
            </View>

            {(overview?.activeMistakes.length ?? 0) > 0 ? (
              overview?.activeMistakes.map((item) => (
                <View key={item.question.id} style={[styles.card, { backgroundColor: colors.card, borderColor: colors.border }]}>
                  <View style={styles.cardTop}>
                    <View style={[styles.tag, { backgroundColor: colors.soft }]}>
                      <Text style={[styles.tagText, { color: colors.text }]}>{item.subject}</Text>
                    </View>
                    <Text style={[styles.cardMeta, { color: '#FB7185' }]}>Missed {item.missedCount}x</Text>
                  </View>
                  <Text style={[styles.questionText, { color: colors.text }]} numberOfLines={3}>
                    {formatScientificText(item.question.question_text)}
                  </Text>
                  <Text style={[styles.topicText, { color: colors.muted }]}>
                    {item.topic ? `Topic: ${item.topic}` : 'Topic not tagged yet'}
                  </Text>
                  <View style={styles.cardActions}>
                    <TouchableOpacity
                      style={[styles.secondaryBtn, { backgroundColor: colors.soft, borderColor: colors.border }]}
                      onPress={() => router.push(`/practice/${item.subject}` as any)}
                      activeOpacity={0.88}
                    >
                      <RotateCcw size={16} color="#1D4ED8" strokeWidth={2.2} />
                      <Text style={[styles.secondaryBtnText, { color: colors.text }]}>Retry subject</Text>
                    </TouchableOpacity>
                    <TouchableOpacity
                      style={styles.primaryBtn}
                      onPress={() => {
                        void toggleRecoveredQuestion(item.question.id).then(load);
                      }}
                      activeOpacity={0.88}
                    >
                      <CheckCircle2 size={16} color="#fff" strokeWidth={2.2} />
                      <Text style={styles.primaryBtnText}>Mark recovered</Text>
                    </TouchableOpacity>
                  </View>
                </View>
              ))
            ) : (
              <View style={[styles.stateCard, { backgroundColor: colors.card }]}>
                <CheckCircle2 size={40} color="#16A34A" strokeWidth={2} />
                <Text style={[styles.emptyTitle, { color: colors.text }]}>No active mistakes</Text>
                <Text style={[styles.stateText, { color: colors.muted }]}>You have either not missed any questions yet or you already marked them as recovered.</Text>
              </View>
            )}
          </View>
        )}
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
  sub: { color: 'rgba(255,255,255,0.74)', fontSize: 15, lineHeight: 23, maxWidth: 380 },
  content: { padding: 20, paddingBottom: 34, gap: 14 },
  summaryRow: { flexDirection: 'row', gap: 12 },
  summaryCard: { flex: 1, borderRadius: 20, padding: 16, gap: 8 },
  summaryValue: { fontSize: 24, fontWeight: '800' },
  summaryLabel: { fontSize: 12, fontWeight: '700', textTransform: 'uppercase', letterSpacing: 0.7 },
  focusCard: { borderRadius: 22, padding: 18 },
  focusHeader: { flexDirection: 'row', alignItems: 'center', gap: 8, marginBottom: 10 },
  focusTitle: { fontSize: 16, fontWeight: '800' },
  focusText: { fontSize: 14, lineHeight: 22 },
  card: { borderRadius: 22, borderWidth: 1, padding: 16, gap: 10 },
  cardTop: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 10 },
  tag: { borderRadius: 999, paddingHorizontal: 10, paddingVertical: 6 },
  tagText: { fontSize: 11, fontWeight: '800', textTransform: 'uppercase' },
  cardMeta: { fontSize: 12, fontWeight: '800' },
  questionText: { fontSize: 15, lineHeight: 22, fontWeight: '700' },
  topicText: { fontSize: 13, lineHeight: 20 },
  cardActions: { flexDirection: 'row', gap: 10, marginTop: 4 },
  secondaryBtn: { flex: 1, borderRadius: 14, borderWidth: 1, paddingVertical: 12, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8 },
  secondaryBtnText: { fontSize: 13, fontWeight: '800' },
  primaryBtn: { flex: 1, borderRadius: 14, backgroundColor: '#16A34A', paddingVertical: 12, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8 },
  primaryBtnText: { color: '#fff', fontSize: 13, fontWeight: '800' },
  stateCard: { borderRadius: 22, padding: 28, margin: 20, alignItems: 'center', gap: 10 },
  stateText: { fontSize: 14, lineHeight: 22, textAlign: 'center' },
  emptyTitle: { fontSize: 18, fontWeight: '800' },
});
