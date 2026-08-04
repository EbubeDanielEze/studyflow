import { useCallback, useEffect, useState } from 'react';
import { Animated, Easing, ScrollView, StyleSheet, Text, TouchableOpacity, View, useColorScheme, useWindowDimensions } from 'react-native';
import { Tabs, useFocusEffect, useRouter } from 'expo-router';
import type { BottomTabBarProps } from '@react-navigation/bottom-tabs';
import { BookMarked, BookOpen, ChartColumn, ChevronDown, ChevronUp, Clock, Ellipsis, GraduationCap, House, Medal, Settings, Sparkles, Target } from 'lucide-react-native';
import * as Haptics from 'expo-haptics';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { getAppPreferences } from '@/lib/repository';
import type { AppPreferences } from '@/types/database';

type NavItem = {
  key: string;
  label: string;
  icon: React.ComponentType<any>;
};

const MAIN_ROUTES: NavItem[] = [
  { key: 'index', label: 'Home', icon: House },
  { key: 'practice', label: 'Practice', icon: BookOpen },
  { key: 'learn', label: 'Learn', icon: GraduationCap },
  { key: 'exam', label: 'Mock Exams', icon: Clock },
  { key: 'more', label: 'More', icon: Ellipsis },
];

function getMainRouteHref(routeName: string) {
  return routeName === 'index' ? '/' : `/${routeName}`;
}

function MobileTabContent({
  focused,
  color,
  label,
  Icon,
}: {
  focused: boolean;
  color: string;
  label: string;
  Icon: React.ComponentType<any>;
}) {
  const [scale] = useState(() => new Animated.Value(focused ? 1 : 0.94));
  const [glow] = useState(() => new Animated.Value(focused ? 1 : 0));

  useEffect(() => {
    Animated.parallel([
      Animated.spring(scale, {
        toValue: focused ? 1 : 0.94,
        useNativeDriver: true,
        speed: 18,
        bounciness: focused ? 9 : 4,
      }),
      Animated.timing(glow, {
        toValue: focused ? 1 : 0,
        duration: focused ? 220 : 160,
        easing: Easing.out(Easing.quad),
        useNativeDriver: false,
      }),
    ]).start();
  }, [focused, glow, scale]);

  return (
    <Animated.View
      style={[
        styles.mobileTabInner,
        focused ? styles.mobileTabInnerFocused : styles.mobileTabInnerIdle,
        {
          transform: [{ scale }],
          backgroundColor: glow.interpolate({
            inputRange: [0, 1],
            outputRange: ['rgba(0,0,0,0)', 'rgba(37,99,235,0.12)'],
          }),
          borderColor: glow.interpolate({
            inputRange: [0, 1],
            outputRange: ['rgba(0,0,0,0)', 'rgba(96,165,250,0.22)'],
          }),
        },
      ]}
    >
      <View style={[styles.mobileIconWrap, focused && styles.mobileIconWrapFocused]}>
        <Icon size={27} color={color} strokeWidth={2.2} />
      </View>
      <Text
        numberOfLines={1}
        adjustsFontSizeToFit
        minimumFontScale={0.72}
        style={[styles.mobileTabLabel, label === 'Mock Exam' && styles.mobileTabLabelWide, { color }, focused && styles.mobileTabLabelFocused]}
      >
        {label}
      </Text>
    </Animated.View>
  );
}

function MobileNavButton({
  focused,
  onPress,
  onLongPress,
  label,
  icon: Icon,
  activeColor,
  inactiveColor,
}: {
  focused: boolean;
  onPress?: (event: any) => void;
  onLongPress?: (event: any) => void;
  label: string;
  icon: React.ComponentType<any>;
  activeColor: string;
  inactiveColor: string;
}) {
  const color = focused ? activeColor : inactiveColor;

  return (
    <TouchableOpacity
      style={styles.mobileTabPressable}
      onPress={(event) => {
        void Haptics.selectionAsync();
        onPress?.(event);
      }}
      onLongPress={onLongPress}
      activeOpacity={0.9}
    >
      <MobileTabContent focused={focused} color={color} label={label} Icon={Icon} />
    </TouchableOpacity>
  );
}

