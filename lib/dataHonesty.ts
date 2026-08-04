import type { TopicInsight, PracticeSession, AdaptiveOverview, StudyInsights } from '@/types/database';

/**
 * Data honesty checker - ensures no fake/invented data is served to users
 */

/**
 * Validate that weak topics are based on real answered questions
 */
export function validateWeakTopics(
  weakTopics: TopicInsight[],
  sessions: PracticeSession[]
): TopicInsight[] {
  if (sessions.length === 0) {
    // New users should see zero weak topics, not invented ones
    return [];
  }

  // Only keep weak topics that have real attempts from completed sessions
  return weakTopics.filter(
    (topic) =>
      topic.attempts > 0 && // Must have real attempts
      topic.missedCount > 0 // Must have real missed questions
  );
}

/**
 * Validate readiness score - should only be calculated from real data
 */
export function calculateHonestReadinessScore(
  recentSessions: PracticeSession[],
  studyInsights: StudyInsights | null,
  strongestTopic: TopicInsight | null,
  improvementPercentage: number
): number | null {
  if (recentSessions.length === 0) {
    // New users have no readiness score
    return null;
  }

  if (!studyInsights) {
    // Can't calculate without real study data
    return null;
  }

  const averageScore = Math.round(
    recentSessions.reduce((sum, session) => sum + session.score_percentage, 0) / recentSessions.length
  );

  const weeklyProgress = Math.min(
    Math.round((studyInsights.sessionsThisWeek / studyInsights.weeklyGoal) * 100),
    100
  );

  const streakBonus = Math.min((studyInsights.streakDays ?? 0) * 10, 100);
  const strongestAccuracy = strongestTopic?.accuracy ?? 50;
  const improvementBonus = Math.max(0, (improvementPercentage ?? 0) + 50);

  // Honest calculation from real metrics only
  const readinessScore = Math.round(
    averageScore * 0.54 +
      weeklyProgress * 0.18 +
      streakBonus * 0.12 +
      strongestAccuracy * 0.08 +
      improvementBonus * 0.08
  );

  // Clamp to realistic range - never show extreme scores without massive evidence
  return Math.max(18, Math.min(96, readinessScore));
}

/**
 * Validate achievement progress - no fake milestones
 */
export function validateAchievementProgress(
  achievementId: string,
  currentProgress: number,
  targetValue: number,
  realSessions: PracticeSession[]
): { isValid: boolean; adjustedProgress: number } {
  if (realSessions.length === 0) {
    // New users: no achievements earned
    return { isValid: false, adjustedProgress: 0 };
  }

  // Example validations by achievement type
  const validations: Record<string, () => boolean> = {
    'first-session': () => realSessions.length >= 1,
    'ten-sessions': () => realSessions.length >= 10,
    'fifty-sessions': () => realSessions.length >= 50,
    'hundred-sessions': () => realSessions.length >= 100,
  };

  const validator = validations[achievementId];
  const isValid = validator ? validator() : currentProgress >= targetValue;

  // Clamp progress to target
  const adjustedProgress = Math.min(currentProgress, targetValue);

  return { isValid, adjustedProgress };
}

/**
 * Validate streak count - must be based on real session dates
 */
export function validateStreakFromSessions(sessions: PracticeSession[]): number {
  if (sessions.length === 0) return 0;

  // Sort sessions by date
  const sortedSessions = [...sessions].sort(
    (a, b) => new Date(b.completed_at || 0).getTime() - new Date(a.completed_at || 0).getTime()
  );

  const sessionsByDate = new Map<string, boolean>();
  for (const session of sortedSessions) {
    if (session.completed_at) {
      const dateStr = new Date(session.completed_at).toISOString().split('T')[0];
      sessionsByDate.set(dateStr, true);
    }
  }

  // Count consecutive days backward from today
  let streak = 0;
  let currentDate = new Date();
  currentDate.setHours(23, 59, 59, 999);

  while (true) {
    const dateStr = currentDate.toISOString().split('T')[0];
    if (!sessionsByDate.has(dateStr)) {
      break;
    }
    streak++;
    currentDate.setDate(currentDate.getDate() - 1);
  }

  return streak;
}

