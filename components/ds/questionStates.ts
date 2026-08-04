/**
 * Shared visual states for question-answering surfaces (option rows in
 * QuestionCard, review lists, exam flows). One place for the semantic
 * neutral/selected/correct/wrong colors so every answering surface stays
 * consistent. Values intentionally match the legacy QuestionCard palette
 * exactly — consolidation without visual change.
 */

export type QuestionVisualState = 'neutral' | 'selected' | 'correct' | 'wrong';

export interface QuestionOptionColors {
  bg: string;
  border: string;
  text: string;
  /** Letter-badge square behind the option label (A/B/C/D). */
  labelBg: string;
  labelText: string;
  /** Radio/result circle on the right edge. */
  radioBorder: string;
  radioBg: string;
}

export function getQuestionOptionColors(isDark: boolean, state: QuestionVisualState): QuestionOptionColors {
  if (state === 'selected') {
    return {
      bg: isDark ? '#12284B' : '#EFF6FF',
      border: isDark ? '#60A5FA' : '#2563EB',
      text: '#1D4ED8',
      labelBg: '#2563EB',
      labelText: '#FFFFFF',
      radioBorder: '#2563EB',
      radioBg: 'rgba(37,99,235,0.08)',
    };
  }
  if (state === 'correct') {
    return {
      bg: isDark ? '#052E26' : '#ECFDF5',
      border: isDark ? '#10B981' : '#059669',
      text: '#059669',
      labelBg: '#059669',
      labelText: '#FFFFFF',
      radioBorder: '#10B981',
      radioBg: 'rgba(16,185,129,0.08)',
    };
  }
  if (state === 'wrong') {
    return {
      bg: isDark ? '#3A1015' : '#FEF2F2',
      border: isDark ? '#EF4444' : '#DC2626',
      text: '#DC2626',
      labelBg: '#DC2626',
      labelText: '#FFFFFF',
      radioBorder: '#EF4444',
      radioBg: 'rgba(239,68,68,0.08)',
    };
  }
  return {
    bg: isDark ? '#07111F' : '#F8FAFC',
    border: isDark ? '#22304A' : '#E2E8F0',
    text: isDark ? '#E2E8F0' : '#334155',
    labelBg: isDark ? '#0F1A2C' : '#EFF6FF',
    labelText: '#2563EB',
    radioBorder: isDark ? '#64748B' : '#94A3B8',
    radioBg: 'transparent',
  };
}

/** Resolve the visual state of one option inside a question card. */
export function resolveQuestionVisualState(params: {
  label: string;
  selectedAnswer: string | null;
  correctAnswer: string;
  showResult: boolean;
}): QuestionVisualState {
  const { label, selectedAnswer, correctAnswer, showResult } = params;
  if (showResult) {
    if (label === correctAnswer) return 'correct';
    if (label === selectedAnswer) return 'wrong';
    return 'neutral';
  }
  return selectedAnswer === label ? 'selected' : 'neutral';
}