function MobileBottomBar({
  props,
  isDark,
  compactLabels,
  bottomInset,
}: {
  props: BottomTabBarProps;
  isDark: boolean;
  compactLabels: boolean;
  bottomInset: number;
}) {
  const router = useRouter();
  const colors = {
    shell: isDark ? '#091322' : '#F8FAFC',
    border: isDark ? 'rgba(121,146,194,0.12)' : 'rgba(46,104,255,0.10)',
    active: '#2E68FF',
    inactive: isDark ? '#8C99B2' : '#8A94A6',
  };

  const visibleRoutes = props.state.routes.filter((route) => {
    return route.name !== 'progress';
  });

  return (
    <View
      style={[
        styles.mobileBottomBarWrap,
        {
          backgroundColor: colors.shell,
          borderColor: colors.border,
          paddingBottom: Math.max(bottomInset, 14),
        },
      ]}
    >
      {visibleRoutes.map((route) => {
        const options = props.descriptors[route.key]?.options;
        const label =
          route.name === 'exam'
            ? 'Exam'
            : typeof options?.title === 'string'
              ? options.title
              : route.name === 'index'
                ? 'Home'
                : route.name.charAt(0).toUpperCase() + route.name.slice(1);
        const focused = props.state.routes[props.state.index]?.key === route.key;
        const item = MAIN_ROUTES.find((entry) => entry.key === route.name);
        if (!item) return null;
        const Icon = item.icon;

        const onPress = (event: any) => {
          const tabPress = props.navigation.emit({
            type: 'tabPress',
            target: route.key,
            canPreventDefault: true,
          });
          if (!tabPress.defaultPrevented) {
            router.push(getMainRouteHref(route.name) as any);
          }
        };

        const onLongPress = (event: any) => {
          props.navigation.emit({
            type: 'tabLongPress',
            target: route.key,
          });
        };

        return (
          <MobileNavButton
            key={route.key}
            focused={focused}
            onPress={onPress}
            onLongPress={onLongPress}
            label={label}
            icon={Icon}
            activeColor={colors.active}
            inactiveColor={colors.inactive}
          />
        );
      })}
    </View>
  );
}

