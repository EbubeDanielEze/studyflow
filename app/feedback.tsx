import { useCallback, useEffect, useState } from 'react';
import { Alert, ScrollView, StyleSheet, Text, TextInput, TouchableOpacity, View, useColorScheme } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { LinearGradient } from 'expo-linear-gradient';
import { useFocusEffect, useRouter } from 'expo-router';
import { ArrowLeft, MessageSquareQuote, Star } from 'lucide-react-native';
import { canReachServer, createFeedbackEntry, getAppPreferences, getFeedbackEntries, syncWithServer, updateAppPreferences } from '@/lib/repository';
import { isSupabaseConfigured } from '@/lib/supabase';
import type { AppPreferences, FeedbackEntry } from '@/types/database';

const CATEGORIES: FeedbackEntry['category'][] = ['bug', 'idea', 'content', 'experience'];

export default function FeedbackScreen() {
  const router = useRouter();
  const systemScheme = useColorScheme();
  const [preferences, setPreferences] = useState<AppPreferences | null>(null);
  const [entries, setEntries] = useState<FeedbackEntry[]>([]);
  const [category, setCategory] = useState<FeedbackEntry['category']>('idea');
  const [rating, setRating] = useState(4);
  const [message, setMessage] = useState('');
  const [saving, setSaving] = useState(false);
  const [canDeliverToOwner, setCanDeliverToOwner] = useState(false);

  useEffect(() => {
    void (async () => {
      try {
        const [prefs, feedback] = await Promise.all([getAppPreferences(), getFeedbackEntries()]);
        setPreferences(prefs);
        setEntries(feedback);
        setCanDeliverToOwner(isSupabaseConfigured && (await canReachServer()));
      } catch {
        Alert.alert('Feedback unavailable', 'Feedback history could not be loaded. You can try again later.');
      }
    })();
  }, []);

  useFocusEffect(
    useCallback(() => {
      void (async () => {
        try {
          const [prefs, feedback] = await Promise.all([getAppPreferences(), getFeedbackEntries()]);
          setPreferences(prefs);
          setEntries(feedback);
          setCanDeliverToOwner(isSupabaseConfigured && (await canReachServer()));
        } catch {
          Alert.alert('Feedback unavailable', 'Feedback history could not be loaded. You can try again later.');
        }
      })();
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
        cardAlt: '#162235',
        text: '#F8FAFC',
        muted: '#94A3B8',
        border: '#22314A',
        input: '#0F172A',
      }
    : {
        screen: '#EAF0F8',
        card: '#FFFFFF',
        cardAlt: '#F8FAFC',
        text: '#0F172A',
        muted: '#64748B',
        border: '#D9E2EC',
        input: '#FFFFFF',
      };

  const handleSubmit = async () => {
    if (!message.trim()) {
      Alert.alert('Message needed', 'Write a short message before sending feedback.');
      return;
    }
    setSaving(true);
    await createFeedbackEntry({
      category,
      rating,
      message: message.trim(),
    });
    try {
      await syncWithServer();
    } catch {
      // Offline mode keeps feedback locally until a connection is available.
    }
    const latest = await getFeedbackEntries();
    setEntries(latest);
    await updateAppPreferences({ feedback_prompt_completed_at: new Date().toISOString() });
    setMessage('');
    setCategory('idea');
    setRating(4);
    setSaving(false);
    Alert.alert(
      'Feedback saved',
      canDeliverToOwner
        ? 'Your note was saved and will sync to the owner while your connection is available.'
        : 'Your note was saved locally. Owner delivery is not available in this build yet, so it stays on this device for now.'
    );
  };

  return (
    <SafeAreaView style={[styles.safe, { backgroundColor: colors.screen }]}>
      <ScrollView style={styles.scroll} showsVerticalScrollIndicator={false}>
        <LinearGradient colors={['#08101F', '#14315E', '#2563EB']} style={styles.hero}>
          <TouchableOpacity style={styles.backBtn} onPress={() => router.back()} activeOpacity={0.85}>
            <ArrowLeft size={18} color="#fff" strokeWidth={2.2} />
          </TouchableOpacity>
          <Text style={styles.eyebrow}>Feedback</Text>
          <Text style={styles.title}>Help shape ZeeFlow V3</Text>
          <Text style={styles.sub}>Report bugs, ask for content, and suggest ideas so the app keeps improving around real student needs.</Text>
        </LinearGradient>

        <View style={styles.content}>
          <View style={[styles.card, { backgroundColor: colors.card }]}>
            <Text style={[styles.sectionTitle, { color: colors.text }]}>Send feedback</Text>
            <Text style={[styles.sectionText, { color: colors.muted }]}>
              {canDeliverToOwner
                ? 'You can use this for bugs, missing questions, weak topics, and feature ideas.'
                : 'You can still save bug reports and ideas here, but owner delivery is not active in this build yet.'}
            </Text>

            {!canDeliverToOwner ? (
              <View style={styles.infoCard}>
                <Text style={styles.infoTitle}>Local-only for now</Text>
                <Text style={styles.infoText}>
                  Feedback is currently stored on this device because cloud delivery is not configured or not reachable.
                </Text>
              </View>
            ) : null}

            <Text style={[styles.label, { color: colors.text }]}>Category</Text>
            <View style={styles.chipRow}>
              {CATEGORIES.map((item) => {
                const active = item === category;
                return (
                  <TouchableOpacity
                    key={item}
                    style={[
                      styles.chip,
                      {
                        backgroundColor: active ? '#DBEAFE' : colors.cardAlt,
                        borderColor: active ? '#60A5FA' : colors.border,
                      },
                    ]}
                    onPress={() => setCategory(item)}
                    activeOpacity={0.88}
                  >
                    <Text style={[styles.chipText, { color: active ? '#1D4ED8' : colors.text }]}>{item}</Text>
                  </TouchableOpacity>
                );
              })}
            </View>

            <Text style={[styles.label, { color: colors.text }]}>How helpful is the app so far?</Text>
            <View style={styles.ratingRow}>
              {[1, 2, 3, 4, 5].map((value) => {
                const active = value <= rating;
                return (
                  <TouchableOpacity key={value} style={styles.starBtn} onPress={() => setRating(value)} activeOpacity={0.8}>
                    <Star size={22} color={active ? '#F59E0B' : colors.muted} fill={active ? '#F59E0B' : 'transparent'} strokeWidth={2} />
                  </TouchableOpacity>
                );
              })}
            </View>

            <Text style={[styles.label, { color: colors.text }]}>Your message</Text>
            <TextInput
              value={message}
              onChangeText={setMessage}
              style={[styles.input, styles.textarea, { color: colors.text, borderColor: colors.border, backgroundColor: colors.input }]}
              placeholder="Example: Add more JAMB trigonometry questions and let me filter saved review by topic."
              placeholderTextColor={colors.muted}
              multiline
            />

            <TouchableOpacity style={[styles.submitBtn, saving && styles.submitBtnDisabled]} onPress={() => void handleSubmit()} activeOpacity={0.88} disabled={saving || !message.trim()}>
              <MessageSquareQuote size={18} color="#fff" strokeWidth={2.2} />
              <Text style={styles.submitBtnText}>{saving ? 'Sending...' : 'Send feedback'}</Text>
            </TouchableOpacity>
          </View>

          <View style={[styles.card, { backgroundColor: colors.card }]}>
            <Text style={[styles.sectionTitle, { color: colors.text }]}>Recent feedback</Text>
            <Text style={[styles.sectionText, { color: colors.muted }]}>Your latest notes stay here so you can track what you already reported.</Text>

            {entries.length === 0 ? (
              <View style={[styles.emptyCard, { backgroundColor: colors.cardAlt, borderColor: colors.border }]}>
                <Text style={[styles.emptyTitle, { color: colors.text }]}>Nothing submitted yet</Text>
                <Text style={[styles.emptyText, { color: colors.muted }]}>Once you send feedback, it will show here for quick reference.</Text>
              </View>
            ) : (
              entries.slice(0, 8).map((entry) => (
                <View key={entry.id} style={[styles.feedbackCard, { backgroundColor: colors.cardAlt, borderColor: colors.border }]}>
                  <View style={styles.feedbackTop}>
                    <Text style={[styles.feedbackCategory, { color: colors.text }]}>{entry.category}</Text>
                    <Text style={[styles.feedbackDate, { color: colors.muted }]}>{new Date(entry.created_at).toLocaleDateString()}</Text>
                  </View>
                  <Text style={[styles.feedbackMessage, { color: colors.text }]}>{entry.message}</Text>
                  <Text style={[styles.feedbackMeta, { color: colors.muted }]}>Rating: {entry.rating}/5</Text>
                </View>
              ))
            )}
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
  backBtn: {
    width: 40,
    height: 40,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'rgba(255,255,255,0.12)',
    marginBottom: 18,
  },
  eyebrow: { color: '#BFDBFE', fontSize: 12, fontWeight: '800', textTransform: 'uppercase', letterSpacing: 1, marginBottom: 8 },
  title: { color: '#fff', fontSize: 30, fontWeight: '800', marginBottom: 10 },
  sub: { color: 'rgba(255,255,255,0.74)', fontSize: 15, lineHeight: 23, maxWidth: 460 },
  content: { padding: 20, paddingBottom: 34, gap: 18 },
  card: { borderRadius: 22, padding: 18 },
  infoCard: { borderRadius: 16, padding: 14, backgroundColor: '#FFF7ED', marginBottom: 12 },
  infoTitle: { fontSize: 14, fontWeight: '800', color: '#9A3412', marginBottom: 4 },
  infoText: { fontSize: 13, lineHeight: 20, color: '#9A3412' },
  sectionTitle: { fontSize: 18, fontWeight: '800', marginBottom: 6 },
  sectionText: { fontSize: 14, lineHeight: 21, marginBottom: 12 },
  label: { fontSize: 13, fontWeight: '700', marginBottom: 8, marginTop: 8 },
  chipRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 10 },
  chip: { borderWidth: 1, borderRadius: 999, paddingHorizontal: 12, paddingVertical: 10 },
  chipText: { fontSize: 12, fontWeight: '800', textTransform: 'capitalize' },
  ratingRow: { flexDirection: 'row', gap: 8, marginBottom: 8 },
  starBtn: { paddingVertical: 4, paddingRight: 4 },
  input: { borderWidth: 1, borderRadius: 16, paddingHorizontal: 14, paddingVertical: 12, fontSize: 14 },
  textarea: { minHeight: 120, textAlignVertical: 'top' },
  submitBtn: {
    marginTop: 16,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    backgroundColor: '#1D4ED8',
    borderRadius: 16,
    paddingVertical: 13,
  },
  submitBtnDisabled: { opacity: 0.6 },
  submitBtnText: { color: '#fff', fontSize: 14, fontWeight: '800' },
  emptyCard: { borderWidth: 1, borderRadius: 18, padding: 16 },
  emptyTitle: { fontSize: 15, fontWeight: '800', marginBottom: 6 },
  emptyText: { fontSize: 13, lineHeight: 20 },
  feedbackCard: { borderWidth: 1, borderRadius: 18, padding: 14, marginTop: 12 },
  feedbackTop: { flexDirection: 'row', justifyContent: 'space-between', gap: 12, marginBottom: 8 },
  feedbackCategory: { fontSize: 12, fontWeight: '800', textTransform: 'capitalize' },
  feedbackDate: { fontSize: 12, fontWeight: '700' },
  feedbackMessage: { fontSize: 14, lineHeight: 22, marginBottom: 8 },
  feedbackMeta: { fontSize: 12, fontWeight: '700' },
});
