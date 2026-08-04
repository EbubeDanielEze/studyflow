import { View, Text, StyleSheet } from 'react-native';
import { elevation, eyebrow, radius, space } from '@/components/ds';

interface StatCardProps {
  label: string;
  value: string | number;
  subtitle?: string;
  accent?: string;
}

/**
 * App-wide stat tile. Props are unchanged; spacing, radius, elevation and
 * type now come from the design system tokens.
 */
export default function StatCard({ label, value, subtitle, accent = '#1D4ED8' }: StatCardProps) {
  return (
    <View style={styles.card}>
      <View style={[styles.accentBar, { backgroundColor: accent }]} />
      <Text style={styles.label}>{label}</Text>
      <Text style={[styles.value, { color: accent }]}>{value}</Text>
      {subtitle && <Text style={styles.subtitle}>{subtitle}</Text>}
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    flex: 1,
    backgroundColor: '#fff',
    borderRadius: radius.lg,
    paddingHorizontal: space.lg,
    paddingVertical: space.lg + space.xxs,
    alignItems: 'flex-start',
    shadowColor: '#000',
    ...elevation.card,
    margin: space.xs,
  },
  accentBar: {
    width: 36,
    height: 4,
    borderRadius: radius.pill,
    marginBottom: space.md,
  },
  value: {
    fontSize: 30,
    fontWeight: '800',
    marginBottom: space.xs,
  },
  label: {
    ...eyebrow,
    fontSize: 11,
    color: '#94A3B8',
    letterSpacing: 0.9,
  },
  subtitle: {
    fontSize: 11,
    color: '#94A3B8',
    marginTop: space.xxs,
  },
});
