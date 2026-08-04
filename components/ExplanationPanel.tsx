import { View, Text, StyleSheet } from 'react-native';
import { Calculator, CircleCheckBig, GraduationCap, Lightbulb, NotebookPen, TriangleAlert } from 'lucide-react-native';
import { radius, space } from '@/components/ds';
import { formatScientificText, normalizeMojibake } from '@/lib/mathText';

interface ExplanationPanelProps {
  explanation: string;
  isCorrect: boolean;
  useScientificNotation?: boolean;
  isDark?: boolean;
}

type ParsedStep = {
  title: string;
  body: string;
};

type ExplanationPalette = {
  surface: string;
  border: string;
  title: string;
  body: string;
  divider: string;
  badgeBg: string;
  badgeText: string;
  stepCard: string;
  stepCardBorder: string;
  stepTitle: string;
  noteBg: string;
  noteBorder: string;
  noteTitle: string;
  noteBody: string;
  tipBg: string;
  tipBorder: string;
  tipTitle: string;
  tipBody: string;
  answerBg: string;
  answerBorder: string;
  answerIconBg: string;
  answerText: string;
  answerValue: string;
};

function parseTeacherExplanation(rawExplanation: string) {
  const normalized = rawExplanation
    .replace(/\r/g, '')
    .replace(/\\n/g, '\n')
    .replace(/\s+/g, ' ')
    .trim();

  const answerMatch = normalized.match(/Answer\s*:\s*(.+?)(?=(?:Step\s*\d+\s*:|Note\s*:|Quick Tip\s*:|$))/i);
  const noteMatch = normalized.match(/Note\s*:\s*(.+?)(?=(?:Quick Tip\s*:|$))/i);
  const quickTipMatch = normalized.match(/Quick Tip\s*:\s*(.+)$/i);
  const introPart = normalized.split(/Step\s*1\s*:/i)[0].replace(/Answer\s*:.+/i, '').trim();

  const stepMatches = Array.from(normalized.matchAll(/Step\s*(\d+)\s*:\s*(.+?)(?=(?:Step\s*\d+\s*:|Note\s*:|Quick Tip\s*:|Answer\s*:|$))/gi));
  const steps: ParsedStep[] = stepMatches.map((match) => ({
    title: `Step ${match[1]}`,
    body: match[2].trim(),
  }));

  return {
    intro: introPart,
    answer: answerMatch?.[1]?.trim() ?? '',
    note: noteMatch?.[1]?.trim() ?? '',
    quickTip:
      quickTipMatch?.[1]?.trim() ??
      (steps.length > 0 ? 'Check the formula first, substitute carefully, then calculate before moving on.' : ''),
    steps,
  };
}

function stepIcon(index: number) {
  if (index === 0) return <NotebookPen size={18} color="#FBBF24" strokeWidth={2.2} />;
  if (index === 1) return <GraduationCap size={18} color="#FBBF24" strokeWidth={2.2} />;
  return <Calculator size={18} color="#FBBF24" strokeWidth={2.2} />;
}

