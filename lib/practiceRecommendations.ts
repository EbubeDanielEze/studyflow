import type { AdaptiveOverview, PracticeSession, SubjectConfig } from '@/types/database';

export type PracticeRecommendationTone = 'recovery' | 'momentum' | 'readiness' | 'inventory';
export type PracticeRecommendationActionMode = 'subject_practice' | 'topic_recovery_quiz';

export type PracticeRecommendation = {
  subject: SubjectConfig;
  score: number;
  reason: string;
  tone: PracticeRecommendationTone;
  actionLabel: string;
  actionMode: PracticeRecommendationActionMode;
  topic?: string | null;
};

type PracticeRecommendationInput = {
  subjects: SubjectConfig[];
  questionCounts: Record<string, number>;
  adaptiveOverview: AdaptiveOverview | null;
  recentSessions: PracticeSession[];
};

function getSubjectHistory(subjectKey: SubjectConfig['key'], recentSessions: PracticeSession[]) {
  const sessions = recentSessions.filter((session) => session.subject === subjectKey);
  const averageScore = sessions.length
    ? sessions.reduce((sum, session) => sum + session.score_percentage, 0) / sessions.length
    : null;
  const latestSession = sessions[0] ?? null;

  return {
    sessions,
    averageScore,
    latestSession,
  };
}

export function rankPracticeSubjects({
  subjects,
  questionCounts,
  adaptiveOverview,
  recentSessions,
}: PracticeRecommendationInput): PracticeRecommendation[] {
  const hasHistory = recentSessions.length > 0;

  return subjects
    .map((subject) => {
      const questionCount = questionCounts[subject.key] ?? 0;
      const weakTopic = adaptiveOverview?.weakTopics.find((item) => item.subject === subject.key) ?? null;
      const strongestTopic = adaptiveOverview?.strongestTopics.find((item) => item.subject === subject.key) ?? null;
      const history = getSubjectHistory(subject.key, recentSessions);

      let score = Math.min(questionCount, 24);
      let reason = questionCount > 0 ? 'Question bank is ready for a focused run.' : 'Question bank is still growing.';
      let tone: PracticeRecommendationTone = 'inventory';
      let actionLabel = 'Open focused practice';
      let actionMode: PracticeRecommendationActionMode = 'subject_practice';
      let topic: string | null = null;

      if (weakTopic) {
        score += 140 + Math.max(0, 60 - weakTopic.accuracy) + weakTopic.missedCount * 3;
        reason = `Needs recovery in ${weakTopic.topic}.`;
        tone = 'recovery';
        actionLabel = 'Practice weak topic now';
        actionMode = 'topic_recovery_quiz';
        topic = weakTopic.topic;
      } else if (history.latestSession && (history.averageScore ?? 100) < 60) {
        score += 90;
        reason = `Recent score dropped to ${Math.round(history.averageScore ?? 0)}%.`;
        tone = 'recovery';
        actionLabel = 'Rebuild this subject';
      } else if (history.latestSession && (history.averageScore ?? 0) >= 75) {
        score += 44;
        reason = `Strong recent momentum at ${Math.round(history.averageScore ?? 0)}%.`;
        tone = 'momentum';
        actionLabel = 'Continue momentum';
      } else if (strongestTopic) {
        score += 30 + strongestTopic.attempts * 2;
        reason = `Confidence is building around ${strongestTopic.topic}.`;
        tone = 'momentum';
        actionLabel = 'Keep this streak going';
      } else if (!hasHistory && questionCount > 0) {
        score += Math.min(questionCount, 18);
        reason = 'Deep ready pool for a strong first practice session.';
        tone = 'readiness';
        actionLabel = 'Start this subject';
      }

      if (history.latestSession?.is_timed_exam) {
        score += 10;
      }

      if (questionCount === 0) {
        score -= 60;
      }

      return {
        subject,
        score,
        reason,
        tone,
        actionLabel,
        actionMode,
        topic,
      };
    })
    .sort((a, b) => b.score - a.score || (questionCounts[b.subject.key] ?? 0) - (questionCounts[a.subject.key] ?? 0));
}
