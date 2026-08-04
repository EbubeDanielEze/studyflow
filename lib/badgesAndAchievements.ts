import type { AchievementBadge, Difficulty, Subject } from '@/types/database';

export type BadgeCategory = 'milestone' | 'streak' | 'mastery' | 'challenge' | 'special';

export interface EnhancedAchievementBadge extends AchievementBadge {
  category: BadgeCategory;
  rarity: 'common' | 'rare' | 'epic' | 'legendary';
  points: number;
  unlockedAt?: string | null;
  prerequisites?: string[]; // IDs of badges that must be earned first
}

// Default badge definitions
export const BADGE_CATALOG: Record<string, EnhancedAchievementBadge> = {
  // Milestone badges
  'first-session': {
    id: 'first-session',
    title: 'First Step',
    description: 'Complete your first study session',
    progress: 0,
    target: 1,
    earned: false,
    category: 'milestone',
    rarity: 'common',
    points: 10,
  },
  'ten-sessions': {
    id: 'ten-sessions',
    title: 'Getting Started',
    description: 'Complete 10 study sessions',
    progress: 0,
    target: 10,
    earned: false,
    category: 'milestone',
    rarity: 'common',
    points: 25,
  },
  'fifty-sessions': {
    id: 'fifty-sessions',
    title: 'Dedicated Learner',
    description: 'Complete 50 study sessions',
    progress: 0,
    target: 50,
    earned: false,
    category: 'milestone',
    rarity: 'rare',
    points: 50,
    prerequisites: ['ten-sessions'],
  },
  'hundred-sessions': {
    id: 'hundred-sessions',
    title: 'Study Master',
    description: 'Complete 100 study sessions',
    progress: 0,
    target: 100,
    earned: false,
    category: 'milestone',
    rarity: 'epic',
    points: 100,
    prerequisites: ['fifty-sessions'],
  },

  // Streak badges
  'three-day-streak': {
    id: 'three-day-streak',
    title: 'Consistency',
    description: 'Maintain a 3-day study streak',
    progress: 0,
    target: 3,
    earned: false,
    category: 'streak',
    rarity: 'common',
    points: 15,
  },
  'seven-day-streak': {
    id: 'seven-day-streak',
    title: 'Weekly Warrior',
    description: 'Maintain a 7-day study streak',
    progress: 0,
    target: 7,
    earned: false,
    category: 'streak',
    rarity: 'rare',
    points: 40,
    prerequisites: ['three-day-streak'],
  },
  'thirty-day-streak': {
    id: 'thirty-day-streak',
    title: 'Unstoppable',
    description: 'Maintain a 30-day study streak',
    progress: 0,
    target: 30,
    earned: false,
    category: 'streak',
    rarity: 'epic',
    points: 100,
    prerequisites: ['seven-day-streak'],
  },
  'hundred-day-streak': {
    id: 'hundred-day-streak',
    title: 'Legend',
    description: 'Maintain a 100-day study streak',
    progress: 0,
    target: 100,
    earned: false,
    category: 'streak',
    rarity: 'legendary',
    points: 250,
    prerequisites: ['thirty-day-streak'],
  },

  // Mastery badges
  'perfect-score': {
    id: 'perfect-score',
    title: 'Flawless',
    description: 'Score 100% in a practice session',
    progress: 0,
    target: 1,
    earned: false,
    category: 'mastery',
    rarity: 'rare',
    points: 30,
  },
  'subject-expert-math': {
    id: 'subject-expert-math',
    title: 'Math Expert',
    description: 'Achieve 90% accuracy in Mathematics',
    progress: 0,
    target: 1,
    earned: false,
    category: 'mastery',
    rarity: 'epic',
    points: 80,
  },
  'subject-expert-english': {
    id: 'subject-expert-english',
    title: 'English Expert',
    description: 'Achieve 90% accuracy in English',
    progress: 0,
    target: 1,
    earned: false,
    category: 'mastery',
    rarity: 'epic',
    points: 80,
  },
  'five-subject-expert': {
    id: 'five-subject-expert',
    title: 'Polymath',
    description: 'Achieve 85%+ accuracy in 5 different subjects',
    progress: 0,
    target: 5,
    earned: false,
    category: 'mastery',
    rarity: 'legendary',
    points: 200,
  },

  // Challenge badges
  'speed-learner': {
    id: 'speed-learner',
    title: 'Speed Learner',
    description: 'Complete 3 sessions in one day',
    progress: 0,
    target: 3,
    earned: false,
    category: 'challenge',
    rarity: 'rare',
    points: 35,
  },
  'early-bird': {
    id: 'early-bird',
    title: 'Early Bird',
    description: 'Complete a session before 8 AM',
    progress: 0,
    target: 1,
    earned: false,
    category: 'challenge',
    rarity: 'common',
    points: 20,
  },
  'night-owl': {
    id: 'night-owl',
    title: 'Night Owl',
    description: 'Complete a session after 10 PM',
    progress: 0,
    target: 1,
    earned: false,
    category: 'challenge',
    rarity: 'common',
    points: 20,
  },

  // Special badges
  'debt-free': {
    id: 'debt-free',
    title: 'Debt Free',
    description: 'Clear all weak topics in a subject',
    progress: 0,
    target: 1,
    earned: false,
    category: 'special',
    rarity: 'epic',
    points: 120,
  },
  'comeback-kid': {
    id: 'comeback-kid',
    title: 'Comeback Kid',
    description: 'Improve from below 50% to above 75% accuracy',
    progress: 0,
    target: 1,
    earned: false,
    category: 'special',
    rarity: 'epic',
    points: 90,
  },
};

