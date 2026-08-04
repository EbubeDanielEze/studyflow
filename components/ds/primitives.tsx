import { useEffect, useRef, useState, type ReactNode } from 'react';
import {
  ActivityIndicator,
  Animated,
  Modal,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
  type StyleProp,
  type TextStyle,
  type ViewStyle,
} from 'react-native';
import type { LucideIcon } from 'lucide-react-native';
import type { DSTheme } from './theme';
import { MIN_TOUCH_TARGET, elevation, eyebrow, motion, radius, space, type as typeScale } from './tokens';
import { useAnimatedPercent } from './motion';

/**
 * StudyFlow Design System — core primitives.
 *
 * Every component is theme-driven (`theme: DSTheme`) so screens get a
 * consistent look while subjects keep their own accent colour. All
 * interactive components ship with accessibility roles, minimum touch
 * targets and pressed states.
 */

/* ---------------------------------------------------------------------- */
/*  DSButton                                                               */
/* ---------------------------------------------------------------------- */

export type DSButtonVariant = 'primary' | 'secondary' | 'ghost' | 'danger';
export type DSButtonSize = 'sm' | 'md' | 'lg';

export interface DSButtonProps {
  theme: DSTheme;
  label: string;
  onPress: () => void;
  variant?: DSButtonVariant;
  size?: DSButtonSize;
  icon?: LucideIcon;
  iconRight?: LucideIcon;
  disabled?: boolean;
  loading?: boolean;
  fullWidth?: boolean;
  style?: StyleProp<ViewStyle>;
  accessibilityLabel?: string;
}

export function DSButton({
  theme,
  label,
  onPress,
  variant = 'primary',
  size = 'md',
  icon: Icon,
  iconRight: IconRight,
  disabled,
  loading,
  fullWidth,
  style,
  accessibilityLabel,
}: DSButtonProps) {
  const scale = useRef(new Animated.Value(1)).current;

  const palette: Record<DSButtonVariant, { bg: string; fg: string; border: string }> = {
    primary: { bg: theme.accentStrong, fg: theme.onAccent, border: 'transparent' },
    secondary: { bg: theme.shellRaised, fg: theme.text, border: theme.border },
    ghost: { bg: theme.accentSoft, fg: theme.accent, border: `${theme.accent}44` },
    danger: { bg: theme.dangerSoft, fg: theme.danger, border: `${theme.danger}55` },
  };
  const colors = palette[variant];
  const paddings: Record<DSButtonSize, { py: number; px: number; text: TextStyle; icon: number }> = {
    sm: { py: space.sm, px: space.md, text: { ...typeScale.caption, fontWeight: '800' }, icon: 14 },
    md: { py: space.md, px: space.lg, text: { ...typeScale.body, fontWeight: '800' }, icon: 16 },
    lg: { py: space.lg, px: space.xl, text: { ...typeScale.h3 }, icon: 18 },
  };
  const sizing = paddings[size];

  const animateTo = (value: number) =>
    Animated.timing(scale, { toValue: value, duration: motion.fast, useNativeDriver: false }).start();

  return (
    <Animated.View style={[fullWidth && styles.stretch, style, { transform: [{ scale }] }]}>
      <TouchableOpacity
        style={[
          styles.button,
          {
            backgroundColor: colors.bg,
            borderColor: colors.border,
            paddingVertical: sizing.py,
            paddingHorizontal: sizing.px,
            opacity: disabled || loading ? 0.55 : 1,
          },
        ]}
        onPress={onPress}
        disabled={disabled || loading}
        onPressIn={() => animateTo(0.97)}
        onPressOut={() => animateTo(1)}
        activeOpacity={0.92}
        accessibilityRole="button"
        accessibilityLabel={accessibilityLabel ?? label}
        accessibilityState={{ disabled: disabled || loading, busy: loading }}
      >
        {loading ? (
          <ActivityIndicator size="small" color={colors.fg} />
        ) : (
          <>
            {Icon ? <Icon size={sizing.icon} color={colors.fg} strokeWidth={2.2} /> : null}
            <Text style={[sizing.text, { color: colors.fg }]}>{label}</Text>
            {IconRight ? <IconRight size={sizing.icon} color={colors.fg} strokeWidth={2.2} /> : null}
          </>
        )}
      </TouchableOpacity>
    </Animated.View>
  );
}

/* ---------------------------------------------------------------------- */
/*  DSIconButton                                                           */
/* ---------------------------------------------------------------------- */

export interface DSIconButtonProps {
  theme: DSTheme;
  icon: LucideIcon;
  onPress: () => void;
  label: string; // accessibility label (required — icon-only control)
  active?: boolean;
  size?: number;
  style?: StyleProp<ViewStyle>;
}

