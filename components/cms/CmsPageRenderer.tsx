import { StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { useRouter } from 'expo-router';
import { ArrowRight, Check } from 'lucide-react-native';
import type { CmsBlock, CustomPage } from '@/types/database';

function getToneColors(tone: CmsBlock['tone']) {
  switch (tone) {
    case 'info':
      return { background: '#DBEAFE', border: '#93C5FD', text: '#1E3A8A', muted: '#1D4ED8' };
    case 'success':
      return { background: '#DCFCE7', border: '#86EFAC', text: '#166534', muted: '#15803D' };
    case 'warning':
      return { background: '#FFEDD5', border: '#FDBA74', text: '#9A3412', muted: '#EA580C' };
    default:
      return { background: '#F8FAFC', border: '#E2E8F0', text: '#0F172A', muted: '#475569' };
  }
}

export default function CmsPageRenderer({ page }: { page: CustomPage }) {
  const router = useRouter();
  const openRoute = (route: string | null | undefined) => {
    const trimmed = route?.trim();
    if (!trimmed) return;
    const nextRoute = trimmed.startsWith('/') ? trimmed : '/(tabs)/more';
    try {
      router.push(nextRoute as any);
    } catch {
      router.push('/(tabs)/more' as any);
    }
  };

  return (
    <View style={styles.stack}>
      {page.blocks.map((block, index) => {
        if (block.type === 'heading') {
          return (
            <View key={block.id} style={[styles.headingCard, index === 0 && styles.headingCardPrimary]}>
              {block.title ? <Text style={styles.heading}>{block.title}</Text> : null}
              {block.body ? <Text style={styles.bodyLead}>{block.body}</Text> : null}
            </View>
          );
        }

        if (block.type === 'checklist') {
          const items = block.items && block.items.length > 0 ? block.items : block.body.split('\n').filter(Boolean);
          return (
            <View key={block.id} style={styles.sectionCard}>
              {block.title ? <Text style={styles.sectionTitle}>{block.title}</Text> : null}
              <View style={styles.listStack}>
                {items.map((item, itemIndex) => (
                  <View key={`${block.id}-${itemIndex}`} style={styles.listRow}>
                    <View style={styles.listIcon}>
                      <Check size={12} color="#1D4ED8" strokeWidth={2.6} />
                    </View>
                    <Text style={styles.body}>{item}</Text>
                  </View>
                ))}
              </View>
            </View>
          );
        }

        if (block.type === 'callout') {
          const tone = getToneColors(block.tone);
          return (
            <View key={block.id} style={[styles.callout, { backgroundColor: tone.background, borderColor: tone.border }]}>
              {block.title ? <Text style={[styles.calloutTitle, { color: tone.text }]}>{block.title}</Text> : null}
              {block.body ? <Text style={[styles.calloutBody, { color: tone.text }]}>{block.body}</Text> : null}
            </View>
          );
        }

        if (block.type === 'banner') {
          const tone = getToneColors(block.tone);
          return (
            <View key={block.id} style={[styles.banner, { backgroundColor: tone.background, borderColor: tone.border }]}>
              <View style={styles.bannerBody}>
                {block.title ? <Text style={[styles.bannerTitle, { color: tone.text }]}>{block.title}</Text> : null}
                {block.body ? <Text style={[styles.bannerText, { color: tone.muted }]}>{block.body}</Text> : null}
              </View>
              {block.action_label && block.action_route ? (
                <TouchableOpacity
                  style={[styles.bannerButton, { backgroundColor: tone.text }]}
                  onPress={() => openRoute(block.action_route)}
                  activeOpacity={0.88}
                >
                  <Text style={styles.bannerButtonText}>{block.action_label}</Text>
                  <ArrowRight size={14} color="#FFFFFF" strokeWidth={2.4} />
                </TouchableOpacity>
              ) : null}
            </View>
          );
        }

        if (block.type === 'cta') {
          return (
            <View key={block.id} style={styles.ctaWrap}>
              {block.title ? <Text style={styles.ctaTitle}>{block.title}</Text> : null}
              {block.body ? <Text style={styles.ctaBody}>{block.body}</Text> : null}
              {block.action_label && block.action_route ? (
                <TouchableOpacity style={styles.ctaButton} onPress={() => openRoute(block.action_route)} activeOpacity={0.88}>
                  <Text style={styles.ctaButtonText}>{block.action_label}</Text>
                  <ArrowRight size={14} color="#FFFFFF" strokeWidth={2.4} />
                </TouchableOpacity>
              ) : null}
            </View>
          );
        }

        return (
          <View key={block.id} style={styles.sectionCard}>
            {block.title ? <Text style={styles.sectionTitle}>{block.title}</Text> : null}
            {block.body ? <Text style={styles.body}>{block.body}</Text> : null}
          </View>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  stack: {
    gap: 18,
  },
  headingCard: {
    gap: 10,
    borderRadius: 24,
    backgroundColor: '#F8FAFC',
    borderWidth: 1,
    borderColor: '#DBEAFE',
    padding: 20,
  },
  headingCardPrimary: {
    backgroundColor: '#EFF6FF',
  },
  sectionCard: {
    gap: 10,
    borderRadius: 22,
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#E2E8F0',
    padding: 18,
  },
  heading: {
    color: '#0F172A',
    fontSize: 28,
    lineHeight: 34,
    fontWeight: '800',
  },
  bodyLead: {
    color: '#334155',
    fontSize: 15,
    lineHeight: 24,
  },
  sectionTitle: {
    color: '#0F172A',
    fontSize: 20,
    lineHeight: 26,
    fontWeight: '800',
  },
  body: {
    color: '#334155',
    fontSize: 15,
    lineHeight: 24,
  },
  listStack: {
    gap: 10,
  },
  listRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 10,
  },
  listIcon: {
    width: 22,
    height: 22,
    borderRadius: 11,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#DBEAFE',
    marginTop: 1,
  },
  callout: {
    borderRadius: 22,
    borderWidth: 1,
    padding: 18,
    gap: 8,
  },
  calloutTitle: {
    fontSize: 16,
    lineHeight: 22,
    fontWeight: '800',
  },
  calloutBody: {
    fontSize: 14,
    lineHeight: 22,
  },
  banner: {
    borderRadius: 24,
    borderWidth: 1,
    padding: 18,
    gap: 14,
  },
  bannerBody: {
    gap: 8,
  },
  bannerTitle: {
    fontSize: 20,
    lineHeight: 26,
    fontWeight: '800',
  },
  bannerText: {
    fontSize: 14,
    lineHeight: 22,
  },
  bannerButton: {
    alignSelf: 'flex-start',
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    borderRadius: 999,
    paddingHorizontal: 14,
    paddingVertical: 10,
  },
  bannerButtonText: {
    color: '#FFFFFF',
    fontSize: 13,
    fontWeight: '800',
  },
  ctaWrap: {
    borderRadius: 24,
    backgroundColor: '#0F172A',
    borderWidth: 1,
    borderColor: '#1D4ED8',
    padding: 20,
    gap: 10,
  },
  ctaTitle: {
    color: '#FFFFFF',
    fontSize: 18,
    lineHeight: 24,
    fontWeight: '800',
  },
  ctaBody: {
    color: '#CBD5E1',
    fontSize: 14,
    lineHeight: 22,
  },
  ctaButton: {
    alignSelf: 'flex-start',
    marginTop: 4,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    borderRadius: 999,
    backgroundColor: '#2563EB',
    paddingHorizontal: 16,
    paddingVertical: 11,
  },
  ctaButtonText: {
    color: '#FFFFFF',
    fontSize: 13,
    fontWeight: '800',
  },
});