export default function ExplanationPanel({
  explanation,
  isCorrect,
  useScientificNotation = true,
  isDark = false,
}: ExplanationPanelProps) {
  const normalizedExplanation = useScientificNotation
    ? formatScientificText(explanation)
    : normalizeMojibake(explanation.replace(/\\n/g, '\n'));
  const parsed = parseTeacherExplanation(normalizedExplanation);
  const showTeacherBreakdown = parsed.steps.length > 0 || !!parsed.note || !!parsed.answer || !!parsed.quickTip;

  const palette: ExplanationPalette = isCorrect
    ? {
        surface: isDark ? '#032A1F' : '#ECFDF5',
        border: isDark ? '#10B981' : '#34D399',
        title: isDark ? '#34D399' : '#059669',
        body: isDark ? '#ECFDF5' : '#065F46',
        divider: isDark ? 'rgba(52, 211, 153, 0.25)' : 'rgba(5, 150, 105, 0.15)',
        badgeBg: isDark ? '#053B2C' : '#DCFCE7',
        badgeText: isDark ? '#A7F3D0' : '#047857',
        stepCard: isDark ? 'rgba(5, 59, 44, 0.55)' : '#F0FDF4',
        stepCardBorder: isDark ? 'rgba(52, 211, 153, 0.26)' : 'rgba(16, 185, 129, 0.18)',
        stepTitle: isDark ? '#34D399' : '#059669',
        noteBg: isDark ? 'rgba(69, 10, 10, 0.48)' : '#FEF2F2',
        noteBorder: isDark ? 'rgba(251, 113, 133, 0.5)' : 'rgba(239, 68, 68, 0.2)',
        noteTitle: isDark ? '#FB7185' : '#DC2626',
        noteBody: isDark ? '#FFE4E6' : '#991B1B',
        tipBg: isDark ? 'rgba(20, 83, 45, 0.34)' : '#F0FDF4',
        tipBorder: isDark ? 'rgba(163, 230, 53, 0.35)' : 'rgba(34, 197, 94, 0.2)',
        tipTitle: isDark ? '#A3E635' : '#15803D',
        tipBody: isDark ? '#ECFCCB' : '#166534',
        answerBg: isDark ? 'rgba(5, 59, 44, 0.55)' : '#ECFDF5',
        answerBorder: isDark ? 'rgba(52, 211, 153, 0.25)' : 'rgba(16, 185, 129, 0.2)',
        answerIconBg: isDark ? '#22C55E' : '#86EFAC',
        answerText: isDark ? '#D1FAE5' : '#166534',
        answerValue: isDark ? '#FFFFFF' : '#047857',
      }
    : {
        surface: isDark ? '#2B1A07' : '#FFF7ED',
        border: isDark ? '#F59E0B' : '#FB923C',
        title: isDark ? '#FBBF24' : '#C2410C',
        body: isDark ? '#F8FAFC' : '#7C2D12',
        divider: isDark ? 'rgba(251, 191, 36, 0.25)' : 'rgba(194, 65, 12, 0.15)',
        badgeBg: isDark ? '#3A2811' : '#FEF3C7',
        badgeText: isDark ? '#FDE68A' : '#B45309',
        stepCard: isDark ? 'rgba(255,255,255,0.04)' : '#FFF7ED',
        stepCardBorder: isDark ? 'rgba(251,191,36,0.16)' : 'rgba(251,146,60,0.2)',
        stepTitle: isDark ? '#FBBF24' : '#D97706',
        noteBg: isDark ? 'rgba(127,29,29,0.34)' : '#FEF2F2',
        noteBorder: isDark ? 'rgba(251,113,133,0.55)' : 'rgba(239,68,68,0.25)',
        noteTitle: isDark ? '#FB7185' : '#DC2626',
        noteBody: isDark ? '#FFE4E6' : '#991B1B',
        tipBg: isDark ? 'rgba(22,101,52,0.24)' : '#F0FDF4',
        tipBorder: isDark ? 'rgba(163,230,53,0.45)' : 'rgba(34,197,94,0.2)',
        tipTitle: isDark ? '#A3E635' : '#15803D',
        tipBody: isDark ? '#ECFCCB' : '#166534',
        answerBg: isDark ? 'rgba(251,191,36,0.14)' : '#FFFBEB',
        answerBorder: isDark ? 'rgba(251,191,36,0.3)' : 'rgba(245,158,11,0.25)',
        answerIconBg: isDark ? '#84CC16' : '#BEF264',
        answerText: isDark ? '#F8FAFC' : '#7C2D12',
        answerValue: isDark ? '#FBBF24' : '#D97706',
      };

  return (
    <View
      style={[
        styles.container,
        { backgroundColor: palette.surface, borderLeftColor: palette.border, borderColor: palette.border },
      ]}
    >
      <View style={styles.header} accessibilityRole="header">
        <View style={[styles.iconWrap, { backgroundColor: palette.badgeBg }]}>
          {isCorrect ? (
            <Lightbulb size={18} color={palette.title} strokeWidth={2} />
          ) : (
            <Lightbulb size={18} color={palette.title} strokeWidth={2} />
          )}
        </View>
        <Text style={[styles.title, { color: palette.title }]}>
          {isCorrect ? "Correct! Here's why:" : 'Explanation:'}
        </Text>
      </View>
      {showTeacherBreakdown ? (
        <View style={styles.teacherShell}>
          {!isCorrect && parsed.answer ? (
            <View style={[styles.answerBanner, { backgroundColor: palette.answerBg, borderColor: palette.answerBorder }]}>
              <View style={[styles.answerIconWrap, { backgroundColor: palette.answerIconBg }]}>
                <CircleCheckBig size={18} color="#0F172A" strokeWidth={2.4} />
              </View>
              <Text style={[styles.answerBannerText, { color: palette.answerText }]}>Answer: <Text style={[styles.answerBannerValue, { color: palette.answerValue }]}>{parsed.answer}</Text></Text>
            </View>
          ) : null}

          <View style={[styles.teacherBox, { borderTopColor: palette.divider }]}>
            {!isCorrect ? (
              <>
                <View style={styles.teacherHeader}>
                  <GraduationCap size={20} color={palette.title} strokeWidth={2.2} />
                  <Text style={[styles.teacherTitle, { color: palette.body }]}>Teacher-style breakdown</Text>
                </View>
                <Text style={[styles.teacherIntro, { color: palette.body }]}>
                  {parsed.intro || "Let's slow it down like a classroom teacher and take it one step at a time."}
                </Text>
              </>
            ) : null}

            {parsed.steps.map((step, index) => (
              <View key={`${step.title}-${index}`} style={[styles.stepCard, { backgroundColor: palette.stepCard, borderColor: palette.stepCardBorder }]}>
                <View style={[styles.stepBadge, { backgroundColor: palette.badgeBg, borderColor: palette.stepCardBorder }]}>
                  <Text style={[styles.stepBadgeText, { color: palette.stepTitle }]}>{index + 1}</Text>
                </View>
                <View style={styles.stepContent}>
                  <View style={styles.stepTitleRow}>
                    <Text style={[styles.stepTitle, { color: palette.stepTitle }]}>{step.title}: {step.body.split(/[:.-]\s*/)[0] || 'Work it out'}</Text>
                    {stepIcon(index)}
                  </View>
                  <Text style={[styles.stepBody, { color: palette.body }]}>{step.body}</Text>
                </View>
              </View>
            ))}

            {parsed.note ? (
              <View style={[styles.noteCard, { backgroundColor: palette.noteBg, borderColor: palette.noteBorder }]}>
                <TriangleAlert size={18} color={palette.noteTitle} strokeWidth={2.2} />
                <View style={{ flex: 1 }}>
                  <Text style={[styles.noteTitle, { color: palette.noteTitle }]}>Note: Don&apos;t miss this</Text>
                  <Text style={[styles.noteBody, { color: palette.noteBody }]}>{parsed.note}</Text>
                </View>
              </View>
            ) : null}

            {parsed.quickTip ? (
              <View style={[styles.tipCard, { backgroundColor: palette.tipBg, borderColor: palette.tipBorder }]}>
                <Lightbulb size={18} color={palette.tipTitle} strokeWidth={2.2} />
                <View style={{ flex: 1 }}>
                  <Text style={[styles.tipTitle, { color: palette.tipTitle }]}>{isCorrect ? 'Quick Tip' : 'Quick Tip'}</Text>
                  <Text style={[styles.tipBody, { color: palette.tipBody }]}>{parsed.quickTip}</Text>
                </View>
              </View>
            ) : null}

            {isCorrect && parsed.answer ? (
              <View style={[styles.correctAnswerCard, { backgroundColor: palette.answerBg, borderColor: palette.answerBorder }]}>
                <View style={[styles.correctAnswerIcon, { backgroundColor: palette.answerIconBg }]}>
                  <CircleCheckBig size={22} color="#FFFFFF" strokeWidth={2.6} />
                </View>
                <Text style={[styles.correctAnswerText, { color: palette.answerText }]}>Answer: <Text style={[styles.correctAnswerValue, { color: palette.answerValue }]}>{parsed.answer}</Text></Text>
              </View>
            ) : null}
          </View>
        </View>
      ) : (
        <Text style={[styles.text, { color: palette.body }]}>{normalizedExplanation}</Text>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    borderRadius: radius.md + space.xxs,
    padding: space.lg,
    marginTop: space.md,
    borderLeftWidth: 4,
    borderWidth: 1,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.sm,
    marginBottom: space.sm + space.xxs,
  },
  iconWrap: {
    width: 32,
    height: 32,
    borderRadius: radius.sm,
    alignItems: 'center',
    justifyContent: 'center',
  },
  title: {
    fontSize: 15,
    fontWeight: '700',
  },
  text: {
    fontSize: 14,
    lineHeight: 22,
  },
  teacherShell: {
    gap: space.md + space.xxs,
  },
  answerBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.sm + space.xxs,
    backgroundColor: 'rgba(251,191,36,0.14)',
    borderWidth: 1,
    borderColor: 'rgba(251,191,36,0.3)',
    borderRadius: radius.lg,
    paddingHorizontal: space.md + space.xxs,
    paddingVertical: space.md,
  },
  answerIconWrap: {
    width: 34,
    height: 34,
    borderRadius: radius.pill,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#84CC16',
  },
  answerBannerText: {
    flex: 1,
    fontSize: 17,
    fontWeight: '800',
  },
  answerBannerValue: {
    fontWeight: '800',
  },
  teacherBox: {
    marginTop: space.md,
    paddingTop: space.md + space.xxs,
    borderTopWidth: StyleSheet.hairlineWidth,
    gap: space.md,
  },
  teacherHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.sm + space.xxs,
  },
  teacherTitle: {
    fontSize: 16,
    fontWeight: '800',
  },
  teacherIntro: {
    fontSize: 15,
    lineHeight: 24,
  },
  stepCard: {
    flexDirection: 'row',
    gap: space.md,
    alignItems: 'flex-start',
    padding: space.md + space.xxs,
    borderRadius: radius.lg,
    borderWidth: 1,
  },
  stepBadge: {
    width: 38,
    height: 38,
    borderRadius: radius.pill,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    marginTop: 2,
  },
  stepBadgeText: {
    fontSize: 18,
    fontWeight: '800',
  },
  stepContent: {
    flex: 1,
    gap: space.sm,
  },
  stepTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: space.md,
  },
  stepTitle: {
    flex: 1,
    fontSize: 15,
    fontWeight: '800',
    lineHeight: 22,
  },
  stepBody: {
    fontSize: 14,
    lineHeight: 22,
  },
  noteCard: {
    flexDirection: 'row',
    gap: space.sm + space.xxs,
    alignItems: 'flex-start',
    padding: space.md + space.xxs,
    borderRadius: radius.lg,
    borderWidth: 1,
  },
  noteTitle: {
    fontSize: 15,
    fontWeight: '800',
    marginBottom: 4,
  },
  noteBody: {
    fontSize: 14,
    lineHeight: 22,
  },
  tipCard: {
    flexDirection: 'row',
    gap: space.sm + space.xxs,
    alignItems: 'flex-start',
    padding: space.md + space.xxs,
    borderRadius: radius.lg,
    borderWidth: 1,
  },
  tipTitle: {
    fontSize: 15,
    fontWeight: '800',
    marginBottom: 4,
  },
  tipBody: {
    fontSize: 14,
    lineHeight: 22,
  },
  correctAnswerCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.md,
    padding: space.lg,
    borderRadius: radius.lg,
    borderWidth: 1,
  },
  correctAnswerIcon: {
    width: 46,
    height: 46,
    borderRadius: radius.pill,
    alignItems: 'center',
    justifyContent: 'center',
  },
  correctAnswerText: {
    flex: 1,
    fontSize: 18,
    fontWeight: '800',
  },
  correctAnswerValue: {
    fontWeight: '800',
  },
});