export function DSIconButton({ theme, icon: Icon, onPress, label, active, size = 18, style }: DSIconButtonProps) {
  return (
    <TouchableOpacity
      style={[
        styles.iconButton,
        {
          backgroundColor: active ? theme.accentSoft : theme.shellRaised,
          borderColor: active ? `${theme.accent}44` : theme.border,
        },
        style,
      ]}
      onPress={onPress}
      activeOpacity={0.88}
      accessibilityRole="button"
      accessibilityLabel={label}
    >
      <Icon size={size} color={active ? theme.accent : theme.text} strokeWidth={2.1} />
    </TouchableOpacity>
  );
}

/* ---------------------------------------------------------------------- */
/*  DSCard                                                                 */
/* ---------------------------------------------------------------------- */

export interface DSCardProps {
  theme: DSTheme;
  children: ReactNode;
  elevated?: boolean;
  padding?: number;
  style?: StyleProp<ViewStyle>;
}

export function DSCard({ theme, children, elevated, padding = space.lg, style }: DSCardProps) {
  return (
    <View
      style={[
        styles.card,
        {
          backgroundColor: theme.card,
          borderColor: theme.border,
          shadowColor: theme.shadow,
          padding,
        },
        elevated ? elevation.card : null,
        style,
      ]}
    >
      {children}
    </View>
  );
}

/* ---------------------------------------------------------------------- */
/*  DSChip                                                                 */
/* ---------------------------------------------------------------------- */

export interface DSChipProps {
  theme: DSTheme;
  label: string;
  onPress?: () => void;
  icon?: LucideIcon;
  active?: boolean;
  color?: string;
  style?: StyleProp<ViewStyle>;
}

export function DSChip({ theme, label, onPress, icon: Icon, active, color, style }: DSChipProps) {
  const accent = color ?? theme.accent;
  const body = (
    <>
      {Icon ? <Icon size={13} color={active ? accent : theme.muted} strokeWidth={2.2} /> : null}
      <Text style={[styles.chipText, { color: active ? accent : theme.text }]}>{label}</Text>
    </>
  );

  const chipStyle = [
    styles.chip,
    {
      backgroundColor: active ? theme.accentSoft : theme.shellRaised,
      borderColor: active ? `${accent}55` : theme.border,
    },
    style,
  ];

  if (!onPress) {
    return <View style={chipStyle}>{body}</View>;
  }
  return (
    <TouchableOpacity style={chipStyle} onPress={onPress} activeOpacity={0.88} accessibilityRole="button" accessibilityLabel={label}>
      {body}
    </TouchableOpacity>
  );
}

/* ---------------------------------------------------------------------- */
/*  DSBadge (static label pill)                                            */
/* ---------------------------------------------------------------------- */

export function DSBadge({ theme, label, color }: { theme: DSTheme; label: string; color?: string }) {
  const accent = color ?? theme.muted;
  return (
    <View style={[styles.badge, { backgroundColor: `${accent}18`, borderColor: `${accent}44` }]}>
      <Text style={[styles.badgeText, { color: accent }]}>{label}</Text>
    </View>
  );
}

/* ---------------------------------------------------------------------- */
/*  DSSegmentedControl                                                     */
/* ---------------------------------------------------------------------- */

export interface DSSegmentedOption<T extends string> {
  key: T;
  label: string;
  disabled?: boolean;
}

export function DSSegmentedControl<T extends string>({
  theme,
  options,
  value,
  onChange,
  style,
}: {
  theme: DSTheme;
  options: DSSegmentedOption<T>[];
  value: T;
  onChange: (value: T) => void;
  style?: StyleProp<ViewStyle>;
}) {
  return (
    <View style={[styles.segmented, { backgroundColor: theme.shell, borderColor: theme.border }, style]} accessibilityRole="tablist">
      {options.map((option) => {
        const active = option.key === value;
        return (
          <TouchableOpacity
            key={option.key}
            style={[styles.segment, active && { backgroundColor: theme.accentSoft }, option.disabled && { opacity: 0.5 }]}
            onPress={() => !option.disabled && onChange(option.key)}
            disabled={option.disabled}
            activeOpacity={0.88}
            accessibilityRole="tab"
            accessibilityState={{ selected: active, disabled: option.disabled }}
            accessibilityLabel={option.label}
          >
            <Text style={[styles.segmentText, { color: active ? theme.accent : theme.muted }]} numberOfLines={1}>
              {option.label}
            </Text>
          </TouchableOpacity>
        );
      })}
    </View>
  );
}

/* ---------------------------------------------------------------------- */
/*  DSProgressBar (animated)                                               */
/* ---------------------------------------------------------------------- */

