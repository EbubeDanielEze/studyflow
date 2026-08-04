import { useMemo } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { useRouter } from 'expo-router';
import { Crosshair, Flame, TrendingUp } from 'lucide-react-native';
import { DSButton, DSCard, DSBadge, type DSTheme } from '@/components/ds';
import { rankPracticeSubjects, type PracticeRecommendation } from '@/lib/practiceRecommendations';
import { space } from '@/components/ds/tokens';
import { SUBJECTS } from '@/types/database';
import type { AdaptiveOverview, Lesson, PracticeSession } from '@/types/database';

/**
 * Adaptive practice card — reads real learner state (weak topics, recent
 * sessions) and recommends the next practice action for the lesson's
 * subject. Never fabricates history: new learners get an honest
 * "start here" message instead.
 */
export function AdaptivePracticeCard({
  theme,
  lesson,
  adaptiveOverview,
  recentSessions,
  topicQuestionCount,
}: {
  theme: DSTheme;
  lesson: Lesson;
  adaptiveOverview: AdaptiveOverview | null;
  recentSessions: PracticeSession[];
  topicQuestionCount: number;
}) {
  const router = useRouter();
  const subjectConfig = useMemo(() => SUBJECTS.find((item) => item.key === lesson.subject) ?? null, [lesson.subject]);

  const recommendation = useMemo<PracticeRecommendation | null>(() => {
    if (!subjectConfig) return null;
    const ranked = rankPracticeSubjects({
      subjects: [subjectConfig],
      questionCounts: { [lesson.subject]: Math.max(topicQuestionCount, 1) },
      adaptiveOverview,
      recentSessions,
    });
    return ranked[0] ?? null;
  }, [adaptiveOverview, lesson.subject, recentSessions, subjectConfig, topicQuestionCount]);

  const subjectAverage = useMemo(() => {
    const own = recentSessions.filter((session) => session.subject === lesson.subject);
    if (own.length === 0) return null;
    return own.reduce((sum, session) => sum + session.score_percentage, 0) / own.length;
  }, [lesson.subject, recentSessions]);

  const weakTopic = useMemo(
    () => adaptiveOverview?.weakTopics.find((item) => item.subject === lesson.subject) ?? null,
    [adaptiveOverview, lesson.subject],
  );

  if (!recommendation) return null;

  const isRecovery = recommendation.tone === 'recovery';
  const Icon = isRecovery ? Crosshair : subjectAverage !== null ? TrendingUp : Flame;

  const subtitle = isRecovery && weakTopic
    ? `Your data flags "${weakTopic.topic}" — ${Math.round(weakTopic.accuracy)}% accuracy over ${weakTopic.attempts} attempt${weakTopic.attempts === 1 ? '' : 's'}. Fix it while this lesson is fresh.`
    : subjectAverage !== null
      ? `${recommendation.reason} Your running average in ${subjectConfig?.label ?? 'this subject'} is ${Math.round(subjectAverage)}%.`
      : 'No practice history yet — this short run becomes your first data point for adaptive recommendations.';

  const handlePress = () => {
    if (isRecovery && weakTopic && weakTopic.topic === lesson.topic) {
      router.push({
        pathname: '/learn/session/[lessonId]',
        params: { lessonId: lesson.id, mode: 'practice' },
      } as any);
      return;
    }
    router.push(`/practice/${lesson.subject}` as any);
  };

  return (
    <DSCard theme={theme} elevated>
      <View style={styles.header}>
        <View style={[styles.iconWrap, { backgroundColor: (isRecovery ? theme.warning : theme.accent) + '22', borderColor: (isRecovery ? theme.warning : theme.accent) + '44' }]}>
          <Icon size={15} color={isRecovery ? theme.warning : theme.accent} strokeWidth={2.2} />
        </View>
        <View style={styles.headerText}>
          <Text style={[styles.title, { color: theme.text }]}>Adaptive practice</Text>
          <DSBadge
            theme={theme}
            label={isRecovery ? 'Weak topic detected' : subjectAverage !== null ? 'Momentum' : 'First run'}
            color={isRecovery ? theme.warning : subjectAverage !== null ? theme.success : theme.info}
          />
        </View>
      </View>
      <Text style={[styles.subtitle, { color: theme.muted }]}>{subtitle}</Text>
      <DSButton
        theme={theme}
        label={isRecovery ? `Recover ${weakTopic?.topic ?? 'weak topic'}` : recommendation.actionLabel}
        onPress={handlePress}
        variant={isRecovery ? 'danger' : 'ghost'}
        size="sm"
        fullWidth
      />
    </DSCard>
  );
}

const styles = StyleSheet.create({
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.sm,
  },
  iconWrap: {
    width: 32,
    height: 32,
    borderRadius: 11,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  headerText: {
    flex: 1,
    minWidth: 0,
    gap: 5,
    alignItems: 'flex-start',
  },
  title: {
    fontSize: 15,
    fontWeight: '800',
  },
  subtitle: {
    fontSize: 12.5,
    lineHeight: 19,
    fontWeight: '500',
  },
});
