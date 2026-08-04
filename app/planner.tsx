import { useCallback, useMemo, useState } from 'react';
import { ActivityIndicator, ScrollView, StyleSheet, Switch, Text, TextInput, TouchableOpacity, View, useColorScheme } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { LinearGradient } from 'expo-linear-gradient';
import { useFocusEffect, useRouter } from 'expo-router';
import { ArrowLeft, Bell, CalendarDays, Clock3, Flame, NotebookPen, Target } from 'lucide-react-native';
import { syncStudyReminder } from '@/lib/notifications';
import { getAdaptiveOverview, getAppPreferences, getStudyInsights, updateAppPreferences, getRecentCompletedSessions } from '@/lib/repository';
import { createHonestAdaptiveOverview } from '@/lib/dataHonesty';
import type { AdaptiveOverview, AppPreferences, StudyInsights } from '@/types/database';

function getDaysUntil(dateValue: string | null): number | null {
  if (!dateValue) return null;
  const target = new Date(`${dateValue}T00:00:00`);
  if (Number.isNaN(target.getTime())) return null;
  const now = new Date();
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  return Math.ceil((target.getTime() - today.getTime()) / (1000 * 60 * 60 * 24));
}

const STUDY_DAYS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'] as const;

export default function PlannerScreen() {
  const router = useRouter();
  const [preferences, setPreferences] = useState<AppPreferences | null>(null);
  const [insights, setInsights] = useState<StudyInsights | null>(null);
  const [adaptiveOverview, setAdaptiveOverview] = useState<AdaptiveOverview | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const systemScheme = useColorScheme();

  useFocusEffect(
    useCallback(() => {
      void (async () => {
        setLoading(true);
        setError(null);
        try {
          const [prefs, studyInsights, adaptive, recent] = await Promise.all([
            getAppPreferences(), getStudyInsights(), getAdaptiveOverview(), getRecentCompletedSessions(100),
          ]);
          setPreferences(prefs);
          setInsights(studyInsights);
          setAdaptiveOverview(createHonestAdaptiveOverview(adaptive, recent));
        } catch {
          setError('Your planner could not be loaded. Check your connection and try again.');
        } finally {
          setLoading(false);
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
        cardSoft: '#162235',
        text: '#F8FAFC',
        muted: '#94A3B8',
        border: '#22314A',
        input: '#0F172A',
      }
    : {
        screen: '#EAF0F8',
        card: '#FFFFFF',
        cardSoft: '#F8FAFC',
        text: '#0F172A',
        muted: '#64748B',
        border: '#D9E2EC',
        input: '#FFFFFF',
      };

  const daysUntilExam = useMemo(() => getDaysUntil(preferences?.exam_target_date ?? null), [preferences?.exam_target_date]);
  const weakTopic = adaptiveOverview?.weakTopics[0] ?? null;
  const strongestTopic = adaptiveOverview?.strongestTopics[0] ?? null;
  const plannerMessage = weakTopic
    ? `Focus first on ${weakTopic.topic} in ${weakTopic.subject}, then finish with one confidence topic like ${strongestTopic?.topic ?? 'your strongest area'}.`
    : 'Start with one weak area, then end with a short mixed review session to build retention.';

  const applyUpdate = async (update: Partial<AppPreferences>) => {
    setSaving(true);
    setError(null);
    try {
      const next = await updateAppPreferences(update);
      if (update.reminder_enabled !== undefined || update.reminder_time !== undefined || update.focus_topics !== undefined || update.display_name !== undefined) {
        void syncStudyReminder(next);
      }
      setPreferences(next);
    } catch {
      setError('That planner change could not be saved. Try again.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <SafeAreaView style={[styles.safe, { backgroundColor: colors.screen }]}>
      <ScrollView style={styles.scroll} showsVerticalScrollIndicator={false}>
        <LinearGradient colors={['#08101F', '#14315E', '#2563EB']} style={styles.hero}>
          <TouchableOpacity style={styles.backBtn} onPress={() => router.back()} activeOpacity={0.88}>
            <ArrowLeft size={18} color="#fff" strokeWidth={2.2} />
          </TouchableOpacity>
          <Text style={styles.eyebrow}>Study Planner</Text>
          <Text style={styles.title}>Build a daily study rhythm</Text>
          <Text style={styles.sub}>Set your exam date, decide your session rhythm, and let the app point you back to weak topics.</Text>
        </LinearGradient>

        <View style={styles.content}>
          {loading ? <View style={styles.statusRow}><ActivityIndicator size="small" color="#1D4ED8" /><Text style={[styles.statusText, { color: colors.muted }]}>Loading planner data...</Text></View> : null}
          {error ? <View style={styles.errorBanner}><Text style={styles.errorBannerText}>{error}</Text></View> : null}
          {saving ? <Text style={[styles.savingText, { color: colors.muted }]}>Saving changes...</Text> : null}
          <View style={[styles.summaryRow, { gap: 12 }]}>
            <View style={[styles.summaryCard, { backgroundColor: colors.card }]}>
              <CalendarDays size={18} color="#1D4ED8" strokeWidth={2.2} />
              <Text style={[styles.summaryValue, { color: colors.text }]}>
                {daysUntilExam === null ? 'Set date' : daysUntilExam < 0 ? 'Started' : `${daysUntilExam}d`}
              </Text>
              <Text style={[styles.summaryLabel, { color: colors.muted }]}>Exam countdown</Text>
            </View>
            <View style={[styles.summaryCard, { backgroundColor: colors.card }]}>
              <Flame size={18} color="#EA580C" strokeWidth={2.2} />
              <Text style={[styles.summaryValue, { color: colors.text }]}>{insights?.streakDays ?? 0}</Text>
              <Text style={[styles.summaryLabel, { color: colors.muted }]}>Current streak</Text>
            </View>
          </View>

          <View style={[styles.card, { backgroundColor: colors.card }]}>
            <Text style={[styles.sectionTitle, { color: colors.text }]}>Exam target</Text>
            <Text style={[styles.sectionText, { color: colors.muted }]}>Use `YYYY-MM-DD` format so the planner can generate a countdown and urgency cues.</Text>
            <TextInput
              value={preferences?.exam_target_date ?? ''}
              onChangeText={(exam_target_date) => void applyUpdate({ exam_target_date: exam_target_date.trim() || null })}
              style={[styles.input, { color: colors.text, borderColor: colors.border, backgroundColor: colors.input }]}
              placeholder="2026-06-01"
              placeholderTextColor={colors.muted}
            />
          </View>

          <View style={[styles.card, { backgroundColor: colors.card }]}>
            <Text style={[styles.sectionTitle, { color: colors.text }]}>Study rhythm</Text>
            <Text style={[styles.sectionText, { color: colors.muted }]}>Turn ZeeFlow into a daily companion with a simple session and break structure.</Text>
            <Text style={[styles.fieldLabel, { color: colors.text }]}>Study session minutes</Text>
            <TextInput
              value={String(preferences?.study_session_minutes ?? 25)}
              onChangeText={(study_session_minutes) => void applyUpdate({ study_session_minutes: Math.max(10, Number(study_session_minutes || 25)) })}
              keyboardType="numeric"
              style={[styles.input, { color: colors.text, borderColor: colors.border, backgroundColor: colors.input }]}
              placeholder="25"
              placeholderTextColor={colors.muted}
            />
            <Text style={[styles.fieldLabel, { color: colors.text }]}>Short break minutes</Text>
            <TextInput
              value={String(preferences?.short_break_minutes ?? 5)}
              onChangeText={(short_break_minutes) => void applyUpdate({ short_break_minutes: Math.max(3, Number(short_break_minutes || 5)) })}
              keyboardType="numeric"
              style={[styles.input, { color: colors.text, borderColor: colors.border, backgroundColor: colors.input }]}
              placeholder="5"
              placeholderTextColor={colors.muted}
            />
          </View>

          <View style={[styles.card, { backgroundColor: colors.card }]}>
            <View style={styles.preferenceRow}>
              <View style={{ flex: 1 }}>
                <Text style={[styles.sectionTitle, { color: colors.text }]}>Daily reminder</Text>
                <Text style={[styles.sectionText, { color: colors.muted }]}>Turn on a real daily notification reminder tied to your preferred study time.</Text>
              </View>
              <Switch
                value={preferences?.reminder_enabled ?? false}
                onValueChange={(reminder_enabled) => void applyUpdate({ reminder_enabled })}
                trackColor={{ false: '#CBD5E1', true: '#60A5FA' }}
                thumbColor="#FFFFFF"
              />
            </View>
            <Text style={[styles.fieldLabel, { color: colors.text }]}>Reminder time</Text>
            <TextInput
              value={preferences?.reminder_time ?? '18:00'}
              onChangeText={(reminder_time) => void applyUpdate({ reminder_time })}
              style={[styles.input, { color: colors.text, borderColor: colors.border, backgroundColor: colors.input }]}
              placeholder="18:00"
              placeholderTextColor={colors.muted}
            />
            <Text style={[styles.fieldLabel, { color: colors.text }]}>Focus topics</Text>
            <TextInput
              value={preferences?.focus_topics ?? ''}
              onChangeText={(focus_topics) => void applyUpdate({ focus_topics })}
              style={[styles.input, styles.multilineInput, { color: colors.text, borderColor: colors.border, backgroundColor: colors.input }]}
              placeholder="Differentiation, Integration, Organic Chemistry"
              placeholderTextColor={colors.muted}
              multiline
            />
          </View>

          <View style={[styles.card, { backgroundColor: colors.card }]}>
            <Text style={[styles.sectionTitle, { color: colors.text }]}>Reading timetable</Text>
            <Text style={[styles.sectionText, { color: colors.muted }]}>Choose the days you want ZeeFlow to treat as your regular study rhythm.</Text>
            <View style={styles.dayRow}>
              {STUDY_DAYS.map((day) => {
                const active = preferences?.study_days?.includes(day) ?? false;
                return (
                  <TouchableOpacity
                    key={day}
                    style={[styles.dayChip, { backgroundColor: active ? '#DBEAFE' : colors.cardSoft, borderColor: active ? '#60A5FA' : colors.border }]}
                    onPress={() =>
                      void applyUpdate({
                        study_days: active
                          ? (preferences?.study_days ?? []).filter((item) => item !== day)
                          : [...(preferences?.study_days ?? []), day],
                      })
                    }
                    activeOpacity={0.88}
                  >
                    <Text style={[styles.dayChipText, { color: active ? '#1D4ED8' : colors.text }]}>{day}</Text>
                  </TouchableOpacity>
                );
              })}
            </View>
          </View>

          <View style={[styles.card, { backgroundColor: colors.cardSoft, borderColor: colors.border, borderWidth: 1 }]}>
            <View style={styles.planHeader}>
              <Target size={18} color="#1D4ED8" strokeWidth={2.2} />
              <Text style={[styles.sectionTitle, { color: colors.text }]}>Today’s smart plan</Text>
            </View>
            <Text style={[styles.planText, { color: colors.muted }]}>{plannerMessage}</Text>
            <View style={styles.planList}>
              <View style={styles.planItem}>
                <Clock3 size={16} color="#1D4ED8" strokeWidth={2.2} />
                <Text style={[styles.planItemText, { color: colors.text }]}>
                  Study {preferences?.study_session_minutes ?? 25} minutes, then rest for {preferences?.short_break_minutes ?? 5} minutes.
                </Text>
              </View>
              <View style={styles.planItem}>
                <Bell size={16} color="#EA580C" strokeWidth={2.2} />
                <Text style={[styles.planItemText, { color: colors.text }]}>
                  {preferences?.reminder_enabled
                    ? `Reminder target is ${preferences?.reminder_time ?? '18:00'}.`
                    : 'Reminders are currently off. Turn them on when you want a daily nudge.'}
                </Text>
              </View>
              <View style={styles.planItem}>
                <CalendarDays size={16} color="#059669" strokeWidth={2.2} />
                <Text style={[styles.planItemText, { color: colors.text }]}>
                  Timetable: {(preferences?.study_days ?? []).length > 0 ? (preferences?.study_days ?? []).join(', ') : 'No regular study days selected yet.'}
                </Text>
              </View>
              <View style={styles.planItem}>
                <Flame size={16} color="#EA580C" strokeWidth={2.2} />
                <Text style={[styles.planItemText, { color: colors.text }]}>
                  Weekly progress is {insights?.weeklyGoalProgress ?? 0}% with {insights?.sessionsThisWeek ?? 0} sessions logged this week.
                </Text>
              </View>
              {(preferences?.focus_topics ?? '').trim() ? (
                <View style={styles.planItem}>
                  <Target size={16} color="#7C3AED" strokeWidth={2.2} />
                  <Text style={[styles.planItemText, { color: colors.text }]}>Priority topics: {preferences?.focus_topics}</Text>
                </View>
              ) : null}
            </View>
          </View>

          <TouchableOpacity
            style={[styles.noteCard, { backgroundColor: colors.card }]}
            onPress={() =>
              router.push({
                pathname: '/weak-notes',
                params: weakTopic
                  ? {
                      subject: weakTopic.subject,
                      topic: weakTopic.topic,
                    }
                  : undefined,
              } as any)
            }
            activeOpacity={0.88}
          >
            <View style={styles.noteIcon}>
              <NotebookPen size={18} color="#1D4ED8" strokeWidth={2.2} />
            </View>
            <View style={{ flex: 1 }}>
              <Text style={[styles.noteTitle, { color: colors.text }]}>Capture a note for your weak topic</Text>
              <Text style={[styles.noteText, { color: colors.muted }]}>
                {weakTopic
                  ? `Open a recovery note for ${weakTopic.topic} in ${weakTopic.subject} so your next session starts with the right reminder.`
                  : 'Save short notes about recurring mistakes and the next steps you want to practice.'}
              </Text>
            </View>
          </TouchableOpacity>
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
  sub: { color: 'rgba(255,255,255,0.74)', fontSize: 15, lineHeight: 23, maxWidth: 380 },
  content: { padding: 20, paddingBottom: 34, gap: 18 },
  statusRow: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  statusText: { fontSize: 13, fontWeight: '700' },
  savingText: { fontSize: 12, fontWeight: '700' },
  errorBanner: { backgroundColor: '#FEF2F2', borderColor: '#FECACA', borderWidth: 1, borderRadius: 14, padding: 12 },
  errorBannerText: { color: '#B91C1C', fontSize: 13, lineHeight: 19, fontWeight: '700' },
  summaryRow: { flexDirection: 'row' },
  summaryCard: { flex: 1, borderRadius: 20, padding: 16, gap: 8 },
  summaryValue: { fontSize: 24, fontWeight: '800' },
  summaryLabel: { fontSize: 12, fontWeight: '700', textTransform: 'uppercase', letterSpacing: 0.7 },
  card: { borderRadius: 22, padding: 18 },
  sectionTitle: { fontSize: 18, fontWeight: '800', marginBottom: 6 },
  sectionText: { fontSize: 14, lineHeight: 21, marginBottom: 12 },
  fieldLabel: { fontSize: 13, fontWeight: '700', marginTop: 10, marginBottom: 8 },
  input: { borderWidth: 1, borderRadius: 16, paddingHorizontal: 14, paddingVertical: 12, fontSize: 14 },
  multilineInput: { minHeight: 86, textAlignVertical: 'top' },
  preferenceRow: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  dayRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 10 },
  dayChip: { borderWidth: 1, borderRadius: 999, paddingHorizontal: 14, paddingVertical: 10 },
  dayChipText: { fontSize: 12, fontWeight: '800' },
  planHeader: { flexDirection: 'row', alignItems: 'center', gap: 8, marginBottom: 8 },
  planText: { fontSize: 14, lineHeight: 22, marginBottom: 14 },
  planList: { gap: 12 },
  planItem: { flexDirection: 'row', gap: 10, alignItems: 'flex-start' },
  planItemText: { flex: 1, fontSize: 14, lineHeight: 21 },
  noteCard: { borderRadius: 22, padding: 16, flexDirection: 'row', gap: 12, alignItems: 'center' },
  noteIcon: {
    width: 42,
    height: 42,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#DBEAFE',
  },
  noteTitle: { fontSize: 15, fontWeight: '800', marginBottom: 4 },
  noteText: { fontSize: 13, lineHeight: 20 },
});