export function DSProgressBar({
  theme,
  progress,
  height = 8,
  color,
  trackColor,
  style,
}: {
  theme: DSTheme;
  progress: number; // 0..1
  height?: number;
  color?: string;
  trackColor?: string;
  style?: StyleProp<ViewStyle>;
}) {
  const animated = useAnimatedPercent(progress);
  return (
    <View
      style={[styles.progressTrack, { backgroundColor: trackColor ?? theme.border, height, borderRadius: height / 2 }, style]}
      accessibilityRole="progressbar"
      accessibilityValue={{ min: 0, max: 100, now: Math.round(progress * 100) }}
    >
      <Animated.View
        style={{
          height: '100%',
          borderRadius: height / 2,
          backgroundColor: color ?? theme.accent,
          width: animated.interpolate({ inputRange: [0, 1], outputRange: ['0%', '100%'] }),
        }}
      />
    </View>
  );
}

/* ---------------------------------------------------------------------- */
/*  DSStatTile                                                             */
/* ---------------------------------------------------------------------- */

export function DSStatTile({
  theme,
  label,
  value,
  icon: Icon,
  color,
  style,
}: {
  theme: DSTheme;
  label: string;
  value: string;
  icon?: LucideIcon;
  color?: string;
  style?: StyleProp<ViewStyle>;
}) {
  const accent = color ?? theme.accent;
  return (
    <View style={[styles.statTile, { backgroundColor: theme.card, borderColor: theme.border }, style]}>
      {Icon ? <Icon size={15} color={accent} strokeWidth={2.2} /> : null}
      <Text style={[styles.statValue, { color: accent }]} numberOfLines={1}>
        {value}
      </Text>
      <Text style={[styles.statLabel, { color: theme.muted }]} numberOfLines={1}>
        {label}
      </Text>
    </View>
  );
}

/* ---------------------------------------------------------------------- */
/*  DSSectionHeader                                                        */
/* ---------------------------------------------------------------------- */

export function DSSectionHeader({
  theme,
  title,
  subtitle,
  icon: Icon,
  actionLabel,
  onAction,
}: {
  theme: DSTheme;
  title: string;
  subtitle?: string;
  icon?: LucideIcon;
  actionLabel?: string;
  onAction?: () => void;
}) {
  return (
    <View style={styles.sectionHeader}>
      {Icon ? (
        <View style={[styles.sectionHeaderIcon, { backgroundColor: theme.accentSoft, borderColor: `${theme.accent}44` }]}>
          <Icon size={15} color={theme.accent} strokeWidth={2.2} />
        </View>
      ) : null}
      <View style={styles.sectionHeaderText}>
        <Text style={[typeScale.h3, { color: theme.text }]} numberOfLines={1}>
          {title}
        </Text>
        {subtitle ? (
          <Text style={[typeScale.caption, { color: theme.muted }]} numberOfLines={2}>
            {subtitle}
          </Text>
        ) : null}
      </View>
      {actionLabel && onAction ? (
        <TouchableOpacity onPress={onAction} accessibilityRole="button" accessibilityLabel={actionLabel} hitSlop={8}>
          <Text style={[styles.sectionAction, { color: theme.accent }]}>{actionLabel}</Text>
        </TouchableOpacity>
      ) : null}
    </View>
  );
}

/* ---------------------------------------------------------------------- */
/*  DSEmptyState                                                           */
/* ---------------------------------------------------------------------- */

export function DSEmptyState({
  theme,
  icon: Icon,
  title,
  message,
  actionLabel,
  onAction,
}: {
  theme: DSTheme;
  icon?: LucideIcon;
  title: string;
  message?: string;
  actionLabel?: string;
  onAction?: () => void;
}) {
  return (
    <View style={[styles.emptyState, { backgroundColor: theme.card, borderColor: theme.border }]}>
      {Icon ? <Icon size={22} color={theme.accent} strokeWidth={2.1} /> : null}
      <Text style={[typeScale.h3, { color: theme.text, textAlign: 'center' }]}>{title}</Text>
      {message ? <Text style={[typeScale.caption, { color: theme.muted, textAlign: 'center' }]}>{message}</Text> : null}
      {actionLabel && onAction ? <DSButton theme={theme} label={actionLabel} onPress={onAction} size="sm" variant="ghost" /> : null}
    </View>
  );
}

/* ---------------------------------------------------------------------- */
/*  DSSkeleton — pulsing placeholder for loading states                    */
/* ---------------------------------------------------------------------- */