function DesktopSidebar({
  props,
  isDark,
  preferences,
  height,
}: {
  props: BottomTabBarProps;
  isDark: boolean;
  preferences: AppPreferences | null;
  height: number;
}) {
  const router = useRouter();
  const currentRouteName = props.state.routes[props.state.index]?.name;
  const isShortHeight = height < 860;
  const isVeryShortHeight = height < 760;
  const [toolsExpanded, setToolsExpanded] = useState(!isVeryShortHeight);
  const [extrasExpanded, setExtrasExpanded] = useState(!isShortHeight);
  const colors = isDark
    ? {
        shell: '#040C18',
        panel: '#081424',
        active: '#2E68FF',
        activeSoft: 'rgba(46,104,255,0.24)',
        text: '#F4F7FF',
        muted: '#8C99B2',
        border: 'rgba(121,146,194,0.16)',
        card: '#0D1A31',
      }
    : {
        shell: '#EDF3FB',
        panel: '#FFFFFF',
        active: '#2E68FF',
        activeSoft: 'rgba(46,104,255,0.10)',
        text: '#0F172A',
        muted: '#66758C',
        border: 'rgba(46,104,255,0.12)',
        card: '#EEF4FF',
      };

  useEffect(() => {
    setToolsExpanded(!isVeryShortHeight);
    setExtrasExpanded(!isShortHeight);
  }, [isShortHeight, isVeryShortHeight]);

  const openTab = (routeName: string) => {
    const route = props.state.routes.find((item) => item.name === routeName);
    if (!route) return;
    const event = props.navigation.emit({
      type: 'tabPress',
      target: route.key,
      canPreventDefault: true,
    });
    if (!event.defaultPrevented) {
      void Haptics.selectionAsync();
      router.push(getMainRouteHref(route.name) as any);
    }
  };

  const secondaryLinks = [
    { label: 'Reports', icon: ChartColumn, onPress: () => router.push('/progress') },
    { label: 'Weak Notes', icon: BookMarked, onPress: () => router.push('/weak-notes') },
    { label: 'Achievements', icon: Medal, onPress: () => router.push('/progress') },
    { label: 'Review', icon: Target, onPress: () => router.push('/review') },
    { label: 'Settings', icon: Settings, onPress: () => router.push('/settings') },
  ];

  const displayName = preferences?.display_name?.trim() || 'Scholar';
  const initials = displayName
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part.charAt(0).toUpperCase())
    .join('');

  return (
    <View style={[styles.desktopSidebar, { backgroundColor: colors.shell, borderRightColor: colors.border }]}>
      <ScrollView
        style={[styles.desktopSidebarInner, { backgroundColor: colors.panel, borderColor: colors.border }]}
        contentContainerStyle={[styles.desktopSidebarScrollContent, isShortHeight && styles.desktopSidebarScrollContentShort]}
        showsVerticalScrollIndicator={false}
      >
        <View style={styles.brandBlock}>
          <View style={styles.brandMark}>
            <GraduationCap size={18} color="#FFFFFF" strokeWidth={2.2} />
          </View>
          <View style={{ flex: 1 }}>
            <Text style={[styles.brandTitle, { color: colors.text }]}>{preferences?.app_title || 'StudyFlow'}</Text>
            <Text style={[styles.brandSub, { color: colors.muted }]}>by ZeeFlow</Text>
          </View>
        </View>

        <View style={[styles.desktopBackPill, { backgroundColor: colors.card, borderColor: colors.border }]}>
          <Sparkles size={15} color={colors.active} strokeWidth={2.2} />
          <Text style={[styles.desktopBackText, { color: colors.text }]}>Smart study workspace</Text>
        </View>

        <View style={styles.desktopSection}>
          <Text style={[styles.desktopSectionLabel, { color: colors.muted }]}>Main</Text>
          {MAIN_ROUTES.map((item) => {
            const Icon = item.icon;
            const focused = currentRouteName === item.key;
            return (
              <TouchableOpacity
                key={item.key}
                style={[
                  styles.desktopNavItem,
                  {
                    backgroundColor: focused ? colors.activeSoft : 'transparent',
                    borderColor: focused ? 'rgba(96,165,250,0.22)' : 'transparent',
                  },
                ]}
                onPress={() => openTab(item.key)}
                activeOpacity={0.88}
              >
                <View style={[styles.desktopNavIcon, focused && { backgroundColor: 'rgba(46,104,255,0.18)' }]}>
                  <Icon size={18} color={focused ? '#60A5FA' : colors.muted} strokeWidth={2.2} />
                </View>
                <Text style={[styles.desktopNavLabel, { color: focused ? colors.text : colors.muted }]}>{item.label}</Text>
              </TouchableOpacity>
            );
          })}
        </View>

        <View style={styles.desktopSection}>
          <TouchableOpacity style={styles.desktopSectionHeader} onPress={() => setToolsExpanded((value) => !value)} activeOpacity={0.88}>
            <Text style={[styles.desktopSectionLabel, { color: colors.muted }]}>Tools</Text>
            {toolsExpanded ? <ChevronUp size={16} color={colors.muted} strokeWidth={2.2} /> : <ChevronDown size={16} color={colors.muted} strokeWidth={2.2} />}
          </TouchableOpacity>
          {toolsExpanded
            ? secondaryLinks.map((item) => {
                const Icon = item.icon;
                return (
                  <TouchableOpacity key={item.label} style={styles.desktopUtilityItem} onPress={item.onPress} activeOpacity={0.88}>
                    <Icon size={17} color={colors.muted} strokeWidth={2.2} />
                    <Text style={[styles.desktopUtilityLabel, { color: colors.text }]}>{item.label}</Text>
                  </TouchableOpacity>
                );
              })
            : null}
        </View>

        <View style={styles.desktopExtrasWrap}>
          <TouchableOpacity style={styles.desktopSectionHeader} onPress={() => setExtrasExpanded((value) => !value)} activeOpacity={0.88}>
            <Text style={[styles.desktopSectionLabel, { color: colors.muted }]}>Workspace</Text>
            {extrasExpanded ? <ChevronUp size={16} color={colors.muted} strokeWidth={2.2} /> : <ChevronDown size={16} color={colors.muted} strokeWidth={2.2} />}
          </TouchableOpacity>
          {extrasExpanded ? (
            <>
              <View style={[styles.desktopProCard, isShortHeight && styles.desktopProCardCompact, { backgroundColor: colors.card, borderColor: colors.border }]}>
                <Text style={styles.desktopProTitle}>StudyFlow Plus</Text>
                {!isVeryShortHeight ? (
                  <Text style={[styles.desktopProText, { color: colors.muted }]}>
                    Unlock deeper analytics, focus plans, and richer exam guidance.
                  </Text>
                ) : null}
                <TouchableOpacity style={styles.desktopProButton} onPress={() => router.push('/upgrade')} activeOpacity={0.9}>
                  <Text style={styles.desktopProButtonText}>Upgrade</Text>
                </TouchableOpacity>
              </View>

              <TouchableOpacity style={[styles.desktopProfileCard, { borderColor: colors.border }]} onPress={() => router.push('/settings')} activeOpacity={0.88}>
                <View style={styles.desktopProfileAvatar}>
                  <Text style={styles.desktopProfileAvatarText}>{initials || 'S'}</Text>
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={[styles.desktopProfileName, { color: colors.text }]}>{displayName}</Text>
                  <Text style={[styles.desktopProfileSub, { color: colors.muted }]}>View Profile</Text>
                </View>
              </TouchableOpacity>
            </>
          ) : null}
        </View>
      </ScrollView>
    </View>
  );
}

