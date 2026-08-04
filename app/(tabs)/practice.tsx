import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { View, Text, ScrollView, StyleSheet, TouchableOpacity, useColorScheme, useWindowDimensions } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { LinearGradient } from 'expo-linear-gradient';
import { useFocusEffect, useRouter } from 'expo-router';
import { BookOpen, Brain, Calculator, Layers3, ListFilter as Filter, Settings, SlidersHorizontal, Sparkles } from 'lucide-react-native';
import { getAdaptiveOverview, getAppPreferences, getCustomPracticeQuestions, getQuestionCounts, getQuestionTopics, getRecentCompletedSessions, updateAppPreferences } from '@/lib/repository';
import { getCustomPracticeSetupSignature, normalizeCustomPracticeSetup, type PracticeBuilderFilter } from '@/lib/customPracticeSetup';
import { rankPracticeSubjects } from '@/lib/practiceRecommendations';
import { AdaptiveOverview, AppPreferences, PracticeSession, SUBJECTS, Subject } from '@/types/database';
import PracticeChip from '../../components/practice/PracticeChip';
import PracticeRecommendationCard from '../../components/practice/PracticeRecommendationCard';
import PracticeSectionHeader from '../../components/practice/PracticeSectionHeader';
import PracticeSummaryPill from '../../components/practice/PracticeSummaryPill';
import PracticeSubjectBrowser from '../../components/practice/PracticeSubjectBrowser';
import PracticeTopicPicker from '../../components/practice/PracticeTopicPicker';

const PRACTICE_TIPS = [
  'Read each question carefully before answering.',
  'Always review the explanation, even when you got it right.',
  'Take notes on concepts that slow you down.',
  'Short daily drills beat one long session once a week.',
] as const;
const FILTERS: { label: string; value: PracticeBuilderFilter }[] = [
  { label: 'All', value: 'ALL' },
  { label: 'WAEC', value: 'WAEC' },
  { label: 'JAMB', value: 'JAMB' },
];

