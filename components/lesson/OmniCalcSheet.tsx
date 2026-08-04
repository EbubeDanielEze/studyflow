import { useMemo, useState } from 'react';
import { ScrollView, StyleSheet, Text, TextInput, TouchableOpacity, View } from 'react-native';
import { Calculator, Divide, Eraser, FunctionSquare, Sigma, X } from 'lucide-react-native';
import { DSBadge, DSButton, DSChip, DSSegmentedControl, DSSheet, type DSTheme } from '@/components/ds';
import { space } from '@/components/ds/tokens';
import {
  evaluateExpression,
  formatCalcNumber,
  getFormulasForLesson,
  solveFormula,
  type FormulaDefinition,
} from '@/lib/omniCalc';
import { formatScientificText } from '@/lib/mathText';

/**
 * OmniCalc sheet — quick calculator + curriculum formula solver that
 * auto-matches the current lesson (e.g. v = u + at inside a Motion lesson).
 */

type CalcTab = 'solver' | 'calculator';

const KEYS: string[][] = [
  ['C', 'DEL', '(', ')'],
  ['7', '8', '9', '/'],
  ['4', '5', '6', '*'],
  ['1', '2', '3', '-'],
  ['0', '.', '^', '+'],
  ['pi', 'sqrt', '%', '='],
];

function SolverPanel({ theme, formulas }: { theme: DSTheme; formulas: FormulaDefinition[] }) {
  const [formula, setFormula] = useState<FormulaDefinition>(formulas[0]);
  const [targetKey, setTargetKey] = useState(formula.variables[0].key);
  const [inputs, setInputs] = useState<Record<string, string>>({});
  const [result, setResult] = useState<{ display: string; steps: string[] } | null>(null);
  const [error, setError] = useState<string | null>(null);

  const selectFormula = (next: FormulaDefinition) => {
    setFormula(next);
    setTargetKey(next.variables[0].key);
    setInputs({});
    setResult(null);
    setError(null);
  };

  const handleSolve = () => {
    try {
      const solved = solveFormula(formula, targetKey, inputs);
      setResult({ display: solved.display, steps: solved.steps });
      setError(null);
    } catch (err) {
      setResult(null);
      setError(err instanceof Error ? err.message : 'Could not solve that');
    }
  };

  return (
    <View style={styles.solverWrap}>
      {formulas.length > 1 ? (
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.formulaChips}>
          {formulas.map((item) => (
            <DSChip
              key={item.id}
              theme={theme}
              label={item.name}
              active={item.id === formula.id}
              onPress={() => selectFormula(item)}
            />
          ))}
        </ScrollView>
      ) : null}

      <View style={[styles.equationPill, { backgroundColor: theme.accentSoft, borderColor: `${theme.accent}44` }]}>
        <FunctionSquare size={15} color={theme.accent} strokeWidth={2.2} />
        <Text style={[styles.equationText, { color: theme.accent }]}>{formatScientificText(formula.equation)}</Text>
      </View>

      <Text style={[styles.fieldHint, { color: theme.muted }]}>Unknown — what should OmniCalc find?</Text>
      <View style={styles.targetRow}>
        {formula.variables.map((variable) => (
          <DSChip
            key={variable.key}
            theme={theme}
            label={variable.symbol}
            active={variable.key === targetKey}
            onPress={() => {
              setTargetKey(variable.key);
              setResult(null);
              setError(null);
            }}
          />
        ))}
      </View>

      <View style={styles.fieldsGrid}>
        {formula.variables
          .filter((variable) => variable.key !== targetKey)
          .map((variable) => (
            <View key={variable.key} style={[styles.fieldCard, { backgroundColor: theme.cardAlt, borderColor: theme.border }]}>
              <View style={styles.fieldHeader}>
                <Text style={[styles.fieldSymbol, { color: theme.accent }]}>{formatScientificText(variable.symbol)}</Text>
                <Text numberOfLines={1} style={[styles.fieldLabel, { color: theme.muted }]}>
                  {variable.label}
                  {variable.unit ? ` (${formatScientificText(variable.unit)})` : ''}
                </Text>
              </View>
              <TextInput
                style={[styles.fieldInput, { backgroundColor: theme.card, borderColor: theme.border, color: theme.text }]}
                value={inputs[variable.key] ?? ''}
                onChangeText={(text) =>
                  setInputs((prev) => ({ ...prev, [variable.key]: text.replace(/[^0-9.\-]/g, '') }))
                }
                placeholder={variable.defaultValue !== undefined ? String(variable.defaultValue) : '0'}
                placeholderTextColor={theme.muted}
                keyboardType="numbers-and-punctuation"
                accessibilityLabel={`${variable.label} value`}
              />
            </View>
          ))}
      </View>

      <DSButton theme={theme} label="Solve" icon={Sigma} onPress={handleSolve} fullWidth />

      {error ? (
        <View style={[styles.resultError, { backgroundColor: theme.dangerSoft, borderColor: `${theme.danger}55` }]}>
          <Text style={[styles.resultErrorText, { color: theme.danger }]}>{error}</Text>
        </View>
      ) : null}

      {result ? (
        <View style={[styles.resultOk, { backgroundColor: theme.successSoft, borderColor: `${theme.success}55` }]}>
          <Text style={[styles.resultValue, { color: theme.success }]}>{formatScientificText(result.display)}</Text>
          <View style={styles.resultSteps}>
            {result.steps.map((step) => (
              <Text key={step} style={[styles.resultStep, { color: theme.text }]}>
                {formatScientificText(step)}
              </Text>
            ))}
          </View>
        </View>
      ) : null}
    </View>
  );
}