export default function TabLayout() {
  const [preferences, setPreferences] = useState<AppPreferences | null>(null);
  const systemScheme = useColorScheme();
  const { width, height } = useWindowDimensions();
  const insets = useSafeAreaInsets();

  useFocusEffect(
    useCallback(() => {
      void getAppPreferences().then(setPreferences);
    }, [])
  );

  const resolvedTheme =
    preferences?.theme_preference === 'system'
      ? systemScheme === 'dark'
        ? 'dark'
        : 'light'
      : preferences?.theme_preference;
  const isDark = resolvedTheme === 'dark';
  const isLargeDesktop = width >= 1380;
  const isDesktop = isLargeDesktop || (width >= 1180 && height >= 720);
  const isCompactDesktop = width >= 980 && width < 1180;
  const isShortHeight = height < 760;
  const sidebarWidth = width >= 1520 ? 316 : width >= 1280 ? 300 : 284;
  const mobileBottomBarReserve = 116 + Math.max(insets.bottom, 14);

  return (
    <Tabs
      tabBar={(props) =>
        isDesktop ? (
          <DesktopSidebar props={props} isDark={isDark} preferences={preferences} height={height} />
        ) : (
          <MobileBottomBar props={props} isDark={isDark} compactLabels={width < 900} bottomInset={insets.bottom} />
        )
      }
      screenOptions={{
        headerShown: false,
        sceneStyle: {
          backgroundColor: isDark ? '#050D1B' : '#EAF0F8',
          paddingBottom: isDesktop ? 0 : mobileBottomBarReserve,
        },
        tabBarShowLabel: false,
        tabBarPosition: isDesktop ? 'left' : 'bottom',
        tabBarStyle: isDesktop
          ? {
              width: sidebarWidth,
              backgroundColor: isDark ? '#040C18' : '#EDF3FB',
              borderRightWidth: 1,
              borderRightColor: isDark ? 'rgba(121,146,194,0.16)' : 'rgba(46,104,255,0.12)',
              borderTopWidth: 0,
            }
          : {
              display: 'none',
            },
        tabBarActiveTintColor: '#2E68FF',
        tabBarInactiveTintColor: isDark ? '#8C99B2' : '#8A94A6',
        tabBarItemStyle: isDesktop
          ? {
              height: 0,
            }
          : {
              borderRadius: 18,
              marginHorizontal: 2,
              marginVertical: 2,
            },
      }}
    >
      <Tabs.Screen
        name="index"
        options={{
          title: 'Home',
        }}
      />
      <Tabs.Screen
        name="practice"
        options={{
          title: 'Practice',
        }}
      />
      <Tabs.Screen
        name="learn"
        options={{
          title: 'Learn',
        }}
      />
      <Tabs.Screen
        name="exam"
        options={{
          title: 'Mock Exam',
        }}
      />
      <Tabs.Screen
        name="progress"
        options={{
          href: null,
        }}
      />
      <Tabs.Screen
        name="more"
        options={{
          title: 'More',
        }}
      />
    </Tabs>
  );
}

