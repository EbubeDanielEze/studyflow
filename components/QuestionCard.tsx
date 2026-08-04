import { View, Text, TouchableOpacity, StyleSheet } from 'react-native';
import Svg, { Line, Path, Text as SvgText } from 'react-native-svg';
import { CircleCheck, CircleX } from 'lucide-react-native';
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
        option: '#07111F',
        optionBorder: '#22304A',
        optionSelected: '#12284B',
        optionSelectedBorder: '#60A5FA',
        optionCorrect: '#052E26',
        optionCorrectBorder: '#10B981',
        optionWrong: '#3A1015',
        optionWrongBorder: '#EF4444',
        labelBg: '#0F1A2C',
        labelText: '#2563EB',
        optionText: '#E2E8F0',
        radioBorder: '#64748B',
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
        option: '#F8FAFC',
        optionBorder: '#E2E8F0',
        optionSelected: '#EFF6FF',
        optionSelectedBorder: '#2563EB',
        optionCorrect: '#ECFDF5',
        optionCorrectBorder: '#059669',
        optionWrong: '#FEF2F2',
        optionWrongBorder: '#DC2626',
        labelBg: '#EFF6FF',
        labelText: '#2563EB',
        optionText: '#334155',
        radioBorder: '#94A3B8',
        divider: '#E2E8F0',
      };

  const getOptionStyle = (label: string) => {
    if (!showResult) {
      return selectedAnswer === label
        ? [styles.optionBase, { backgroundColor: colors.optionSelected, borderColor: colors.optionSelectedBorder }]
        : [styles.optionBase, { backgroundColor: colors.option, borderColor: colors.optionBorder }];
    }
    if (label === question.correct_answer) return [styles.optionBase, { backgroundColor: colors.optionCorrect, borderColor: colors.optionCorrectBorder }];
    if (label === selectedAnswer && selectedAnswer !== question.correct_answer) {
      return [styles.optionBase, { backgroundColor: colors.optionWrong, borderColor: colors.optionWrongBorder }];
    }
    return [styles.optionBase, { backgroundColor: colors.option, borderColor: colors.optionBorder }];
  };

  const formatText = (value: string) => (useScientificNotation ? formatScientificText(value) : value);
  const questionSource = `${question.topic ?? ''} ${question.question_text}`.toLowerCase();
  const showTriangleDiagram =
    questionSource.includes('trigon') ||
    ((questionSource.includes('sin') || questionSource.includes('cos') || questionSource.includes('tan')) &&
      questionSource.includes('triangle'));

  const getOptionTextStyle = (label: string) => {
    if (!showResult) {
      return selectedAnswer === label ? styles.optionTextSelected : styles.optionText;
    }
    if (label === question.correct_answer) return styles.optionTextCorrect;
    if (label === selectedAnswer && selectedAnswer !== question.correct_answer) return styles.optionTextWrong;
    return styles.optionText;
  };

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

          <Text style={[styles.progress, { color: colors.progress }]}>Question {questionNumber} of {totalQuestions}</Text>
        </>
      ) : null}
      <Text style={[styles.questionText, { color: colors.question }]}>{formatText(question.question_text)}</Text>
      {showTriangleDiagram ? <TrigonometryQuestionDiagram isDark={isDark} /> : null}
      <View style={[styles.questionDivider, { backgroundColor: colors.divider }]} />
      {!isTopicPractice ? <Text style={[styles.promptLabel, { color: colors.progress }]}>Choose the correct answer</Text> : null}

      <View style={styles.options}>
        {question.options.map((option) => (
          <TouchableOpacity
            key={option.label}
            style={getOptionStyle(option.label)}
            onPress={() => !showResult && onSelectAnswer(option.label)}
            activeOpacity={showResult ? 1 : 0.7}
            disabled={showResult}
          >
            <View
              style={[
                styles.labelCircle,
                { backgroundColor: colors.labelBg },
                selectedAnswer === option.label && !showResult && styles.labelCircleSelected,
                showResult && option.label === question.correct_answer && styles.labelCircleCorrect,
                showResult && option.label === selectedAnswer && selectedAnswer !== question.correct_answer && styles.labelCircleWrong,
              ]}
            >
              <Text style={[styles.labelLetter,
                { color: colors.labelText },
                selectedAnswer === option.label && !showResult && styles.labelLetterSelected,
                showResult && option.label === question.correct_answer && styles.labelLetterCorrect,
                showResult && option.label === selectedAnswer && selectedAnswer !== question.correct_answer && styles.labelLetterWrong,
              ]}>
                {option.label}
              </Text>
            </View>
            <Text
              style={[
                getOptionTextStyle(option.label),
                { flex: 1, minWidth: 0, color: showResult || selectedAnswer === option.label ? undefined : colors.optionText },
              ]}
            >
              {formatText(option.text)}
            </Text>
            <View
              style={[
                styles.radioCircle,
                { borderColor: colors.radioBorder },
                selectedAnswer === option.label && !showResult && styles.radioCircleSelected,
                showResult && option.label === question.correct_answer && styles.radioCircleCorrect,
                showResult && option.label === selectedAnswer && selectedAnswer !== question.correct_answer && styles.radioCircleWrong,
              ]}
            >
              {showResult && option.label === question.correct_answer && (
                <CircleCheck size={18} color="#059669" strokeWidth={2.2} />
              )}
              {showResult && option.label === selectedAnswer && selectedAnswer !== question.correct_answer && (
                <CircleX size={18} color="#DC2626" strokeWidth={2.2} />
              )}
            </View>
          </TouchableOpacity>
        ))}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    backgroundColor: '#fff',
    borderRadius: 24,
    padding: 20,
    borderWidth: 1,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.08,
    shadowRadius: 12,
    elevation: 4,
  },
  topicPracticeContainer: {
    borderRadius: 26,
    paddingTop: 18,
    paddingHorizontal: 16,
    paddingBottom: 14,
    shadowOpacity: 0,
    shadowRadius: 0,
    elevation: 0,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginBottom: 12,
    flexWrap: 'wrap',
  },
  badge: {
    backgroundColor: '#EFF6FF',
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 20,
  },
  badgeText: {
    color: '#1D4ED8',
    fontSize: 11,
    fontWeight: '700',
    letterSpacing: 0.5,
  },
  year: {
    color: '#94A3B8',
    fontSize: 12,
    fontWeight: '500',
  },
  topicBadge: {
    backgroundColor: '#F1F5F9',
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 20,
  },
  topicText: {
    color: '#475569',
    fontSize: 11,
    fontWeight: '600',
  },
  progress: {
    color: '#94A3B8',
    fontSize: 14,
    fontWeight: '500',
    marginBottom: 12,
  },
  questionText: {
    fontSize: 19,
    color: '#0F172A',
    fontWeight: '600',
    lineHeight: 32,
    marginBottom: 18,
  },
  diagramWrap: {
    width: '100%',
    marginBottom: 16,
  },
  questionDivider: {
    height: 1,
    marginBottom: 18,
  },
  promptLabel: {
    fontSize: 14,
    fontWeight: '500',
    marginBottom: 14,
  },
  options: {
    gap: 12,
  },
  optionBase: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    paddingHorizontal: 14,
    paddingVertical: 16,
    borderRadius: 18,
    borderWidth: 1.5,
    gap: 12,
  },
  labelCircle: {
    width: 42,
    height: 42,
    borderRadius: 14,
    backgroundColor: '#EFF6FF',
    alignItems: 'center',
    justifyContent: 'center',
  },
  labelCircleSelected: {
    backgroundColor: '#2563EB',
  },
  labelCircleCorrect: {
    backgroundColor: '#059669',
  },
  labelCircleWrong: {
    backgroundColor: '#DC2626',
  },
  labelLetter: {
    fontSize: 18,
    fontWeight: '700',
    color: '#64748B',
  },
  labelLetterSelected: {
    color: '#fff',
  },
  labelLetterCorrect: {
    color: '#fff',
  },
  labelLetterWrong: {
    color: '#fff',
  },
  optionText: {
    fontSize: 17,
    color: '#334155',
    lineHeight: 24,
  },
  optionTextSelected: {
    fontSize: 17,
    color: '#1D4ED8',
    fontWeight: '600',
    lineHeight: 24,
  },
  optionTextCorrect: {
    fontSize: 17,
    color: '#059669',
    fontWeight: '600',
    lineHeight: 24,
  },
  optionTextWrong: {
    fontSize: 17,
    color: '#DC2626',
    fontWeight: '600',
    lineHeight: 24,
  },
  radioCircle: {
    width: 34,
    height: 34,
    borderRadius: 17,
    borderWidth: 2,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 2,
  },
  radioCircleSelected: {
    borderColor: '#2563EB',
    backgroundColor: 'rgba(37,99,235,0.08)',
  },
  radioCircleCorrect: {
    borderColor: '#10B981',
    backgroundColor: 'rgba(16,185,129,0.08)',
  },
  radioCircleWrong: {
    borderColor: '#EF4444',
    backgroundColor: 'rgba(239,68,68,0.08)',
  },
});
