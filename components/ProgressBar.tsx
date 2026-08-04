import { View, Text, StyleSheet } from 'react-native';
import { radius, space, type as typeScale } from '@/components/ds';

interface ProgressBarProps {
  current: number;
  total: number;
  color?: string;
  showLabel?: boolean;
}

/**
 * App-wide simple progress bar (question flows, quotas).
 * Internals are aligned to the design system tokens; the public props are
 * unchanged so existing call sites keep working.
 */
export default function ProgressBar({ current, total, color = '#2563EB', showLabel = true }: ProgressBarProps) {
  const percentage = total > 0 ? Math.round((current / total) * 100) : 0;

  return (
    <View style={styles.container}>
      <View
        style={styles.track}
        accessibilityRole="progressbar"
        accessibilityValue={{ min: 0, max: total, now: Math.min(current, total) }}
      >
        <View style={[styles.fill, { width: `${percentage}%` as any, backgroundColor: color }]} />
      </View>
      {showLabel && <Text style={styles.label}>{current}/{total}</Text>}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.sm + space.xxs,
  },
  track: {
    flex: 1,
    height: 8,
    backgroundColor: '#E2E8F0',
    borderRadius: radius.pill,
    overflow: 'hidden',
  },
  fill: {
    height: '100%',
    borderRadius: radius.pill,
  },
  label: {
    ...typeScale.caption,
    fontSize: 12,
    color: '#64748B',
    minWidth: 35,
    textAlign: 'right',
  },
});
