import type { Subject } from '@/types/database';

export type PremiumFeature =
  | 'advanced-analytics'
  | 'smart-study-plan'
  | 'priority-support'
  | 'offline-sync'
  | 'export-progress'
  | 'study-insights'
  | 'focus-recommendations'
  | 'achievement-sharing';

export interface PremiumStatus {
  isPremium: boolean;
  expiresAt: string | null;
  unlockedFeatures: PremiumFeature[];
  purchasedAt: string | null;
}

export interface PremiumEntitlement {
  id: string;
  feature: PremiumFeature;
  label: string;
  description: string;
  icon: string;
  category: 'analytics' | 'planning' | 'support' | 'sharing';
  isPremium: boolean;
}

// Define all premium features and their properties
export const PREMIUM_FEATURES: Record<PremiumFeature, PremiumEntitlement> = {
  'advanced-analytics': {
    id: 'advanced-analytics',
    feature: 'advanced-analytics',
    label: 'Advanced Analytics',
    description: 'Deeper insights into your study patterns and performance trends',
    icon: '📊',
    category: 'analytics',
    isPremium: true,
  },
  'smart-study-plan': {
    id: 'smart-study-plan',
    feature: 'smart-study-plan',
    label: 'AI-Powered Study Plans',
    description: 'Personalized study recommendations based on your weak topics',
    icon: '🎯',
    category: 'planning',
    isPremium: true,
  },
  'priority-support': {
    id: 'priority-support',
    feature: 'priority-support',
    label: 'Priority Support',
    description: 'Get faster responses to your feedback and bug reports',
    icon: '⚡',
    category: 'support',
    isPremium: true,
  },
  'offline-sync': {
    id: 'offline-sync',
    feature: 'offline-sync',
    label: 'Offline Sync',
    description: 'Seamlessly sync your progress across devices offline first',
    icon: '🔄',
    category: 'analytics',
    isPremium: true,
  },
  'export-progress': {
    id: 'export-progress',
    feature: 'export-progress',
    label: 'Export Progress',
    description: 'Download your study data and progress reports as PDF or CSV',
    icon: '📥',
    category: 'sharing',
    isPremium: true,
  },
  'study-insights': {
    id: 'study-insights',
    feature: 'study-insights',
    label: 'Study Insights',
    description: 'Weekly and monthly study insights with actionable recommendations',
    icon: '💡',
    category: 'analytics',
    isPremium: true,
  },
  'focus-recommendations': {
    id: 'focus-recommendations',
    feature: 'focus-recommendations',
    label: 'Smart Focus Recommendations',
    description: 'AI-driven topic prioritization based on exam patterns',
    icon: '🧠',
    category: 'planning',
    isPremium: true,
  },
  'achievement-sharing': {
    id: 'achievement-sharing',
    feature: 'achievement-sharing',
    label: 'Share Achievements',
    description: 'Share your badges and streaks with friends',
    icon: '🏆',
    category: 'sharing',
    isPremium: true,
  },
};

// Free features (these are always available)
export const FREE_FEATURES: PremiumEntitlement[] = [
  {
    id: 'questions-bank',
    feature: 'advanced-analytics',
    label: 'Complete Questions Bank',
    description: 'Access to thousands of past exam questions',
    icon: '📚',
    category: 'analytics',
    isPremium: false,
  },
  {
    id: 'mock-exams',
    feature: 'advanced-analytics',
    label: 'Timed Mock Exams',
    description: 'Full-length practice exams with real-time feedback',
    icon: '⏱️',
    category: 'analytics',
    isPremium: false,
  },
  {
    id: 'lessons',
    feature: 'advanced-analytics',
    label: 'Comprehensive Lessons',
    description: 'Structured lessons across all subjects',
    icon: '📖',
    category: 'analytics',
    isPremium: false,
  },
  {
    id: 'weak-topics',
    feature: 'advanced-analytics',
    label: 'Weak Topic Detection',
    description: 'Automatic identification of areas needing improvement',
    icon: '⚠️',
    category: 'analytics',
    isPremium: false,
  },
  {
    id: 'offline',
    feature: 'advanced-analytics',
    label: 'Complete Offline Support',
    description: 'Study without internet anywhere, anytime',
    icon: '📱',
    category: 'analytics',
    isPremium: false,
  },
];

/**
 * Check if a feature is available for the current user
 */
