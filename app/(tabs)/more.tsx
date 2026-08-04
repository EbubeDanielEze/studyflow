import { useCallback, useMemo, useState } from 'react';
import { Alert, Image, ScrollView, StyleSheet, Text, TouchableOpacity, View, useColorScheme, useWindowDimensions } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { LinearGradient } from 'expo-linear-gradient';
import { useFocusEffect, useRouter } from 'expo-router';
import {
  ArrowRight,
  Bell,
  BookMarked,
  Calculator,
  CalendarDays,
  CircleHelp,
  Compass,
  Map,
  MessageSquareQuote,
  Medal,
  PieChart,
  Search,
  Settings,
  Sparkles,
  Target,
  TrendingUp,
  NotebookPen,
} from 'lucide-react-native';
import { getAppPreferences, getCustomPages } from '@/lib/repository';
import { resolveCmsIcon } from '@/components/cms/CmsIcon';
import type { AppPreferences, CustomPage } from '@/types/database';

const MORE_ITEMS = [
  {
    title: 'Inbox',
    description: 'See live alerts built from your real progress, streak, weak topics, and planner state.',
    icon: Bell,
    color: '#2563EB',
    background: '#DBEAFE',
    route: '/inbox',
    group: 'core',
  },
  {
    title: 'Search',
    description: 'Search lessons, flashcards, questions, and CMS pages from one place.',
    icon: Search,
    color: '#2563EB',
    background: '#DBEAFE',
    route: '/search',
    group: 'core',
  },
  {
    title: 'Progress',
    description: 'See streaks, results, and score trends.',
    icon: TrendingUp,
    color: '#2563EB',
    background: '#DBEAFE',
    route: '/progress',
    group: 'core',
  },
  {
    title: 'Study Planner',
    description: 'Set your exam date, study rhythm, and daily revision direction.',
    icon: CalendarDays,
    color: '#EA580C',
    background: '#FFEDD5',
    route: '/planner',
    group: 'core',
  },
  {
    title: 'Calculator',
    description: 'Open the built-in calculator with scientific symbols.',
    icon: Calculator,
    color: '#D97706',
    background: '#FEF3C7',
    route: '/calculator',
    group: 'core',
  },
  {
    title: 'Flashcards',
    description: 'Flip through quick revision cards offline.',
    icon: BookMarked,
    color: '#7C3AED',
    background: '#F3E8FF',
    route: '/flashcards',
    group: 'core',
  },
  {
    title: 'Challenges',
    description: 'Take on daily and weekly study missions built from your progress.',
    icon: Target,
    color: '#16A34A',
    background: '#DCFCE7',
    route: '/challenges',
    group: 'core',
  },
  {
    title: 'Learning Map',
    description: 'See your guided path from study habit to mock readiness.',
    icon: Map,
    color: '#2563EB',
    background: '#DBEAFE',
    route: '/learning-map',
    group: 'core',
  },
  {
    title: 'Study Balance',
    description: 'See whether your recent rhythm is leaning toward study preparation or answered practice.',
    icon: PieChart,
    color: '#0F766E',
    background: '#CCFBF1',
    route: '/study-balance',
    group: 'core',
  },
  {
    title: 'Settings',
    description: 'Adjust profile, theme, and app behavior.',
    icon: Settings,
    color: '#4F46E5',
    background: '#E0E7FF',
    route: '/settings',
    group: 'support',
  },
  {
    title: 'About',
    description: 'Learn how the app works and handles your study data.',
    icon: CircleHelp,
    color: '#0891B2',
    background: '#CFFAFE',
    route: '/about',
    group: 'support',
  },
  {
    title: 'Feedback',
    description: 'Share bugs, ideas, and content requests directly from inside the app.',
    icon: MessageSquareQuote,
    color: '#DC2626',
    background: '#FEE2E2',
    route: '/feedback',
    group: 'support',
  },
] as const;

