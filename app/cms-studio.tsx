import { useCallback, useEffect, useMemo, useState } from 'react';
import { Alert, Platform, ScrollView, StyleSheet, Switch, Text, TextInput, TouchableOpacity, View, useColorScheme, useWindowDimensions } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { LinearGradient } from 'expo-linear-gradient';
import { useFocusEffect, useRouter } from 'expo-router';
import { ArrowLeft, ChevronDown, ChevronUp, Copy, Eye, GripVertical, Home, LayoutTemplate, Monitor, PanelTop, Plus, Search, Settings2, ShieldCheck, Smartphone, Sparkles, Tablet, Trash2 } from 'lucide-react-native';
import { CMS_ICON_OPTIONS } from '@/components/cms/CmsIcon';
import {
  createCustomPage,
  deleteCustomPage,
  getAppPreferences,
  getCustomPages,
  updateCustomPage,
} from '@/lib/repository';
import { createCmsBlock, createEmptyCustomPageDraft, customPageToDraft, slugifyPageTitle } from '@/lib/cms';
import { isCurrentUserAdmin, isSupabaseConfigured } from '@/lib/supabase';
import type { AppPreferences, CmsBlock, CmsBlockType, CustomPage, CustomPageDraft } from '@/types/database';

const BLOCK_TYPES: CmsBlockType[] = ['heading', 'paragraph', 'checklist', 'callout', 'cta', 'banner'];

function titleCasePlacement(placement: CustomPageDraft['placement']) {
  if (placement === 'home') return 'Home';
  if (placement === 'more') return 'More';
  return 'Hidden';
}

function blockToneColor(type: CmsBlockType) {
  if (type === 'banner') return '#2563EB';
  if (type === 'callout') return '#7C3AED';
  if (type === 'cta') return '#059669';
  if (type === 'checklist') return '#D97706';
  return '#0F172A';
}

function blockTypeLabel(type: CmsBlockType) {
  if (type === 'cta') return 'CTA';
  return type.charAt(0).toUpperCase() + type.slice(1);
}

