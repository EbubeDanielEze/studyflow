import { View, Text, TouchableOpacity, StyleSheet } from 'react-native';
import Svg, { Line, Path, Text as SvgText } from 'react-native-svg';
import { CircleCheck, CircleX } from 'lucide-react-native';
import { getQuestionOptionColors, resolveQuestionVisualState, radius, space, eyebrow as eyebrowType } from '@/components/ds';
import { formatScientificText } from '@/lib/mathText';
import { Question } from '@/types/database';

interface QuestionCardProps {
  question: Question;
  questionNumber: number;
  totalQuestions: number;
  selectedAnswer: string | null;
  showResult: boolean;
  onSelectAnswer: (answer: string) => void;
  useScientificNotation?: boolean;
  isDark?: boolean;
  variant?: 'default' | 'topic-practice';
}

function TrigonometryQuestionDiagram({ isDark }: { isDark: boolean }) {
  const stroke = '#FFFFFF';
  const accent = isDark ? '#FFFFFF' : '#0F172A';

  return (
    <View style={styles.diagramWrap}>
      <Svg width="100%" height={170} viewBox="0 0 300 170">
        <Line x1="58" y1="132" x2="238" y2="132" stroke={stroke} strokeWidth="2.4" />
        <Line x1="238" y1="132" x2="238" y2="62" stroke={stroke} strokeWidth="2.4" />
        <Line x1="58" y1="132" x2="238" y2="62" stroke={stroke} strokeWidth="2.4" />

        <Path d="M58 132 A22 22 0 0 1 78 118" stroke={stroke} strokeWidth="2" fill="none" />
        <Path d="M238 132 L238 118 L224 118" stroke={stroke} strokeWidth="2" fill="none" />

        <SvgText x="145" y="56" fill={accent} fontSize="16" fontWeight="700">5</SvgText>
        <SvgText x="246" y="100" fill={accent} fontSize="16" fontWeight="700">3</SvgText>
        <SvgText x="148" y="148" fill={accent} fontSize="16" fontWeight="700">4</SvgText>
        <SvgText x="92" y="124" fill={accent} fontSize="16" fontWeight="700">θ</SvgText>
      </Svg>
    </View>
  );
}

/**
 * Question card used by every answering surface (practice, exams, review).
 *
 * Internals are design-system driven: option state colors come from
 * `ds/questionStates` (shared with all answering surfaces) and structure
 * from DS tokens. Public props are unchanged from the legacy component.
 */
