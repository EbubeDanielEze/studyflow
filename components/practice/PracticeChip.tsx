import { StyleSheet, Text, TouchableOpacity } from 'react-native';

type PracticeChipProps = {
  label: string;
  active: boolean;
  onPress: () => void;
  activeBackgroundColor: string;
  activeBorderColor: string;
  activeTextColor: string;
  inactiveBackgroundColor: string;
  inactiveBorderColor: string;
  inactiveTextColor: string;
};

export default function PracticeChip({
  label,
  active,
  onPress,
  activeBackgroundColor,
  activeBorderColor,
  activeTextColor,
  inactiveBackgroundColor,
  inactiveBorderColor,
  inactiveTextColor,
}: PracticeChipProps) {
  return (
    <TouchableOpacity
      style={[
        styles.chip,
        {
          backgroundColor: active ? activeBackgroundColor : inactiveBackgroundColor,
          borderColor: active ? activeBorderColor : inactiveBorderColor,
        },
      ]}
      onPress={onPress}
      activeOpacity={0.82}
    >
      <Text style={[styles.label, { color: active ? activeTextColor : inactiveTextColor }]}>{label}</Text>
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  chip: {
    borderWidth: 1,
    borderRadius: 999,
    paddingHorizontal: 14,
    paddingVertical: 10,
  },
  label: {
    fontSize: 13,
    fontWeight: '700',
  },
});