/**
 * Validate improvement percentage - should show real improvement, not invented
 */
export function calculateHonestImprovement(sessions: PracticeSession[]): number {
  if (sessions.length < 2) return 0;

  // Divide sessions into two halves
  const mid = Math.floor(sessions.length / 2);
  const oldSessions = sessions.slice(0, mid);
  const newSessions = sessions.slice(mid);

  if (oldSessions.length === 0 || newSessions.length === 0) return 0;

  const oldAverage = oldSessions.reduce((sum, s) => sum + s.score_percentage, 0) / oldSessions.length;
  const newAverage = newSessions.reduce((sum, s) => sum + s.score_percentage, 0) / newSessions.length;

  const improvement = newAverage - oldAverage;

  // Only show significant improvements (>0%)
  return improvement > 0 ? Math.round(improvement) : 0;
}

/**
 * Create honest adaptive overview - removes fake data for new users
 */
export function createHonestAdaptiveOverview(
  original: AdaptiveOverview,
  sessions: PracticeSession[]
): AdaptiveOverview {
  if (sessions.length === 0) {
    // Brand new user - show honest empty state
    return {
      weakTopics: [],
      strongestTopics: [],
      achievements: original.achievements.filter((a) => a.earned), // Only show earned badges
      improvementPercentage: 0,
      focusMessage: 'Take your first quiz to unlock real weak-topic guidance and personalized insights.',
    };
  }

  if (sessions.length < 3) {
    // Early user - show only real signals
    return {
      weakTopics: original.weakTopics.filter((t) => t.attempts >= 2), // Only topics with 2+ attempts
      strongestTopics: original.strongestTopics.filter((t) => t.attempts >= 2),
      achievements: original.achievements.filter((a) => a.earned),
      improvementPercentage: 0, // Don't show improvement yet
      focusMessage: "Keep practicing! After a few more sessions, you'll see personalized guidance.",
    };
  }

  // User has reasonable session history - show real data
  return original;
}

/**
 * Validate home page honesty - ensure key metrics are real
 */
export function validateHomePageHonesty(params: {
  sessions: PracticeSession[];
  weakTopics: TopicInsight[];
  strongestTopic: TopicInsight | null;
  achievements: any[];
  studyInsights: StudyInsights | null;
}): {
  isHonest: boolean;
  issues: string[];
} {
  const issues: string[] = [];

  // Check weak topics
  if (params.sessions.length === 0 && params.weakTopics.length > 0) {
    issues.push('New user has invented weak topics');
  }

  if (params.sessions.length < 3 && params.weakTopics.length > 3) {
    issues.push('User with few sessions has too many weak topics');
  }

  // Check achievements
  const earnedCount = params.achievements.filter((a) => a.earned).length;
  if (params.sessions.length === 0 && earnedCount > 0) {
    issues.push('New user has earned achievements without sessions');
  }

  if (params.sessions.length === 1 && earnedCount > 1) {
    issues.push('User with one session has multiple achievements');
  }

  // Check study insights
  if (params.studyInsights && params.sessions.length === 0 && (params.studyInsights.streakDays ?? 0) > 0) {
    issues.push('New user has study streak without sessions');
  }

  return {
    isHonest: issues.length === 0,
    issues,
  };
}

/**
 * Sanitize display values to prevent misleading information
 */
export function sanitizeMetricsForDisplay(value: unknown, metricType: string): string {
  // Ensure no invented or misleading metrics are displayed
  if (value === null || value === undefined) {
    return '-';
  }

  if (typeof value === 'number') {
    if (metricType === 'percentage') {
      const num = Math.round(value);
      return `${Math.max(0, Math.min(100, num))}%`;
    }

    if (metricType === 'score') {
      return `${Math.round(Math.max(0, Math.min(100, value)))}/100`;
    }

    return String(Math.round(Math.max(0, value)));
  }

  return String(value);
}