export default function QuestionCard({
  question,
  questionNumber,
  totalQuestions,
  selectedAnswer,
  showResult,
  onSelectAnswer,
  useScientificNotation = true,
  isDark = false,
  variant = 'default',
}: QuestionCardProps) {
  const isTopicPractice = variant === 'topic-practice';
  const colors = isDark
    ? {
        container: '#101A2C',
        shadow: '#000000',
        border: '#22304A',
        badgeBg: '#1E3A5F',
        badgeText: '#93C5FD',
        year: '#94A3B8',
        topicBg: '#2B1F4A',
        topicText: '#C4B5FD',
        progress: '#94A3B8',
        question: '#F8FAFC',
        divider: '#22304A',
      }
    : {
        container: '#FFFFFF',
        shadow: '#000000',
        border: '#E2E8F0',
        badgeBg: '#EFF6FF',
        badgeText: '#1D4ED8',
        year: '#94A3B8',
        topicBg: '#F3E8FF',
        topicText: '#7C3AED',
        progress: '#94A3B8',
        question: '#0F172A',
        divider: '#E2E8F0',
      };

  const formatText = (value: string) => (useScientificNotation ? formatScientificText(value) : value);
  const questionSource = `${question.topic ?? ''} ${question.question_text}`.toLowerCase();
  const showTriangleDiagram =
    questionSource.includes('trigon') ||
    ((questionSource.includes('sin') || questionSource.includes('cos') || questionSource.includes('tan')) &&
      questionSource.includes('triangle'));

  return (
    <View
      style={[
        styles.container,
        isTopicPractice ? styles.topicPracticeContainer : null,
        { backgroundColor: colors.container, shadowColor: colors.shadow, borderColor: colors.border },
      ]}
    >
      {!isTopicPractice ? (
        <>
          <View style={styles.header}>
            <View style={[styles.badge, { backgroundColor: colors.badgeBg }]}>
              <Text style={[styles.badgeText, { color: colors.badgeText }]}>{question.exam_type}</Text>
            </View>
            {question.year && (
              <Text style={[styles.year, { color: colors.year }]}>{question.year}</Text>
            )}
            {question.topic && (
              <View style={[styles.topicBadge, { backgroundColor: colors.topicBg }]}>
                <Text style={[styles.topicText, { color: colors.topicText }]}>{question.topic}</Text>
              </View>
            )}
          </View>

          <Text style={[styles.progress, { color: colors.progress }]} accessibilityRole="text">
            Question {questionNumber} of {totalQuestions}
          </Text>
        </>
      ) : null}
      <Text style={[styles.questionText, { color: colors.question }]}>{formatText(question.question_text)}</Text>
      {showTriangleDiagram ? <TrigonometryQuestionDiagram isDark={isDark} /> : null}
      <View style={[styles.questionDivider, { backgroundColor: colors.divider }]} />
      {!isTopicPractice ? <Text style={[styles.promptLabel, { color: colors.progress }]}>Choose the correct answer</Text> : null}

      <View style={styles.options} accessibilityRole="radiogroup" accessibilityLabel="Answer options">
        {question.options.map((option) => {
          const visualState = resolveQuestionVisualState({
            label: option.label,
            selectedAnswer,
            correctAnswer: question.correct_answer,
            showResult,
          });
          const stateColors = getQuestionOptionColors(isDark, visualState);
          const isCorrectMark = showResult && option.label === question.correct_answer;
          const isWrongMark = showResult && option.label === selectedAnswer && selectedAnswer !== question.correct_answer;

          return (
            <TouchableOpacity
              key={option.label}
              style={[styles.optionBase, { backgroundColor: stateColors.bg, borderColor: stateColors.border }]}
              onPress={() => !showResult && onSelectAnswer(option.label)}
              activeOpacity={showResult ? 1 : 0.7}
              disabled={showResult}
              accessibilityRole="radio"
              accessibilityState={{ selected: visualState === 'selected', disabled: showResult }}
              accessibilityLabel={`Option ${option.label}: ${formatText(option.text)}`}
            >
              <View style={[styles.labelCircle, { backgroundColor: stateColors.labelBg }]}>
                <Text style={[styles.labelLetter, { color: stateColors.labelText }]}>{option.label}</Text>
              </View>
              <Text
                style={[
                  styles.optionText,
                  {
                    color: stateColors.text,
                    fontWeight: visualState === 'neutral' ? '400' : '600',
                  },
                ]}
              >
                {formatText(option.text)}
              </Text>
              <View style={[styles.radioCircle, { borderColor: stateColors.radioBorder, backgroundColor: stateColors.radioBg }]}>
                {isCorrectMark ? <CircleCheck size={18} color="#059669" strokeWidth={2.2} /> : null}
                {isWrongMark ? <CircleX size={18} color="#DC2626" strokeWidth={2.2} /> : null}
              </View>
            </TouchableOpacity>
          );
        })}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    backgroundColor: '#fff',
    borderRadius: radius.xxl - 2, // legacy 24px
    padding: space.xl,
    borderWidth: 1,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.08,
    shadowRadius: 12,
    elevation: 4,
  },
  topicPracticeContainer: {
    borderRadius: radius.xxl,
    paddingTop: space.lg + space.xxs,
    paddingHorizontal: space.lg,
    paddingBottom: space.md + space.xxs,
    shadowOpacity: 0,
    shadowRadius: 0,
    elevation: 0,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.sm,
    marginBottom: space.md,
    flexWrap: 'wrap',
  },
  badge: {
    paddingHorizontal: space.sm + space.xxs,
    paddingVertical: space.xs,
    borderRadius: radius.pill,
  },
  badgeText: {
    ...eyebrowType,
    fontSize: 11,
    letterSpacing: 0.5,
  },
  year: {
    fontSize: 12,
    fontWeight: '500',
  },
  topicBadge: {
    paddingHorizontal: space.sm + space.xxs,
    paddingVertical: space.xs,
    borderRadius: radius.pill,
  },
  topicText: {
    fontSize: 11,
    fontWeight: '600',
  },
  progress: {
    fontSize: 14,
    fontWeight: '500',
    marginBottom: space.md,
  },
  questionText: {
    fontSize: 19,
    fontWeight: '600',
    lineHeight: 32,
    marginBottom: space.lg + space.xxs,
  },
  diagramWrap: {
    width: '100%',
    marginBottom: space.lg,
  },
  questionDivider: {
    height: 1,
    marginBottom: space.lg + space.xxs,
  },
  promptLabel: {
    fontSize: 14,
    fontWeight: '500',
    marginBottom: space.md + space.xxs,
  },
  options: {
    gap: space.md,
  },
  optionBase: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    paddingHorizontal: space.md + space.xxs,
    paddingVertical: space.lg,
    borderRadius: radius.lg,
    borderWidth: 1.5,
    gap: space.md,
  },
  labelCircle: {
    width: 42,
    height: 42,
    borderRadius: radius.md,
    alignItems: 'center',
    justifyContent: 'center',
  },
  labelLetter: {
    fontSize: 18,
    fontWeight: '700',
  },
  optionText: {
    flex: 1,
    minWidth: 0,
    fontSize: 17,
    lineHeight: 24,
  },
  radioCircle: {
    width: 34,
    height: 34,
    borderRadius: radius.pill,
    borderWidth: 2,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 2,
  },
});
