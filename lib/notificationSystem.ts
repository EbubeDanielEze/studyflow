import type { Subject } from '@/types/database';

export type NotificationType =
  | 'milestone'
  | 'streak'
  | 'weak_topic'
  | 'achievement'
  | 'challenge'
  | 'planner'
  | 'reminder'
  | 'system'
  | 'content';

export type NotificationAction = 'view' | 'dismiss' | 'snooze' | 'complete';

export interface NotificationItem {
  id: string;
  type: NotificationType;
  title: string;
  body: string;
  icon?: string;
  tone: 'info' | 'success' | 'warning' | 'error';
  actionLabel?: string;
  actionRoute?: string;
  createdAt: string;
  readAt?: string | null;
  actionTakenAt?: string | null;
  actionType?: NotificationAction | null;
  priority: 'low' | 'normal' | 'high';
  tags: string[]; // For grouping and filtering: 'today', 'weak_topics', 'achievements', etc.
}

export interface NotificationHistory {
  total: number;
  unread: number;
  items: NotificationItem[];
}

export interface InboxSummary {
  unreadCount: number;
  todayCount: number;
  thisWeekCount: number;
  highPriorityCount: number;
  categories: Record<NotificationType, number>;
}

/**
 * Generate notification for weak topic detection
 */
export function generateWeakTopicNotification(
  topic: string,
  subject: Subject,
  missedCount: number,
  accuracy: number
): NotificationItem {
  return {
    id: `weak-${topic}-${Date.now()}`,
    type: 'weak_topic',
    title: `Weak area detected: ${topic}`,
    body: `You've missed ${missedCount} questions in ${topic}. Try focused practice to improve your accuracy (currently ${Math.round(accuracy)}%).`,
    tone: 'warning',
    actionLabel: 'Review weak area',
    actionRoute: `/weak-notes?subject=${subject}&topic=${encodeURIComponent(topic)}`,
    createdAt: new Date().toISOString(),
    priority: 'high',
    tags: ['today', 'weak_topics', subject],
  };
}

/**
 * Generate notification for streak milestone
 */
export function generateStreakNotification(streakDays: number): NotificationItem {
  const milestones = [
    { days: 3, title: '3-Day Streak! 🔥', message: "You're building momentum!" },
    { days: 7, title: '1-Week Streak! 🚀', message: 'Weekly consistency unlocked!' },
    { days: 14, title: '2-Week Streak! ⚡', message: 'Impressive commitment!' },
    { days: 30, title: '1-Month Streak! 💎', message: 'You are unstoppable!' },
    { days: 100, title: '100-Day Streak! 👑', message: 'You are a legend!' },
  ];

  const milestone = milestones.reverse().find((m) => streakDays % m.days === 0 && streakDays >= m.days);

  if (milestone) {
    return {
      id: `streak-${streakDays}-${Date.now()}`,
      type: 'streak',
      title: milestone.title,
      body: milestone.message,
      tone: 'success',
      actionLabel: 'View achievements',
      actionRoute: '/(tabs)/progress',
      createdAt: new Date().toISOString(),
      priority: 'high',
      tags: ['today', 'achievements'],
    };
  }

  // Fallback for regular streak notification
  return {
    id: `streak-${streakDays}-${Date.now()}`,
    type: 'streak',
    title: `${streakDays}-day study streak`,
    body: 'Keep up the great work!',
    tone: 'success',
    createdAt: new Date().toISOString(),
    priority: 'normal',
    tags: ['today'],
  };
}

/**
 * Generate notification for achievement/badge earned
 */
export function generateAchievementNotification(
  badgeTitle: string,
  badgePoints: number
): NotificationItem {
  return {
    id: `badge-${badgeTitle}-${Date.now()}`,
    type: 'achievement',
    title: `🏅 ${badgeTitle} unlocked!`,
    body: `You earned ${badgePoints} points for achieving this milestone.`,
    tone: 'success',
    actionLabel: 'View achievements',
    actionRoute: '/(tabs)/progress?tab=achievements',
    createdAt: new Date().toISOString(),
    priority: 'high',
    tags: ['today', 'achievements'],
  };
}

/**
 * Generate notification for challenge update
 */