export function isFeatureAvailable(
  feature: PremiumFeature,
  premiumStatus: PremiumStatus | null
): boolean {
  if (!premiumStatus) {
    return false; // Feature requires premium
  }

  if (!premiumStatus.isPremium) {
    return false; // User doesn't have premium
  }

  // Check if premium subscription is expired
  if (premiumStatus.expiresAt) {
    const expirationDate = new Date(premiumStatus.expiresAt);
    if (expirationDate < new Date()) {
      return false; // Subscription expired
    }
  }

  // Check if user has this specific feature unlocked
  return premiumStatus.unlockedFeatures.includes(feature);
}

/**
 * Get premium status from user preferences
 */
export function getPremiumStatus(userPreferences: any): PremiumStatus | null {
  if (!userPreferences) return null;

  // This would come from a real payment provider (Stripe, RevenueCat, etc.)
  // For now, this is a placeholder structure
  return {
    isPremium: userPreferences.is_premium ?? false,
    expiresAt: userPreferences.premium_expires_at ?? null,
    unlockedFeatures: userPreferences.premium_features ?? [],
    purchasedAt: userPreferences.premium_purchased_at ?? null,
  };
}

/**
 * Get premium features organized by category
 */
export function getPremiumFeaturesByCategory(
  category: PremiumEntitlement['category']
): PremiumEntitlement[] {
  return Object.values(PREMIUM_FEATURES).filter((f) => f.category === category);
}

/**
 * Get upgrade message for a feature
 */
export function getFeatureUpgradeMessage(feature: PremiumFeature): string {
  const featureInfo = PREMIUM_FEATURES[feature];
  return `Unlock ${featureInfo.label} with StudyFlow Plus to access ${featureInfo.description.toLowerCase()}.`;
}

/**
 * Calculate premium trial eligibility
 */
export function isEligibleForTrial(userCreatedAt: string): boolean {
  const createdDate = new Date(userCreatedAt);
  const now = new Date();
  const daysActive = Math.floor((now.getTime() - createdDate.getTime()) / (1000 * 60 * 60 * 24));

  // Only new users (< 7 days) are eligible for trial
  return daysActive <= 7;
}

/**
 * Generate upgrade prompt based on user behavior
 */
export function generateUpgradePrompt(
  sessionCount: number,
  streakDays: number,
  weakTopicsCount: number
): {
  shouldPrompt: boolean;
  title: string;
  message: string;
  feature: PremiumFeature | null;
} {
  // Prompt after user completes 5 sessions and has weak topics
  if (sessionCount >= 5 && weakTopicsCount > 0) {
    return {
      shouldPrompt: true,
      title: 'Upgrade to Focus Better',
      message: 'Get AI-powered recommendations to tackle your weak topics faster',
      feature: 'smart-study-plan',
    };
  }

  // Prompt after maintaining a 3-day streak
  if (streakDays >= 3) {
    return {
      shouldPrompt: true,
      title: 'Unlock Premium Analytics',
      message: 'See detailed insights about your study patterns and progress',
      feature: 'study-insights',
    };
  }

  // Prompt after 10 sessions
  if (sessionCount >= 10) {
    return {
      shouldPrompt: true,
      title: 'Go Premium',
      message: 'Get advanced features to optimize your exam preparation',
      feature: 'advanced-analytics',
    };
  }

  return {
    shouldPrompt: false,
    title: '',
    message: '',
    feature: null,
  };
}

/**
 * Compare free vs premium features for marketing
 */
export function getFeatureComparison(): {
  free: PremiumEntitlement[];
  premium: PremiumEntitlement[];
} {
  return {
    free: FREE_FEATURES,
    premium: Object.values(PREMIUM_FEATURES),
  };
}

/**
 * Validate premium status (check expiration, subscription validity)
 */
export function validatePremiumStatus(status: PremiumStatus): {
  isValid: boolean;
  issues: string[];
} {
  const issues: string[] = [];

  if (!status.isPremium) {
    return { isValid: false, issues: ['User does not have premium'] };
  }

  if (status.expiresAt) {
    const expirationDate = new Date(status.expiresAt);
    if (expirationDate < new Date()) {
      issues.push('Premium subscription has expired');
    }
  }

  if (!status.unlockedFeatures || status.unlockedFeatures.length === 0) {
    issues.push('No premium features unlocked');
  }

  return {
    isValid: issues.length === 0,
    issues,
  };
}