export default function PracticeScreen() {
  const router = useRouter();
  const { width } = useWindowDimensions();
  const scrollRef = useRef<ScrollView | null>(null);
  const builderHydratedRef = useRef(false);
  const builderSaveSignatureRef = useRef<string>('null');
  const [questionCounts, setQuestionCounts] = useState<Record<string, number>>({});
  const [filter, setFilter] = useState<PracticeBuilderFilter>('ALL');
  const [preferences, setPreferences] = useState<AppPreferences | null>(null);
  const [adaptiveOverview, setAdaptiveOverview] = useState<AdaptiveOverview | null>(null);
  const [recentSessions, setRecentSessions] = useState<PracticeSession[]>([]);
  const [selectedSubjects, setSelectedSubjects] = useState<Subject[]>([]);
  const [availableTopics, setAvailableTopics] = useState<string[]>([]);
  const [selectedTopics, setSelectedTopics] = useState<string[]>([]);
  const [customQuestionCount, setCustomQuestionCount] = useState(10);
  const [customAvailableCount, setCustomAvailableCount] = useState(0);
  const [builderNotice, setBuilderNotice] = useState<{ title: string; message: string } | null>(null);
  const [builderAnchorY, setBuilderAnchorY] = useState(0);
  const systemScheme = useColorScheme();

  const enabledSubjectKeys = useMemo(
    () => preferences?.enabled_subjects ?? SUBJECTS.map((item) => item.key),
    [preferences?.enabled_subjects]
  );
  const visibleSubjects = useMemo(
    () => SUBJECTS.filter((subject) => enabledSubjectKeys.includes(subject.key)),
    [enabledSubjectKeys]
  );

  const fetchCounts = useCallback(async () => {
    const counts = await getQuestionCounts(filter);
    setQuestionCounts(counts);
  }, [filter]);

  useEffect(() => {
    void fetchCounts();
  }, [fetchCounts]);

  useFocusEffect(
    useCallback(() => {
      void (async () => {
        const [prefs, adaptive, recent] = await Promise.all([
          getAppPreferences(),
          getAdaptiveOverview(),
          getRecentCompletedSessions(12),
        ]);
        setPreferences(prefs);
        setAdaptiveOverview(adaptive);
        setRecentSessions(recent);
        const restoredSetup = normalizeCustomPracticeSetup(prefs.last_custom_practice_setup);
        if (restoredSetup) {
          setSelectedSubjects(restoredSetup.subjects);
          setSelectedTopics(restoredSetup.topics);
          setFilter(restoredSetup.filter);
          setCustomQuestionCount(restoredSetup.count);
          setBuilderNotice({
            title: 'Last setup restored',
            message: 'Your previous custom practice mix is ready. You can keep refining it or start immediately.',
          });
          builderSaveSignatureRef.current = getCustomPracticeSetupSignature(restoredSetup);
        } else {
          builderSaveSignatureRef.current = 'null';
        }
        builderHydratedRef.current = true;
      })();
    }, [])
  );

  useEffect(() => {
    void (async () => {
      const subjects = selectedSubjects.length > 0 ? selectedSubjects : visibleSubjects.map((subject) => subject.key);
      const topics = await getQuestionTopics(subjects, filter);
      setAvailableTopics(topics);
      setSelectedTopics((prev) => {
        const nextTopics = prev.filter((topic) => topics.includes(topic));
        const unchanged = nextTopics.length === prev.length && nextTopics.every((topic, index) => topic === prev[index]);
        return unchanged ? prev : nextTopics;
      });
      const questions = await getCustomPracticeQuestions(subjects, selectedTopics, filter, 200);
      setCustomAvailableCount(questions.length);
    })();
  }, [filter, selectedSubjects, selectedTopics, visibleSubjects]);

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
        accent: '#3B82F6',
        accentSoft: 'rgba(59,130,246,0.16)',
      }
    : {
        screen: '#F1F5F9',
        card: '#FFFFFF',
        cardSoft: '#F8FAFC',
        text: '#0F172A',
        muted: '#64748B',
        border: '#E2E8F0',
        accent: '#2563EB',
        accentSoft: 'rgba(37,99,235,0.12)',
      };

  const customSubjects = selectedSubjects.length > 0 ? selectedSubjects : visibleSubjects.map((subject) => subject.key);
  const customSubjectConfigs = useMemo(
    () => SUBJECTS.filter((subject) => customSubjects.includes(subject.key)),
    [customSubjects]
  );
  const isCompact = width <= 640;
  const isTabletUp = width >= 900;
  const totalAvailableQuestions = useMemo(
    () => visibleSubjects.reduce((sum, subject) => sum + (questionCounts[subject.key] ?? 0), 0),
    [questionCounts, visibleSubjects]
  );
  const strongestSubjects = useMemo(
    () =>
      [...visibleSubjects]
        .sort((a, b) => (questionCounts[b.key] ?? 0) - (questionCounts[a.key] ?? 0))
        .slice(0, isCompact ? 4 : 6),
    [isCompact, questionCounts, visibleSubjects]
  );
  const subjectRecommendations = useMemo(
    () =>
      rankPracticeSubjects({
        subjects: visibleSubjects,
        questionCounts,
        adaptiveOverview,
        recentSessions,
      }),
    [adaptiveOverview, questionCounts, recentSessions, visibleSubjects]
  );
  const featuredRecommendations = useMemo(
    () => subjectRecommendations.filter((item) => (questionCounts[item.subject.key] ?? 0) > 0).slice(0, isTabletUp ? 4 : 3),
    [isTabletUp, questionCounts, subjectRecommendations]
  );
  const topRecommendation = featuredRecommendations[0] ?? null;
  const topReadySubject = topRecommendation?.subject ?? strongestSubjects[0] ?? null;
  const practiceHeadline =
    filter === 'WAEC'
      ? 'Sharpen WAEC speed and confidence'
      : filter === 'JAMB'
        ? 'Train for JAMB pressure with smarter drills'
        : 'Build speed and accuracy before exam day';
  const practiceSubline =
    totalAvailableQuestions > 0
      ? `${totalAvailableQuestions} questions are ready across ${visibleSubjects.length} subjects. ${topReadySubject ? `Start with ${topReadySubject.label} or shape a custom mix.` : 'Pick a subject or build a custom mix.'}`
      : 'Pick a subject, load your question pool, and let the app shape a stronger revision rhythm from there.';
  const builderSummary = selectedTopics.length > 0
    ? `${selectedTopics.length} topic${selectedTopics.length === 1 ? '' : 's'} selected across ${customSubjects.length} subject${customSubjects.length === 1 ? '' : 's'}.`
    : `Using ${customSubjects.length} subject${customSubjects.length === 1 ? '' : 's'} with the full topic pool.`;
  const customQuizHint = customAvailableCount > 0
    ? `${customAvailableCount} matching questions are ready for this setup.`
    : 'Change the subjects or filter to unlock a usable quiz mix.';
  const canSaveFocusTopics = customSubjects.length > 0;

  useEffect(() => {
    if (!builderHydratedRef.current || !preferences) {
      return;
    }

    const nextSetup = normalizeCustomPracticeSetup({
      subjects: selectedSubjects,
      topics: selectedTopics,
      filter,
      count: customQuestionCount,
      updated_at: new Date().toISOString(),
    });
    const nextSignature = getCustomPracticeSetupSignature(nextSetup);
    if (nextSignature === builderSaveSignatureRef.current) {
      return;
    }

    builderSaveSignatureRef.current = nextSignature;
    setPreferences((current) => (current ? { ...current, last_custom_practice_setup: nextSetup } : current));
    void updateAppPreferences({ last_custom_practice_setup: nextSetup });
  }, [customQuestionCount, filter, preferences, selectedSubjects, selectedTopics]);

  const handleSubjectPress = (subject: Subject) => {
    router.push({
      pathname: '/practice/[subject]',
      params: { subject, filter },
    } as any);
  };

  const handleRecommendationPress = (subject: Subject, topic?: string | null, actionMode?: 'subject_practice' | 'topic_recovery_quiz') => {
    if (actionMode === 'topic_recovery_quiz' && topic) {
      router.push({
        pathname: '/practice/custom',
        params: {
          subjects: subject,
          topics: topic,
          filter,
          count: 10,
          source: 'practice_recommendation',
        },
      } as any);
      return;
    }

    handleSubjectPress(subject);
  };

  const scrollToBuilder = useCallback(() => {
    scrollRef.current?.scrollTo({
      y: Math.max(0, builderAnchorY - 18),
      animated: true,
    });
  }, [builderAnchorY]);

  const applyRecommendationToBuilder = useCallback(
    (subject: Subject, topic?: string | null) => {
      setSelectedSubjects([subject]);
      setSelectedTopics(topic ? [topic] : []);
      setCustomQuestionCount(10);
      setBuilderNotice({
        title: 'Builder preset applied',
        message: topic
          ? `Loaded ${topic} in ${SUBJECTS.find((item) => item.key === subject)?.label ?? subject}. You can keep it focused or widen the mix before starting.`
          : `Loaded ${SUBJECTS.find((item) => item.key === subject)?.label ?? subject} from your recommendations. You can widen the mix before starting.`,
      });
      setTimeout(scrollToBuilder, 60);
    },
    [scrollToBuilder]
  );

  const resetBuilder = useCallback(() => {
    setSelectedSubjects([]);
    setSelectedTopics([]);
    setFilter('ALL');
    setCustomQuestionCount(10);
    setBuilderNotice({
      title: 'Builder reset',
      message: 'The builder is back to a broad all-subject setup so you can start a fresh mix.',
    });
  }, []);

  const useAllEnabledSubjects = useCallback(() => {
    setSelectedSubjects(visibleSubjects.map((subject) => subject.key));
    setSelectedTopics([]);
    setBuilderNotice({
      title: 'Enabled subjects loaded',
      message: `Loaded all ${visibleSubjects.length} enabled subjects into the builder. Narrow topics next if you want a tighter drill.`,
    });
    setTimeout(scrollToBuilder, 60);
  }, [scrollToBuilder, visibleSubjects]);

  const saveBuilderAsFocusTopics = useCallback(() => {
    if (!canSaveFocusTopics) {
      return;
    }

    const subjectLabel = customSubjectConfigs.map((subject) => subject.label).join(', ');
    const topicLabel = selectedTopics.length > 0 ? selectedTopics.join(', ') : 'All topics';
    const nextFocusTopics = `${subjectLabel}: ${topicLabel}`;
    setPreferences((current) => (current ? { ...current, focus_topics: nextFocusTopics } : current));
    void updateAppPreferences({ focus_topics: nextFocusTopics });
    setBuilderNotice({
      title: 'Focus topics saved',
      message: 'This builder mix is now your saved study focus and can surface in planning and reminders.',
    });
  }, [canSaveFocusTopics, customSubjectConfigs, selectedTopics]);

  const toggleCustomSubject = (subject: Subject) => {
    setSelectedSubjects((prev) => (prev.includes(subject) ? prev.filter((item) => item !== subject) : [...prev, subject]));
  };

  const toggleTopic = (topic: string) => {
    setSelectedTopics((prev) => (prev.includes(topic) ? prev.filter((item) => item !== topic) : [...prev, topic]));
  };

  const handleCustomStart = () => {
    router.push({
      pathname: '/practice/custom',
      params: {
        subjects: customSubjects.join(','),
        topics: selectedTopics.join(','),
        filter,
        count: Math.min(customQuestionCount, customAvailableCount || customQuestionCount),
      },
    } as any);
  };

  const launchQuickPractice = () => {
    const target = strongestSubjects[0]?.key ?? visibleSubjects[0]?.key;
    if (!target) return;
    handleSubjectPress(target);
  };

  return (
    <SafeAreaView style={[styles.safe, { backgroundColor: colors.screen }]}>
      <ScrollView ref={scrollRef} style={styles.scroll} contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false}>
        <LinearGradient colors={['#08101F', '#14315E', '#2563EB']} style={[styles.hero, isCompact && styles.heroCompact]}>
          <View style={styles.heroTopRow}>
            <View style={styles.heroBadge}>
              <Sparkles size={14} color="#F8FAFC" strokeWidth={2.2} />
              <Text style={styles.heroBadgeText}>Practice zone</Text>
            </View>
            <View style={styles.heroActions}>
              {preferences?.feature_show_calculator !== false ? (
                <TouchableOpacity style={styles.heroIconBtn} onPress={() => router.push('/calculator' as any)} activeOpacity={0.88}>
                  <Calculator size={17} color="#FDE68A" strokeWidth={2.2} />
                </TouchableOpacity>
              ) : null}
              <TouchableOpacity style={styles.heroIconBtn} onPress={() => router.push('/settings')} activeOpacity={0.88}>
                <Settings size={17} color="#FFFFFF" strokeWidth={2.2} />
              </TouchableOpacity>
            </View>
          </View>

          <Text style={[styles.heroTitle, isCompact && styles.heroTitleCompact]}>{practiceHeadline}</Text>
          <Text style={[styles.heroSub, isCompact && styles.heroSubCompact]}>{practiceSubline}</Text>

          <View style={[styles.heroStatsRow, isCompact && styles.heroStatsRowCompact]}>
            <View style={styles.heroStatCard}>
              <Text style={styles.heroStatValue}>{visibleSubjects.length}</Text>
              <Text style={styles.heroStatLabel}>Subjects ready</Text>
            </View>
            <View style={styles.heroStatCard}>
              <Text style={styles.heroStatValue}>{totalAvailableQuestions}</Text>
              <Text style={styles.heroStatLabel}>Questions loaded</Text>
            </View>
            <View style={styles.heroStatCard}>
              <Text style={styles.heroStatValue}>{customAvailableCount}</Text>
              <Text style={styles.heroStatLabel}>Custom matches</Text>
            </View>
          </View>

          <View style={[styles.heroActionRow, isCompact && styles.heroActionRowCompact]}>
            <TouchableOpacity style={styles.heroPrimaryAction} onPress={launchQuickPractice} activeOpacity={0.88}>
              <BookOpen size={18} color="#0F172A" strokeWidth={2.4} />
              <Text style={styles.heroPrimaryActionText}>Quick Practice</Text>
            </TouchableOpacity>
            <TouchableOpacity style={styles.heroSecondaryAction} onPress={handleCustomStart} activeOpacity={0.88}>
              <SlidersHorizontal size={18} color="#FFFFFF" strokeWidth={2.2} />
              <Text style={styles.heroSecondaryActionText}>Custom Quiz</Text>
            </TouchableOpacity>
          </View>
        </LinearGradient>

        <View style={styles.content}>
          <View style={[styles.guidanceCard, { backgroundColor: colors.card, borderColor: colors.border }]}>
            <View style={[styles.guidanceHeader, isCompact && styles.guidanceHeaderCompact, isTabletUp && styles.guidanceHeaderWide]}>
              <View style={styles.guidanceMain}>
                <View style={[styles.panelHeaderIcon, { backgroundColor: 'rgba(59,130,246,0.16)' }]}>
                  <Brain size={16} color={colors.accent} strokeWidth={2.2} />
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={[styles.panelTitle, { color: colors.text }]}>Smart guidance</Text>
                  <Text style={[styles.panelText, { color: colors.muted }]}>
                    {topReadySubject
                      ? topRecommendation
                        ? `${topRecommendation.subject.label} is currently the best next move. ${topRecommendation.reason}`
                        : `${topReadySubject.label} currently has the deepest ready pool. Use it for fast reps, then switch into custom practice when you want narrower recovery work.`
                      : 'Start with one subject to build a real practice signal. The app gets smarter once you begin answering questions.'}
                  </Text>
                </View>
              </View>
              <View style={[styles.guidanceSummary, isCompact && styles.guidanceSummaryCompact, { backgroundColor: colors.cardSoft, borderColor: colors.border }]}> 
                <Text style={[styles.guidanceSummaryLabel, { color: colors.muted }]}>Best quick start</Text>
                <Text style={[styles.guidanceSummaryValue, { color: colors.text }]}>{topReadySubject?.label ?? 'Pick a subject'}</Text>
                <Text style={[styles.guidanceSummaryMeta, { color: colors.muted }]}>
                  {topRecommendation?.reason ?? `${customAvailableCount} custom matches`}
                </Text>
              </View>
            </View>
          </View>

          <View style={[styles.filterPanel, { backgroundColor: colors.card, borderColor: colors.border }]}>
            <View style={styles.panelHeader}>
              <View style={styles.panelHeaderLeft}>
                <View style={[styles.panelHeaderIcon, { backgroundColor: colors.accentSoft }]}>
                  <Filter size={16} color={colors.accent} strokeWidth={2.2} />
                </View>
                <View style={styles.panelTextWrap}>
                  <Text style={[styles.panelTitle, { color: colors.text }]}>Exam focus</Text>
                  <Text style={[styles.panelText, { color: colors.muted }]}>Switch the question pool between WAEC, JAMB, or both.</Text>
                </View>
              </View>
            </View>

            <View style={styles.filterChipRow}>
              {FILTERS.map((item) => {
                const active = filter === item.value;
                return (
                  <PracticeChip
                    key={item.value}
                    label={item.label}
                    active={active}
                    onPress={() => setFilter(item.value)}
                    activeBackgroundColor={colors.accentSoft}
                    activeBorderColor={colors.accent}
                    activeTextColor={colors.accent}
                    inactiveBackgroundColor={colors.cardSoft}
                    inactiveBorderColor={colors.border}
                    inactiveTextColor={colors.text}
                  />
                );
              })}
            </View>
          </View>

          <PracticeSectionHeader
            title="Start clean"
            caption="Fast entry points for the two most useful practice moves."
            titleColor={colors.text}
            captionColor={colors.muted}
          />

          <View style={[styles.quickStartPanel, { backgroundColor: colors.card, borderColor: colors.border }]}>
            <View style={[styles.quickStartGrid, isCompact && styles.quickStartGridCompact]}>
              <TouchableOpacity style={[styles.quickStartCard, { backgroundColor: colors.cardSoft, borderColor: colors.border }]} onPress={launchQuickPractice} activeOpacity={0.88}>
                <Text style={[styles.quickStartTitle, { color: colors.text }]}>Most ready subject</Text>
                <Text style={[styles.quickStartValue, { color: colors.accent }]}>{strongestSubjects[0]?.label || 'Pick a subject'}</Text>
                <Text style={[styles.quickStartText, { color: colors.muted }]}>Start where your question bank is already deepest.</Text>
              </TouchableOpacity>

              <TouchableOpacity style={[styles.quickStartCard, { backgroundColor: colors.cardSoft, borderColor: colors.border }]} onPress={handleCustomStart} activeOpacity={0.88}>
                <Text style={[styles.quickStartTitle, { color: colors.text }]}>Custom builder</Text>
                <Text style={[styles.quickStartValue, { color: '#7C3AED' }]}>{customAvailableCount} matches</Text>
                <Text style={[styles.quickStartText, { color: colors.muted }]}>Mix selected subjects and topics into one short drill.</Text>
              </TouchableOpacity>
            </View>
          </View>

          <PracticeSectionHeader
            title="Recommended subjects"
            caption={
              recentSessions.length > 0
                ? 'These picks are ranked from your weak topics, recent scores, and available question depth.'
                : 'These picks are ranked from question readiness so you can start strong without guesswork.'
            }
            titleColor={colors.text}
            captionColor={colors.muted}
          />

          <View style={[styles.recommendationGrid, isCompact && styles.recommendationGridCompact]}>
            {featuredRecommendations.map((recommendation) => (
              <PracticeRecommendationCard
                key={recommendation.subject.key}
                recommendation={recommendation}
                questionCount={questionCounts[recommendation.subject.key] ?? 0}
                onPrimaryPress={() =>
                  handleRecommendationPress(
                    recommendation.subject.key,
                    recommendation.topic,
                    recommendation.actionMode
                  )
                }
                onBuilderPress={() => applyRecommendationToBuilder(recommendation.subject.key, recommendation.topic)}
              />
            ))}
          </View>

          <PracticeSectionHeader
            title="All subjects"
            caption="Use the full catalog when you want to jump straight into one subject."
            titleColor={colors.text}
            captionColor={colors.muted}
          />

          <PracticeSubjectBrowser
            subjects={visibleSubjects}
            questionCounts={questionCounts}
            onSelectSubject={handleSubjectPress}
            colors={colors}
          />

          <PracticeSectionHeader
            title="Custom builder"
            caption="Shape a tighter quiz when you want more control than a single subject stream."
            titleColor={colors.text}
            captionColor={colors.muted}
          />

          <View
            style={[styles.builderPanel, { backgroundColor: colors.card, borderColor: colors.border }]}
            onLayout={(event) => setBuilderAnchorY(event.nativeEvent.layout.y)}
          >
            <View style={[styles.builderHeader, isCompact && styles.builderHeaderCompact]}>
              <View style={styles.builderTitleWrap}>
                <View style={[styles.panelHeaderIcon, { backgroundColor: 'rgba(124,58,237,0.14)' }]}>
                  <Layers3 size={18} color="#7C3AED" strokeWidth={2.2} />
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={[styles.panelTitle, { color: colors.text }]}>Custom quiz builder</Text>
                  <Text style={[styles.panelText, { color: colors.muted }]}>Pick subjects, narrow topics, and decide how long the session should feel.</Text>
                </View>
              </View>
              <View style={[styles.builderBadge, isCompact && styles.builderBadgeCompact, { backgroundColor: colors.cardSoft, borderColor: colors.border }]}> 
                <Text style={[styles.builderBadgeText, { color: colors.text }]}>{customAvailableCount} ready</Text>
              </View>
            </View>

            {builderNotice ? (
              <View style={[styles.builderPresetBanner, { backgroundColor: colors.accentSoft, borderColor: colors.accent }]}>
                <Text style={[styles.builderPresetTitle, { color: colors.text }]}>{builderNotice.title}</Text>
                <Text style={[styles.builderPresetText, { color: colors.muted }]}>{builderNotice.message}</Text>
              </View>
            ) : null}

            <View style={[styles.builderSummaryCard, { backgroundColor: colors.cardSoft, borderColor: colors.border }]}>
              <Text style={[styles.builderSummaryText, { color: colors.text }]}>{builderSummary}</Text>
              <Text style={[styles.builderSummaryMeta, { color: colors.muted }]}>{customQuizHint}</Text>
              <View style={styles.builderStatsRow}>
                <PracticeSummaryPill
                  value={customSubjects.length}
                  label="subjects"
                  backgroundColor={colors.card}
                  borderColor={colors.border}
                  valueColor={colors.text}
                  labelColor={colors.muted}
                />
                <PracticeSummaryPill
                  value={selectedTopics.length}
                  label="topics"
                  backgroundColor={colors.card}
                  borderColor={colors.border}
                  valueColor={colors.text}
                  labelColor={colors.muted}
                />
                <PracticeSummaryPill
                  value={customQuestionCount}
                  label="questions"
                  backgroundColor={colors.card}
                  borderColor={colors.border}
                  valueColor={colors.text}
                  labelColor={colors.muted}
                />
              </View>
            </View>

            <View style={styles.builderActionRow}>
              <TouchableOpacity
                style={[styles.builderActionBtn, { backgroundColor: colors.cardSoft, borderColor: colors.border }]}
                onPress={resetBuilder}
                activeOpacity={0.82}
              >
                <Text style={[styles.builderActionText, { color: colors.text }]}>Reset mix</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[styles.builderActionBtn, { backgroundColor: colors.cardSoft, borderColor: colors.border }]}
                onPress={useAllEnabledSubjects}
                activeOpacity={0.82}
              >
                <Text style={[styles.builderActionText, { color: colors.text }]}>Use all enabled</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[
                  styles.builderActionBtn,
                  styles.builderActionBtnPrimary,
                  { backgroundColor: colors.accentSoft, borderColor: colors.accent },
                  !canSaveFocusTopics && styles.builderActionBtnDisabled,
                ]}
                onPress={saveBuilderAsFocusTopics}
                disabled={!canSaveFocusTopics}
                activeOpacity={0.82}
              >
                <Text style={[styles.builderActionText, { color: colors.accent }]}>Save focus topics</Text>
              </TouchableOpacity>
            </View>

            <Text style={[styles.builderLabel, { color: colors.text }]}>Subjects</Text>
            <View style={styles.builderChipRow}>
              {visibleSubjects.map((subject) => {
                const active = selectedSubjects.includes(subject.key);
                return (
                  <PracticeChip
                    key={subject.key}
                    label={subject.label}
                    active={active}
                    onPress={() => toggleCustomSubject(subject.key)}
                    activeBackgroundColor={`${subject.color}18`}
                    activeBorderColor={subject.color}
                    activeTextColor={subject.color}
                    inactiveBackgroundColor={colors.cardSoft}
                    inactiveBorderColor={colors.border}
                    inactiveTextColor={colors.text}
                  />
                );
              })}
            </View>

            <Text style={[styles.builderLabel, { color: colors.text }]}>Topics</Text>
            <PracticeTopicPicker
              topics={availableTopics}
              selectedTopics={selectedTopics}
              onToggleTopic={toggleTopic}
              onClearTopics={() => setSelectedTopics([])}
              colors={colors}
            />

            <Text style={[styles.builderLabel, { color: colors.text }]}>Question count</Text>
            <View style={styles.filterChipRow}>
              {[10, 20, 30].map((count) => {
                const active = customQuestionCount === count;
                return (
                  <PracticeChip
                    key={count}
                    label={`${count} Qs`}
                    active={active}
                    onPress={() => setCustomQuestionCount(count)}
                    activeBackgroundColor={colors.accentSoft}
                    activeBorderColor={colors.accent}
                    activeTextColor={colors.accent}
                    inactiveBackgroundColor={colors.cardSoft}
                    inactiveBorderColor={colors.border}
                    inactiveTextColor={colors.text}
                  />
                );
              })}
            </View>

            <TouchableOpacity
              style={[styles.customStartBtn, customAvailableCount === 0 && styles.customStartBtnDisabled]}
              onPress={handleCustomStart}
              disabled={customAvailableCount === 0}
              activeOpacity={0.88}
            >
              <LinearGradient colors={['#7C3AED', '#2563EB']} start={{ x: 0, y: 0 }} end={{ x: 1, y: 0 }} style={styles.customStartGradient}>
                <SlidersHorizontal size={18} color="#FFFFFF" strokeWidth={2.4} />
                <Text style={styles.customStartBtnText}>Start mixed quiz</Text>
              </LinearGradient>
            </TouchableOpacity>

            <Text style={[styles.builderFootnote, { color: colors.muted }]}>
              {selectedTopics.length > 0
                ? 'Selected topics will be mixed across the chosen subjects.'
                : 'No topic selected means the quiz will pull from every available topic in your selected subjects.'}
            </Text>
          </View>

          <PracticeSectionHeader
            title="Practice habits"
            caption="A few small behaviors that usually move scores faster than grinding blindly."
            titleColor={colors.text}
            captionColor={colors.muted}
          />

          <View style={[styles.tipsCard, { backgroundColor: isDark ? '#221A10' : '#FFF7ED', borderColor: isDark ? '#7C2D12' : '#FED7AA' }]}>
            <View style={styles.tipsHeader}>
              <Brain size={18} color="#F97316" strokeWidth={2.2} />
              <Text style={styles.tipsTitle}>Practice tips</Text>
            </View>
            {PRACTICE_TIPS.map((tip) => (
              <View key={tip} style={styles.tipRow}>
                <Text style={styles.tipBullet}>•</Text>
                <Text style={styles.tipText}>{tip}</Text>
              </View>
            ))}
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
  scrollContent: {
    paddingBottom: 34,
  },
  hero: {
    paddingHorizontal: 20,
    paddingTop: 22,
    paddingBottom: 28,
    borderBottomLeftRadius: 30,
    borderBottomRightRadius: 30,
  },
  heroCompact: {
    paddingHorizontal: 16,
  },
  heroTopRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
    marginBottom: 18,
  },
  heroBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: 'rgba(255,255,255,0.12)',
    borderRadius: 999,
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
  heroActions: {
    flexDirection: 'row',
    gap: 8,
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
    fontSize: 33,
    lineHeight: 40,
    fontWeight: '800',
    maxWidth: 540,
    marginBottom: 10,
  },
  heroTitleCompact: {
    fontSize: 28,
    lineHeight: 34,
  },
  heroSub: {
    color: 'rgba(255,255,255,0.78)',
    fontSize: 15,
    lineHeight: 23,
    maxWidth: 560,
  },
  heroSubCompact: {
    fontSize: 14,
    lineHeight: 21,
  },
  heroStatsRow: {
    flexDirection: 'row',
    gap: 10,
    marginTop: 20,
  },
  heroStatsRowCompact: {
    flexWrap: 'wrap',
  },
  heroStatCard: {
    flex: 1,
    minWidth: 96,
    backgroundColor: 'rgba(255,255,255,0.12)',
    borderRadius: 18,
    padding: 14,
  },
  heroStatValue: {
    color: '#FFFFFF',
    fontSize: 24,
    fontWeight: '800',
    marginBottom: 4,
  },
  heroStatLabel: {
    color: '#BFDBFE',
    fontSize: 12,
    fontWeight: '700',
  },
  heroActionRow: {
    flexDirection: 'row',
    gap: 10,
    marginTop: 18,
  },
  heroActionRowCompact: {
    flexDirection: 'column',
  },
  heroPrimaryAction: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    backgroundColor: '#F59E0B',
    borderRadius: 16,
    paddingHorizontal: 16,
    paddingVertical: 14,
    flex: 1,
  },
  heroPrimaryActionText: {
    color: '#0F172A',
    fontSize: 14,
    fontWeight: '800',
  },
  heroSecondaryAction: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    backgroundColor: 'rgba(255,255,255,0.14)',
    borderRadius: 16,
    paddingHorizontal: 16,
    paddingVertical: 14,
    flex: 1,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.16)',
  },
  heroSecondaryActionText: {
    color: '#FFFFFF',
    fontSize: 14,
    fontWeight: '800',
  },
  content: {
    padding: 20,
    gap: 18,
  },
  guidanceCard: {
    borderWidth: 1,
    borderRadius: 24,
    padding: 16,
  },
  guidanceHeader: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 10,
    justifyContent: 'space-between',
  },
  guidanceHeaderCompact: {
    flexDirection: 'column',
  },
  guidanceHeaderWide: {
    alignItems: 'stretch',
  },
  guidanceMain: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 10,
    flex: 1,
    minWidth: 0,
  },
  guidanceSummary: {
    borderWidth: 1,
    borderRadius: 18,
    paddingHorizontal: 14,
    paddingVertical: 12,
    minWidth: 148,
  },
  guidanceSummaryCompact: {
    width: '100%',
    minWidth: 0,
  },
  guidanceSummaryLabel: {
    fontSize: 11,
    fontWeight: '700',
    textTransform: 'uppercase',
    letterSpacing: 0.8,
    marginBottom: 4,
  },
  guidanceSummaryValue: {
    fontSize: 16,
    lineHeight: 20,
    fontWeight: '800',
    marginBottom: 4,
  },
  guidanceSummaryMeta: {
    fontSize: 12,
    lineHeight: 18,
  },
  filterPanel: {
    borderWidth: 1,
    borderRadius: 24,
    padding: 16,
    gap: 14,
  },
  panelHeader: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    gap: 12,
  },
  panelHeaderLeft: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 10,
    flex: 1,
    minWidth: 0,
  },
  panelTextWrap: {
    flex: 1,
    minWidth: 0,
  },
  panelHeaderIcon: {
    width: 36,
    height: 36,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  panelTitle: {
    fontSize: 18,
    fontWeight: '800',
  },
  panelText: {
    fontSize: 13,
    lineHeight: 20,
    marginTop: 3,
  },
  filterChipRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 10,
  },
  quickStartPanel: {
    borderWidth: 1,
    borderRadius: 24,
    padding: 16,
    gap: 14,
  },
  quickStartGrid: {
    flexDirection: 'row',
    gap: 12,
  },
  quickStartGridCompact: {
    flexDirection: 'column',
  },
  quickStartCard: {
    flex: 1,
    borderWidth: 1,
    borderRadius: 20,
    padding: 16,
    gap: 8,
  },
  quickStartTitle: {
    fontSize: 13,
    fontWeight: '800',
    textTransform: 'uppercase',
    letterSpacing: 0.6,
  },
  quickStartValue: {
    fontSize: 20,
    lineHeight: 26,
    fontWeight: '800',
  },
  quickStartText: {
    fontSize: 13,
    lineHeight: 20,
  },
  recommendationGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 12,
  },
  recommendationGridCompact: {
    flexDirection: 'column',
  },
  builderPanel: {
    borderWidth: 1,
    borderRadius: 24,
    padding: 16,
    gap: 14,
  },
  builderHeader: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    gap: 12,
  },
  builderHeaderCompact: {
    flexDirection: 'column',
  },
  builderTitleWrap: {
    flexDirection: 'row',
    gap: 10,
    flex: 1,
  },
  builderBadge: {
    borderRadius: 999,
    borderWidth: 1,
    paddingHorizontal: 12,
    paddingVertical: 8,
  },
  builderBadgeCompact: {
    alignSelf: 'flex-start',
  },
  builderBadgeText: {
    fontSize: 12,
    fontWeight: '800',
  },
  builderPresetBanner: {
    borderWidth: 1,
    borderRadius: 18,
    padding: 14,
    gap: 4,
  },
  builderPresetTitle: {
    fontSize: 13,
    fontWeight: '800',
  },
  builderPresetText: {
    fontSize: 12,
    lineHeight: 18,
  },
  builderSummaryCard: {
    borderWidth: 1,
    borderRadius: 18,
    padding: 14,
    gap: 4,
  },
  builderActionRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 10,
  },
  builderActionBtn: {
    minHeight: 42,
    borderRadius: 14,
    borderWidth: 1,
    paddingHorizontal: 14,
    paddingVertical: 11,
    alignItems: 'center',
    justifyContent: 'center',
  },
  builderActionBtnPrimary: {
    marginLeft: 0,
  },
  builderActionBtnDisabled: {
    opacity: 0.45,
  },
  builderActionText: {
    fontSize: 12,
    fontWeight: '800',
  },
  builderStatsRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 10,
    marginTop: 10,
  },
  builderStatPill: {
    borderWidth: 1,
    borderRadius: 999,
    paddingHorizontal: 12,
    paddingVertical: 8,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  builderStatValue: {
    fontSize: 13,
    fontWeight: '800',
  },
  builderStatLabel: {
    fontSize: 12,
    fontWeight: '600',
  },
  builderSummaryText: {
    fontSize: 14,
    lineHeight: 20,
    fontWeight: '700',
  },
  builderSummaryMeta: {
    fontSize: 12,
    lineHeight: 18,
  },
  builderLabel: {
    fontSize: 13,
    fontWeight: '800',
    marginBottom: -2,
  },
  builderChipRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 10,
  },
  customStartBtn: {
    marginTop: 4,
    borderRadius: 18,
    overflow: 'hidden',
  },
  customStartBtnDisabled: {
    opacity: 0.5,
  },
  customStartGradient: {
    paddingVertical: 15,
    alignItems: 'center',
    justifyContent: 'center',
    flexDirection: 'row',
    gap: 8,
  },
  customStartBtnText: {
    color: '#FFFFFF',
    fontSize: 15,
    fontWeight: '800',
  },
  builderFootnote: {
    fontSize: 12,
    lineHeight: 18,
  },
  tipsCard: {
    borderRadius: 20,
    padding: 18,
    borderWidth: 1,
  },
  tipsHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginBottom: 12,
  },
  tipsTitle: {
    fontSize: 16,
    fontWeight: '800',
    color: '#C2410C',
  },
  tipRow: {
    flexDirection: 'row',
    gap: 8,
    marginBottom: 8,
  },
  tipBullet: {
    color: '#F97316',
    fontWeight: '700',
    fontSize: 16,
    lineHeight: 22,
  },
  tipText: {
    fontSize: 14,
    color: '#7C2D12',
    lineHeight: 22,
    flex: 1,
  },
});
