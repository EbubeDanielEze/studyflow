import { TouchableOpacity, View, Text, StyleSheet } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import {
  Atom,
  BookHeart,
  BookOpen,
  BriefcaseBusiness,
  Calculator,
  ChartColumn,
  ChevronRight,
  Cpu,
  Feather,
  FlaskConical,
  Globe2,
  Landmark,
  Leaf,
  ReceiptText,
  Sprout,
} from 'lucide-react-native';
import { SubjectConfig } from '@/types/database';

interface SubjectCardProps {
  subject: SubjectConfig;
  questionCount?: number;
  onPress: () => void;
  compact?: boolean;
}

const ICONS: Record<string, React.FC<{ size: number; color: string; strokeWidth: number }>> = {
  calculator: Calculator,
  atom: Atom,
  flask: FlaskConical,
  book: BookOpen,
  leaf: Leaf,
  sprout: Sprout,
  chart: ChartColumn,
  cpu: Cpu,
  globe: Globe2,
  shield: Landmark,
  feather: Feather,
  briefcase: BriefcaseBusiness,
  receipt: ReceiptText,
  'book-heart': BookHeart,
};

const COMPACT_LABELS: Record<string, string> = {
  Mathematics: 'Math',
  Physics: 'Physics',
  Chemistry: 'Chem',
  English: 'English',
  Igbo: 'Igbo',
  'Computer Science': 'CS',
  Biology: 'Biology',
  'Agric Science': 'Agric',
  Economics: 'Econs',
  Geography: 'Geog',
  Government: 'Govt',
  'Civic Education': 'Civic',
  Literature: 'Lit',
  Commerce: 'Comm',
  Accounting: 'Acct',
  CRS: 'CRS',
};

export default function SubjectCard({ subject, questionCount, onPress, compact }: SubjectCardProps) {
  const Icon = ICONS[subject.icon] || BookOpen;
  const compactLabel = COMPACT_LABELS[subject.label] || subject.label;

  if (compact) {
    return (
      <TouchableOpacity onPress={onPress} style={styles.compactWrapper} activeOpacity={0.85}>
        <LinearGradient
          colors={subject.gradientColors}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 1 }}
          style={styles.compactCard}
        >
          <View style={styles.compactIconWrap}>
            <Icon size={22} color="#fff" strokeWidth={2} />
          </View>
          <Text style={styles.compactLabel} numberOfLines={1}>
            {compactLabel}
          </Text>
        </LinearGradient>
      </TouchableOpacity>
    );
  }

  return (
    <TouchableOpacity onPress={onPress} style={styles.wrapper} activeOpacity={0.85}>
      <LinearGradient
        colors={subject.gradientColors}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
        style={styles.card}
      >
        <View style={styles.iconContainer}>
          <Icon size={28} color="#fff" strokeWidth={2} />
        </View>
        <View style={styles.content}>
          <Text style={styles.label}>{subject.label}</Text>
          <Text style={styles.description}>{subject.description}</Text>
          {questionCount !== undefined ? <Text style={styles.count}>{questionCount} questions</Text> : null}
        </View>
        <View style={styles.arrow}>
          <ChevronRight size={22} color="rgba(255,255,255,0.78)" strokeWidth={2.4} />
        </View>
      </LinearGradient>
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  wrapper: {
    marginBottom: 12,
    borderRadius: 20,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.12,
    shadowRadius: 10,
    elevation: 5,
  },
  card: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 18,
    borderRadius: 20,
  },
  iconContainer: {
    width: 52,
    height: 52,
    borderRadius: 16,
    backgroundColor: 'rgba(255,255,255,0.16)',
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 14,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.18)',
  },
  content: {
    flex: 1,
  },
  label: {
    color: '#fff',
    fontSize: 18,
    fontWeight: '800',
    marginBottom: 4,
  },
  description: {
    color: 'rgba(255,255,255,0.76)',
    fontSize: 13,
    lineHeight: 18,
  },
  count: {
    color: '#F8FAFC',
    fontSize: 12,
    marginTop: 6,
    fontWeight: '600',
  },
  arrow: {
    marginLeft: 10,
  },
  compactWrapper: {
    flexBasis: '30%',
    maxWidth: '31.5%',
    margin: 4,
    minWidth: 88,
    borderRadius: 18,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 8,
    elevation: 3,
  },
  compactCard: {
    alignItems: 'center',
    justifyContent: 'center',
    height: 118,
    paddingHorizontal: 10,
    paddingVertical: 14,
    borderRadius: 18,
    gap: 10,
  },
  compactIconWrap: {
    width: 38,
    height: 38,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'rgba(255,255,255,0.14)',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.18)',
  },
  compactLabel: {
    color: '#fff',
    fontSize: 12,
    lineHeight: 14,
    fontWeight: '800',
    textAlign: 'center',
    width: '100%',
    letterSpacing: 0.1,
  },
});