export default function CmsStudioScreen() {
  const router = useRouter();
  const systemScheme = useColorScheme();
  const { width } = useWindowDimensions();
  const [preferences, setPreferences] = useState<AppPreferences | null>(null);
  const [pages, setPages] = useState<CustomPage[]>([]);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [search, setSearch] = useState('');
  const [form, setForm] = useState<CustomPageDraft>(createEmptyCustomPageDraft());
  const [locked, setLocked] = useState(true);
  const [unlocking, setUnlocking] = useState(false);
  const [openEditor, setOpenEditor] = useState(true);
  const [saving, setSaving] = useState(false);
  const [selectedBlockId, setSelectedBlockId] = useState<string | null>(null);
  const [mobileTab, setMobileTab] = useState<'pages' | 'canvas' | 'preview' | 'inspector'>('canvas');

  const desktopStudio = width >= 1120;
  const tabletStudio = width >= 760;
  const compactStudio = width <= 520;
  const mobileStudio = !desktopStudio;

  const load = useCallback(async () => {
    const [prefs, allPages] = await Promise.all([getAppPreferences(), getCustomPages()]);
    setPreferences(prefs);
    setPages(allPages);
  }, []);

  useFocusEffect(
    useCallback(() => {
      void load();
    }, [load])
  );

  const resolvedTheme =
    preferences?.theme_preference === 'system'
      ? systemScheme === 'dark'
        ? 'dark'
        : 'light'
      : preferences?.theme_preference;
  const isDark = resolvedTheme === 'dark';

  const colors = isDark
    ? {
        screen: '#07111F',
        card: '#101A2C',
        cardSoft: '#162235',
        cardMute: '#1A2940',
        text: '#F8FAFC',
        muted: '#94A3B8',
        border: '#22314A',
        input: '#0F172A',
        blueSoft: '#142B52',
        blueText: '#93C5FD',
        accent: '#3B82F6',
        accentSoft: 'rgba(59,130,246,0.16)',
        panel: '#0B1526',
        panelSoft: '#0E1B2F',
        canvas: '#09121F',
      }
    : {
        screen: '#E8EEF8',
        card: '#FFFFFF',
        cardSoft: '#F8FAFC',
        cardMute: '#EEF4FB',
        text: '#0F172A',
        muted: '#64748B',
        border: '#D9E2EC',
        input: '#FFFFFF',
        blueSoft: '#EFF6FF',
        blueText: '#1D4ED8',
        accent: '#2563EB',
        accentSoft: 'rgba(37,99,235,0.12)',
        panel: '#F7FAFF',
        panelSoft: '#EEF4FF',
        canvas: '#FFFFFF',
      };

  const filteredPages = useMemo(
    () =>
      pages.filter((page) =>
        !search.trim()
          ? true
          : [page.title, page.slug, page.summary].some((value) => value.toLowerCase().includes(search.toLowerCase()))
      ),
    [pages, search]
  );

  const publishedCount = pages.filter((page) => page.published).length;
  const homeCount = pages.filter((page) => page.placement === 'home').length;
  const hiddenCount = pages.filter((page) => page.placement === 'hidden').length;
  const heroHeadingBlock = form.blocks.find((block) => block.type === 'heading') ?? null;
  const heroParagraphBlock = form.blocks.find((block) => block.type === 'paragraph') ?? null;
  const heroBadgeBlock = form.blocks.find((block) => block.type === 'banner' || block.type === 'callout') ?? null;
  const heroChecklistBlock = form.blocks.find((block) => block.type === 'checklist') ?? null;
  const heroBadge = heroBadgeBlock?.title || 'Owner-synced study experience';
  const ctaBlocks = form.blocks.filter((block) => block.type === 'cta');
  const previewBlocks = form.blocks;
  const visibleInspector = desktopStudio || openEditor;
  const selectedBlock = form.blocks.find((block) => block.id === selectedBlockId) ?? form.blocks[0] ?? null;
  const selectedBlockTitle = selectedBlock?.title || `${blockTypeLabel(selectedBlock?.type ?? 'heading')} Section`;
  const selectedPrimaryCta = ctaBlocks[0];
  const selectedSecondaryCta = ctaBlocks[1];
  const builderHighlights = [
    {
      title: 'Drag & Drop Builder',
      body: 'Arrange hero, CTA, banner, and checklist sections into a polished release page.',
    },
    {
      title: 'Reusable Blocks',
      body: 'Build once, reuse across owner updates, and keep release surfaces visually consistent.',
    },
    {
      title: 'Responsive Preview',
      body: 'Review the page in a wide canvas and in a compact mobile frame before you publish.',
    },
    {
      title: 'SEO & Structure',
      body: 'Keep slugs, summaries, and navigation visibility aligned with the final app experience.',
    },
  ];
  const elementChips = ['Text', 'Heading', 'Image', 'Button', 'CTA Box', 'List', 'Tabs', 'Form'];
  const previewFeatureBlocks = useMemo(
    () => form.blocks.filter((block) => block.type !== 'heading' && block.type !== 'paragraph' && block.type !== 'cta').slice(0, 4),
    [form.blocks]
  );
  const phoneFeatureBlocks = useMemo(() => form.blocks.slice(0, 3), [form.blocks]);

  useEffect(() => {
    if (!form.blocks.length) {
      setSelectedBlockId(null);
      return;
    }

    if (!selectedBlockId || !form.blocks.some((block) => block.id === selectedBlockId)) {
      setSelectedBlockId(form.blocks[0].id);
    }
  }, [form.blocks, selectedBlockId]);

  const unlock = async () => {
    if (unlocking) return;
    setUnlocking(true);
    try {
      if (!isSupabaseConfigured()) {
        Alert.alert('Cloud owner access required', 'CMS Studio requires a configured Supabase owner account in this build.');
        return;
      }
      if (!(await isCurrentUserAdmin())) {
        Alert.alert('Owner access required', 'Sign in with an approved owner account before opening CMS Studio.');
        return;
      }
      setLocked(false);
    } finally {
      setUnlocking(false);
    }
  };

  const resetForm = () => {
    setEditingId(null);
    const nextDraft = createEmptyCustomPageDraft();
    setForm(nextDraft);
    setSelectedBlockId(nextDraft.blocks[0]?.id ?? null);
  };

  const updateBlock = (blockId: string, patch: Partial<CmsBlock>) => {
    setForm((current) => ({
      ...current,
      blocks: current.blocks.map((block) => (block.id === blockId ? { ...block, ...patch } : block)),
    }));
  };

  const removeBlock = (blockId: string) => {
    setForm((current) => ({
      ...current,
      blocks: current.blocks.filter((block) => block.id !== blockId),
    }));
  };

  const moveBlock = (blockId: string, direction: -1 | 1) => {
    setForm((current) => {
      const index = current.blocks.findIndex((block) => block.id === blockId);
      if (index === -1) return current;
      const target = index + direction;
      if (target < 0 || target >= current.blocks.length) return current;
      const nextBlocks = [...current.blocks];
      const [block] = nextBlocks.splice(index, 1);
      nextBlocks.splice(target, 0, block);
      return { ...current, blocks: nextBlocks };
    });
  };

  const handleSave = async () => {
    if (!form.title.trim() || !form.summary.trim()) {
      Alert.alert('Missing fields', 'Add a title and summary before saving the page.');
      return;
    }

    setSaving(true);
    try {
      if (editingId) {
        await updateCustomPage(editingId, form);
      } else {
        await createCustomPage(form);
      }
      await load();
      resetForm();
      Alert.alert('Saved', editingId ? 'CMS page updated.' : 'CMS page created.');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (pageId: string) => {
    await deleteCustomPage(pageId);
    await load();
    if (editingId === pageId) {
      resetForm();
    }
  };

  const pagePlacementLabel = titleCasePlacement(form.placement);
  const showSidebarPanel = desktopStudio || mobileTab === 'pages';
  const showCanvasPanel = desktopStudio || mobileTab === 'canvas';
  const showPreviewPanel = desktopStudio || mobileTab === 'preview';
  const showInspectorPanel = desktopStudio || mobileTab === 'inspector';

  if (locked) {
    return (
      <SafeAreaView style={[styles.safe, { backgroundColor: colors.screen }]}>
        <LinearGradient colors={['#08101F', '#13315A', '#2563EB']} style={styles.lockGradient}>
          <ScrollView contentContainerStyle={[styles.lockScroll, compactStudio && styles.lockScrollCompact]} showsVerticalScrollIndicator={false}>
            <View style={[styles.lockShell, compactStudio && styles.lockShellCompact]}>
              <View style={styles.lockBrand}>
                <View style={styles.lockBrandTop}>
                  <View style={styles.lockBrandMark}>
                    <LayoutTemplate size={26} color="#FFFFFF" strokeWidth={2.2} />
                  </View>
                  <View style={styles.lockBrandText}>
                    <Text style={[styles.lockBrandEyebrow, compactStudio && styles.lockBrandEyebrowCompact]}>Owner-only content system</Text>
                    <Text style={[styles.lockBrandTitle, compactStudio && styles.lockBrandTitleCompact]}>
                      CMS Studio for {preferences?.app_name || 'StudyFlow by ZeeFlow'}
                    </Text>
                  </View>
                </View>

                <View style={[styles.lockSignalRow, compactStudio && styles.lockSignalRowCompact]}>
                  <View style={styles.lockSignalCard}>
                    <Text style={styles.lockSignalLabel}>Published pages</Text>
                    <Text style={styles.lockSignalValue}>{publishedCount}</Text>
                  </View>
                  <View style={styles.lockSignalCard}>
                    <Text style={styles.lockSignalLabel}>Home surfaces</Text>
                    <Text style={styles.lockSignalValue}>{homeCount}</Text>
                  </View>
                  <View style={styles.lockSignalCard}>
                    <Text style={styles.lockSignalLabel}>Hidden drafts</Text>
                    <Text style={styles.lockSignalValue}>{hiddenCount}</Text>
                  </View>
                </View>
              </View>

              <View style={[styles.lockPanel, compactStudio && styles.lockPanelCompact]}>
                <View style={styles.lockIconWrap}>
                  <View style={styles.lockIcon}>
                    <ShieldCheck size={30} color="#FFFFFF" strokeWidth={2.1} />
                  </View>
                </View>

                <Text style={styles.lockPanelEyebrow}>CMS access</Text>
                <Text style={[styles.lockTitle, compactStudio && styles.lockTitleCompact]}>
                  Unlock the content publishing studio
                </Text>
                <Text style={styles.lockText}>
                  Build landing pages, update banners, and stage new app surfaces from the same release flow that syncs owner updates to user devices.
                </Text>

                <View style={styles.lockPanelStats}>
                  <View style={[styles.lockPanelStat, { backgroundColor: colors.cardSoft, borderColor: colors.border }]}>
                    <Text style={[styles.lockPanelStatLabel, { color: colors.muted }]}>Release</Text>
                    <Text style={[styles.lockPanelStatValue, { color: colors.text }]}>{preferences?.content_release_version ?? '1.0.0'}</Text>
                  </View>
                  <View style={[styles.lockPanelStat, { backgroundColor: colors.cardSoft, borderColor: colors.border }]}>
                    <Text style={[styles.lockPanelStatLabel, { color: colors.muted }]}>Default route</Text>
                    <Text style={[styles.lockPanelStatValue, { color: colors.text }]}>Pages</Text>
                  </View>
                </View>

                <Text style={styles.lockFieldLabel}>Owner account verification</Text>
                <Text style={[styles.lockText, { color: colors.muted }]}>CMS publishing is restricted to an authenticated owner account listed in the cloud admin registry.</Text>

                <View style={styles.lockActionRow}>
                  <TouchableOpacity style={styles.lockGhostBtn} onPress={() => router.back()} activeOpacity={0.88}>
                    <ArrowLeft size={16} color="#1D4ED8" strokeWidth={2.2} />
                    <Text style={styles.lockGhostBtnText}>Back</Text>
                  </TouchableOpacity>
                  <TouchableOpacity style={styles.primaryBtn} onPress={() => void unlock()} activeOpacity={0.88} disabled={unlocking}>
                    <Text style={styles.primaryBtnText}>{unlocking ? 'Verifying...' : 'Enter Studio'}</Text>
                  </TouchableOpacity>
                </View>
              </View>
            </View>
          </ScrollView>
        </LinearGradient>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={[styles.safe, { backgroundColor: colors.screen }]}>
      <ScrollView style={styles.scroll} contentContainerStyle={[styles.studioScroll, mobileStudio && styles.studioScrollMobile]} showsVerticalScrollIndicator={false}>
        <View style={[styles.studioFrame, { backgroundColor: colors.panel, borderColor: colors.border }]}>
          <View style={[styles.studioTopbar, { borderBottomColor: colors.border }]}>
            <View style={styles.studioTopbarMain}>
              <TouchableOpacity style={[styles.topbarBackBtn, { backgroundColor: colors.cardSoft, borderColor: colors.border }]} onPress={() => router.back()} activeOpacity={0.88}>
                <ArrowLeft size={16} color={colors.text} strokeWidth={2.2} />
              </TouchableOpacity>
              <View>
                <Text style={[styles.studioTopbarEyebrow, { color: colors.blueText }]}>CMS studio</Text>
                <Text style={[styles.studioTopbarTitle, { color: colors.text }]}>{editingId ? 'Edit Page' : 'Build a New Page'}</Text>
                <View style={styles.topbarMiniTabs}>
                  <View style={[styles.topbarMiniTab, { backgroundColor: colors.cardSoft, borderColor: colors.border }]}>
                    <Text style={[styles.topbarMiniTabText, { color: colors.text }]}>{titleCasePlacement(form.placement)}</Text>
                  </View>
                  <View style={[styles.topbarMiniIconTab, { backgroundColor: colors.cardSoft, borderColor: colors.border }]}>
                    <Settings2 size={14} color={colors.muted} strokeWidth={2.2} />
                  </View>
                </View>
              </View>
            </View>

            <View style={styles.studioTopbarActions}>
              {!desktopStudio ? (
                <TouchableOpacity
                  style={[styles.topbarGhostBtn, { backgroundColor: colors.cardSoft, borderColor: colors.border }]}
                  onPress={() => setOpenEditor((current) => !current)}
                  activeOpacity={0.88}
                >
                  <Settings2 size={16} color={colors.text} strokeWidth={2.2} />
                  <Text style={[styles.topbarGhostBtnText, { color: colors.text }]}>{visibleInspector ? 'Hide panel' : 'Edit panel'}</Text>
                </TouchableOpacity>
              ) : null}

              <TouchableOpacity style={[styles.topbarGhostBtn, { backgroundColor: colors.cardSoft, borderColor: colors.border }]} onPress={resetForm} activeOpacity={0.88}>
                <Copy size={15} color={colors.text} strokeWidth={2.2} />
                <Text style={[styles.topbarGhostBtnText, { color: colors.text }]}>Reset</Text>
              </TouchableOpacity>

              <TouchableOpacity style={[styles.topbarPrimaryBtn, { backgroundColor: colors.accent }]} onPress={() => void handleSave()} disabled={saving} activeOpacity={0.88}>
                <Text style={styles.topbarPrimaryBtnText}>{saving ? 'Saving...' : form.published ? 'Publish Changes' : 'Save Draft'}</Text>
              </TouchableOpacity>
            </View>
          </View>

          <View style={[styles.studioBody, desktopStudio && styles.studioBodyDesktop]}>
            {showSidebarPanel ? (
            <View style={[styles.cmsSidebarShell, { backgroundColor: colors.panelSoft, borderColor: colors.border }, desktopStudio && styles.cmsSidebarShellDesktop]}>
              <View style={[styles.cmsBrandCard, { backgroundColor: colors.card, borderColor: colors.border }]}>
                <View style={[styles.cmsBrandMark, { backgroundColor: colors.accentSoft }]}>
                  <LayoutTemplate size={20} color={colors.accent} strokeWidth={2.2} />
                </View>
                <View style={styles.cmsBrandText}>
                  <Text style={[styles.cmsBrandTitle, { color: colors.text }]}>{preferences?.app_name || 'StudyFlow CMS'}</Text>
                  <Text style={[styles.cmsBrandSub, { color: colors.muted }]}>Owner release studio</Text>
                </View>
              </View>

              <View style={[styles.searchBar, { borderColor: colors.border, backgroundColor: colors.input }]}>
                <Search size={16} color={colors.muted} strokeWidth={2.2} />
                <TextInput
                  value={search}
                  onChangeText={setSearch}
                  style={[styles.searchInput, { color: colors.text }]}
                  placeholder="Search pages"
                  placeholderTextColor={colors.muted}
                />
              </View>

              <TouchableOpacity style={[styles.sidebarBackLink, { borderColor: colors.border }]} onPress={() => router.back()} activeOpacity={0.88}>
                <ArrowLeft size={15} color={colors.muted} strokeWidth={2.2} />
                <Text style={[styles.sidebarBackLinkText, { color: colors.muted }]}>Back to dashboard</Text>
              </TouchableOpacity>

              <View style={styles.sidebarSectionHeader}>
                <Text style={[styles.sidebarSectionEyebrow, { color: colors.blueText }]}>Pages</Text>
                <Text style={[styles.sidebarSectionCount, { color: colors.muted }]}>{filteredPages.length}</Text>
              </View>

              <View style={styles.pageList}>
                {filteredPages.length === 0 ? (
                  <View style={[styles.emptyState, { backgroundColor: colors.card, borderColor: colors.border }]}>
                    <PanelTop size={18} color={colors.muted} strokeWidth={2.2} />
                    <Text style={[styles.emptyStateTitle, { color: colors.text }]}>No CMS pages yet</Text>
                    <Text style={[styles.emptyStateText, { color: colors.muted }]}>Create the first synced page to start shaping your release experience.</Text>
                  </View>
                ) : (
                  filteredPages.map((page) => {
                    const active = page.id === editingId;
                    return (
                      <TouchableOpacity
                        key={page.id}
                        style={[
                          styles.sidebarPageCard,
                          {
                            backgroundColor: active ? colors.accentSoft : colors.card,
                            borderColor: active ? colors.accent : colors.border,
                          },
                        ]}
                        onPress={() => {
                          setEditingId(page.id);
                          const nextDraft = customPageToDraft(page);
                          setForm(nextDraft);
                          setSelectedBlockId(nextDraft.blocks[0]?.id ?? null);
                          setOpenEditor(true);
                          setMobileTab('canvas');
                        }}
                        activeOpacity={0.9}
                      >
                        <View style={styles.sidebarPageTop}>
                          <View style={[styles.sidebarPageIcon, { backgroundColor: active ? colors.accent : colors.cardSoft }]}>
                            <Home size={14} color={active ? '#FFFFFF' : colors.text} strokeWidth={2.2} />
                          </View>
                          <View style={styles.sidebarPageMeta}>
                            <Text style={[styles.sidebarPageTitle, { color: colors.text }]} numberOfLines={1}>
                              {page.title}
                            </Text>
                            <Text style={[styles.sidebarPageSlug, { color: colors.muted }]} numberOfLines={1}>
                              {`/${page.slug}`}
                            </Text>
                          </View>
                        </View>

                        <View style={styles.sidebarPageFooter}>
                          <Text style={[styles.sidebarPageStatus, { color: colors.muted }]}>
                            {`${titleCasePlacement(page.placement)} · ${page.published ? 'Live' : 'Draft'}`}
                          </Text>
                          <View style={styles.pageActions}>
                            <TouchableOpacity
                              style={[styles.sidebarMiniBtn, { backgroundColor: colors.cardSoft, borderColor: colors.border }]}
                              onPress={() => router.push(`/pages/${page.slug}` as any)}
                              activeOpacity={0.88}
                            >
                              <Eye size={14} color={colors.accent} strokeWidth={2.2} />
                            </TouchableOpacity>
                            <TouchableOpacity
                              style={[styles.sidebarMiniBtn, { backgroundColor: '#FEE2E2', borderColor: '#FECACA' }]}
                              onPress={() => void handleDelete(page.id)}
                              activeOpacity={0.88}
                            >
                              <Trash2 size={14} color="#DC2626" strokeWidth={2.2} />
                            </TouchableOpacity>
                          </View>
                        </View>
                      </TouchableOpacity>
                    );
                  })
                )}
              </View>

              <TouchableOpacity
                style={[styles.sidebarNewPageBtn, { backgroundColor: colors.accent, borderColor: colors.accent }]}
                onPress={() => {
                  resetForm();
                  setOpenEditor(true);
                  setMobileTab('canvas');
                }}
                activeOpacity={0.88}
              >
                <Plus size={15} color="#FFFFFF" strokeWidth={2.2} />
                <Text style={styles.sidebarNewPageText}>Add New Page</Text>
              </TouchableOpacity>

              <View style={[styles.sidebarStatsCard, { backgroundColor: colors.card, borderColor: colors.border }]}>
                <View style={styles.sidebarStatsRow}>
                  <View style={styles.sidebarStatItem}>
                    <Text style={[styles.sidebarStatLabel, { color: colors.muted }]}>Published</Text>
                    <Text style={[styles.sidebarStatValue, { color: colors.text }]}>{publishedCount}</Text>
                  </View>
                  <View style={styles.sidebarStatItem}>
                    <Text style={[styles.sidebarStatLabel, { color: colors.muted }]}>Home</Text>
                    <Text style={[styles.sidebarStatValue, { color: colors.text }]}>{homeCount}</Text>
                  </View>
                  <View style={styles.sidebarStatItem}>
                    <Text style={[styles.sidebarStatLabel, { color: colors.muted }]}>Hidden</Text>
                    <Text style={[styles.sidebarStatValue, { color: colors.text }]}>{hiddenCount}</Text>
                  </View>
                </View>
                <Text style={[styles.sidebarSyncText, { color: colors.muted }]}>Everything here stays aligned with your next synced owner release.</Text>
              </View>

              <View style={styles.sidebarSectionHeader}>
                <Text style={[styles.sidebarSectionEyebrow, { color: colors.blueText }]}>Content</Text>
                <Text style={[styles.sidebarSectionCount, { color: colors.muted }]}>3</Text>
              </View>

              <View style={styles.sidebarToolList}>
                {['Media Library', 'Reusable Blocks', 'Templates'].map((label) => (
                  <View key={label} style={[styles.sidebarToolItem, { backgroundColor: colors.card, borderColor: colors.border }]}>
                    <LayoutTemplate size={15} color={colors.muted} strokeWidth={2.2} />
                    <Text style={[styles.sidebarToolText, { color: colors.text }]}>{label}</Text>
                  </View>
                ))}
              </View>
            </View>
            ) : null}

            {showCanvasPanel ? (
            <View style={styles.cmsMainStage}>
              <View style={[styles.stageToolbar, { backgroundColor: colors.panelSoft, borderColor: colors.border }]}>
                <View style={styles.stageToolbarLeft}>
                  <View style={[styles.routePill, { backgroundColor: colors.card, borderColor: colors.border }]}>
                    <Text style={[styles.routePillText, { color: colors.text }]}>{`/${form.slug || 'new-page'}`}</Text>
                  </View>
                  <View style={[styles.routePill, { backgroundColor: colors.card, borderColor: colors.border }]}>
                    <Text style={[styles.routePillText, { color: colors.muted }]}>{pagePlacementLabel}</Text>
                  </View>
                </View>

                <View style={styles.stageToolbarCenter}>
                  <View style={[styles.deviceBtn, { backgroundColor: colors.accentSoft, borderColor: colors.accent }]}>
                    <Monitor size={15} color={colors.accent} strokeWidth={2.2} />
                  </View>
                  <View style={[styles.deviceBtn, { backgroundColor: colors.card, borderColor: colors.border }]}>
                    <Tablet size={15} color={colors.muted} strokeWidth={2.2} />
                  </View>
                  <View style={[styles.deviceBtn, { backgroundColor: colors.card, borderColor: colors.border }]}>
                    <Smartphone size={15} color={colors.muted} strokeWidth={2.2} />
                  </View>
                </View>

                <View style={styles.stageToolbarRight}>
                  <TouchableOpacity
                    style={[styles.topbarGhostBtn, { backgroundColor: colors.card, borderColor: colors.border }]}
                    onPress={() => (form.slug ? router.push(`/pages/${form.slug}` as any) : undefined)}
                    activeOpacity={0.88}
                  >
                    <Eye size={15} color={colors.text} strokeWidth={2.2} />
                    <Text style={[styles.topbarGhostBtnText, { color: colors.text }]}>Preview</Text>
                  </TouchableOpacity>
                  <View style={[styles.publishStatePill, { backgroundColor: form.published ? '#DCFCE7' : colors.card, borderColor: form.published ? '#86EFAC' : colors.border }]}>
                    <Text style={[styles.publishStateText, { color: form.published ? '#166534' : colors.muted }]}>{form.published ? 'Ready to ship' : 'Draft mode'}</Text>
                  </View>
                </View>
              </View>

              <View style={[styles.canvasCard, { backgroundColor: colors.panelSoft, borderColor: colors.border }]}>
                <View style={[styles.canvasBlockRail, { borderBottomColor: colors.border }]}>
                  {previewBlocks.length === 0 ? (
                    <View style={[styles.canvasTab, { backgroundColor: colors.card, borderColor: colors.border }]}>
                      <Text style={[styles.canvasTabText, { color: colors.muted }]}>No blocks yet</Text>
                    </View>
                  ) : (
                    previewBlocks.map((block, index) => (
                      <TouchableOpacity
                        key={block.id}
                        style={[
                          styles.canvasTab,
                          block.id === selectedBlock?.id ? { backgroundColor: colors.accent, borderColor: colors.accent } : { backgroundColor: colors.card, borderColor: colors.border },
                        ]}
                        onPress={() => setSelectedBlockId(block.id)}
                        activeOpacity={0.88}
                      >
                        <GripVertical size={13} color={block.id === selectedBlock?.id ? '#FFFFFF' : colors.muted} strokeWidth={2.2} />
                        <Text style={[styles.canvasTabText, { color: block.id === selectedBlock?.id ? '#FFFFFF' : colors.text }]}>{block.title || blockTypeLabel(block.type)}</Text>
                      </TouchableOpacity>
                    ))
                  )}
                </View>

                <LinearGradient colors={isDark ? ['#091325', '#0C1730', '#10254B'] : ['#F8FBFF', '#EEF5FF', '#DBEAFE']} style={[styles.previewSurface, { borderColor: colors.border }]}>
                  <View style={styles.previewHero}>
                    <View style={styles.previewHeroCopy}>
                      <View style={[styles.previewBadge, { backgroundColor: colors.accentSoft, borderColor: colors.accent }]}>
                        <Text style={[styles.previewBadgeText, { color: colors.blueText }]} numberOfLines={1}>
                          {heroBadge}
                        </Text>
                      </View>

                      <Text style={[styles.previewTitle, { color: colors.text }]}>
                        {heroHeadingBlock?.title || form.title || 'Design a StudyFlow page that feels polished and release-ready'}
                      </Text>
                      <Text style={[styles.previewSummary, { color: colors.muted }]}>
                        {heroParagraphBlock?.body || form.summary || 'This canvas shows how your content blocks will feel together once the next synced update reaches users.'}
                      </Text>

                      <View style={styles.previewActionRow}>
                        <TouchableOpacity style={[styles.previewPrimaryAction, { backgroundColor: colors.accent }]} activeOpacity={0.88}>
                          <Text style={styles.previewPrimaryActionText}>{ctaBlocks[0]?.action_label || 'Start Practicing'}</Text>
                        </TouchableOpacity>
                        <TouchableOpacity style={[styles.previewSecondaryAction, { borderColor: colors.border, backgroundColor: colors.card }]} activeOpacity={0.88}>
                          <Text style={[styles.previewSecondaryActionText, { color: colors.text }]}>{ctaBlocks[1]?.action_label || 'Explore Subjects'}</Text>
                        </TouchableOpacity>
                      </View>
                    </View>

                    <View style={[styles.previewVisualCard, { backgroundColor: colors.card, borderColor: colors.border }]}>
                      <View style={[styles.previewVisualGlow, { backgroundColor: colors.accentSoft }]} />
                      <View style={[styles.previewMetricRing, { borderColor: colors.accent }]}>
                        <Text style={[styles.previewMetricValue, { color: colors.text }]}>85%</Text>
                        <Text style={[styles.previewMetricLabel, { color: colors.muted }]}>Ready</Text>
                      </View>
                      <View style={styles.previewVisualList}>
                        {(heroChecklistBlock?.items?.filter((item) => item.trim())?.length
                          ? heroChecklistBlock.items?.filter((item) => item.trim()).slice(0, 3).map((item, index) => ({
                              id: `${heroChecklistBlock.id}_${index}`,
                              label: item,
                            }))
                          : previewBlocks.slice(0, 3).map((block) => ({ id: block.id, label: block.title || blockTypeLabel(block.type) }))).map((item) => (
                          <View key={item.id} style={[styles.previewVisualRow, { backgroundColor: colors.cardSoft, borderColor: colors.border }]}>
                            <Text style={[styles.previewVisualRowText, { color: colors.text }]} numberOfLines={1}>
                              {item.label}
                            </Text>
                          </View>
                        ))}
                      </View>
                    </View>
                  </View>

                  <View style={styles.previewCardsGrid}>
                    {(previewFeatureBlocks.length ? previewFeatureBlocks : BLOCK_TYPES.slice(0, 4).map((type) => createCmsBlock(type))).map((block, index) => (
                      <TouchableOpacity
                        key={block.id || `${block.type}-${index}`}
                        style={[
                          styles.previewMiniCard,
                          {
                            backgroundColor: block.id === selectedBlock?.id ? colors.accentSoft : colors.card,
                            borderColor: block.id === selectedBlock?.id ? colors.accent : colors.border,
                          },
                        ]}
                        onPress={() => block.id && setSelectedBlockId(block.id)}
                        activeOpacity={0.88}
                      >
                        <View style={[styles.previewMiniIcon, { backgroundColor: `${blockToneColor(block.type)}18` }]}>
                          <Text style={[styles.previewMiniIconText, { color: blockToneColor(block.type) }]}>{blockTypeLabel(block.type).slice(0, 1)}</Text>
                        </View>
                        <Text style={[styles.previewMiniTitle, { color: colors.text }]} numberOfLines={1}>
                          {block.title || blockTypeLabel(block.type)}
                        </Text>
                        <Text style={[styles.previewMiniBody, { color: colors.muted }]} numberOfLines={2}>
                          {block.type === 'checklist'
                            ? (block.items?.filter((item) => item.trim()).slice(0, 2).join(' • ') || 'Add polished supporting content, actions, or highlights to this section.')
                            : block.body || 'Add polished supporting content, actions, or highlights to this section.'}
                        </Text>
                      </TouchableOpacity>
                    ))}
                  </View>
                </LinearGradient>
              </View>

              {desktopStudio ? (
              <View style={[styles.builderLowerSection, desktopStudio && styles.builderLowerSectionDesktop]}>
                <View style={[styles.builderHighlightsPanel, { backgroundColor: colors.panelSoft, borderColor: colors.border }]}>
                  <Text style={[styles.builderSectionTitle, { color: colors.text }]}>Powerful features for effortless page building</Text>
                  <View style={styles.builderHighlightsGrid}>
                    {builderHighlights.map((item, index) => (
                      <View key={item.title} style={[styles.builderHighlightCard, { backgroundColor: colors.card, borderColor: colors.border }]}>
                        <View style={[styles.builderHighlightIcon, { backgroundColor: index === 0 ? colors.accentSoft : colors.cardSoft }]}>
                          <Sparkles size={16} color={index === 0 ? colors.accent : colors.muted} strokeWidth={2.2} />
                        </View>
                        <Text style={[styles.builderHighlightTitle, { color: colors.text }]}>{item.title}</Text>
                        <Text style={[styles.builderHighlightBody, { color: colors.muted }]}>{item.body}</Text>
                      </View>
                    ))}
                  </View>
                </View>

                <View style={[styles.mobilePreviewPanel, { backgroundColor: colors.panelSoft, borderColor: colors.border }]}>
                  <Text style={[styles.builderSectionTitle, { color: colors.text }]}>Mobile preview</Text>
                  <View style={[styles.phoneMockup, { borderColor: '#111827', backgroundColor: '#030712' }]}>
                    <View style={styles.phoneNotch} />
                    <View style={styles.phoneScreen}>
                      <View style={styles.phoneHeaderRow}>
                        <View>
                          <Text style={styles.phoneHeaderTitle}>{editingId ? 'Edit Page' : 'New Page'}</Text>
                          <Text style={styles.phoneHeaderSub}>{titleCasePlacement(form.placement)}</Text>
                        </View>
                        <View style={[styles.phonePublishBtn, { backgroundColor: colors.accent }]}>
                          <Text style={styles.phonePublishBtnText}>Publish</Text>
                        </View>
                      </View>

                      <View style={styles.phoneToolbar}>
                        <View style={[styles.phoneToolbarDot, { backgroundColor: colors.accent }]} />
                        <View style={styles.phoneToolbarDot} />
                        <View style={styles.phoneToolbarDot} />
                      </View>

                      <LinearGradient colors={['#08101F', '#0E1E3A', '#123A7A']} style={styles.phoneHeroCard}>
                        <Text style={styles.phoneBadge} numberOfLines={1}>
                          {heroBadge}
                        </Text>
                        <Text style={styles.phoneHeroTitle}>{heroHeadingBlock?.title || form.title || 'Ace your exams anytime, anywhere'}</Text>
                        <Text style={styles.phoneHeroText} numberOfLines={4}>
                          {heroParagraphBlock?.body || form.summary || 'Preview how your owner-synced content will feel on smaller screens before release.'}
                        </Text>
                        <View style={styles.phoneButtonStack}>
                          <View style={[styles.phoneCtaPrimary, { backgroundColor: colors.accent }]}>
                            <Text style={styles.phoneCtaPrimaryText}>{selectedPrimaryCta?.action_label || 'Start Practicing'}</Text>
                          </View>
                          <View style={styles.phoneCtaSecondary}>
                            <Text style={styles.phoneCtaSecondaryText}>{selectedSecondaryCta?.action_label || 'Explore Subjects'}</Text>
                          </View>
                        </View>
                      </LinearGradient>

                      <View style={styles.phoneFeatureList}>
                        {phoneFeatureBlocks.map((block) => (
                          <TouchableOpacity
                            key={block.id}
                            style={[styles.phoneFeatureCard, block.id === selectedBlock?.id && { borderColor: colors.accent }]}
                            onPress={() => setSelectedBlockId(block.id)}
                            activeOpacity={0.88}
                          >
                            <Text style={styles.phoneFeatureTitle} numberOfLines={1}>
                              {block.title || blockTypeLabel(block.type)}
                            </Text>
                            <Text style={styles.phoneFeatureBody} numberOfLines={2}>
                              {block.type === 'checklist'
                                ? (block.items?.filter((item) => item.trim()).slice(0, 2).join(' • ') || 'Tap to edit checklist items.')
                                : block.body || `Tap to edit this ${blockTypeLabel(block.type).toLowerCase()} block.`}
                            </Text>
                          </TouchableOpacity>
                        ))}
                      </View>

                      <View style={styles.phoneBottomNav}>
                        {['Add', 'Content', 'Design', 'Blocks'].map((item, index) => (
                          <View key={item} style={[styles.phoneNavItem, index === 1 && styles.phoneNavItemActive]}>
                            <Text style={[styles.phoneNavText, index === 1 && styles.phoneNavTextActive]}>{item}</Text>
                          </View>
                        ))}
                      </View>
                    </View>
                  </View>

                  <View style={[styles.elementPaletteCard, { backgroundColor: colors.card, borderColor: colors.border }]}>
                    <Text style={[styles.elementPaletteTitle, { color: colors.text }]}>Add element</Text>
                    <View style={[styles.searchBar, styles.elementPaletteSearch, { borderColor: colors.border, backgroundColor: colors.input }]}>
                      <Search size={14} color={colors.muted} strokeWidth={2.2} />
                      <Text style={[styles.elementPaletteSearchText, { color: colors.muted }]}>Search elements...</Text>
                    </View>
                    <View style={styles.elementChipGrid}>
                      {elementChips.map((chip) => (
                        <View key={chip} style={[styles.elementChip, { backgroundColor: colors.cardSoft, borderColor: colors.border }]}>
                          <Text style={[styles.elementChipText, { color: colors.text }]}>{chip}</Text>
                        </View>
                      ))}
                    </View>
                  </View>
                </View>
              </View>
              ) : null}
            </View>
            ) : null}

            {showPreviewPanel && !desktopStudio ? (
              <View style={[styles.mobilePreviewPanel, styles.mobilePreviewPanelStandalone, { backgroundColor: colors.panelSoft, borderColor: colors.border }]}>
                <Text style={[styles.builderSectionTitle, { color: colors.text }]}>Mobile preview</Text>
                <View style={[styles.phoneMockup, { borderColor: '#111827', backgroundColor: '#030712' }]}>
                  <View style={styles.phoneNotch} />
                  <View style={styles.phoneScreen}>
                    <View style={styles.phoneHeaderRow}>
                      <View>
                        <Text style={styles.phoneHeaderTitle}>{editingId ? 'Edit Page' : 'New Page'}</Text>
                        <Text style={styles.phoneHeaderSub}>{titleCasePlacement(form.placement)}</Text>
                      </View>
                      <View style={[styles.phonePublishBtn, { backgroundColor: colors.accent }]}>
                        <Text style={styles.phonePublishBtnText}>Publish</Text>
                      </View>
                    </View>

                    <View style={styles.phoneToolbar}>
                      <View style={[styles.phoneToolbarDot, { backgroundColor: colors.accent }]} />
                      <View style={styles.phoneToolbarDot} />
                      <View style={styles.phoneToolbarDot} />
                    </View>

                    <LinearGradient colors={['#08101F', '#0E1E3A', '#123A7A']} style={styles.phoneHeroCard}>
                      <Text style={styles.phoneBadge} numberOfLines={1}>
                        {heroBadge}
                      </Text>
                      <Text style={styles.phoneHeroTitle}>{heroHeadingBlock?.title || form.title || 'Ace your exams anytime, anywhere'}</Text>
                      <Text style={styles.phoneHeroText} numberOfLines={4}>
                        {heroParagraphBlock?.body || form.summary || 'Preview how your owner-synced content will feel on smaller screens before release.'}
                      </Text>
                      <View style={styles.phoneButtonStack}>
                        <View style={[styles.phoneCtaPrimary, { backgroundColor: colors.accent }]}>
                          <Text style={styles.phoneCtaPrimaryText}>{selectedPrimaryCta?.action_label || 'Start Practicing'}</Text>
                        </View>
                        <View style={styles.phoneCtaSecondary}>
                          <Text style={styles.phoneCtaSecondaryText}>{selectedSecondaryCta?.action_label || 'Explore Subjects'}</Text>
                        </View>
                      </View>
                    </LinearGradient>

                    <View style={styles.phoneFeatureList}>
                      {phoneFeatureBlocks.map((block) => (
                        <TouchableOpacity
                          key={block.id}
                          style={[styles.phoneFeatureCard, block.id === selectedBlock?.id && { borderColor: colors.accent }]}
                          onPress={() => {
                            setSelectedBlockId(block.id);
                            setMobileTab('inspector');
                          }}
                          activeOpacity={0.88}
                        >
                          <Text style={styles.phoneFeatureTitle} numberOfLines={1}>
                            {block.title || blockTypeLabel(block.type)}
                          </Text>
                          <Text style={styles.phoneFeatureBody} numberOfLines={2}>
                            {block.type === 'checklist'
                              ? (block.items?.filter((item) => item.trim()).slice(0, 2).join(' • ') || 'Tap to edit checklist items.')
                              : block.body || `Tap to edit this ${blockTypeLabel(block.type).toLowerCase()} block.`}
                          </Text>
                        </TouchableOpacity>
                      ))}
                    </View>
                  </View>
                </View>

                <View style={[styles.elementPaletteCard, { backgroundColor: colors.card, borderColor: colors.border }]}>
                  <Text style={[styles.elementPaletteTitle, { color: colors.text }]}>Add element</Text>
                  <View style={[styles.searchBar, styles.elementPaletteSearch, { borderColor: colors.border, backgroundColor: colors.input }]}>
                    <Search size={14} color={colors.muted} strokeWidth={2.2} />
                    <Text style={[styles.elementPaletteSearchText, { color: colors.muted }]}>Search elements...</Text>
                  </View>
                  <View style={styles.elementChipGrid}>
                    {elementChips.map((chip) => (
                      <View key={chip} style={[styles.elementChip, { backgroundColor: colors.cardSoft, borderColor: colors.border }]}>
                        <Text style={[styles.elementChipText, { color: colors.text }]}>{chip}</Text>
                      </View>
                    ))}
                  </View>
                </View>
              </View>
            ) : null}

            {showInspectorPanel && visibleInspector ? (
              <View style={[styles.cmsInspectorShell, { backgroundColor: colors.panelSoft, borderColor: colors.border }, desktopStudio && styles.cmsInspectorShellDesktop]}>
                <TouchableOpacity style={styles.inspectorHeader} onPress={() => setOpenEditor((current) => !current)} activeOpacity={0.88}>
                  <View>
                    <Text style={[styles.sidebarSectionEyebrow, { color: colors.blueText }]}>Inspector</Text>
                    <Text style={[styles.inspectorTitle, { color: colors.text }]}>Content and page settings</Text>
                  </View>
                  {!desktopStudio ? (openEditor ? <ChevronUp size={18} color={colors.muted} strokeWidth={2.2} /> : <ChevronDown size={18} color={colors.muted} strokeWidth={2.2} />) : null}
                </TouchableOpacity>

                <View style={styles.inspectorTabRow}>
                  <View style={[styles.inspectorTab, { backgroundColor: colors.accent, borderColor: colors.accent }]}>
                    <Text style={styles.inspectorTabTextActive}>Content</Text>
                  </View>
                  <View style={[styles.inspectorTab, { backgroundColor: colors.card, borderColor: colors.border }]}>
                    <Text style={[styles.inspectorTabText, { color: colors.muted }]}>Design</Text>
                  </View>
                  <View style={[styles.inspectorTab, { backgroundColor: colors.card, borderColor: colors.border }]}>
                    <Text style={[styles.inspectorTabText, { color: colors.muted }]}>Advanced</Text>
                  </View>
                </View>

                {desktopStudio || openEditor ? (
                  <>
                    <View style={[styles.inspectorHeroCard, { backgroundColor: colors.card, borderColor: colors.border }]}>
                      <View style={styles.inspectorHeroHeader}>
                        <View>
                          <Text style={[styles.inspectorHeroTitle, { color: colors.text }]}>{selectedBlockTitle}</Text>
                          <Text style={[styles.inspectorHeroSub, { color: colors.blueText }]}>{selectedBlock ? blockTypeLabel(selectedBlock.type) : 'Section'}</Text>
                        </View>
                        <GripVertical size={16} color={colors.muted} strokeWidth={2.2} />
                      </View>
                      <Text style={[styles.inspectorHeroBody, { color: colors.muted }]}>
                        Fine-tune the main content, metadata, and CTA copy that shape this page in the release flow.
                      </Text>
                    </View>

                    <View style={[styles.editorSection, { backgroundColor: colors.card, borderColor: colors.border }]}>
                      <Text style={[styles.editorSectionTitle, { color: colors.text }]}>Page setup</Text>
                      <Text style={[styles.fieldLabel, { color: colors.text }]}>Title</Text>
                      <TextInput
                        value={form.title}
                        onChangeText={(title) => setForm((current) => ({ ...current, title, slug: current.slug || slugifyPageTitle(title) }))}
                        style={[styles.input, { color: colors.text, borderColor: colors.border, backgroundColor: colors.input }]}
                        placeholder="Exam Success Blueprint"
                        placeholderTextColor={colors.muted}
                      />

                      <View style={styles.formGrid}>
                        <View style={styles.formGridItem}>
                          <Text style={[styles.fieldLabel, { color: colors.text }]}>Slug</Text>
                          <TextInput
                            value={form.slug}
                            onChangeText={(slug) => setForm((current) => ({ ...current, slug }))}
                            style={[styles.input, { color: colors.text, borderColor: colors.border, backgroundColor: colors.input }]}
                            placeholder="exam-success-blueprint"
                            placeholderTextColor={colors.muted}
                          />
                        </View>
                      </View>

                      <Text style={[styles.fieldLabel, { color: colors.text }]}>Summary</Text>
                      <TextInput
                        value={form.summary}
                        onChangeText={(summary) => setForm((current) => ({ ...current, summary }))}
                        style={[styles.input, styles.multiline, { color: colors.text, borderColor: colors.border, backgroundColor: colors.input }]}
                        multiline
                        placeholder="Short summary shown on cards and page headers."
                        placeholderTextColor={colors.muted}
                      />

                      <Text style={[styles.fieldLabel, { color: colors.text }]}>Placement</Text>
                      <View style={styles.chipRow}>
                        {(['more', 'home', 'hidden'] as const).map((placement) => {
                          const active = form.placement === placement;
                          return (
                            <TouchableOpacity
                              key={placement}
                              style={[styles.chip, active && { backgroundColor: colors.accentSoft, borderColor: colors.accent }]}
                              onPress={() => setForm((current) => ({ ...current, placement }))}
                              activeOpacity={0.88}
                            >
                              <Text style={[styles.chipText, active && { color: colors.accent }]}>{titleCasePlacement(placement)}</Text>
                            </TouchableOpacity>
                          );
                        })}
                      </View>

                      <Text style={[styles.fieldLabel, { color: colors.text }]}>Icon</Text>
                      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.horizontalChipRail}>
                        {CMS_ICON_OPTIONS.map((icon) => {
                          const active = form.icon === icon;
                          return (
                            <TouchableOpacity
                              key={icon}
                              style={[styles.chip, active && { backgroundColor: colors.accentSoft, borderColor: colors.accent }]}
                              onPress={() => setForm((current) => ({ ...current, icon }))}
                              activeOpacity={0.88}
                            >
                              <Text style={[styles.chipText, active && { color: colors.accent }]}>{icon}</Text>
                            </TouchableOpacity>
                          );
                        })}
                      </ScrollView>

                      <View style={[styles.toggleRow, { borderColor: colors.border, backgroundColor: colors.input }]}>
                        <View style={styles.toggleTextWrap}>
                          <Text style={[styles.toggleTitle, { color: colors.text }]}>Published</Text>
                          <Text style={[styles.toggleText, { color: colors.muted }]}>Ship this page with the next sync.</Text>
                        </View>
                        <Switch value={form.published} onValueChange={(published) => setForm((current) => ({ ...current, published }))} />
                      </View>

                      <View style={[styles.toggleRow, { borderColor: colors.border, backgroundColor: colors.input }]}>
                        <View style={styles.toggleTextWrap}>
                          <Text style={[styles.toggleTitle, { color: colors.text }]}>Show in navigation</Text>
                          <Text style={[styles.toggleText, { color: colors.muted }]}>Surface this page in the app menu when it is live.</Text>
                        </View>
                        <Switch value={form.show_in_navigation} onValueChange={(show_in_navigation) => setForm((current) => ({ ...current, show_in_navigation }))} />
                      </View>
                    </View>

                    <View style={[styles.editorSection, { backgroundColor: colors.card, borderColor: colors.border }]}>
                      <View style={styles.sectionHeaderRow}>
                        <View style={styles.paneHeaderText}>
                          <Text style={[styles.editorSectionTitle, { color: colors.text }]}>Content blocks</Text>
                          <Text style={[styles.paneText, { color: colors.muted }]}>Build the page with reusable synced sections.</Text>
                        </View>
                        <View style={[styles.metricBadge, { backgroundColor: colors.cardSoft, borderColor: colors.border }]}>
                          <Text style={[styles.metricBadgeLabel, { color: colors.muted }]}>Blocks</Text>
                          <Text style={[styles.metricBadgeValue, { color: colors.text }]}>{form.blocks.length}</Text>
                        </View>
                      </View>

                      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.horizontalChipRail}>
                        {BLOCK_TYPES.map((type) => (
                          <TouchableOpacity
                            key={type}
                            style={[styles.addBlockBtn, { backgroundColor: colors.cardSoft, borderColor: colors.border }]}
                            onPress={() => {
                              const nextBlock = createCmsBlock(type);
                              setForm((current) => ({ ...current, blocks: [...current.blocks, nextBlock] }));
                              setSelectedBlockId(nextBlock.id);
                            }}
                            activeOpacity={0.88}
                          >
                            <Plus size={14} color={colors.accent} strokeWidth={2.2} />
                            <Text style={[styles.addBlockText, { color: colors.text }]}>{blockTypeLabel(type)}</Text>
                          </TouchableOpacity>
                        ))}
                      </ScrollView>

                      <Text style={[styles.fieldLabel, { color: colors.text }]}>Button 1</Text>
                      <View style={styles.formGrid}>
                        <View style={styles.formGridItem}>
                          <TextInput
                            value={selectedPrimaryCta?.action_label ?? ''}
                            onChangeText={(action_label) => {
                              if (selectedPrimaryCta) updateBlock(selectedPrimaryCta.id, { action_label });
                            }}
                            style={[styles.input, { color: colors.text, borderColor: colors.border, backgroundColor: colors.input }]}
                            placeholder="Start Practicing"
                            placeholderTextColor={colors.muted}
                          />
                        </View>
                        <View style={styles.formGridItem}>
                          <TextInput
                            value={selectedPrimaryCta?.action_route ?? ''}
                            onChangeText={(action_route) => {
                              if (selectedPrimaryCta) updateBlock(selectedPrimaryCta.id, { action_route });
                            }}
                            style={[styles.input, { color: colors.text, borderColor: colors.border, backgroundColor: colors.input }]}
                            placeholder="#"
                            placeholderTextColor={colors.muted}
                          />
                        </View>
                      </View>

                      <Text style={[styles.fieldLabel, { color: colors.text }]}>Button 2</Text>
                      <View style={styles.formGrid}>
                        <View style={styles.formGridItem}>
                          <TextInput
                            value={selectedSecondaryCta?.action_label ?? ''}
                            onChangeText={(action_label) => {
                              if (selectedSecondaryCta) updateBlock(selectedSecondaryCta.id, { action_label });
                            }}
                            style={[styles.input, { color: colors.text, borderColor: colors.border, backgroundColor: colors.input }]}
                            placeholder="Explore Subjects"
                            placeholderTextColor={colors.muted}
                          />
                        </View>
                        <View style={styles.formGridItem}>
                          <TextInput
                            value={selectedSecondaryCta?.action_route ?? ''}
                            onChangeText={(action_route) => {
                              if (selectedSecondaryCta) updateBlock(selectedSecondaryCta.id, { action_route });
                            }}
                            style={[styles.input, { color: colors.text, borderColor: colors.border, backgroundColor: colors.input }]}
                            placeholder="#"
                            placeholderTextColor={colors.muted}
                          />
                        </View>
                      </View>

                      <View style={styles.blockStack}>
                        {form.blocks.length === 0 ? (
                          <View style={[styles.emptyState, { backgroundColor: colors.cardSoft, borderColor: colors.border }]}>
                            <Sparkles size={18} color={colors.muted} strokeWidth={2.2} />
                            <Text style={[styles.emptyStateTitle, { color: colors.text }]}>No blocks yet</Text>
                            <Text style={[styles.emptyStateText, { color: colors.muted }]}>Add a heading, CTA, banner, or checklist to start shaping the layout.</Text>
                          </View>
                        ) : (
                          form.blocks.map((block, index) => (
                            <TouchableOpacity
                              key={block.id}
                              style={[
                                styles.blockCard,
                                {
                                  borderColor: block.id === selectedBlock?.id ? colors.accent : colors.border,
                                  backgroundColor: block.id === selectedBlock?.id ? colors.accentSoft : colors.cardSoft,
                                },
                              ]}
                              onPress={() => setSelectedBlockId(block.id)}
                              activeOpacity={0.92}
                            >
                              <View style={styles.blockCardTop}>
                                <View style={styles.blockCardMain}>
                                  <View style={[styles.blockTypePill, { backgroundColor: `${blockToneColor(block.type)}18` }]}>
                                    <Text style={[styles.blockTypePillText, { color: blockToneColor(block.type) }]}>{blockTypeLabel(block.type)}</Text>
                                  </View>
                                  <Text style={[styles.blockTitle, { color: colors.text }]}>{block.title || `Block ${index + 1}`}</Text>
                                </View>
                                <View style={styles.blockActions}>
                                  <TouchableOpacity style={[styles.sidebarMiniBtn, { backgroundColor: colors.card, borderColor: colors.border }]} onPress={() => moveBlock(block.id, -1)} activeOpacity={0.88}>
                                    <Text style={[styles.smallBtnText, { color: colors.text }]}>Up</Text>
                                  </TouchableOpacity>
                                  <TouchableOpacity style={[styles.sidebarMiniBtn, { backgroundColor: colors.card, borderColor: colors.border }]} onPress={() => moveBlock(block.id, 1)} activeOpacity={0.88}>
                                    <Text style={[styles.smallBtnText, { color: colors.text }]}>Down</Text>
                                  </TouchableOpacity>
                                  <TouchableOpacity style={[styles.sidebarMiniBtn, { backgroundColor: '#FEE2E2', borderColor: '#FECACA' }]} onPress={() => removeBlock(block.id)} activeOpacity={0.88}>
                                    <Trash2 size={14} color="#DC2626" strokeWidth={2.2} />
                                  </TouchableOpacity>
                                </View>
                              </View>

                              <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.horizontalChipRail}>
                                {BLOCK_TYPES.map((type) => {
                                  const active = block.type === type;
                                  return (
                                    <TouchableOpacity
                                      key={type}
                                      style={[styles.chip, active && { backgroundColor: colors.accentSoft, borderColor: colors.accent }]}
                                      onPress={() => updateBlock(block.id, { type })}
                                      activeOpacity={0.88}
                                    >
                                      <Text style={[styles.chipText, active && { color: colors.accent }]}>{blockTypeLabel(type)}</Text>
                                    </TouchableOpacity>
                                  );
                                })}
                              </ScrollView>

                              <TextInput
                                value={block.title}
                                onChangeText={(title) => updateBlock(block.id, { title })}
                                style={[styles.input, { color: colors.text, borderColor: colors.border, backgroundColor: colors.input }]}
                                placeholder="Block title"
                                placeholderTextColor={colors.muted}
                              />

                              <TextInput
                                value={block.body}
                                onChangeText={(body) => updateBlock(block.id, { body })}
                                style={[styles.input, styles.multiline, { color: colors.text, borderColor: colors.border, backgroundColor: colors.input }]}
                                multiline
                                placeholder="Main content"
                                placeholderTextColor={colors.muted}
                              />

                              {block.type === 'checklist' ? (
                                <TextInput
                                  value={(block.items ?? []).join('\n')}
                                  onChangeText={(value) => updateBlock(block.id, { items: value.split('\n') })}
                                  style={[styles.input, styles.multiline, { color: colors.text, borderColor: colors.border, backgroundColor: colors.input }]}
                                  multiline
                                  placeholder="One checklist item per line"
                                  placeholderTextColor={colors.muted}
                                />
                              ) : null}

                              {block.type === 'callout' ? (
                                <View style={styles.chipRow}>
                                  {(['default', 'info', 'success', 'warning'] as const).map((tone) => {
                                    const active = block.tone === tone;
                                    return (
                                      <TouchableOpacity
                                        key={tone}
                                        style={[styles.chip, active && { backgroundColor: colors.accentSoft, borderColor: colors.accent }]}
                                        onPress={() => updateBlock(block.id, { tone })}
                                        activeOpacity={0.88}
                                      >
                                        <Text style={[styles.chipText, active && { color: colors.accent }]}>{tone}</Text>
                                      </TouchableOpacity>
                                    );
                                  })}
                                </View>
                              ) : null}

                              {block.type === 'cta' ? (
                                <View style={styles.formGrid}>
                                  <View style={styles.formGridItem}>
                                    <TextInput
                                      value={block.action_label ?? ''}
                                      onChangeText={(action_label) => updateBlock(block.id, { action_label })}
                                      style={[styles.input, { color: colors.text, borderColor: colors.border, backgroundColor: colors.input }]}
                                      placeholder="Button label"
                                      placeholderTextColor={colors.muted}
                                    />
                                  </View>
                                  <View style={styles.formGridItem}>
                                    <TextInput
                                      value={block.action_route ?? ''}
                                      onChangeText={(action_route) => updateBlock(block.id, { action_route })}
                                      style={[styles.input, { color: colors.text, borderColor: colors.border, backgroundColor: colors.input }]}
                                      placeholder="/planner or /practice"
                                      placeholderTextColor={colors.muted}
                                    />
                                  </View>
                                </View>
                              ) : null}
                            </TouchableOpacity>
                          ))
                        )}
                      </View>
                    </View>
                  </>
                ) : null}
              </View>
            ) : null}
          </View>
        </View>
      </ScrollView>

      {mobileStudio ? (
        <View style={[styles.mobileDock, { backgroundColor: colors.panel, borderTopColor: colors.border }]}>
          {[
            { key: 'pages' as const, label: 'Pages' },
            { key: 'canvas' as const, label: 'Canvas' },
            { key: 'preview' as const, label: 'Preview' },
            { key: 'inspector' as const, label: 'Inspect' },
          ].map((item) => {
            const active = mobileTab === item.key;
            return (
              <TouchableOpacity
                key={item.key}
                style={[styles.mobileDockItem, active && { backgroundColor: colors.accentSoft }]}
                onPress={() => setMobileTab(item.key)}
                activeOpacity={0.88}
              >
                <Text style={[styles.mobileDockText, { color: active ? colors.accent : colors.muted }]}>{item.label}</Text>
              </TouchableOpacity>
            );
          })}
        </View>
      ) : null}
    </SafeAreaView>
  );

  return (
    <SafeAreaView style={[styles.safe, { backgroundColor: colors.screen }]}>
      <ScrollView style={styles.scroll} showsVerticalScrollIndicator={false}>
        <LinearGradient colors={['#08101F', '#14315E', '#2563EB']} style={[styles.hero, compactStudio && styles.heroCompact]}>
          <View style={[styles.heroTopRow, compactStudio && styles.heroTopRowCompact]}>
            <TouchableOpacity style={styles.backBtn} onPress={() => router.back()} activeOpacity={0.88}>
              <ArrowLeft size={18} color="#fff" strokeWidth={2.2} />
            </TouchableOpacity>
            <TouchableOpacity
              style={styles.heroActionBtn}
              onPress={() => {
                resetForm();
                setOpenEditor(true);
              }}
              activeOpacity={0.88}
            >
              <Plus size={15} color="#FFFFFF" strokeWidth={2.2} />
              <Text style={styles.heroActionBtnText}>New Page</Text>
            </TouchableOpacity>
          </View>

          <Text style={styles.heroEyebrow}>No-code publishing workspace</Text>
          <Text style={[styles.heroTitle, compactStudio && styles.heroTitleCompact]}>CMS Studio</Text>
          <Text style={styles.heroText}>
            Design synced pages, banners, and content surfaces that users receive after the next successful refresh.
          </Text>

          <View style={[styles.heroStatRow, !tabletStudio && styles.heroStatRowStack]}>
            <View style={styles.heroStatCard}>
              <Text style={styles.heroStatLabel}>Pages</Text>
              <Text style={styles.heroStatValue}>{pages.length}</Text>
            </View>
            <View style={styles.heroStatCard}>
              <Text style={styles.heroStatLabel}>Published</Text>
              <Text style={styles.heroStatValue}>{publishedCount}</Text>
            </View>
            <View style={styles.heroStatCard}>
              <Text style={styles.heroStatLabel}>Home</Text>
              <Text style={styles.heroStatValue}>{homeCount}</Text>
            </View>
          </View>
        </LinearGradient>

        <View style={[styles.workspace, desktopStudio && styles.workspaceDesktop]}>
          <View style={[styles.workspaceCard, styles.libraryPane, { backgroundColor: colors.card, borderColor: colors.border }, desktopStudio && styles.libraryPaneDesktop]}>
            <View style={styles.paneHeader}>
              <View style={styles.paneHeaderText}>
                <Text style={[styles.paneEyebrow, { color: colors.blueText }]}>Library</Text>
                <Text style={[styles.paneTitle, { color: colors.text }]}>Pages and surfaces</Text>
                <Text style={[styles.paneText, { color: colors.muted }]}>
                  Search, review status, and jump into editing any page already in the publishing system.
                </Text>
              </View>
              <View style={[styles.metricBadge, { backgroundColor: colors.cardSoft, borderColor: colors.border }]}>
                <Text style={[styles.metricBadgeLabel, { color: colors.muted }]}>Live</Text>
                <Text style={[styles.metricBadgeValue, { color: colors.text }]}>{publishedCount}</Text>
              </View>
            </View>

            <View style={[styles.searchBar, { borderColor: colors.border, backgroundColor: colors.input }]}>
              <Search size={16} color={colors.muted} strokeWidth={2.2} />
              <TextInput
                value={search}
                onChangeText={setSearch}
                style={[styles.searchInput, { color: colors.text }]}
                placeholder="Search title, slug, or summary"
                placeholderTextColor={colors.muted}
              />
            </View>

            <View style={styles.librarySnapshot}>
              <View style={[styles.snapshotCard, { backgroundColor: colors.cardSoft, borderColor: colors.border }]}>
                <Text style={[styles.snapshotLabel, { color: colors.muted }]}>Home pages</Text>
                <Text style={[styles.snapshotValue, { color: colors.text }]}>{homeCount}</Text>
              </View>
              <View style={[styles.snapshotCard, { backgroundColor: colors.cardSoft, borderColor: colors.border }]}>
                <Text style={[styles.snapshotLabel, { color: colors.muted }]}>Hidden drafts</Text>
                <Text style={[styles.snapshotValue, { color: colors.text }]}>{hiddenCount}</Text>
              </View>
            </View>

            <View style={styles.pageList}>
              {filteredPages.length === 0 ? (
                <View style={[styles.emptyState, { backgroundColor: colors.cardSoft, borderColor: colors.border }]}>
                  <PanelTop size={18} color={colors.muted} strokeWidth={2.2} />
                  <Text style={[styles.emptyStateTitle, { color: colors.text }]}>No CMS pages yet</Text>
                  <Text style={[styles.emptyStateText, { color: colors.muted }]}>
                    Start by creating a page, a banner, or a hidden draft you can publish later.
                  </Text>
                </View>
              ) : (
                filteredPages.map((page) => (
                  <TouchableOpacity
                    key={page.id}
                    style={[styles.pageCard, { backgroundColor: colors.cardSoft, borderColor: colors.border }]}
                    onPress={() => {
                      setEditingId(page.id);
                      setForm(customPageToDraft(page));
                      setOpenEditor(true);
                    }}
                    activeOpacity={0.9}
                  >
                    <View style={styles.pageCardTop}>
                      <View style={styles.pageMetaMain}>
                        <Text style={[styles.pageTitle, { color: colors.text }]} numberOfLines={1}>
                          {page.title}
                        </Text>
                        <Text style={[styles.pageMeta, { color: colors.muted }]}>
                          {`/pages/${page.slug} • ${titleCasePlacement(page.placement)} • ${page.published ? 'Published' : 'Draft'}`}
                        </Text>
                      </View>
                      <View style={[styles.pageStatusPill, { backgroundColor: page.published ? '#DCFCE7' : '#DBEAFE' }]}>
                        <Text style={styles.pageStatusText}>{page.published ? 'Live' : 'Draft'}</Text>
                      </View>
                    </View>

                    <Text style={[styles.pageSummary, { color: colors.muted }]} numberOfLines={2}>
                      {page.summary}
                    </Text>

                    <View style={styles.pageCardFooter}>
                      <View style={styles.pageFooterMeta}>
                        <Text style={[styles.pageFooterMetaText, { color: colors.muted }]}>
                          {page.show_in_navigation ? 'Visible in nav' : 'Hidden from nav'}
                        </Text>
                      </View>
                      <View style={styles.pageActions}>
                        <TouchableOpacity
                          style={[styles.iconActionBtn, { backgroundColor: colors.card }]}
                          onPress={() => router.push(`/pages/${page.slug}` as any)}
                          activeOpacity={0.88}
                        >
                          <Eye size={16} color="#1D4ED8" strokeWidth={2.2} />
                        </TouchableOpacity>
                        <TouchableOpacity
                          style={[styles.iconActionBtn, { backgroundColor: '#FEE2E2' }]}
                          onPress={() => void handleDelete(page.id)}
                          activeOpacity={0.88}
                        >
                          <Trash2 size={16} color="#DC2626" strokeWidth={2.2} />
                        </TouchableOpacity>
                      </View>
                    </View>
                  </TouchableOpacity>
                ))
              )}
            </View>
          </View>

          <View style={[styles.workspaceCard, styles.editorPane, { backgroundColor: colors.card, borderColor: colors.border }, desktopStudio && styles.editorPaneDesktop]}>
            <TouchableOpacity style={styles.editorHeader} onPress={() => setOpenEditor((current) => !current)} activeOpacity={0.88}>
              <View style={styles.paneHeaderText}>
                <Text style={[styles.paneEyebrow, { color: colors.blueText }]}>Editor</Text>
                <Text style={[styles.paneTitle, { color: colors.text }]}>{editingId ? 'Update current page' : 'Create a new page'}</Text>
                <Text style={[styles.paneText, { color: colors.muted }]}>
                  Structure the page, choose where it appears, and decide whether it is ready to publish.
                </Text>
              </View>
              {openEditor ? <ChevronUp size={18} color={colors.muted} strokeWidth={2.2} /> : <ChevronDown size={18} color={colors.muted} strokeWidth={2.2} />}
            </TouchableOpacity>

            {openEditor ? (
              <>
                <View style={[styles.editorLead, { backgroundColor: colors.cardSoft, borderColor: colors.border }]}>
                  <View style={styles.editorLeadMain}>
                    <Text style={[styles.editorLeadEyebrow, { color: colors.muted }]}>Current build</Text>
                    <Text style={[styles.editorLeadTitle, { color: colors.text }]}>
                      {editingId ? form.title || 'Editing selected page' : 'Start a page that can ship with the next sync'}
                    </Text>
                    <Text style={[styles.editorLeadText, { color: colors.muted }]}>
                      This workspace is built for owner publishing, so every change here is meant to become part of the offline-first app experience users receive after reconnecting.
                    </Text>
                  </View>
                  <View style={styles.editorLeadStats}>
                    <View style={[styles.metricBadge, styles.editorLeadBadge, { backgroundColor: colors.card, borderColor: colors.border }]}>
                      <Text style={[styles.metricBadgeLabel, { color: colors.muted }]}>Blocks</Text>
                      <Text style={[styles.metricBadgeValue, { color: colors.text }]}>{form.blocks.length}</Text>
                    </View>
                    <View style={[styles.metricBadge, styles.editorLeadBadge, { backgroundColor: colors.card, borderColor: colors.border }]}>
                      <Text style={[styles.metricBadgeLabel, { color: colors.muted }]}>Placement</Text>
                      <Text style={[styles.metricBadgeValue, { color: colors.text }]}>{pagePlacementLabel}</Text>
                    </View>
                    <View style={[styles.metricBadge, styles.editorLeadBadge, { backgroundColor: colors.card, borderColor: colors.border }]}>
                      <Text style={[styles.metricBadgeLabel, { color: colors.muted }]}>Mode</Text>
                      <Text style={[styles.metricBadgeValue, { color: colors.text }]}>{form.published ? 'Live' : 'Draft'}</Text>
                    </View>
                  </View>
                </View>

                <View style={[styles.editorSection, { backgroundColor: colors.cardSoft, borderColor: colors.border }]}>
                  <Text style={[styles.editorSectionTitle, { color: colors.text }]}>Page setup</Text>

                  <Text style={[styles.fieldLabel, { color: colors.text }]}>Title</Text>
                  <TextInput
                    value={form.title}
                    onChangeText={(title) => setForm((current) => ({ ...current, title, slug: current.slug || slugifyPageTitle(title) }))}
                    style={[styles.input, { color: colors.text, borderColor: colors.border, backgroundColor: colors.input }]}
                    placeholder="Exam Success Blueprint"
                    placeholderTextColor={colors.muted}
                  />

                  <View style={[styles.formGrid, tabletStudio && styles.formGridTwoCol]}>
                    <View style={styles.formGridItem}>
                      <Text style={[styles.fieldLabel, { color: colors.text }]}>Slug</Text>
                      <TextInput
                        value={form.slug}
                        onChangeText={(slug) => setForm((current) => ({ ...current, slug }))}
                        style={[styles.input, { color: colors.text, borderColor: colors.border, backgroundColor: colors.input }]}
                        placeholder="exam-success-blueprint"
                        placeholderTextColor={colors.muted}
                      />
                    </View>

                    <View style={styles.formGridItem}>
                      <Text style={[styles.fieldLabel, { color: colors.text }]}>Icon</Text>
                      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.horizontalChipRail}>
                        {CMS_ICON_OPTIONS.map((icon) => {
                          const active = form.icon === icon;
                          return (
                            <TouchableOpacity
                              key={icon}
                              style={[styles.chip, active && styles.chipActive]}
                              onPress={() => setForm((current) => ({ ...current, icon }))}
                              activeOpacity={0.88}
                            >
                              <Text style={[styles.chipText, active && styles.chipTextActive]}>{icon}</Text>
                            </TouchableOpacity>
                          );
                        })}
                      </ScrollView>
                    </View>
                  </View>

                  <Text style={[styles.fieldLabel, { color: colors.text }]}>Summary</Text>
                  <TextInput
                    value={form.summary}
                    onChangeText={(summary) => setForm((current) => ({ ...current, summary }))}
                    style={[styles.input, styles.multiline, { color: colors.text, borderColor: colors.border, backgroundColor: colors.input }]}
                    multiline
                    placeholder="Short summary shown on cards and page headers."
                    placeholderTextColor={colors.muted}
                  />

                  <Text style={[styles.fieldLabel, { color: colors.text }]}>Placement</Text>
                  <View style={styles.chipRow}>
                    {(['more', 'home', 'hidden'] as const).map((placement) => {
                      const active = form.placement === placement;
                      return (
                        <TouchableOpacity
                          key={placement}
                          style={[styles.chip, active && styles.chipActive]}
                          onPress={() => setForm((current) => ({ ...current, placement }))}
                          activeOpacity={0.88}
                        >
                          <Text style={[styles.chipText, active && styles.chipTextActive]}>{titleCasePlacement(placement)}</Text>
                        </TouchableOpacity>
                      );
                    })}
                  </View>

                  <View style={[styles.toggleRow, { borderColor: colors.border, backgroundColor: colors.input }]}>
                    <View style={styles.toggleTextWrap}>
                      <Text style={[styles.toggleTitle, { color: colors.text }]}>Published</Text>
                      <Text style={[styles.toggleText, { color: colors.muted }]}>Ship this page with the next sync.</Text>
                    </View>
                    <Switch value={form.published} onValueChange={(published) => setForm((current) => ({ ...current, published }))} />
                  </View>

                  <View style={[styles.toggleRow, { borderColor: colors.border, backgroundColor: colors.input }]}>
                    <View style={styles.toggleTextWrap}>
                      <Text style={[styles.toggleTitle, { color: colors.text }]}>Show in navigation</Text>
                      <Text style={[styles.toggleText, { color: colors.muted }]}>Surface this page in the app menu when it is live.</Text>
                    </View>
                    <Switch value={form.show_in_navigation} onValueChange={(show_in_navigation) => setForm((current) => ({ ...current, show_in_navigation }))} />
                  </View>
                </View>

                <View style={[styles.editorSection, { backgroundColor: colors.cardSoft, borderColor: colors.border }]}>
                  <View style={styles.sectionHeaderRow}>
                    <View style={styles.paneHeaderText}>
                      <Text style={[styles.editorSectionTitle, { color: colors.text }]}>Content blocks</Text>
                      <Text style={[styles.paneText, { color: colors.muted }]}>
                        Stack reusable blocks to shape the page without touching code.
                      </Text>
                    </View>
                    <View style={[styles.metricBadge, { backgroundColor: colors.card, borderColor: colors.border }]}>
                      <Text style={[styles.metricBadgeLabel, { color: colors.muted }]}>Blocks</Text>
                      <Text style={[styles.metricBadgeValue, { color: colors.text }]}>{form.blocks.length}</Text>
                    </View>
                  </View>

                  <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.horizontalChipRail}>
                    {BLOCK_TYPES.map((type) => (
                      <TouchableOpacity
                        key={type}
                        style={styles.addBlockBtn}
                        onPress={() => setForm((current) => ({ ...current, blocks: [...current.blocks, createCmsBlock(type)] }))}
                        activeOpacity={0.88}
                      >
                        <Plus size={14} color="#1D4ED8" strokeWidth={2.2} />
                        <Text style={styles.addBlockText}>{blockTypeLabel(type)}</Text>
                      </TouchableOpacity>
                    ))}
                  </ScrollView>

                  <View style={styles.blockStack}>
                    {form.blocks.length === 0 ? (
                      <View style={[styles.emptyState, { backgroundColor: colors.card, borderColor: colors.border }]}>
                        <Sparkles size={18} color={colors.muted} strokeWidth={2.2} />
                        <Text style={[styles.emptyStateTitle, { color: colors.text }]}>No blocks yet</Text>
                        <Text style={[styles.emptyStateText, { color: colors.muted }]}>
                          Add a banner, callout, CTA, or text block to start shaping the page.
                        </Text>
                      </View>
                    ) : (
                      form.blocks.map((block, index) => (
                        <View key={block.id} style={[styles.blockCard, { borderColor: colors.border, backgroundColor: colors.card }]}>
                          <View style={styles.blockCardTop}>
                            <View style={styles.blockCardMain}>
                              <View style={[styles.blockTypePill, { backgroundColor: `${blockToneColor(block.type)}18` }]}>
                                <Text style={[styles.blockTypePillText, { color: blockToneColor(block.type) }]}>{blockTypeLabel(block.type)}</Text>
                              </View>
                              <Text style={[styles.blockTitle, { color: colors.text }]}>Block {index + 1}</Text>
                            </View>
                            <View style={styles.blockActions}>
                              <TouchableOpacity style={styles.smallBtn} onPress={() => moveBlock(block.id, -1)} activeOpacity={0.88}>
                                <Text style={styles.smallBtnText}>Up</Text>
                              </TouchableOpacity>
                              <TouchableOpacity style={styles.smallBtn} onPress={() => moveBlock(block.id, 1)} activeOpacity={0.88}>
                                <Text style={styles.smallBtnText}>Down</Text>
                              </TouchableOpacity>
                              <TouchableOpacity style={[styles.smallBtn, styles.smallBtnDanger]} onPress={() => removeBlock(block.id)} activeOpacity={0.88}>
                                <Text style={styles.smallBtnDangerText}>Delete</Text>
                              </TouchableOpacity>
                            </View>
                          </View>

                          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.horizontalChipRail}>
                            {BLOCK_TYPES.map((type) => {
                              const active = block.type === type;
                              return (
                                <TouchableOpacity
                                  key={type}
                                  style={[styles.chip, active && styles.chipActive]}
                                  onPress={() => updateBlock(block.id, { type })}
                                  activeOpacity={0.88}
                                >
                                  <Text style={[styles.chipText, active && styles.chipTextActive]}>{blockTypeLabel(type)}</Text>
                                </TouchableOpacity>
                              );
                            })}
                          </ScrollView>

                          <TextInput
                            value={block.title}
                            onChangeText={(title) => updateBlock(block.id, { title })}
                            style={[styles.input, { color: colors.text, borderColor: colors.border, backgroundColor: colors.input }]}
                            placeholder="Block title"
                            placeholderTextColor={colors.muted}
                          />

                          <TextInput
                            value={block.body}
                            onChangeText={(body) => updateBlock(block.id, { body })}
                            style={[styles.input, styles.multiline, { color: colors.text, borderColor: colors.border, backgroundColor: colors.input }]}
                            multiline
                            placeholder="Main content"
                            placeholderTextColor={colors.muted}
                          />

                          {block.type === 'checklist' ? (
                            <TextInput
                              value={(block.items ?? []).join('\n')}
                              onChangeText={(value) => updateBlock(block.id, { items: value.split('\n') })}
                              style={[styles.input, styles.multiline, { color: colors.text, borderColor: colors.border, backgroundColor: colors.input }]}
                              multiline
                              placeholder="One checklist item per line"
                              placeholderTextColor={colors.muted}
                            />
                          ) : null}

                          {block.type === 'callout' ? (
                            <View style={styles.chipRow}>
                              {(['default', 'info', 'success', 'warning'] as const).map((tone) => {
                                const active = block.tone === tone;
                                return (
                                  <TouchableOpacity key={tone} style={[styles.chip, active && styles.chipActive]} onPress={() => updateBlock(block.id, { tone })} activeOpacity={0.88}>
                                    <Text style={[styles.chipText, active && styles.chipTextActive]}>{tone}</Text>
                                  </TouchableOpacity>
                                );
                              })}
                            </View>
                          ) : null}

                          {block.type === 'cta' ? (
                            <View style={[styles.formGrid, tabletStudio && styles.formGridTwoCol]}>
                              <View style={styles.formGridItem}>
                                <TextInput
                                  value={block.action_label ?? ''}
                                  onChangeText={(action_label) => updateBlock(block.id, { action_label })}
                                  style={[styles.input, { color: colors.text, borderColor: colors.border, backgroundColor: colors.input }]}
                                  placeholder="Button label"
                                  placeholderTextColor={colors.muted}
                                />
                              </View>
                              <View style={styles.formGridItem}>
                                <TextInput
                                  value={block.action_route ?? ''}
                                  onChangeText={(action_route) => updateBlock(block.id, { action_route })}
                                  style={[styles.input, { color: colors.text, borderColor: colors.border, backgroundColor: colors.input }]}
                                  placeholder="/planner or /practice"
                                  placeholderTextColor={colors.muted}
                                />
                              </View>
                            </View>
                          ) : null}
                        </View>
                      ))
                    )}
                  </View>
                </View>

                <View style={[styles.editorSection, { backgroundColor: colors.cardSoft, borderColor: colors.border }]}>
                  <Text style={[styles.editorSectionTitle, { color: colors.text }]}>Save and publish</Text>
                  <Text style={[styles.paneText, { color: colors.muted }]}>
                    Save this draft locally and through sync, then decide whether it should go live in navigation.
                  </Text>
                  <View style={styles.actionRow}>
                    <TouchableOpacity style={styles.secondaryBtn} onPress={resetForm} activeOpacity={0.88}>
                      <Text style={styles.secondaryBtnText}>Reset</Text>
                    </TouchableOpacity>
                    <TouchableOpacity style={styles.primaryBtn} onPress={() => void handleSave()} disabled={saving} activeOpacity={0.88}>
                      <Text style={styles.primaryBtnText}>{saving ? 'Saving...' : editingId ? 'Update Page' : 'Create Page'}</Text>
                    </TouchableOpacity>
                  </View>
                </View>
              </>
            ) : null}
          </View>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1 },
  scroll: { flex: 1 },
  studioScroll: {
    flexGrow: 1,
    padding: 14,
  },
  studioScrollMobile: {
    paddingBottom: 92,
  },
  studioFrame: {
    flex: 1,
    borderWidth: 1,
    borderRadius: 28,
    overflow: 'hidden',
  },
  studioTopbar: {
    borderBottomWidth: 1,
    paddingHorizontal: 18,
    paddingVertical: 16,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: 12,
    flexWrap: 'wrap',
  },
  studioTopbarMain: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  topbarBackBtn: {
    width: 40,
    height: 40,
    borderRadius: 14,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  studioTopbarEyebrow: {
    fontSize: 11,
    fontWeight: '800',
    textTransform: 'uppercase',
    letterSpacing: 0.8,
    marginBottom: 4,
  },
  studioTopbarTitle: {
    fontSize: 24,
    fontWeight: '800',
  },
  topbarMiniTabs: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginTop: 10,
  },
  topbarMiniTab: {
    borderWidth: 1,
    borderRadius: 11,
    paddingHorizontal: 10,
    paddingVertical: 6,
  },
  topbarMiniTabText: {
    fontSize: 12,
    fontWeight: '700',
  },
  topbarMiniIconTab: {
    width: 30,
    height: 30,
    borderWidth: 1,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
  },
  studioTopbarActions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    flexWrap: 'wrap',
  },
  topbarGhostBtn: {
    minHeight: 40,
    borderRadius: 14,
    borderWidth: 1,
    paddingHorizontal: 14,
    paddingVertical: 10,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  topbarGhostBtnText: {
    fontSize: 13,
    fontWeight: '700',
  },
  topbarPrimaryBtn: {
    minHeight: 42,
    borderRadius: 14,
    paddingHorizontal: 16,
    paddingVertical: 11,
    alignItems: 'center',
    justifyContent: 'center',
  },
  topbarPrimaryBtnText: {
    color: '#FFFFFF',
    fontSize: 13,
    fontWeight: '800',
  },
  studioBody: {
    padding: 14,
    gap: 14,
  },
  studioBodyDesktop: {
    flexDirection: 'row',
    alignItems: 'flex-start',
  },
  cmsSidebarShell: {
    borderWidth: 1,
    borderRadius: 24,
    padding: 14,
    gap: 14,
  },
  cmsSidebarShellDesktop: {
    width: 290,
  },
  cmsBrandCard: {
    borderWidth: 1,
    borderRadius: 20,
    padding: 14,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  cmsBrandMark: {
    width: 42,
    height: 42,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
  },
  cmsBrandText: {
    flex: 1,
  },
  cmsBrandTitle: {
    fontSize: 16,
    fontWeight: '800',
    marginBottom: 4,
  },
  cmsBrandSub: {
    fontSize: 12,
    lineHeight: 18,
  },
  sidebarSectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  sidebarBackLink: {
    borderBottomWidth: 1,
    paddingBottom: 12,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  sidebarBackLinkText: {
    fontSize: 13,
    fontWeight: '700',
  },
  sidebarSectionEyebrow: {
    fontSize: 11,
    fontWeight: '800',
    textTransform: 'uppercase',
    letterSpacing: 0.8,
  },
  sidebarSectionCount: {
    fontSize: 12,
    fontWeight: '700',
  },
  sidebarPageCard: {
    borderWidth: 1,
    borderRadius: 18,
    padding: 12,
    gap: 12,
  },
  sidebarPageTop: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  sidebarPageIcon: {
    width: 32,
    height: 32,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
  },
  sidebarPageMeta: {
    flex: 1,
  },
  sidebarPageTitle: {
    fontSize: 14,
    fontWeight: '800',
    marginBottom: 2,
  },
  sidebarPageSlug: {
    fontSize: 12,
    lineHeight: 17,
  },
  sidebarPageFooter: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
  },
  sidebarPageStatus: {
    flex: 1,
    fontSize: 12,
    lineHeight: 18,
    fontWeight: '700',
  },
  sidebarMiniBtn: {
    width: 32,
    height: 32,
    borderRadius: 10,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  sidebarNewPageBtn: {
    borderWidth: 1,
    borderRadius: 16,
    paddingHorizontal: 14,
    paddingVertical: 13,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  sidebarNewPageText: {
    color: '#FFFFFF',
    fontSize: 13,
    fontWeight: '800',
  },
  sidebarStatsCard: {
    borderWidth: 1,
    borderRadius: 20,
    padding: 14,
    gap: 12,
  },
  sidebarStatsRow: {
    flexDirection: 'row',
    gap: 10,
  },
  sidebarStatItem: {
    flex: 1,
  },
  sidebarStatLabel: {
    fontSize: 11,
    fontWeight: '800',
    textTransform: 'uppercase',
    letterSpacing: 0.7,
    marginBottom: 4,
  },
  sidebarStatValue: {
    fontSize: 22,
    fontWeight: '800',
  },
  sidebarSyncText: {
    fontSize: 12,
    lineHeight: 18,
  },
  sidebarToolList: {
    gap: 10,
  },
  sidebarToolItem: {
    borderWidth: 1,
    borderRadius: 16,
    paddingHorizontal: 12,
    paddingVertical: 11,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  sidebarToolText: {
    fontSize: 13,
    fontWeight: '700',
  },
  cmsMainStage: {
    flex: 1,
    gap: 14,
  },
  stageToolbar: {
    borderWidth: 1,
    borderRadius: 22,
    paddingHorizontal: 14,
    paddingVertical: 12,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
    flexWrap: 'wrap',
  },
  stageToolbarLeft: {
    flexDirection: 'row',
    gap: 8,
    flexWrap: 'wrap',
  },
  routePill: {
    borderWidth: 1,
    borderRadius: 999,
    paddingHorizontal: 12,
    paddingVertical: 9,
  },
  routePillText: {
    fontSize: 12,
    fontWeight: '700',
  },
  stageToolbarCenter: {
    flexDirection: 'row',
    gap: 8,
  },
  deviceBtn: {
    width: 38,
    height: 38,
    borderRadius: 12,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  stageToolbarRight: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    flexWrap: 'wrap',
  },
  publishStatePill: {
    borderWidth: 1,
    borderRadius: 999,
    paddingHorizontal: 12,
    paddingVertical: 9,
  },
  publishStateText: {
    fontSize: 12,
    fontWeight: '700',
  },
  canvasCard: {
    borderWidth: 1,
    borderRadius: 24,
    overflow: 'hidden',
  },
  canvasBlockRail: {
    borderBottomWidth: 1,
    padding: 12,
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  canvasTab: {
    borderWidth: 1,
    borderRadius: 12,
    paddingHorizontal: 10,
    paddingVertical: 8,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  canvasTabText: {
    fontSize: 12,
    fontWeight: '700',
    maxWidth: 160,
  },
  previewSurface: {
    margin: 14,
    borderWidth: 1,
    borderRadius: 22,
    padding: 18,
    gap: 18,
  },
  previewHero: {
    flexDirection: 'row',
    alignItems: 'stretch',
    gap: 16,
    flexWrap: 'wrap',
  },
  previewHeroCopy: {
    flex: 1.2,
    minWidth: 260,
  },
  previewBadge: {
    alignSelf: 'flex-start',
    borderWidth: 1,
    borderRadius: 999,
    paddingHorizontal: 12,
    paddingVertical: 8,
    marginBottom: 16,
  },
  previewBadgeText: {
    fontSize: 12,
    fontWeight: '700',
  },
  previewTitle: {
    fontSize: 34,
    lineHeight: 42,
    fontWeight: '800',
    marginBottom: 12,
    maxWidth: 520,
  },
  previewSummary: {
    fontSize: 14,
    lineHeight: 23,
    maxWidth: 520,
    marginBottom: 18,
  },
  previewActionRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 10,
  },
  previewPrimaryAction: {
    borderRadius: 14,
    paddingHorizontal: 18,
    paddingVertical: 13,
  },
  previewPrimaryActionText: {
    color: '#FFFFFF',
    fontSize: 13,
    fontWeight: '800',
  },
  previewSecondaryAction: {
    borderWidth: 1,
    borderRadius: 14,
    paddingHorizontal: 18,
    paddingVertical: 13,
  },
  previewSecondaryActionText: {
    fontSize: 13,
    fontWeight: '700',
  },
  previewVisualCard: {
    flex: 0.9,
    minWidth: 240,
    borderWidth: 1,
    borderRadius: 24,
    padding: 18,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 16,
    overflow: 'hidden',
  },
  previewVisualGlow: {
    position: 'absolute',
    width: 220,
    height: 220,
    borderRadius: 999,
    top: -40,
    right: -30,
  },
  previewMetricRing: {
    width: 122,
    height: 122,
    borderRadius: 61,
    borderWidth: 8,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'rgba(15,23,42,0.04)',
  },
  previewMetricValue: {
    fontSize: 24,
    fontWeight: '800',
  },
  previewMetricLabel: {
    fontSize: 12,
    fontWeight: '700',
  },
  previewVisualList: {
    width: '100%',
    gap: 8,
  },
  previewVisualRow: {
    borderWidth: 1,
    borderRadius: 12,
    paddingHorizontal: 12,
    paddingVertical: 10,
  },
  previewVisualRowText: {
    fontSize: 12,
    fontWeight: '700',
  },
  previewCardsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 12,
  },
  previewMiniCard: {
    flexGrow: 1,
    flexBasis: 180,
    borderWidth: 1,
    borderRadius: 18,
    padding: 14,
    gap: 10,
  },
  previewMiniIcon: {
    width: 42,
    height: 42,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
  },
  previewMiniIconText: {
    fontSize: 16,
    fontWeight: '800',
  },
  previewMiniTitle: {
    fontSize: 15,
    fontWeight: '800',
  },
  previewMiniBody: {
    fontSize: 12,
    lineHeight: 18,
  },
  builderLowerSection: {
    gap: 14,
  },
  builderLowerSectionDesktop: {
    flexDirection: 'row',
    alignItems: 'flex-start',
  },
  builderHighlightsPanel: {
    flex: 1.2,
    borderWidth: 1,
    borderRadius: 24,
    padding: 16,
    gap: 14,
  },
  builderSectionTitle: {
    fontSize: 22,
    lineHeight: 28,
    fontWeight: '800',
  },
  builderHighlightsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 12,
  },
  builderHighlightCard: {
    flexGrow: 1,
    flexBasis: 210,
    borderWidth: 1,
    borderRadius: 18,
    padding: 14,
    gap: 10,
  },
  builderHighlightIcon: {
    width: 38,
    height: 38,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  builderHighlightTitle: {
    fontSize: 16,
    fontWeight: '800',
  },
  builderHighlightBody: {
    fontSize: 13,
    lineHeight: 20,
  },
  mobilePreviewPanel: {
    flex: 0.82,
    borderWidth: 1,
    borderRadius: 24,
    padding: 16,
    gap: 14,
  },
  mobilePreviewPanelStandalone: {
    flex: 1,
  },
  phoneMockup: {
    alignSelf: 'center',
    width: 290,
    borderWidth: 2,
    borderRadius: 36,
    padding: 10,
  },
  phoneNotch: {
    alignSelf: 'center',
    width: 96,
    height: 24,
    borderRadius: 14,
    backgroundColor: '#0B1220',
    marginBottom: 8,
  },
  phoneScreen: {
    borderRadius: 28,
    overflow: 'hidden',
    backgroundColor: '#08101F',
    padding: 14,
    gap: 12,
  },
  phoneHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
  },
  phoneHeaderTitle: {
    color: '#FFFFFF',
    fontSize: 19,
    fontWeight: '800',
  },
  phoneHeaderSub: {
    color: '#94A3B8',
    fontSize: 12,
    marginTop: 3,
  },
  phonePublishBtn: {
    borderRadius: 12,
    paddingHorizontal: 14,
    paddingVertical: 10,
  },
  phonePublishBtnText: {
    color: '#FFFFFF',
    fontSize: 12,
    fontWeight: '800',
  },
  phoneToolbar: {
    flexDirection: 'row',
    gap: 8,
  },
  phoneToolbarDot: {
    width: 12,
    height: 12,
    borderRadius: 999,
    backgroundColor: '#334155',
  },
  phoneHeroCard: {
    borderRadius: 24,
    padding: 16,
    gap: 12,
    minHeight: 280,
  },
  phoneBadge: {
    alignSelf: 'flex-start',
    color: '#DBEAFE',
    fontSize: 11,
    fontWeight: '700',
    backgroundColor: 'rgba(255,255,255,0.08)',
    paddingHorizontal: 10,
    paddingVertical: 7,
    borderRadius: 999,
  },
  phoneHeroTitle: {
    color: '#FFFFFF',
    fontSize: 28,
    lineHeight: 34,
    fontWeight: '800',
  },
  phoneHeroText: {
    color: '#CBD5E1',
    fontSize: 14,
    lineHeight: 21,
  },
  phoneButtonStack: {
    gap: 10,
    marginTop: 'auto',
  },
  phoneFeatureList: {
    gap: 8,
  },
  phoneFeatureCard: {
    borderWidth: 1,
    borderColor: 'rgba(148,163,184,0.2)',
    backgroundColor: 'rgba(15,23,42,0.55)',
    borderRadius: 14,
    padding: 10,
    gap: 4,
  },
  phoneFeatureTitle: {
    color: '#FFFFFF',
    fontSize: 12,
    fontWeight: '800',
  },
  phoneFeatureBody: {
    color: '#94A3B8',
    fontSize: 11,
    lineHeight: 16,
  },
  phoneCtaPrimary: {
    borderRadius: 14,
    paddingVertical: 12,
    alignItems: 'center',
  },
  phoneCtaPrimaryText: {
    color: '#FFFFFF',
    fontSize: 13,
    fontWeight: '800',
  },
  phoneCtaSecondary: {
    borderRadius: 14,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.18)',
    paddingVertical: 12,
    alignItems: 'center',
    backgroundColor: 'rgba(15,23,42,0.34)',
  },
  phoneCtaSecondaryText: {
    color: '#FFFFFF',
    fontSize: 13,
    fontWeight: '700',
  },
  phoneBottomNav: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingTop: 2,
  },
  phoneNavItem: {
    flex: 1,
    alignItems: 'center',
    paddingVertical: 8,
    borderRadius: 12,
  },
  phoneNavItemActive: {
    backgroundColor: 'rgba(37,99,235,0.18)',
  },
  phoneNavText: {
    color: '#94A3B8',
    fontSize: 11,
    fontWeight: '700',
  },
  phoneNavTextActive: {
    color: '#FFFFFF',
  },
  mobileDock: {
    borderTopWidth: 1,
    paddingHorizontal: 10,
    paddingTop: 10,
    paddingBottom: 12,
    flexDirection: 'row',
    gap: 8,
  },
  mobileDockItem: {
    flex: 1,
    borderRadius: 14,
    paddingVertical: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  mobileDockText: {
    fontSize: 12,
    fontWeight: '800',
  },
  elementPaletteCard: {
    borderWidth: 1,
    borderRadius: 20,
    padding: 14,
    gap: 12,
  },
  elementPaletteTitle: {
    fontSize: 18,
    fontWeight: '800',
  },
  elementPaletteSearch: {
    paddingVertical: 10,
  },
  elementPaletteSearchText: {
    fontSize: 13,
  },
  elementChipGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 10,
  },
  elementChip: {
    borderWidth: 1,
    borderRadius: 14,
    paddingHorizontal: 12,
    paddingVertical: 10,
  },
  elementChipText: {
    fontSize: 12,
    fontWeight: '700',
  },
  cmsInspectorShell: {
    borderWidth: 1,
    borderRadius: 24,
    padding: 14,
    gap: 14,
  },
  cmsInspectorShellDesktop: {
    width: 360,
  },
  inspectorHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
  },
  inspectorTitle: {
    fontSize: 20,
    fontWeight: '800',
    marginTop: 4,
  },
  inspectorTabRow: {
    flexDirection: 'row',
    gap: 8,
  },
  inspectorTab: {
    flex: 1,
    borderWidth: 1,
    borderRadius: 12,
    paddingVertical: 10,
    alignItems: 'center',
  },
  inspectorTabText: {
    fontSize: 12,
    fontWeight: '700',
  },
  inspectorTabTextActive: {
    color: '#FFFFFF',
    fontSize: 12,
    fontWeight: '800',
  },
  inspectorHeroCard: {
    borderWidth: 1,
    borderRadius: 18,
    padding: 14,
    gap: 10,
  },
  inspectorHeroHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
  },
  inspectorHeroTitle: {
    fontSize: 20,
    fontWeight: '800',
  },
  inspectorHeroSub: {
    fontSize: 12,
    fontWeight: '700',
    marginTop: 4,
  },
  inspectorHeroBody: {
    fontSize: 13,
    lineHeight: 20,
  },
  lockGradient: { flex: 1 },
  lockScroll: {
    flexGrow: 1,
    paddingHorizontal: 24,
    paddingVertical: 28,
    justifyContent: 'center',
  },
  lockScrollCompact: {
    paddingHorizontal: 16,
    paddingVertical: 20,
  },
  lockShell: {
    width: '100%',
    maxWidth: 1120,
    alignSelf: 'center',
    flexDirection: 'row',
    alignItems: 'stretch',
    gap: 20,
  },
  lockShellCompact: {
    flexDirection: 'column',
    gap: 16,
  },
  lockBrand: {
    flex: 1.05,
    borderRadius: 30,
    backgroundColor: 'rgba(255,255,255,0.09)',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.14)',
    padding: 24,
    justifyContent: 'space-between',
  },
  lockBrandTop: {
    gap: 18,
  },
  lockBrandMark: {
    width: 68,
    height: 68,
    borderRadius: 22,
    backgroundColor: 'rgba(255,255,255,0.12)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  lockBrandText: {
    gap: 6,
  },
  lockBrandEyebrow: {
    color: '#BFDBFE',
    fontSize: 12,
    fontWeight: '800',
    textTransform: 'uppercase',
    letterSpacing: 0.9,
  },
  lockBrandEyebrowCompact: {
    fontSize: 11,
  },
  lockBrandTitle: {
    color: '#FFFFFF',
    fontSize: 34,
    lineHeight: 42,
    fontWeight: '800',
    maxWidth: 520,
  },
  lockBrandTitleCompact: {
    fontSize: 28,
    lineHeight: 36,
  },
  lockSignalRow: {
    flexDirection: 'row',
    gap: 12,
    marginTop: 20,
  },
  lockSignalRowCompact: {
    flexDirection: 'column',
  },
  lockSignalCard: {
    flex: 1,
    borderRadius: 20,
    backgroundColor: 'rgba(255,255,255,0.12)',
    padding: 14,
  },
  lockSignalLabel: {
    color: '#BFDBFE',
    fontSize: 11,
    fontWeight: '800',
    textTransform: 'uppercase',
    letterSpacing: 0.7,
    marginBottom: 6,
  },
  lockSignalValue: {
    color: '#FFFFFF',
    fontSize: 24,
    fontWeight: '800',
  },
  lockPanel: {
    flex: 0.95,
    borderRadius: 30,
    backgroundColor: 'rgba(255,255,255,0.98)',
    padding: 22,
    alignSelf: 'stretch',
  },
  lockPanelCompact: {
    padding: 18,
    borderRadius: 24,
  },
  lockIconWrap: {
    alignItems: 'center',
    marginTop: -54,
    marginBottom: 10,
  },
  lockIcon: {
    width: 88,
    height: 88,
    borderRadius: 28,
    backgroundColor: '#3B82F6',
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 4,
    borderColor: '#DBEAFE',
  },
  lockPanelEyebrow: {
    color: '#2563EB',
    fontSize: 12,
    fontWeight: '800',
    textTransform: 'uppercase',
    letterSpacing: 0.9,
    textAlign: 'center',
    marginBottom: 10,
  },
  lockTitle: {
    color: '#0F172A',
    fontSize: 32,
    lineHeight: 40,
    fontWeight: '800',
    textAlign: 'center',
    marginBottom: 10,
  },
  lockTitleCompact: {
    fontSize: 28,
    lineHeight: 36,
  },
  lockText: {
    color: '#64748B',
    fontSize: 14,
    lineHeight: 24,
    textAlign: 'center',
    marginBottom: 18,
  },
  lockFieldLabel: {
    color: '#0F172A',
    fontSize: 13,
    fontWeight: '700',
    marginTop: 4,
  },
  lockPanelStats: {
    flexDirection: 'row',
    gap: 10,
    marginBottom: 12,
  },
  lockPanelStat: {
    flex: 1,
    borderWidth: 1,
    borderRadius: 18,
    padding: 14,
  },
  lockPanelStatLabel: {
    fontSize: 11,
    fontWeight: '800',
    textTransform: 'uppercase',
    letterSpacing: 0.7,
    marginBottom: 6,
  },
  lockPanelStatValue: {
    fontSize: 18,
    fontWeight: '800',
  },
  lockActionRow: {
    flexDirection: 'row',
    gap: 10,
    marginTop: 16,
  },
  lockGhostBtn: {
    minWidth: 110,
    borderRadius: 16,
    backgroundColor: '#EFF6FF',
    paddingHorizontal: 16,
    paddingVertical: 14,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  lockGhostBtnText: {
    color: '#1D4ED8',
    fontSize: 14,
    fontWeight: '800',
  },
  hero: {
    paddingHorizontal: 24,
    paddingTop: 22,
    paddingBottom: 30,
    borderBottomLeftRadius: 30,
    borderBottomRightRadius: 30,
  },
  heroCompact: {
    paddingHorizontal: 16,
    paddingTop: 16,
    paddingBottom: 24,
  },
  heroTopRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
    marginBottom: 20,
  },
  heroTopRowCompact: {
    marginBottom: 14,
  },
  backBtn: {
    width: 42,
    height: 42,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'rgba(255,255,255,0.12)',
  },
  heroActionBtn: {
    borderRadius: 999,
    backgroundColor: 'rgba(255,255,255,0.14)',
    paddingHorizontal: 14,
    paddingVertical: 10,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  heroActionBtnText: {
    color: '#FFFFFF',
    fontSize: 13,
    fontWeight: '800',
  },
  heroEyebrow: {
    color: '#BFDBFE',
    fontSize: 12,
    fontWeight: '800',
    textTransform: 'uppercase',
    letterSpacing: 0.9,
    marginBottom: 8,
  },
  heroTitle: {
    color: '#FFFFFF',
    fontSize: 34,
    lineHeight: 40,
    fontWeight: '800',
    marginBottom: 10,
  },
  heroTitleCompact: {
    fontSize: 30,
    lineHeight: 36,
  },
  heroText: {
    color: 'rgba(255,255,255,0.82)',
    fontSize: 15,
    lineHeight: 23,
    maxWidth: 720,
  },
  heroStatRow: {
    flexDirection: 'row',
    gap: 12,
    marginTop: 18,
  },
  heroStatRowStack: {
    flexDirection: 'column',
  },
  heroStatCard: {
    flex: 1,
    borderRadius: 20,
    backgroundColor: 'rgba(255,255,255,0.12)',
    padding: 16,
  },
  heroStatLabel: {
    color: '#BFDBFE',
    fontSize: 11,
    fontWeight: '800',
    textTransform: 'uppercase',
    letterSpacing: 0.7,
    marginBottom: 6,
  },
  heroStatValue: {
    color: '#FFFFFF',
    fontSize: 24,
    fontWeight: '800',
  },
  workspace: {
    padding: 16,
    gap: 16,
  },
  workspaceDesktop: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 18,
    paddingHorizontal: 24,
    paddingTop: 18,
    paddingBottom: 28,
  },
  workspaceCard: {
    borderWidth: 1,
    borderRadius: 28,
    padding: 18,
    gap: 16,
  },
  libraryPane: {
    flex: 1,
  },
  libraryPaneDesktop: {
    maxWidth: 420,
  },
  editorPane: {
    flex: 1.35,
  },
  editorPaneDesktop: {
    minWidth: 0,
    padding: 22,
  },
  paneHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    gap: 12,
  },
  paneHeaderText: {
    flex: 1,
  },
  paneEyebrow: {
    fontSize: 11,
    fontWeight: '800',
    textTransform: 'uppercase',
    letterSpacing: 0.72,
    marginBottom: 6,
  },
  paneTitle: {
    fontSize: 22,
    lineHeight: 28,
    fontWeight: '800',
    marginBottom: 6,
  },
  paneText: {
    fontSize: 13,
    lineHeight: 20,
  },
  metricBadge: {
    minWidth: 98,
    borderWidth: 1,
    borderRadius: 18,
    paddingHorizontal: 12,
    paddingVertical: 10,
  },
  metricBadgeLabel: {
    fontSize: 11,
    fontWeight: '800',
    textTransform: 'uppercase',
    letterSpacing: 0.7,
    marginBottom: 4,
  },
  metricBadgeValue: {
    fontSize: 22,
    fontWeight: '800',
  },
  searchBar: {
    borderWidth: 1,
    borderRadius: 18,
    paddingHorizontal: 14,
    paddingVertical: 12,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  searchInput: {
    flex: 1,
    fontSize: 14,
    lineHeight: 20,
    paddingHorizontal: 0,
    paddingVertical: 0,
    backgroundColor: 'transparent',
    ...(Platform.OS === 'web'
      ? ({ outlineWidth: 0, outlineColor: 'transparent', borderWidth: 0, boxShadow: 'none', appearance: 'none' } as any)
      : null),
  },
  librarySnapshot: {
    flexDirection: 'row',
    gap: 10,
  },
  snapshotCard: {
    flex: 1,
    borderWidth: 1,
    borderRadius: 18,
    padding: 14,
  },
  snapshotLabel: {
    fontSize: 11,
    fontWeight: '800',
    textTransform: 'uppercase',
    letterSpacing: 0.7,
    marginBottom: 6,
  },
  snapshotValue: {
    fontSize: 22,
    fontWeight: '800',
  },
  pageList: {
    gap: 12,
  },
  pageCard: {
    borderWidth: 1,
    borderRadius: 22,
    padding: 14,
    gap: 12,
  },
  pageCardTop: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    gap: 10,
  },
  pageMetaMain: {
    flex: 1,
  },
  pageTitle: {
    fontSize: 15,
    lineHeight: 21,
    fontWeight: '800',
    marginBottom: 4,
  },
  pageMeta: {
    fontSize: 12,
    lineHeight: 18,
  },
  pageStatusPill: {
    borderRadius: 999,
    paddingHorizontal: 10,
    paddingVertical: 6,
  },
  pageStatusText: {
    color: '#0F172A',
    fontSize: 11,
    fontWeight: '800',
    textTransform: 'uppercase',
    letterSpacing: 0.7,
  },
  pageSummary: {
    fontSize: 13,
    lineHeight: 20,
  },
  pageCardFooter: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
  },
  pageFooterMeta: {
    flex: 1,
  },
  pageFooterMetaText: {
    fontSize: 12,
    lineHeight: 18,
    fontWeight: '700',
  },
  pageActions: {
    flexDirection: 'row',
    gap: 8,
  },
  iconActionBtn: {
    width: 40,
    height: 40,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
  },
  emptyState: {
    borderWidth: 1,
    borderRadius: 22,
    padding: 18,
    alignItems: 'flex-start',
    gap: 8,
  },
  emptyStateTitle: {
    fontSize: 16,
    fontWeight: '800',
  },
  emptyStateText: {
    fontSize: 13,
    lineHeight: 20,
  },
  editorHeader: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    gap: 12,
  },
  editorLead: {
    borderWidth: 1,
    borderRadius: 24,
    padding: 18,
    gap: 16,
    ...(Platform.OS === 'web' ? ({ flexDirection: 'row' } as any) : null),
  },
  editorLeadMain: {
    flex: 1.2,
  },
  editorLeadStats: {
    flex: 0.8,
    flexDirection: 'row',
    gap: 10,
    flexWrap: 'wrap',
  },
  editorLeadEyebrow: {
    fontSize: 11,
    fontWeight: '800',
    textTransform: 'uppercase',
    letterSpacing: 0.72,
    marginBottom: 6,
  },
  editorLeadTitle: {
    fontSize: 24,
    lineHeight: 31,
    fontWeight: '800',
    marginBottom: 8,
  },
  editorLeadText: {
    fontSize: 13,
    lineHeight: 20,
  },
  editorLeadBadge: {
    flex: 1,
    minWidth: 118,
  },
  editorSection: {
    borderWidth: 1,
    borderRadius: 24,
    padding: 16,
    gap: 12,
  },
  editorSectionTitle: {
    fontSize: 14,
    fontWeight: '800',
    textTransform: 'uppercase',
    letterSpacing: 0.72,
  },
  sectionHeaderRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    gap: 12,
  },
  fieldLabel: {
    fontSize: 13,
    fontWeight: '700',
    marginTop: 4,
  },
  input: {
    borderWidth: 1,
    borderRadius: 16,
    paddingHorizontal: 14,
    paddingVertical: 12,
    fontSize: 14,
    lineHeight: 20,
    ...(Platform.OS === 'web'
      ? ({ outlineWidth: 0, outlineColor: 'transparent', boxShadow: 'none', appearance: 'none' } as any)
      : null),
  },
  multiline: {
    minHeight: 110,
    textAlignVertical: 'top',
  },
  formGrid: {
    gap: 12,
  },
  formGridTwoCol: {
    flexDirection: 'row',
  },
  formGridItem: {
    flex: 1,
    gap: 8,
  },
  horizontalChipRail: {
    gap: 8,
  },
  chipRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  chip: {
    borderRadius: 999,
    backgroundColor: '#F1F5F9',
    paddingHorizontal: 12,
    paddingVertical: 9,
  },
  chipActive: {
    backgroundColor: '#DBEAFE',
  },
  chipText: {
    color: '#475569',
    fontSize: 12,
    fontWeight: '700',
  },
  chipTextActive: {
    color: '#1D4ED8',
  },
  toggleRow: {
    borderWidth: 1,
    borderRadius: 18,
    paddingHorizontal: 14,
    paddingVertical: 12,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: 12,
  },
  toggleTextWrap: {
    flex: 1,
  },
  toggleTitle: {
    fontSize: 14,
    fontWeight: '800',
    marginBottom: 2,
  },
  toggleText: {
    fontSize: 12,
    lineHeight: 18,
  },
  addBlockBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    borderRadius: 999,
    backgroundColor: '#EFF6FF',
    paddingHorizontal: 12,
    paddingVertical: 10,
  },
  addBlockText: {
    color: '#1D4ED8',
    fontSize: 12,
    fontWeight: '800',
  },
  blockStack: {
    gap: 12,
  },
  blockCard: {
    borderWidth: 1,
    borderRadius: 22,
    padding: 14,
    gap: 12,
  },
  blockCardTop: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    gap: 12,
  },
  blockCardMain: {
    flex: 1,
    gap: 8,
  },
  blockTypePill: {
    alignSelf: 'flex-start',
    borderRadius: 999,
    paddingHorizontal: 10,
    paddingVertical: 6,
  },
  blockTypePillText: {
    fontSize: 11,
    fontWeight: '800',
    textTransform: 'uppercase',
    letterSpacing: 0.72,
  },
  blockTitle: {
    fontSize: 16,
    fontWeight: '800',
  },
  blockActions: {
    flexDirection: 'row',
    gap: 6,
    flexWrap: 'wrap',
    justifyContent: 'flex-end',
  },
  smallBtn: {
    borderRadius: 999,
    backgroundColor: '#EFF6FF',
    paddingHorizontal: 10,
    paddingVertical: 8,
  },
  smallBtnText: {
    color: '#1D4ED8',
    fontSize: 11,
    fontWeight: '800',
  },
  smallBtnDanger: {
    backgroundColor: '#FEE2E2',
  },
  smallBtnDangerText: {
    color: '#DC2626',
    fontSize: 11,
    fontWeight: '800',
  },
  actionRow: {
    flexDirection: 'row',
    gap: 10,
    marginTop: 6,
  },
  secondaryBtn: {
    minWidth: 118,
    paddingHorizontal: 18,
    paddingVertical: 14,
    borderRadius: 16,
    backgroundColor: '#F1F5F9',
    alignItems: 'center',
    justifyContent: 'center',
  },
  secondaryBtnText: {
    color: '#475569',
    fontSize: 14,
    fontWeight: '800',
  },
  primaryBtn: {
    flex: 1,
    borderRadius: 16,
    backgroundColor: '#1D4ED8',
    paddingHorizontal: 18,
    paddingVertical: 14,
    alignItems: 'center',
    justifyContent: 'center',
    flexDirection: 'row',
    gap: 8,
  },
  primaryBtnText: {
    color: '#FFFFFF',
    fontSize: 14,
    fontWeight: '800',
  },
});
