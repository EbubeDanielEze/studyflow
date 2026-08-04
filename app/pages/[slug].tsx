import { useCallback, useState } from 'react';
import { ScrollView, StyleSheet, Text, TouchableOpacity, View, useColorScheme, useWindowDimensions } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { LinearGradient } from 'expo-linear-gradient';
import { useFocusEffect, useLocalSearchParams, useRouter } from 'expo-router';
import { ArrowLeft, ArrowRight, Layers3, Library, Sparkles } from 'lucide-react-native';
import CmsPageRenderer from '@/components/cms/CmsPageRenderer';
import { resolveCmsIcon } from '@/components/cms/CmsIcon';
import { getAppPreferences, getCustomPageBySlug } from '@/lib/repository';
import type { AppPreferences, CustomPage } from '@/types/database';

export default function CustomPageScreen() {
  const { slug } = useLocalSearchParams<{ slug: string }>();
  const router = useRouter();
  const systemScheme = useColorScheme();
  const { width } = useWindowDimensions();
  const [page, setPage] = useState<CustomPage | null>(null);
  const [preferences, setPreferences] = useState<AppPreferences | null>(null);

  useFocusEffect(
    useCallback(() => {
      void (async () => {
        const [nextPage, prefs] = await Promise.all([getCustomPageBySlug(slug ?? ''), getAppPreferences()]);
        setPage(nextPage?.published ? nextPage : null);
        setPreferences(prefs);
      })();
    }, [slug])
  );

  const resolvedTheme =
    preferences?.theme_preference === 'system'
      ? systemScheme === 'dark'
        ? 'dark'
        : 'light'
      : preferences?.theme_preference;
  const isDark = resolvedTheme === 'dark';
  const isCompact = width <= 390;
  const colors = isDark
    ? {
        screen: '#07111F',
        card: '#101A2C',
        cardSoft: '#162235',
        text: '#F8FAFC',
        muted: '#94A3B8',
        border: '#22314A',
      }
    : {
        screen: '#EAF0F8',
        card: '#FFFFFF',
        cardSoft: '#F8FAFC',
        text: '#0F172A',
        muted: '#64748B',
        border: '#D9E2EC',
      };

  if (!page) {
    return (
      <SafeAreaView style={[styles.safe, { backgroundColor: colors.screen }]}>
        <View style={styles.emptyWrap}>
          <Text style={[styles.emptyTitle, { color: colors.text }]}>Page not found</Text>
          <Text style={[styles.emptyText, { color: colors.muted }]}>
            This page is not available yet or has not been published from the CMS.
          </Text>
          <TouchableOpacity style={styles.primaryBtn} onPress={() => router.back()} activeOpacity={0.88}>
            <Text style={styles.primaryBtnText}>Go back</Text>
          </TouchableOpacity>
        </View>
      </SafeAreaView>
    );
  }

  const Icon = resolveCmsIcon(page.icon);
  const publishedBlocks = page.blocks.filter((block) => Boolean(block.title || block.body || block.action_label));
  const hasActions = page.blocks.some((block) => Boolean(block.action_label && block.action_route));

  return (
    <SafeAreaView style={[styles.safe, { backgroundColor: colors.screen }]}>
      <ScrollView style={styles.scroll} contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false}>
        <LinearGradient colors={['#08101F', '#14315E', '#2563EB']} style={[styles.hero, isCompact && styles.heroCompact]}>
          <View style={styles.heroTopRow}>
            <TouchableOpacity style={styles.backBtn} onPress={() => router.back()} activeOpacity={0.88}>
              <ArrowLeft size={18} color="#fff" strokeWidth={2.2} />
            </TouchableOpacity>
            <TouchableOpacity style={styles.moreBtn} onPress={() => router.push('/(tabs)/more' as any)} activeOpacity={0.88}>
              <Library size={17} color="#fff" strokeWidth={2.2} />
              <Text style={styles.moreBtnText}>More</Text>
            </TouchableOpacity>
          </View>

          <View style={styles.heroBadge}>
            <Icon size={16} color="#F8FAFC" strokeWidth={2.2} />
            <Text style={styles.heroBadgeText}>Published page</Text>
          </View>

          <Text style={[styles.title, isCompact && styles.titleCompact]}>{page.title}</Text>
          <Text style={styles.sub}>{page.summary}</Text>

          <View style={[styles.heroStatsRow, isCompact && styles.heroStatsRowCompact]}>
            <View style={styles.heroStatCard}>
              <Layers3 size={15} color="#BFDBFE" strokeWidth={2.2} />
              <Text style={styles.heroStatValue}>{publishedBlocks.length}</Text>
              <Text style={styles.heroStatLabel}>Content blocks</Text>
            </View>
            <View style={styles.heroStatCard}>
              <Sparkles size={15} color="#BFDBFE" strokeWidth={2.2} />
              <Text style={styles.heroStatValue}>{page.placement.toUpperCase()}</Text>
              <Text style={styles.heroStatLabel}>Placement</Text>
            </View>
            <View style={styles.heroStatCard}>
              <ArrowRight size={15} color="#BFDBFE" strokeWidth={2.2} />
              <Text style={styles.heroStatValue}>{hasActions ? 'Live' : 'Read'}</Text>
              <Text style={styles.heroStatLabel}>{hasActions ? 'Action ready' : 'Reading mode'}</Text>
            </View>
          </View>
        </LinearGradient>

        <View style={styles.content}>
          <View style={[styles.introCard, { backgroundColor: colors.card, borderColor: colors.border }]}>
            <Text style={[styles.introEyebrow, { color: colors.muted }]}>From the StudyFlow team</Text>
            <Text style={[styles.introTitle, { color: colors.text }]}>A cleaner space for focused reading</Text>
            <Text style={[styles.introText, { color: colors.muted }]}>
              This page comes from the CMS, but it now lives inside a stronger learner-facing wrapper so it feels like part of the product, not an admin preview.
            </Text>
          </View>

          <View style={[styles.contentCard, { backgroundColor: colors.card, borderColor: colors.border }]}>
            <CmsPageRenderer page={page} />
          </View>

          <View style={[styles.footerCard, { backgroundColor: colors.cardSoft, borderColor: colors.border }]}>
            <Text style={[styles.footerTitle, { color: colors.text }]}>Keep exploring</Text>
            <Text style={[styles.footerText, { color: colors.muted }]}>
              You can return to the More hub to find other custom pages, utility tools, and support surfaces.
            </Text>
            <TouchableOpacity style={styles.footerButton} onPress={() => router.push('/(tabs)/more' as any)} activeOpacity={0.88}>
              <Text style={styles.footerButtonText}>Back to More</Text>
            </TouchableOpacity>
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
  backBtn: {
    width: 40,
    height: 40,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'rgba(255,255,255,0.12)',
  },
  moreBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    borderRadius: 999,
    backgroundColor: 'rgba(255,255,255,0.12)',
    paddingHorizontal: 12,
    paddingVertical: 10,
  },
  moreBtnText: {
    color: '#FFFFFF',
    fontSize: 12,
    fontWeight: '800',
  },
  heroBadge: {
    alignSelf: 'flex-start',
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    borderRadius: 999,
    backgroundColor: 'rgba(255,255,255,0.12)',
    paddingHorizontal: 12,
    paddingVertical: 8,
    marginBottom: 10,
  },
  heroBadgeText: {
    color: '#FFFFFF',
    fontSize: 12,
    fontWeight: '800',
    textTransform: 'uppercase',
    letterSpacing: 0.8,
  },
  title: {
    color: '#FFFFFF',
    fontSize: 31,
    lineHeight: 38,
    fontWeight: '800',
    marginBottom: 10,
  },
  titleCompact: {
    fontSize: 27,
    lineHeight: 33,
  },
  sub: {
    color: 'rgba(255,255,255,0.76)',
    fontSize: 15,
    lineHeight: 23,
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
    gap: 6,
  },
  heroStatValue: {
    color: '#FFFFFF',
    fontSize: 20,
    fontWeight: '800',
  },
  heroStatLabel: {
    color: '#BFDBFE',
    fontSize: 12,
    fontWeight: '700',
  },
  content: {
    padding: 20,
    gap: 18,
  },
  introCard: {
    borderRadius: 24,
    borderWidth: 1,
    padding: 18,
  },
  introEyebrow: {
    fontSize: 12,
    fontWeight: '800',
    textTransform: 'uppercase',
    letterSpacing: 0.8,
    marginBottom: 8,
  },
  introTitle: {
    fontSize: 20,
    lineHeight: 26,
    fontWeight: '800',
    marginBottom: 8,
  },
  introText: {
    fontSize: 14,
    lineHeight: 22,
  },
  contentCard: {
    borderRadius: 24,
    borderWidth: 1,
    padding: 20,
  },
  footerCard: {
    borderRadius: 24,
    borderWidth: 1,
    padding: 18,
  },
  footerTitle: {
    fontSize: 17,
    fontWeight: '800',
    marginBottom: 6,
  },
  footerText: {
    fontSize: 14,
    lineHeight: 22,
  },
  footerButton: {
    alignSelf: 'flex-start',
    marginTop: 14,
    borderRadius: 999,
    backgroundColor: '#1D4ED8',
    paddingHorizontal: 16,
    paddingVertical: 12,
  },
  footerButtonText: {
    color: '#FFFFFF',
    fontSize: 13,
    fontWeight: '800',
  },
  emptyWrap: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 24,
    gap: 10,
  },
  emptyTitle: {
    fontSize: 24,
    fontWeight: '800',
  },
  emptyText: {
    fontSize: 14,
    lineHeight: 22,
    textAlign: 'center',
    maxWidth: 320,
  },
  primaryBtn: {
    marginTop: 8,
    borderRadius: 16,
    backgroundColor: '#1D4ED8',
    paddingHorizontal: 18,
    paddingVertical: 14,
  },
  primaryBtnText: {
    color: '#FFFFFF',
    fontSize: 14,
    fontWeight: '800',
  },
});