function CalculatorPanel({ theme }: { theme: DSTheme }) {
  const [expression, setExpression] = useState('');
  const [output, setOutput] = useState('0');
  const [error, setError] = useState(false);

  const pressKey = (key: string) => {
    setError(false);
    if (key === 'C') {
      setExpression('');
      setOutput('0');
      return;
    }
    if (key === 'DEL') {
      setExpression((prev) => prev.slice(0, -1));
      return;
    }
    if (key === '=') {
      try {
        setOutput(formatCalcNumber(evaluateExpression(expression || '0'), 8));
      } catch (err) {
        setError(true);
        setOutput(err instanceof Error ? err.message : 'Error');
      }
      return;
    }
    if (key === 'sqrt') {
      setExpression((prev) => `${prev}sqrt(`);
      return;
    }
    setExpression((prev) => `${prev}${key}`);
  };

  return (
    <View style={styles.calcWrap}>
      <View style={[styles.calcDisplay, { backgroundColor: theme.cardAlt, borderColor: theme.border }]}>
        <Text numberOfLines={2} style={[styles.calcExpression, { color: theme.muted }]}>
          {expression || ' '}
        </Text>
        <Text numberOfLines={1} style={[styles.calcOutput, { color: error ? theme.danger : theme.text }]}>
          {output}
        </Text>
      </View>
      <View style={styles.keyGrid}>
        {KEYS.map((row) => (
          <View key={row.join('')} style={styles.keyRow}>
            {row.map((key) => {
              const isAction = key === '=' || key === 'C' || key === 'DEL';
              return (
                <TouchableOpacity
                  key={key}
                  style={[
                    styles.keyBtn,
                    {
                      backgroundColor: key === '=' ? theme.accentStrong : isAction ? theme.accentSoft : theme.shellRaised,
                      borderColor: key === '=' ? theme.accentStrong : isAction ? `${theme.accent}44` : theme.border,
                    },
                  ]}
                  onPress={() => pressKey(key)}
                  activeOpacity={0.85}
                  accessibilityRole="button"
                  accessibilityLabel={key === '=' ? 'equals' : key === 'DEL' ? 'delete' : key}
                >
                  {key === 'DEL' ? (
                    <Eraser size={16} color={theme.accent} strokeWidth={2.2} />
                  ) : key === '/' ? (
                    <Divide size={16} color={theme.text} strokeWidth={2.4} />
                  ) : (
                    <Text
                      style={[
                        styles.keyText,
                        { color: key === '=' ? theme.onAccent : isAction ? theme.accent : theme.text },
                      ]}
                    >
                      {key}
                    </Text>
                  )}
                </TouchableOpacity>
              );
            })}
          </View>
        ))}
      </View>
      <Text style={[styles.calcNote, { color: theme.muted }]}>Trig uses degrees · supports √, powers, π and %</Text>
    </View>
  );
}