export default function MoreScreen() {
  const router = useRouter();
  const { width } = useWindowDimensions();
  const [preferences, setPreferences] = useState<AppPreferences | null>(null);
  const [customPages, setCustomPages] = useState<CustomPage[]>([]);
  const systemScheme = useColorScheme();

  useFocusEffect(
    useCallback(() => {
      void (async () => {
        try {
          const [prefs, pages] = await Promise.all([
            getAppPreferences(),
            getCustomPages({ placement: 'more', publishedOnly: true, navigationOnly: true }),
          ]);
          setPreferences(prefs);
          setCustomPages(pages);
        } catch {
          Alert.alert('More unavailable', 'This menu could not be loaded. Check your connection and try again.');
        }
      })();
    }, [])
  );

  const resolvedTheme =
    preferences?.theme_preference === 'system'
      ? systemScheme === 'dark'
        ? 'dark'
        : 'light'
      : preferences?.theme_preference;
  const isDark = resolvedTheme === 'dark';
  const isCompact = width <= 390;
  const isNarrow = width <= 360;
  const colors = isDark
    ? {
        screen: '#07111F',
        card: '#101A2C',
        cardSoft: '#162235',
        text: '#F8FAFC',
        muted: '#94A3B8',
        border: '#22314A',
        accent: '#60A5FA',
      }
    : {
        screen: '#EAF0F8',
        card: '#FFFFFF',
        cardSoft: '#F8FAFC',
        text: '#0F172A',
        muted: '#64748B',
        border: '#D9E2EC',
        accent: '#2563EB',
      };

  const visibleItems = MORE_ITEMS.filter((item) => {
    if (item.title === 'Search') return true;
    if (item.title === 'Progress') return preferences?.feature_show_progress ?? true;
    if (item.title === 'Study Planner') return preferences?.feature_show_planner ?? true;
    if (item.title === 'Calculator') return preferences?.feature_show_calculator ?? true;
    if (item.title === 'Flashcards') return preferences?.feature_show_flashcards ?? true;
    if (item.title === 'About') return preferences?.feature_show_about ?? true;
    if (item.title === 'Feedback') return preferences?.feature_show_feedback ?? true;
    return true;
  });

  const coreItems = visibleItems.filter((item) => item.group === 'core');
  const supportItems = visibleItems.filter((item) => item.group === 'support');
  const quickSpotlight = coreItems.slice(0, 2);
  const customPlacements = useMemo(() => Array.from(new Set(customPages.map((page) => page.placement))), [customPages]);
  const displayName = preferences?.display_name?.trim() || 'Scholar';
  const initials = displayName
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part.charAt(0).toUpperCase())
    .join('');
  const workspaceItems = [
    {
      title: 'Review',
      description: 'Re-open revision material and weak-question recovery loops.',
      icon: Target,
      color: '#2563EB',
      background: '#DBEAFE',
      route: '/review',
    },
    {
      title: 'Weak Notes',
      description: 'See the notes you linked to weak topics and missed concepts.',
      icon: NotebookPen,
      color: '#7C3AED',
      background: '#F3E8FF',
      route: '/weak-notes',
    },
    {
      title: 'Achievements',
      description: 'Check your unlocked wins, streak rewards, and progress badges.',
      icon: Medal,
      color: '#D97706',
      background: '#FEF3C7',
      route: '/progress',
    },
  ];

  return (
    <SafeAreaView style={[styles.safe, { backgroundColor: colors.screen }]}>
      <ScrollView style={styles.scroll} contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false}>
        <LinearGradient colors={['#08101F', '#14315E', '#2563EB']} style={[styles.hero, isCompact && styles.heroCompact]}>
          <View style={styles.heroTopRow}>
            <View style={styles.heroBadge}>
              <Sparkles size={14} color="#F8FAFC" strokeWidth={2.2} />
              <Text style={styles.heroBadgeText}>Explore more</Text>
            </View>
            <TouchableOpacity style={styles.heroIconBtn} onPress={() => router.push('/settings')} activeOpacity={0.88}>
              <Settings size={18} color="#FFFFFF" strokeWidth={2.2} />
            </TouchableOpacity>
          </View>

          <Text style={[styles.heroTitle, isCompact && styles.heroTitleCompact]}>Everything that supports your study flow lives here</Text>
          <Text style={styles.heroSub}>
            Tools, planning, extra pages, and support surfaces stay organised here so the main tabs can stay focused on learning.
          </Text>

          <View style={[styles.heroStatsRow, isCompact && styles.heroStatsRowCompact]}>
            <View style={styles.heroStatCard}>
              <Text style={styles.heroStatValue}>{coreItems.length}</Text>
              <Text style={styles.heroStatLabel}>Study tools</Text>
            </View>
            <View style={styles.heroStatCard}>
              <Text style={styles.heroStatValue}>{customPages.length}</Text>
              <Text style={styles.heroStatLabel}>Custom pages</Text>
            </View>
            <View style={styles.heroStatCard}>
              <Text style={styles.heroStatValue}>{supportItems.length}</Text>
              <Text style={styles.heroStatLabel}>Support links</Text>
            </View>
          </View>

          <View style={[styles.heroActionRow, isCompact && styles.heroActionRowCompact]}>
            {quickSpotlight.map((item) => {
              const Icon = item.icon;
              return (
                <TouchableOpacity
                  key={item.title}
                  style={styles.heroActionCard}
                  onPress={() => router.push(item.route as any)}
                  activeOpacity={0.88}
                >
                  <View style={[styles.heroActionIcon, { backgroundColor: item.background }]}>
                    <Icon size={18} color={item.color} strokeWidth={2.2} />
                  </View>
                  <View style={styles.heroActionBody}>
                    <Text numberOfLines={1} style={styles.heroActionTitle}>{item.title}</Text>
                    <Text numberOfLines={2} style={styles.heroActionText}>{item.description}</Text>
                  </View>
                </TouchableOpacity>
              );
            })}
          </View>
        </LinearGradient>

        <View style={styles.content}>
          <View style={[styles.sectionCard, { backgroundColor: colors.card, borderColor: colors.border }]}>
            <View style={[styles.sectionHeader, isNarrow && styles.sectionHeaderCompact]}>
              <View style={styles.sectionTitleWrap}>
                <View style={[styles.sectionIcon, { backgroundColor: 'rgba(37,99,235,0.12)' }]}>
                  <Compass size={16} color={colors.accent} strokeWidth={2.2} />
                </View>
                <View style={styles.sectionTextWrap}>
                  <Text numberOfLines={1} style={[styles.sectionTitle, { color: colors.text }]}>Study tools</Text>
                  <Text numberOfLines={2} style={[styles.sectionSub, { color: colors.muted }]}>Fast access to utility screens that support revision and practice.</Text>
                </View>
              </View>
            </View>

            <View style={styles.itemStack}>
              {coreItems.map((item) => {
                const Icon = item.icon;
                return (
                  <TouchableOpacity
                    key={item.title}
                    style={[styles.itemCard, { backgroundColor: colors.cardSoft, borderColor: colors.border }]}
                    onPress={() => router.push(item.route as any)}
                    activeOpacity={0.88}
                  >
                    <View style={[styles.itemIcon, { backgroundColor: item.background }]}>
                      <Icon size={18} color={item.color} strokeWidth={2.2} />
                    </View>
                    <View style={styles.itemBody}>
                      <Text numberOfLines={1} style={[styles.itemTitle, { color: colors.text }]}>{item.title}</Text>
                      <Text numberOfLines={2} style={[styles.itemText, { color: colors.muted }]}>{item.description}</Text>
                    </View>
                    <ArrowRight size={18} color={colors.muted} strokeWidth={2.2} />
                  </TouchableOpacity>
                );
              })}
            </View>
          </View>

          <View style={[styles.sectionCard, { backgroundColor: colors.card, borderColor: colors.border }]}>
            <View style={[styles.sectionHeader, isNarrow && styles.sectionHeaderCompact]}>
              <View style={styles.sectionTitleWrap}>
                <View style={[styles.sectionIcon, { backgroundColor: 'rgba(124,58,237,0.12)' }]}>
                  <Sparkles size={16} color="#7C3AED" strokeWidth={2.2} />
                </View>
                <View style={styles.sectionTextWrap}>
                  <Text numberOfLines={1} style={[styles.sectionTitle, { color: colors.text }]}>Custom pages</Text>
                  <Text numberOfLines={3} style={[styles.sectionSub, { color: colors.muted }]}>Published CMS pages appear here when they are meant to be learner-facing.</Text>
                </View>
              </View>
              {customPlacements.length > 0 ? (
                <View style={[styles.sectionPill, { backgroundColor: colors.cardSoft, borderColor: colors.border }]}>
                  <Text style={[styles.sectionPillText, { color: colors.text }]}>{customPlacements.length} placements</Text>
                </View>
              ) : null}
            </View>

            {customPages.length > 0 ? (
              <View style={styles.itemStack}>
                {customPages.map((page) => {
                  const Icon = resolveCmsIcon(page.icon);
                  return (
                    <TouchableOpacity
                      key={page.id}
                      style={[styles.itemCard, { backgroundColor: colors.cardSoft, borderColor: colors.border }]}
                      onPress={() => router.push(`/pages/${page.slug}` as any)}
                      activeOpacity={0.88}
                    >
                      <View style={[styles.itemIcon, { backgroundColor: '#DBEAFE' }]}>
                        <Icon size={18} color="#1D4ED8" strokeWidth={2.2} />
                      </View>
                      <View style={styles.itemBody}>
                        <Text numberOfLines={1} style={[styles.itemTitle, { color: colors.text }]}>{page.title}</Text>
                        <Text numberOfLines={2} style={[styles.itemText, { color: colors.muted }]}>{page.summary}</Text>
                      </View>
                      <ArrowRight size={18} color={colors.muted} strokeWidth={2.2} />
                    </TouchableOpacity>
                  );
                })}
              </View>
            ) : (
              <View style={[styles.emptyCard, { backgroundColor: colors.cardSoft, borderColor: colors.border }]}>
                <Text style={[styles.emptyTitle, { color: colors.text }]}>No extra pages yet</Text>
                <Text numberOfLines={4} style={[styles.emptyText, { color: colors.muted }]}>
                  When the team publishes learner-facing CMS pages into this area, they will show up here automatically.
                </Text>
              </View>
            )}
          </View>

          <View style={[styles.sectionCard, { backgroundColor: colors.card, borderColor: colors.border }]}>
            <View style={[styles.sectionHeader, isNarrow && styles.sectionHeaderCompact]}>
              <View style={styles.sectionTitleWrap}>
                <View style={[styles.sectionIcon, { backgroundColor: 'rgba(234,88,12,0.12)' }]}>
                  <CircleHelp size={16} color="#EA580C" strokeWidth={2.2} />
                </View>
                <View style={styles.sectionTextWrap}>
                  <Text numberOfLines={1} style={[styles.sectionTitle, { color: colors.text }]}>Support and account</Text>
                  <Text numberOfLines={3} style={[styles.sectionSub, { color: colors.muted }]}>Everything that keeps the app understandable, configurable, and responsive.</Text>
                </View>
              </View>
            </View>

            <View style={styles.itemStack}>
              {supportItems.map((item) => {
                const Icon = item.icon;
                return (
                  <TouchableOpacity
                    key={item.title}
                    style={[styles.itemCard, { backgroundColor: colors.cardSoft, borderColor: colors.border }]}
                    onPress={() => router.push(item.route as any)}
                    activeOpacity={0.88}
                  >
                    <View style={[styles.itemIcon, { backgroundColor: item.background }]}>
                      <Icon size={18} color={item.color} strokeWidth={2.2} />
                    </View>
                    <View style={styles.itemBody}>
                      <Text numberOfLines={1} style={[styles.itemTitle, { color: colors.text }]}>{item.title}</Text>
                      <Text numberOfLines={2} style={[styles.itemText, { color: colors.muted }]}>{item.description}</Text>
                    </View>
                    <ArrowRight size={18} color={colors.muted} strokeWidth={2.2} />
                  </TouchableOpacity>
                );
              })}
            </View>
          </View>

          <View style={[styles.sectionCard, { backgroundColor: colors.card, borderColor: colors.border }]}>
            <View style={[styles.sectionHeader, isNarrow && styles.sectionHeaderCompact]}>
              <View style={styles.sectionTitleWrap}>
                <View style={[styles.sectionIcon, { backgroundColor: 'rgba(22,163,74,0.12)' }]}>
                  <Compass size={16} color="#16A34A" strokeWidth={2.2} />
                </View>
                <View style={styles.sectionTextWrap}>
                  <Text numberOfLines={1} style={[styles.sectionTitle, { color: colors.text }]}>Workspace</Text>
                  <Text numberOfLines={3} style={[styles.sectionSub, { color: colors.muted }]}>The same extra controls and utility surfaces that desktop keeps in the sidebar.</Text>
                </View>
              </View>
            </View>

            <View style={[styles.proCard, { backgroundColor: colors.cardSoft, borderColor: colors.border }]}>
              <Text style={styles.proTitle}>StudyFlow Plus</Text>
              <Text style={[styles.proText, { color: colors.muted }]}>Unlock deeper analytics, focus plans, and richer exam guidance.</Text>
              <TouchableOpacity style={styles.proButton} onPress={() => router.push('/upgrade')} activeOpacity={0.88}>
                <Text style={styles.proButtonText}>Upgrade</Text>
              </TouchableOpacity>
            </View>

            <TouchableOpacity style={[styles.profileCard, { backgroundColor: colors.cardSoft, borderColor: colors.border }]} onPress={() => router.push('/settings')} activeOpacity={0.88}>
              <View style={styles.profileAvatarWrap}>
                {preferences?.profile_image_uri ? <Image source={{ uri: preferences.profile_image_uri }} style={styles.profileAvatarImage} /> : <Text style={styles.profileAvatarText}>{initials || 'S'}</Text>}
              </View>
              <View style={{ flex: 1, minWidth: 0 }}>
                <Text numberOfLines={1} style={[styles.profileName, { color: colors.text }]}>{displayName}</Text>
                <Text numberOfLines={1} style={[styles.profileSub, { color: colors.muted }]}>Profile and workspace settings</Text>
              </View>
              <ArrowRight size={18} color={colors.muted} strokeWidth={2.2} />
            </TouchableOpacity>

            <View style={styles.itemStack}>
              {workspaceItems.map((item) => {
                const Icon = item.icon;
                return (
                  <TouchableOpacity
                    key={item.title}
                    style={[styles.itemCard, { backgroundColor: colors.cardSoft, borderColor: colors.border }]}
                    onPress={() => router.push(item.route as any)}
                    activeOpacity={0.88}
                  >
                    <View style={[styles.itemIcon, { backgroundColor: item.background }]}>
                      <Icon size={18} color={item.color} strokeWidth={2.2} />
                    </View>
                    <View style={styles.itemBody}>
                      <Text numberOfLines={1} style={[styles.itemTitle, { color: colors.text }]}>{item.title}</Text>
                      <Text numberOfLines={2} style={[styles.itemText, { color: colors.muted }]}>{item.description}</Text>
                    </View>
                    <ArrowRight size={18} color={colors.muted} strokeWidth={2.2} />
                  </TouchableOpacity>
                );
              })}
            </View>
          </View>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1 },
  scroll: { flex: 1 },
  scrollContent: { paddingBottom: 34 },
  hero: {
    padding: 24,
    paddingTop: 24,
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
    borderRadius: 999,
    backgroundColor: 'rgba(255,255,255,0.12)',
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
    fontSize: 31,
    lineHeight: 38,
    fontWeight: '800',
    maxWidth: 560,
    marginBottom: 10,
  },
  heroTitleCompact: {
    fontSize: 27,
    lineHeight: 33,
  },
  heroSub: {
    color: 'rgba(255,255,255,0.78)',
    fontSize: 15,
    lineHeight: 23,
    maxWidth: 580,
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
    borderRadius: 18,
    backgroundColor: 'rgba(255,255,255,0.12)',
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
    gap: 12,
    marginTop: 18,
  },
  heroActionRowCompact: {
    flexDirection: 'column',
  },
  heroActionCard: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    borderRadius: 20,
    backgroundColor: 'rgba(255,255,255,0.12)',
    padding: 14,
  },
  heroActionIcon: {
    width: 42,
    height: 42,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
  },
  heroActionBody: {
    flex: 1,
    minWidth: 0,
  },
  heroActionTitle: {
    color: '#FFFFFF',
    fontSize: 15,
    fontWeight: '800',
    marginBottom: 3,
  },
  heroActionText: {
    color: 'rgba(255,255,255,0.72)',
    fontSize: 12,
    lineHeight: 18,
  },
  content: {
    padding: 20,
    gap: 18,
  },
  sectionCard: {
    borderRadius: 24,
    borderWidth: 1,
    padding: 16,
    gap: 14,
  },
  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    gap: 12,
  },
  sectionHeaderCompact: {
    flexDirection: 'column',
    alignItems: 'stretch',
  },
  sectionTitleWrap: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 10,
    flex: 1,
    minWidth: 0,
    flexShrink: 1,
  },
  sectionTextWrap: {
    flex: 1,
    minWidth: 0,
    flexShrink: 1,
  },
  sectionIcon: {
    width: 36,
    height: 36,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: '800',
  },
  sectionSub: {
    fontSize: 13,
    lineHeight: 20,
    marginTop: 3,
    flexShrink: 1,
  },
  sectionPill: {
    borderRadius: 999,
    borderWidth: 1,
    paddingHorizontal: 12,
    paddingVertical: 8,
  },
  sectionPillText: {
    fontSize: 12,
    fontWeight: '800',
  },
  itemStack: {
    gap: 12,
  },
  proCard: {
    borderWidth: 1,
    borderRadius: 20,
    padding: 16,
    marginBottom: 12,
  },
  proTitle: {
    fontSize: 16,
    fontWeight: '800',
    color: '#1D4ED8',
    marginBottom: 6,
  },
  proText: {
    fontSize: 13,
    lineHeight: 20,
    marginBottom: 12,
    flexShrink: 1,
  },
  proButton: {
    alignSelf: 'flex-start',
    backgroundColor: '#2E68FF',
    borderRadius: 14,
    paddingHorizontal: 14,
    paddingVertical: 10,
  },
  proButtonText: {
    color: '#FFFFFF',
    fontSize: 13,
    fontWeight: '800',
  },
  profileCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    borderWidth: 1,
    borderRadius: 20,
    padding: 14,
    marginBottom: 12,
  },
  profileAvatarWrap: {
    width: 46,
    height: 46,
    borderRadius: 23,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#2E68FF',
    overflow: 'hidden',
  },
  profileAvatarImage: {
    width: '100%',
    height: '100%',
  },
  profileAvatarText: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: '800',
  },
  profileName: {
    fontSize: 15,
    fontWeight: '800',
    marginBottom: 2,
  },
  profileSub: {
    fontSize: 12,
    lineHeight: 18,
    flexShrink: 1,
  },
  itemCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
    borderRadius: 20,
    padding: 16,
    borderWidth: 1,
  },
  itemIcon: {
    width: 44,
    height: 44,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
  },
  itemBody: { flex: 1, minWidth: 0, flexShrink: 1 },
  itemTitle: { fontSize: 16, fontWeight: '800', marginBottom: 4 },
  itemText: { fontSize: 13, lineHeight: 20, flexShrink: 1 },
  emptyCard: {
    borderRadius: 20,
    borderWidth: 1,
    padding: 18,
  },
  emptyTitle: {
    fontSize: 15,
    fontWeight: '800',
    marginBottom: 6,
  },
  emptyText: {
    fontSize: 14,
    lineHeight: 22,
    flexShrink: 1,
  },
});
