import { useCallback, useEffect, useMemo, useState } from 'react';
import { View, Text, ScrollView, StyleSheet, TouchableOpacity, useColorScheme } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { LinearGradient } from 'expo-linear-gradient';
import { useFocusEffect, useRouter } from 'expo-router';
import { Clock, Target, BookOpen, ChevronRight, TriangleAlert, Settings, Calculator } from 'lucide-react-native';
import { getAppPreferences, getExamQuestions, getJambExamQuestions } from '@/lib/repository';
import { AppPreferences, SUBJECTS, Subject } from '@/types/database';

const EXAM_CONFIGS = [
  { id: 'waec-full', label: 'WAEC Mock', examType: 'WAEC', questions: 10, minutes: 40, description: '10 questions • 40 minutes • WAEC style' },
  { id: 'jamb-full', label: 'JAMB Mock', examType: 'JAMB', questions: 180, minutes: 120, description: '180 questions • 120 minutes • 4-subject JAMB structure' },
  { id: 'mixed', label: 'Mixed Exam', examType: 'BOTH', questions: 10, minutes: 40, description: '10 questions • 40 minutes • All types' },
];

const JAMB_REQUIRED_SUBJECTS = 4;
const JAMB_ENGLISH_COUNT = 60;
const JAMB_OTHER_SUBJECT_COUNT = 40;

function sameSubjects(a: Subject[], b: Subject[]): boolean {
  return a.length === b.length && a.every((subject, index) => subject === b[index]);
}