const styles = StyleSheet.create({
  mobileBottomBarWrap: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    flexDirection: 'row',
    alignItems: 'stretch',
    justifyContent: 'space-between',
    gap: 6,
    paddingHorizontal: 12,
    paddingTop: 10,
    paddingBottom: 10,
    minHeight: 84,
    borderWidth: 1,
    borderTopLeftRadius: 28,
    borderTopRightRadius: 28,
    borderBottomLeftRadius: 0,
    borderBottomRightRadius: 0,
    zIndex: 20,
    shadowColor: '#020817',
    shadowOpacity: 0.18,
    shadowRadius: 12,
    shadowOffset: { width: 0, height: 8 },
    elevation: 10,
  },
  mobileTabPressable: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    minWidth: 0,
  },
  mobileTabInner: {
    width: '100%',
    alignSelf: 'center',
    borderRadius: 18,
    borderWidth: 1,
    paddingHorizontal: 6,
    paddingVertical: 6,
    alignItems: 'center',
    justifyContent: 'center',
  },
  mobileTabInnerFocused: {
    maxWidth: 68,
    minHeight: 58,
  },
  mobileTabInnerIdle: {
    maxWidth: 62,
    minHeight: 52,
  },
  mobileIconWrap: {
    width: 28,
    height: 28,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 3,
  },
  mobileIconWrapFocused: {
    backgroundColor: 'rgba(37,99,235,0.16)',
  },
  mobileTabLabel: {
    fontSize: 9,
    lineHeight: 11,
    fontWeight: '700',
    textAlign: 'center',
    width: '100%',
  },
  mobileTabLabelWide: {
    fontSize: 8,
    lineHeight: 10,
    letterSpacing: -0.2,
  },
  mobileTabLabelFocused: {
    fontWeight: '800',
  },
  desktopSidebar: {
    padding: 12,
    borderRightWidth: 1,
  },
  desktopSidebarInner: {
    borderWidth: 1,
    borderRadius: 26,
    padding: 20,
  },
  desktopSidebarScrollContent: {
    flexGrow: 1,
    gap: 18,
  },
  desktopSidebarScrollContentShort: {
    paddingBottom: 16,
  },
  brandBlock: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  brandMark: {
    width: 48,
    height: 48,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#2E68FF',
  },
  brandTitle: {
    fontSize: 20,
    fontWeight: '800',
    lineHeight: 26,
  },
  brandSub: {
    fontSize: 12,
    fontWeight: '700',
    marginTop: 2,
  },
  desktopBackPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    borderWidth: 1,
    borderRadius: 20,
    paddingHorizontal: 14,
    paddingVertical: 12,
  },
  desktopBackText: {
    fontSize: 13,
    fontWeight: '700',
  },
  desktopSection: {
    gap: 8,
  },
  desktopSectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  desktopSectionLabel: {
    fontSize: 11,
    fontWeight: '800',
    textTransform: 'uppercase',
    letterSpacing: 0.8,
    marginBottom: 4,
  },
  desktopNavItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    borderWidth: 1,
    borderRadius: 20,
    paddingHorizontal: 14,
    paddingVertical: 14,
  },
  desktopNavIcon: {
    width: 36,
    height: 36,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
  },
  desktopNavLabel: {
    fontSize: 16,
    fontWeight: '800',
  },
  desktopUtilityItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    borderRadius: 14,
    paddingHorizontal: 8,
    paddingVertical: 8,
  },
  desktopUtilityLabel: {
    fontSize: 14,
    fontWeight: '700',
  },
  desktopProCard: {
    borderWidth: 1,
    borderRadius: 22,
    padding: 18,
  },
  desktopProCardCompact: {
    padding: 14,
  },
  desktopProTitle: {
    color: '#F8FAFC',
    fontSize: 17,
    fontWeight: '800',
    marginBottom: 6,
  },
  desktopProText: {
    fontSize: 13,
    lineHeight: 20,
    marginBottom: 14,
  },
  desktopProButton: {
    backgroundColor: '#2E68FF',
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 13,
  },
  desktopProButtonText: {
    color: '#FFFFFF',
    fontSize: 14,
    fontWeight: '800',
  },
  desktopProfileCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    borderWidth: 1,
    borderRadius: 22,
    padding: 14,
  },
  desktopProfileAvatar: {
    width: 42,
    height: 42,
    borderRadius: 21,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#2E68FF',
  },
  desktopProfileAvatarText: {
    color: '#FFFFFF',
    fontSize: 15,
    fontWeight: '800',
  },
  desktopProfileName: {
    fontSize: 15,
    fontWeight: '800',
    marginBottom: 2,
  },
  desktopProfileSub: {
    fontSize: 12,
    fontWeight: '700',
  },
  desktopExtrasWrap: {
    marginTop: 'auto',
    gap: 10,
  },
});