export function getBadgeIcon(badgeId: string): string {
  // Map badge IDs to icon types - these can be rendered with lucide
  const iconMap: Record<string, string> = {
    'first-session': '🎓',
    'ten-sessions': '⭐',
    'fifty-sessions': '✨',
    'hundred-sessions': '👑',
    'three-day-streak': '🔥',
    'seven-day-streak': '🚀',
    'thirty-day-streak': '💎',
    'hundred-day-streak': '🏆',
    'perfect-score': '💯',
    'subject-expert-math': '🧮',
    'subject-expert-english': '📖',
    'five-subject-expert': '🌟',
    'speed-learner': '⚡',
    'early-bird': '🌅',
    'night-owl': '🌙',
    'debt-free': '✅',
    'comeback-kid': '🎯',
  };
  return iconMap[badgeId] || '🏅';
}

export function getBadgeColor(rarity: EnhancedAchievementBadge['rarity']): string {
  const colorMap: Record<EnhancedAchievementBadge['rarity'], string> = {
    common: '#94A3B8', // gray
    rare: '#3B82F6', // blue
    epic: '#A855F7', // purple
    legendary: '#F59E0B', // amber
  };
  return colorMap[rarity];
}

export function getBadgeBackgroundColor(rarity: EnhancedAchievementBadge['rarity']): string {
  const colorMap: Record<EnhancedAchievementBadge['rarity'], string> = {
    common: '#E2E8F0',
    rare: '#DBEAFE',
    epic: '#F3E8FF',
    legendary: '#FEF3C7',
  };
  return colorMap[rarity];
}

/**
 * Calculate total badge points earned
 */
export function calculateTotalBadgePoints(badges: EnhancedAchievementBadge[]): number {
  return badges.filter((b) => b.earned).reduce((sum, b) => sum + b.points, 0);
}

/**
 * Get badges by category
 */
export function getBadgesByCategory(
  badges: EnhancedAchievementBadge[],
  category: BadgeCategory
): EnhancedAchievementBadge[] {
  return badges.filter((b) => b.category === category);
}

/**
 * Get recommended next badges to earn
 */
export function getRecommendedBadges(
  badges: EnhancedAchievementBadge[],
  limit: number = 3
): EnhancedAchievementBadge[] {
  const earnedIds = new Set(badges.filter((b) => b.earned).map((b) => b.id));

  const recommended = badges
    .filter((b) => !b.earned)
    .filter((b) => {
      // Check if prerequisites are met
      if (!b.prerequisites || b.prerequisites.length === 0) return true;
      return b.prerequisites.every((prereqId) => earnedIds.has(prereqId));
    })
    .sort((a, b) => {
      // Sort by progress (highest first) and then by rarity
      const rarityOrder = { common: 0, rare: 1, epic: 2, legendary: 3 };
      if (a.progress !== b.progress) return b.progress - a.progress;
      return rarityOrder[b.rarity] - rarityOrder[a.rarity];
    })
    .slice(0, limit);

  return recommended;
}

/**
 * Check if a badge should be awarded based on current stats
 */
export function checkBadgeEligibility(
  badgeId: string,
  currentMetric: number,
  earnedBadgeIds: Set<string>
): boolean {
  const badge = BADGE_CATALOG[badgeId];
  if (!badge) return false;

  // Check prerequisites
  if (badge.prerequisites) {
    for (const prereqId of badge.prerequisites) {
      if (!earnedBadgeIds.has(prereqId)) {
        return false;
      }
    }
  }

  return currentMetric >= badge.target;
}