export default function ExamScreen() {
  const router = useRouter();
  const [selectedSubjects, setSelectedSubjects] = useState<Subject[]>([]);
  const [selectedConfig, setSelectedConfig] = useState(EXAM_CONFIGS[0]);
  const [preferences, setPreferences] = useState<AppPreferences | null>(null);
  const [availableQuestionCount, setAvailableQuestionCount] = useState<number | null>(null);
  const [subjectReadyCounts, setSubjectReadyCounts] = useState<Partial<Record<Subject, number>>>({});
  const systemScheme = useColorScheme();

  useFocusEffect(
    useCallback(() => {
      void getAppPreferences().then(setPreferences);
    }, [])
  );

  const isJambMode = selectedConfig.examType === 'JAMB';
  const enabledSubjectKeys = preferences?.enabled_subjects ?? SUBJECTS.map((item) => item.key);
  const visibleSubjects = useMemo(
    () => SUBJECTS.filter((subject) => enabledSubjectKeys.includes(subject.key)),
    [enabledSubjectKeys]
  );
  const visibleSubjectKeys = useMemo(
    () => visibleSubjects.map((subject) => subject.key),
    [visibleSubjects]
  );
  const defaultJambSubjects = useMemo(() => {
    const extras = visibleSubjectKeys.filter((subject) => subject !== 'english').slice(0, 3);
    return visibleSubjectKeys.includes('english') ? (['english', ...extras] as Subject[]) : visibleSubjectKeys.slice(0, 4);
  }, [visibleSubjectKeys]);

  useEffect(() => {
    if (!isJambMode) {
      return;
    }

    setSelectedSubjects((prev) => {
      const allowed = prev.filter((subject) => visibleSubjectKeys.includes(subject));
      const nonEnglish = allowed.filter((subject) => subject !== 'english').slice(0, 3);
      const fillers = visibleSubjectKeys.filter((subject) => subject !== 'english' && !nonEnglish.includes(subject)).slice(0, Math.max(0, 3 - nonEnglish.length));
      const next = visibleSubjectKeys.includes('english')
        ? (['english', ...nonEnglish, ...fillers] as Subject[])
        : [...nonEnglish, ...fillers].slice(0, 4);
      const resolved = next.length > 0 ? next : defaultJambSubjects;
      return sameSubjects(prev, resolved) ? prev : resolved;
    });
  }, [defaultJambSubjects, isJambMode, visibleSubjectKeys]);

  const requestedQuestionCount = isJambMode ? 180 : preferences?.exam_question_count ?? selectedConfig.questions;
  const durationMinutes = isJambMode ? 120 : preferences?.exam_duration_minutes ?? selectedConfig.minutes;

  const toggleSubject = (subject: Subject) => {
    if (isJambMode) {
      if (subject === 'english') {
        return;
      }

      setSelectedSubjects((prev) => {
        const base = prev.includes('english') && visibleSubjectKeys.includes('english') ? (['english'] as Subject[]) : [];
        const extras = prev.filter((item) => item !== 'english');

        if (extras.includes(subject)) {
          return [...base, ...extras.filter((item) => item !== subject)];
        }

        if (extras.length >= 3) {
          return [...base, ...extras];
        }

        return [...base, ...extras, subject];
      });
      return;
    }

    setSelectedSubjects((prev) => (prev.includes(subject) ? prev.filter((item) => item !== subject) : [...prev, subject]));
  };

  const handleStart = () => {
    const subjects = isJambMode
      ? selectedSubjects
      : selectedSubjects.length > 0
        ? selectedSubjects
        : visibleSubjectKeys;

    if (isJambMode && !hasCompleteJambCombination) {
      return;
    }

    if ((availableQuestionCount ?? 0) <= 0) {
      return;
    }

    router.push({
      pathname: '/exam/session',
      params: {
        subjects: subjects.join(','),
        examType: selectedConfig.examType,
        questionCount: isJambMode ? requestedQuestionCount : Math.min(requestedQuestionCount, availableQuestionCount ?? requestedQuestionCount),
        durationMinutes,
        examMode: isJambMode ? 'jamb-structured' : 'standard',
      },
    } as any);
  };

  const resolvedTheme =
    preferences?.theme_preference === 'system'
      ? systemScheme === 'dark' ? 'dark' : 'light'
      : preferences?.theme_preference;
  const isDark = resolvedTheme === 'dark';
  const activeSubjects = useMemo(
    () => (isJambMode ? selectedSubjects : selectedSubjects.length > 0 ? selectedSubjects : visibleSubjects.map((subject) => subject.key)),
    [isJambMode, selectedSubjects, visibleSubjects]
  );
  const jambMissingSubjects = Math.max(0, JAMB_REQUIRED_SUBJECTS - activeSubjects.length);
  const jambRequiredBySubject = useMemo(
    () =>
      activeSubjects.reduce((accumulator, subject, index) => {
        accumulator[subject] = index === 0 && subject === 'english' ? JAMB_ENGLISH_COUNT : JAMB_OTHER_SUBJECT_COUNT;
        return accumulator;
      }, {} as Partial<Record<Subject, number>>),
    [activeSubjects]
  );
  const hasCompleteJambCombination = !isJambMode || activeSubjects.length === JAMB_REQUIRED_SUBJECTS;
  const canStart = hasCompleteJambCombination && (availableQuestionCount ?? 0) > 0;
  const colors = isDark
    ? { screen: '#07111F', card: '#101A2C', soft: '#162235', text: '#F8FAFC', muted: '#94A3B8', border: '#22314A' }
    : { screen: '#EAF0F8', card: '#FFFFFF', soft: '#EFF6FF', text: '#0F172A', muted: '#64748B', border: '#E2E8F0' };

  useFocusEffect(
    useCallback(() => {
      void (async () => {
        if (isJambMode) {
          const counts = Object.fromEntries(
            await Promise.all(
              activeSubjects.map(async (subject) => [subject, (await getExamQuestions([subject], 'JAMB', 500)).length] as const)
            )
          ) as Partial<Record<Subject, number>>;
          setSubjectReadyCounts(counts);
          const jambQuestions = await getJambExamQuestions(activeSubjects);
          setAvailableQuestionCount(jambQuestions.length);
          return;
        }

        setSubjectReadyCounts({});
        const questions = await getExamQuestions(activeSubjects, selectedConfig.examType as 'WAEC' | 'JAMB' | 'BOTH', 500);
        setAvailableQuestionCount(questions.length);
      })();
    }, [activeSubjects, isJambMode, selectedConfig.examType])
  );

  return (
    <SafeAreaView style={[styles.safe, { backgroundColor: colors.screen }]}>
      <ScrollView style={styles.scroll} showsVerticalScrollIndicator={false}>
        <LinearGradient colors={['#102750', '#1D4ED8']} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={styles.hero}>
          <View style={styles.heroTop}>
            <View style={styles.heroIconWrap}>
              <Clock size={36} color="rgba(255,255,255,0.85)" strokeWidth={1.5} />
            </View>
            <View style={styles.heroActions}>
              {preferences?.feature_show_calculator !== false ? (
                <TouchableOpacity style={styles.heroSettings} onPress={() => router.push('/calculator' as any)} activeOpacity={0.88}>
                  <Calculator size={18} color="#FDE68A" strokeWidth={2.2} />
                </TouchableOpacity>
              ) : null}
              <TouchableOpacity style={styles.heroSettings} onPress={() => router.push('/settings')} activeOpacity={0.88}>
                <Settings size={18} color="#fff" strokeWidth={2.2} />
              </TouchableOpacity>
            </View>
          </View>
          <Text style={styles.heroTitle}>Mock Exam Mode</Text>
          <Text style={styles.heroSub}>Simulate real exam pressure with a timed session and instant score breakdown.</Text>
        </LinearGradient>

        <View style={styles.content}>
          <Text style={[styles.sectionTitle, { color: colors.text }]}>Exam Format</Text>
          {EXAM_CONFIGS.map((config) => (
            <TouchableOpacity
              key={config.id}
              style={[
                styles.configCard,
                { backgroundColor: colors.card, borderColor: colors.border },
                selectedConfig.id === config.id && styles.configCardActive,
              ]}
              onPress={() => setSelectedConfig(config)}
              activeOpacity={0.78}
            >
              <View style={styles.configLeft}>
                <View style={[styles.radioOuter, { borderColor: selectedConfig.id === config.id ? '#2563EB' : colors.border }]}>
                  {selectedConfig.id === config.id && <View style={styles.radioInner} />}
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={[styles.configLabel, { color: selectedConfig.id === config.id ? '#1D4ED8' : colors.text }]}>{config.label}</Text>
                  <Text style={[styles.configDesc, { color: colors.muted }]}>{config.description}</Text>
                </View>
              </View>
              <ChevronRight size={18} color={selectedConfig.id === config.id ? '#1D4ED8' : '#CBD5E1'} strokeWidth={2} />
            </TouchableOpacity>
          ))}

          <Text style={[styles.sectionTitle, { color: colors.text }]}>Select Subjects</Text>
          <Text style={[styles.sectionHint, { color: colors.muted }]}>
            {isJambMode
              ? 'JAMB uses 4 subjects. English is compulsory, then choose 3 more subjects for the exact combination.'
              : 'Leave everything unselected to include all subjects automatically.'}
          </Text>

          <View style={styles.subjectGrid}>
            {visibleSubjects.map((subject) => {
              const isSelected = selectedSubjects.includes(subject.key);
              const isLocked = isJambMode && subject.key === 'english';
              return (
                <TouchableOpacity
                  key={subject.key}
                  style={[
                    styles.subjectChip,
                    { borderColor: colors.border, backgroundColor: colors.card },
                    isSelected && { borderColor: subject.color, backgroundColor: `${subject.color}14` },
                    isLocked && styles.subjectChipLocked,
                  ]}
                  onPress={() => toggleSubject(subject.key)}
                  disabled={isLocked}
                  activeOpacity={0.75}
                >
                  <View style={[styles.chipDot, { backgroundColor: isSelected ? subject.color : '#CBD5E1' }]} />
                  <Text style={[styles.chipText, { color: isSelected ? subject.color : colors.text }]}>
                    {subject.label}{isLocked ? ' (Required)' : ''}
                  </Text>
                </TouchableOpacity>
              );
            })}
          </View>

          {isJambMode ? (
            <View style={[styles.summaryCard, { backgroundColor: colors.card }]}>
              <Text style={[styles.summaryTitle, { color: colors.text }]}>JAMB Structure</Text>
              {activeSubjects.map((subject, index) => (
                <View key={subject} style={styles.jambRow}>
                  <Text style={[styles.jambSubject, { color: colors.text }]}>
                    {SUBJECTS.find((item) => item.key === subject)?.label ?? subject}
                  </Text>
                  <Text style={[styles.jambQuota, { color: colors.muted }]}>
                    {subjectReadyCounts[subject] ?? 0} / {index === 0 && subject === 'english' ? JAMB_ENGLISH_COUNT : JAMB_OTHER_SUBJECT_COUNT} ready
                  </Text>
                </View>
              ))}
              {jambMissingSubjects > 0 ? (
                <Text style={[styles.sectionHint, { color: colors.muted, marginBottom: 0, marginTop: 10 }]}>
                  Choose {jambMissingSubjects} more subject{jambMissingSubjects === 1 ? '' : 's'} to complete the 4-subject combination.
                </Text>
              ) : availableQuestionCount === 0 ? (
                <Text style={[styles.sectionHint, { color: colors.muted, marginBottom: 0, marginTop: 10 }]}>
                  This subject combination does not yet have enough unique JAMB questions to generate a real mock exam.
                </Text>
              ) : (
                <Text style={[styles.sectionHint, { color: colors.muted, marginBottom: 0, marginTop: 10 }]}>
                  Your 4-subject combination is complete. You can start now, and the app will use all currently available unique JAMB questions across these subjects.
                </Text>
              )}
            </View>
          ) : null}

          <View style={[styles.summaryCard, { backgroundColor: colors.card }]}>
            <Text style={[styles.summaryTitle, { color: colors.text }]}>Exam Summary</Text>
            <View style={styles.summaryRow}>
              <View style={styles.summaryItem}>
                <Target size={20} color="#1D4ED8" strokeWidth={2} />
                <Text style={[styles.summaryValue, { color: colors.text }]}>{requestedQuestionCount}</Text>
                <Text style={[styles.summaryLabel, { color: colors.muted }]}>Requested</Text>
              </View>
              <View style={styles.divider} />
              <View style={styles.summaryItem}>
                <Clock size={20} color="#D97706" strokeWidth={2} />
                <Text style={[styles.summaryValue, { color: colors.text }]}>{durationMinutes}</Text>
                <Text style={[styles.summaryLabel, { color: colors.muted }]}>Minutes</Text>
              </View>
              <View style={styles.divider} />
              <View style={styles.summaryItem}>
                <BookOpen size={20} color="#059669" strokeWidth={2} />
                <Text style={[styles.summaryValue, { color: colors.text }]}>{availableQuestionCount ?? '...'}</Text>
                <Text style={[styles.summaryLabel, { color: colors.muted }]}>Unique ready</Text>
              </View>
            </View>
          </View>

          <View style={[styles.warningCard, { backgroundColor: isDark ? '#221A10' : '#FFF7ED', borderColor: isDark ? '#7C2D12' : '#FED7AA' }]}>
            <TriangleAlert size={18} color="#D97706" strokeWidth={2} />
            <Text style={styles.warningText}>
              {isJambMode && !hasCompleteJambCombination
                ? 'This JAMB setup uses 4 subjects with English compulsory. Complete the subject combination to enable the mock exam.'
                : availableQuestionCount === 0
                ? 'No unique questions are available for this setup yet. Adjust the subject mix or add more question content first.'
                : availableQuestionCount !== null && requestedQuestionCount > availableQuestionCount
                ? `Only ${availableQuestionCount} unique questions are currently available for this setup, so the exam will use the full unique pool without repeating any question.`
                : 'Once started, the timer keeps running. Make sure you are ready before you begin.'}
            </Text>
          </View>

          <TouchableOpacity style={[styles.startBtn, !canStart && styles.startBtnDisabled]} onPress={handleStart} activeOpacity={0.88} disabled={!canStart}>
            <Clock size={20} color="#fff" strokeWidth={2.5} />
            <Text style={styles.startBtnText}>
              {!canStart
                ? availableQuestionCount === 0
                  ? 'Questions Not Ready'
                  : 'Complete Setup First'
                : isJambMode
                ? 'Start JAMB Mock'
                : 'Start Mock Exam'}
            </Text>
          </TouchableOpacity>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1 },
  scroll: { flex: 1 },
  hero: {
    padding: 28,
    paddingTop: 26,
    paddingBottom: 36,
    borderBottomLeftRadius: 28,
    borderBottomRightRadius: 28,
  },
  heroTop: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 12,
  },
  heroActions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  heroIconWrap: {
    width: 56,
    height: 56,
    borderRadius: 18,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'rgba(255,255,255,0.12)',
  },
  heroSettings: {
    width: 40,
    height: 40,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'rgba(255,255,255,0.12)',
  },
  heroTitle: { color: '#fff', fontSize: 30, fontWeight: '800', marginBottom: 8 },
  heroSub: { color: 'rgba(255,255,255,0.72)', fontSize: 14, lineHeight: 22, maxWidth: 320 },
  content: { padding: 20, paddingTop: 22 },
  sectionTitle: { fontSize: 18, fontWeight: '800', marginBottom: 4, marginTop: 8 },
  sectionHint: { fontSize: 12, marginBottom: 12 },
  configCard: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    borderRadius: 18,
    padding: 16,
    marginBottom: 10,
    borderWidth: 2,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.04,
    shadowRadius: 4,
    elevation: 1,
  },
  configCardActive: { borderColor: '#2563EB', backgroundColor: '#EFF6FF' },
  configLeft: { flexDirection: 'row', alignItems: 'center', gap: 14, flex: 1 },
  radioOuter: { width: 22, height: 22, borderRadius: 11, borderWidth: 2, alignItems: 'center', justifyContent: 'center' },
  radioInner: { width: 10, height: 10, borderRadius: 5, backgroundColor: '#2563EB' },
  configLabel: { fontSize: 15, fontWeight: '800', marginBottom: 2 },
  configDesc: { fontSize: 12 },
  subjectGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 10, marginBottom: 20 },
  subjectChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 7,
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderRadius: 999,
    borderWidth: 2,
  },
  subjectChipLocked: { opacity: 0.92 },
  chipDot: { width: 8, height: 8, borderRadius: 8 },
  chipText: { fontSize: 14, fontWeight: '700' },
  jambRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 8,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: '#E2E8F0',
  },
  jambSubject: { fontSize: 14, fontWeight: '700' },
  jambQuota: { fontSize: 13, fontWeight: '600' },
  summaryCard: {
    borderRadius: 22,
    padding: 18,
    marginBottom: 18,
    shadowColor: '#0F172A',
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.05,
    shadowRadius: 12,
    elevation: 2,
  },
  summaryTitle: { fontSize: 16, fontWeight: '800', marginBottom: 14 },
  summaryRow: { flexDirection: 'row', alignItems: 'stretch', justifyContent: 'space-between' },
  summaryItem: { flex: 1, alignItems: 'center', justifyContent: 'flex-start', gap: 4, paddingHorizontal: 6 },
  summaryValue: { fontSize: 24, fontWeight: '800' },
  summaryLabel: { fontSize: 12, fontWeight: '700', textTransform: 'uppercase', letterSpacing: 0.7, textAlign: 'center', lineHeight: 16, minHeight: 32 },
  divider: { width: 1, height: 42, backgroundColor: '#E2E8F0' },
  warningCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    borderRadius: 18,
    padding: 16,
    borderWidth: 1,
    marginBottom: 18,
  },
  warningText: { color: '#9A3412', fontSize: 14, lineHeight: 21, flex: 1 },
  startBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 10,
    borderRadius: 18,
    backgroundColor: '#1D4ED8',
    paddingVertical: 16,
    marginBottom: 30,
  },
  startBtnDisabled: { backgroundColor: '#94A3B8' },
  startBtnText: { color: '#fff', fontSize: 16, fontWeight: '800' },
});