export function OmniCalcSheet({
  theme,
  visible,
  onClose,
  lessonTitle,
  topic,
}: {
  theme: DSTheme;
  visible: boolean;
  onClose: () => void;
  lessonTitle: string;
  topic: string;
}) {
  const [tab, setTab] = useState<CalcTab>('solver');
  const formulas = useMemo(() => getFormulasForLesson(lessonTitle, topic), [lessonTitle, topic]);
  const hasSolver = formulas.length > 0;
  const effectiveTab = hasSolver ? tab : 'calculator';

  return (
    <DSSheet theme={theme} visible={visible} onClose={onClose} height="86%">
      <View style={styles.sheetInner}>
        <View style={[styles.header, { borderBottomColor: theme.border }]}>
          <View style={[styles.headerIcon, { backgroundColor: theme.accentSoft, borderColor: `${theme.accent}44` }]}>
            <Calculator size={16} color={theme.accent} strokeWidth={2.2} />
          </View>
          <View style={styles.headerText}>
            <Text style={[styles.headerTitle, { color: theme.text }]}>OmniCalc</Text>
            <Text style={[styles.headerSub, { color: theme.muted }]} numberOfLines={1}>
              {hasSolver ? `Solver matched to ${topic}` : 'Quick calculations for this lesson'}
            </Text>
          </View>
          {hasSolver ? <DSBadge theme={theme} label="Synced to lesson" color={theme.success} /> : null}
          <TouchableOpacity
            style={[styles.closeBtn, { backgroundColor: theme.shellRaised, borderColor: theme.border }]}
            onPress={onClose}
            accessibilityLabel="Close OmniCalc"
            accessibilityRole="button"
          >
            <X size={16} color={theme.text} strokeWidth={2.2} />
          </TouchableOpacity>
        </View>

        {hasSolver ? (
          <DSSegmentedControl
            theme={theme}
            options={[
              { key: 'solver', label: 'Formula solver' },
              { key: 'calculator', label: 'Calculator' },
            ]}
            value={effectiveTab}
            onChange={setTab}
            style={{ marginHorizontal: space.lg, marginTop: space.md }}
          />
        ) : null}

        <ScrollView style={styles.body} contentContainerStyle={styles.bodyContent} keyboardShouldPersistTaps="handled">
          {effectiveTab === 'solver' && hasSolver ? <SolverPanel theme={theme} formulas={formulas} /> : <CalculatorPanel theme={theme} />}
        </ScrollView>
      </View>
    </DSSheet>
  );
}

const styles = StyleSheet.create({
  sheetInner: {
    flex: 1,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingHorizontal: space.lg,
    paddingVertical: space.md,
    borderBottomWidth: 1,
  },
  headerIcon: {
    width: 32,
    height: 32,
    borderRadius: 11,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  headerText: {
    flex: 1,
    minWidth: 0,
    gap: 1,
  },
  headerTitle: {
    fontSize: 15.5,
    fontWeight: '800',
  },
  headerSub: {
    fontSize: 11,
    fontWeight: '600',
  },
  closeBtn: {
    width: 30,
    height: 30,
    borderRadius: 10,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  body: {
    flex: 1,
  },
  bodyContent: {
    padding: space.lg,
    gap: space.md,
  },
  solverWrap: {
    gap: space.md,
  },
  formulaChips: {
    gap: 8,
  },
  equationPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    borderWidth: 1,
    borderRadius: 14,
    paddingHorizontal: 12,
    paddingVertical: 10,
    alignSelf: 'flex-start',
  },
  equationText: {
    fontSize: 15,
    fontWeight: '800',
  },
  fieldHint: {
    fontSize: 11.5,
    fontWeight: '700',
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },
  targetRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  fieldsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 10,
  },
  fieldCard: {
    flexGrow: 1,
    flexBasis: '42%',
    borderWidth: 1,
    borderRadius: 14,
    padding: 10,
    gap: 8,
  },
  fieldHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 7,
  },
  fieldSymbol: {
    fontSize: 14,
    fontWeight: '800',
    minWidth: 20,
  },
  fieldLabel: {
    flex: 1,
    fontSize: 10.5,
    fontWeight: '700',
  },
  fieldInput: {
    borderWidth: 1,
    borderRadius: 10,
    paddingHorizontal: 10,
    paddingVertical: 8,
    fontSize: 15,
    fontWeight: '700',
  },
  resultError: {
    borderWidth: 1,
    borderRadius: 12,
    padding: 10,
  },
  resultErrorText: {
    fontSize: 12.5,
    fontWeight: '700',
  },
  resultOk: {
    borderWidth: 1,
    borderRadius: 14,
    padding: 12,
    gap: 8,
  },
  resultValue: {
    fontSize: 19,
    fontWeight: '800',
  },
  resultSteps: {
    gap: 3,
  },
  resultStep: {
    fontSize: 12,
    lineHeight: 18,
    fontWeight: '600',
  },
  calcWrap: {
    gap: space.md,
  },
  calcDisplay: {
    borderWidth: 1,
    borderRadius: 16,
    padding: 14,
    minHeight: 86,
    justifyContent: 'flex-end',
    alignItems: 'flex-end',
    gap: 4,
  },
  calcExpression: {
    fontSize: 14,
    fontWeight: '600',
    alignSelf: 'flex-end',
  },
  calcOutput: {
    fontSize: 27,
    fontWeight: '800',
  },
  keyGrid: {
    gap: 8,
  },
  keyRow: {
    flexDirection: 'row',
    gap: 8,
  },
  keyBtn: {
    flex: 1,
    borderWidth: 1,
    borderRadius: 13,
    paddingVertical: 14,
    alignItems: 'center',
    justifyContent: 'center',
  },
  keyText: {
    fontSize: 15,
    fontWeight: '800',
  },
  calcNote: {
    fontSize: 11,
    fontWeight: '600',
    textAlign: 'center',
  },
});