export function generateChallengeNotification(
  challengeTitle: string,
  progress: number,
  target: number
): NotificationItem {
  const percentage = Math.round((progress / target) * 100);
  const isComplete = progress >= target;

  return {
    id: `challenge-${challengeTitle}-${Date.now()}`,
    type: 'challenge',
    title: isComplete ? `✅ ${challengeTitle} completed!` : `📊 ${challengeTitle}`,
    body: isComplete
      ? `You've completed today's challenge!`
      : `Progress: ${progress}/${target} (${percentage}% complete)`,
    tone: isComplete ? 'success' : 'info',
    actionLabel: 'View challenges',
    actionRoute: '/challenges',
    createdAt: new Date().toISOString(),
    priority: isComplete ? 'high' : 'normal',
    tags: ['today', 'challenges'],
  };
}

/**
 * Generate notification for planner updates
 */
export function generatePlannerNotification(
  action: 'exam-date-approaching' | 'study-goal-reminder' | 'daily-goal-complete' | 'weekly-goal-complete'
): NotificationItem {
  const configs: Record<string, { title: string; body: string; tone: NotificationItem['tone']; priority: NotificationItem['priority'] }> = {
    'exam-date-approaching': {
      title: '📅 Exam approaching',
      body: 'Your exam date is coming up. Review your study plan to stay on track.',
      tone: 'warning',
      priority: 'high',
    },
    'study-goal-reminder': {
      title: '⏰ Daily study reminder',
      body: 'Time to focus on your studies. Your next session is ready to go!',
      tone: 'info',
      priority: 'normal',
    },
    'daily-goal-complete': {
      title: '✅ Daily goal complete!',
      body: "Great job! You've hit today's study target.",
      tone: 'success',
      priority: 'normal',
    },
    'weekly-goal-complete': {
      title: '🎯 Weekly goal complete!',
      body: 'Excellent progress this week. Keep the momentum going!',
      tone: 'success',
      priority: 'high',
    },
  };

  const config = configs[action];
  return {
    id: `planner-${action}-${Date.now()}`,
    type: 'planner',
    ...config,
    actionLabel: 'View planner',
    actionRoute: '/planner',
    createdAt: new Date().toISOString(),
    tags: ['today', 'planner'],
  };
}

/**
 * Generate system notification
 */
export function generateSystemNotification(
  title: string,
  body: string,
  tone: NotificationItem['tone'] = 'info'
): NotificationItem {
  return {
    id: `system-${Date.now()}`,
    type: 'system',
    title,
    body,
    tone,
    createdAt: new Date().toISOString(),
    priority: tone === 'error' ? 'high' : 'normal',
    tags: ['system'],
  };
}

/**
 * Calculate notification summary
 */
export function calculateNotificationSummary(items: NotificationItem[]): InboxSummary {
  const now = new Date();
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate()).toISOString();
  const weekAgo = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000).toISOString();

  const categories: Record<NotificationType, number> = {
    milestone: 0,
    streak: 0,
    weak_topic: 0,
    achievement: 0,
    challenge: 0,
    planner: 0,
    reminder: 0,
    system: 0,
    content: 0,
  };

  let unreadCount = 0;
  let todayCount = 0;
  let thisWeekCount = 0;
  let highPriorityCount = 0;

  for (const item of items) {
    if (!item.readAt) unreadCount++;
    if (item.createdAt >= today) todayCount++;
    if (item.createdAt >= weekAgo) thisWeekCount++;
    if (item.priority === 'high') highPriorityCount++;

    categories[item.type]++;
  }

  return {
    unreadCount,
    todayCount,
    thisWeekCount,
    highPriorityCount,
    categories,
  };
}

/**
 * Group notifications by date
 */
export function groupNotificationsByDate(items: NotificationItem[]): Record<string, NotificationItem[]> {
  const grouped: Record<string, NotificationItem[]> = {};

  for (const item of items) {
    const date = item.createdAt.split('T')[0]; // YYYY-MM-DD format
    if (!grouped[date]) {
      grouped[date] = [];
    }
    grouped[date].push(item);
  }

  // Sort by date descending
  const sorted: Record<string, NotificationItem[]> = {};
  Object.keys(grouped)
    .sort()
    .reverse()
    .forEach((date) => {
      sorted[date] = grouped[date];
    });

  return sorted;
}

/**
 * Filter notifications by tag
 */
export function filterNotificationsByTag(items: NotificationItem[], tag: string): NotificationItem[] {
  return items.filter((item) => item.tags.includes(tag));
}

/**
 * Get high-priority notifications for urgent display
 */
export function getHighPriorityNotifications(items: NotificationItem[], limit: number = 5): NotificationItem[] {
  return items
    .filter((item) => item.priority === 'high' || (item.priority === 'normal' && !item.readAt))
    .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime())
    .slice(0, limit);
}
