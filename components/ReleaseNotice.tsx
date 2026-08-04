import { StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { BadgeInfo, ChevronRight, RefreshCw } from 'lucide-react-native';
import type { AppPreferences } from '@/types/database';

type ReleaseNoticeProps = {
  preferences: AppPreferences | null;
  textColor: string;
  mutedColor: string;
  cardColor: string;
  accentColor?: string;
  borderColor?: string;
  onPress?: () => void;
  compact?: boolean;
};

function formatReleaseTimestamp(value: string | null | undefined): string {
  return value ? new Date(value).toLocaleString() : 'Not published yet';
}

export default function ReleaseNotice({
  preferences,
  textColor,
  mutedColor,
  cardColor,
  accentColor = '#1D4ED8',
  borderColor = 'transparent',
  onPress,
  compact = false,
}: ReleaseNoticeProps) {
  if (!preferences?.content_release_published_at) {
    return null;
  }

  const Wrapper = onPress ? TouchableOpacity : View;

  return (
    <Wrapper
      {...(onPress ? { onPress, activeOpacity: 0.88 } : {})}
      style={[styles.card, { backgroundColor: cardColor, borderColor }, compact && styles.cardCompact]}
    >
      <View style={[styles.iconWrap, { backgroundColor: `${accentColor}18` }]}>
        <RefreshCw size={18} color={accentColor} strokeWidth={2.2} />
      </View>
      <View style={styles.body}>
        <Text style={[styles.eyebrow, { color: mutedColor }]}>Synced release</Text>
        <Text style={[styles.title, { color: textColor }]}>Version {preferences.content_release_version}</Text>
        <Text style={[styles.text, { color: mutedColor }]} numberOfLines={compact ? 2 : 4}>
          {preferences.content_release_notes?.trim() || 'A new owner update has been published and synced to this device.'}
        </Text>
        <View style={styles.metaRow}>
          <BadgeInfo size={14} color={accentColor} strokeWidth={2.2} />
          <Text style={[styles.metaText, { color: mutedColor }]}>Published {formatReleaseTimestamp(preferences.content_release_published_at)}</Text>
        </View>
      </View>
      {onPress ? <ChevronRight size={18} color={mutedColor} strokeWidth={2.2} /> : null}
    </Wrapper>
  );
}

const styles = StyleSheet.create({
  card: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 12,
    borderRadius: 20,
    padding: 16,
    borderWidth: 1,
  },
  cardCompact: {
    padding: 14,
  },
  iconWrap: {
    width: 42,
    height: 42,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
  },
  body: {
    flex: 1,
  },
  eyebrow: {
    fontSize: 11,
    fontWeight: '800',
    textTransform: 'uppercase',
    letterSpacing: 0.7,
    marginBottom: 4,
  },
  title: {
    fontSize: 16,
    fontWeight: '800',
    marginBottom: 6,
  },
  text: {
    fontSize: 13,
    lineHeight: 20,
    marginBottom: 8,
  },
  metaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  metaText: {
    fontSize: 12,
    fontWeight: '700',
  },
});
