import { StyleSheet, Text, View } from 'react-native';

type PracticeSummaryPillProps = {
  value: string | number;
  label: string;
  backgroundColor: string;
  borderColor: string;
  valueColor: string;
  labelColor: string;
};

export default function PracticeSummaryPill({
  value,
  label,
  backgroundColor,
  borderColor,
  valueColor,
  labelColor,
}: PracticeSummaryPillProps) {
  return (
    <View style={[styles.pill, { backgroundColor, borderColor }]}>
      <Text style={[styles.value, { color: valueColor }]}>{value}</Text>
      <Text style={[styles.label, { color: labelColor }]}>{label}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  pill: {
    borderWidth: 1,
    borderRadius: 999,
    paddingHorizontal: 12,
    paddingVertical: 8,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  value: {
    fontSize: 13,
    fontWeight: '800',
  },
  label: {
    fontSize: 12,
    fontWeight: '600',
  },
});
