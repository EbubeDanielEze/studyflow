import { Pressable, StyleSheet, Text, View } from 'react-native';
import { ArrowRight, Flame, ShieldAlert, Sparkles, Target } from 'lucide-react-native';
import { LinearGradient } from 'expo-linear-gradient';
import type { PracticeRecommendation } from '@/lib/practiceRecommendations';

type PracticeRecommendationCardProps = {
  recommendation: PracticeRecommendation;
  questionCount: number;
  onPrimaryPress: () => void;
  onBuilderPress: () => void;
};

function getToneConfig(tone: PracticeRecommendation['tone']) {
  switch (tone) {
    case 'recovery':
      return {
        label: 'Recovery',
        icon: ShieldAlert,
        iconColor: '#DC2626',
        soft: 'rgba(220,38,38,0.14)',
      };
    case 'momentum':
      return {
        label: 'Momentum',
        icon: Flame,
        iconColor: '#EA580C',
        soft: 'rgba(234,88,12,0.14)',
      };
    case 'readiness':
      return {
        label: 'Ready now',
        icon: Sparkles,
        iconColor: '#2563EB',
        soft: 'rgba(37,99,235,0.14)',
      };
    case 'inventory':
    default:
      return {
        label: 'Available',
        icon: Target,
        iconColor: '#0F766E',
        soft: 'rgba(15,118,110,0.14)',
      };
  }
}

export default function PracticeRecommendationCard({
  recommendation,
  questionCount,
  onPrimaryPress,
  onBuilderPress,
}: PracticeRecommendationCardProps) {
  const tone = getToneConfig(recommendation.tone);
  const Icon = tone.icon;

  return (
    <View style={styles.wrapper}>
      <LinearGradient
        colors={recommendation.subject.gradientColors}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
        style={styles.card}
      >
        <View style={styles.topRow}>
          <View style={[styles.tonePill, { backgroundColor: tone.soft }]}>
            <Icon size={14} color={tone.iconColor} strokeWidth={2.2} />
            <Text style={[styles.toneLabel, { color: tone.iconColor }]}>{tone.label}</Text>
          </View>
          <View style={styles.countPill}>
            <Text style={styles.countText}>{questionCount} questions</Text>
          </View>
        </View>

        <Text style={styles.title}>{recommendation.subject.label}</Text>
        <Text style={styles.description}>{recommendation.subject.description}</Text>

        <View style={styles.reasonCard}>
          <Text style={styles.reasonLabel}>Why this is recommended</Text>
          <Text style={styles.reasonText}>{recommendation.reason}</Text>
        </View>

        <View style={styles.footer}>
          <Pressable style={styles.builderAction} onPress={onBuilderPress}>
            <Text style={styles.builderActionText}>Use in builder</Text>
          </Pressable>
          <Pressable style={styles.primaryAction} onPress={onPrimaryPress}>
            <Text style={styles.ctaText}>{recommendation.actionLabel}</Text>
            <ArrowRight size={16} color="#FFFFFF" strokeWidth={2.4} />
          </Pressable>
        </View>
      </LinearGradient>
    </View>
  );
}

const styles = StyleSheet.create({
  wrapper: {
    flex: 1,
    minWidth: 220,
    borderRadius: 24,
    shadowColor: '#020617',
    shadowOffset: { width: 0, height: 10 },
    shadowOpacity: 0.14,
    shadowRadius: 18,
    elevation: 5,
  },
  card: {
    borderRadius: 24,
    padding: 16,
    gap: 12,
    minHeight: 224,
  },
  topRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: 10,
  },
  tonePill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    borderRadius: 999,
    paddingHorizontal: 10,
    paddingVertical: 8,
  },
  toneLabel: {
    fontSize: 12,
    fontWeight: '800',
  },
  countPill: {
    borderRadius: 999,
    backgroundColor: 'rgba(255,255,255,0.14)',
    paddingHorizontal: 10,
    paddingVertical: 8,
  },
  countText: {
    color: '#EFF6FF',
    fontSize: 11,
    fontWeight: '800',
  },
  title: {
    color: '#FFFFFF',
    fontSize: 22,
    lineHeight: 28,
    fontWeight: '800',
  },
  description: {
    color: 'rgba(255,255,255,0.78)',
    fontSize: 13,
    lineHeight: 20,
  },
  reasonCard: {
    marginTop: 'auto',
    borderRadius: 18,
    backgroundColor: 'rgba(255,255,255,0.12)',
    padding: 14,
    gap: 4,
  },
  reasonLabel: {
    color: '#DBEAFE',
    fontSize: 11,
    fontWeight: '800',
    textTransform: 'uppercase',
    letterSpacing: 0.8,
  },
  reasonText: {
    color: '#F8FAFC',
    fontSize: 13,
    lineHeight: 20,
    fontWeight: '700',
  },
  footer: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
    marginTop: 2,
  },
  builderAction: {
    flexShrink: 1,
    minHeight: 42,
    borderRadius: 999,
    paddingHorizontal: 14,
    paddingVertical: 10,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'rgba(255,255,255,0.12)',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.16)',
  },
  builderActionText: {
    color: '#FFFFFF',
    fontSize: 12,
    fontWeight: '800',
  },
  primaryAction: {
    flex: 1,
    minWidth: 132,
    minHeight: 42,
    borderRadius: 999,
    paddingHorizontal: 14,
    paddingVertical: 10,
    alignItems: 'center',
    justifyContent: 'center',
    flexDirection: 'row',
    gap: 8,
    backgroundColor: 'rgba(2,6,23,0.18)',
  },
  ctaText: {
    color: '#FFFFFF',
    fontSize: 13,
    fontWeight: '800',
  },
});