export function DSSkeleton({
  theme,
  width = '100%',
  height = 14,
  borderRadius = radius.sm,
  style,
}: {
  theme: DSTheme;
  width?: number | `${number}%`;
  height?: number;
  borderRadius?: number;
  style?: StyleProp<ViewStyle>;
}) {
  const opacity = useRef(new Animated.Value(0.5)).current;

  useEffect(() => {
    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(opacity, { toValue: 0.95, duration: motion.slow * 2, useNativeDriver: false }),
        Animated.timing(opacity, { toValue: 0.5, duration: motion.slow * 2, useNativeDriver: false }),
      ]),
    );
    loop.start();
    return () => loop.stop();
  }, [opacity]);

  return (
    <Animated.View
      style={[{ width, height, borderRadius, backgroundColor: theme.border, opacity }, style]}
      accessibilityElementsHidden
      importantForAccessibility="no"
    />
  );
}

/* ---------------------------------------------------------------------- */
/*  DSSheet — animated bottom sheet                                        */
/* ---------------------------------------------------------------------- */

export function DSSheet({
  theme,
  visible,
  onClose,
  children,
  height = '82%',
}: {
  theme: DSTheme;
  visible: boolean;
  onClose: () => void;
  children: ReactNode;
  height?: `${number}%`;
}) {
  const [mounted, setMounted] = useState(visible);
  const progress = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    if (visible) {
      setMounted(true);
      Animated.timing(progress, { toValue: 1, duration: motion.slow, useNativeDriver: false }).start();
    } else {
      Animated.timing(progress, { toValue: 0, duration: motion.base, useNativeDriver: false }).start(() =>
        setMounted(false),
      );
    }
  }, [progress, visible]);

  if (!mounted) return null;

  const translateY = progress.interpolate({ inputRange: [0, 1], outputRange: [420, 0] });

  return (
    <Modal visible transparent onRequestClose={onClose} animationType="none" statusBarTranslucent>
      <View style={styles.sheetBackdrop}>
        <Animated.View style={[StyleSheet.absoluteFill, { backgroundColor: 'rgba(2, 6, 23, 0.55)', opacity: progress }]}>
          <TouchableOpacity style={StyleSheet.absoluteFill} activeOpacity={1} onPress={onClose} accessibilityLabel="Close sheet" accessibilityRole="button" />
        </Animated.View>
        <Animated.View
          style={[
            styles.sheet,
            {
              backgroundColor: theme.shell,
              borderColor: theme.border,
              height,
              transform: [{ translateY }],
            },
          ]}
        >
          {children}
        </Animated.View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  button: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: space.sm,
    borderRadius: radius.lg,
    borderWidth: 1,
    minHeight: MIN_TOUCH_TARGET,
  },
  stretch: {
    alignSelf: 'stretch',
  },
  iconButton: {
    width: MIN_TOUCH_TARGET,
    height: MIN_TOUCH_TARGET,
    borderRadius: radius.md,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  card: {
    borderWidth: 1,
    borderRadius: radius.xl,
    gap: space.md,
  },
  chip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    borderWidth: 1,
    borderRadius: radius.pill,
    paddingHorizontal: space.md,
    paddingVertical: 7,
    alignSelf: 'flex-start',
  },
  chipText: {
    ...typeScale.caption,
    fontWeight: '800',
  },
  badge: {
    borderWidth: 1,
    borderRadius: radius.pill,
    paddingHorizontal: 9,
    paddingVertical: 4,
    alignSelf: 'flex-start',
  },
  badgeText: {
    ...eyebrow,
    fontSize: 9.5,
  },
  segmented: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 5,
    borderWidth: 1,
    borderRadius: radius.lg,
    gap: 5,
  },
  segment: {
    flex: 1,
    minHeight: MIN_TOUCH_TARGET,
    borderRadius: radius.md,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: space.sm,
  },
  segmentText: {
    ...typeScale.caption,
    fontWeight: '800',
  },
  progressTrack: {
    width: '100%',
    overflow: 'hidden',
  },
  statTile: {
    borderWidth: 1,
    borderRadius: radius.lg,
    paddingHorizontal: space.md,
    paddingVertical: space.md,
    gap: 3,
    minWidth: 96,
    flexGrow: 1,
  },
  statValue: {
    ...typeScale.h3,
  },
  statLabel: {
    ...eyebrow,
    fontSize: 9.5,
  },
  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.sm,
  },
  sectionHeaderIcon: {
    width: 30,
    height: 30,
    borderRadius: radius.sm,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  sectionHeaderText: {
    flex: 1,
    minWidth: 0,
    gap: 1,
  },
  sectionAction: {
    ...typeScale.caption,
    fontWeight: '800',
  },
  emptyState: {
    borderWidth: 1,
    borderRadius: radius.xl,
    padding: space.xl,
    alignItems: 'center',
    gap: space.sm,
  },
  sheetBackdrop: {
    flex: 1,
    justifyContent: 'flex-end',
  },
  sheet: {
    borderTopLeftRadius: radius.xxl,
    borderTopRightRadius: radius.xxl,
    borderWidth: 1,
    overflow: 'hidden',
    width: '100%',
  },
});
