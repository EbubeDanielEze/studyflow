import { useEffect, useState } from 'react';
import { ScrollView, StyleSheet, Switch, Text, TouchableOpacity, View, useColorScheme } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { LinearGradient } from 'expo-linear-gradient';
import { useRouter } from 'expo-router';
import { ArrowLeft, Calculator as CalculatorIcon, Delete, Eraser, Sigma } from 'lucide-react-native';
import { getAppPreferences } from '@/lib/repository';
import { formatScientificText } from '@/lib/mathText';
import { AppPreferences } from '@/types/database';

const BUTTON_ROWS = [
  ['C', 'DEL', '(', ')'],
  ['7', '8', '9', '/'],
  ['4', '5', '6', '*'],
  ['1', '2', '3', '-'],
  ['0', '.', '%', '+'],
  ['pi', 'sqrt', '^2', '='],
] as const;

function normalizeExpression(expression: string): string {
  return expression
    .replace(/pi/g, 'Math.PI')
    .replace(/sqrt\(/g, 'Math.sqrt(')
    .replace(/(\d+(?:\.\d+)?)%/g, '($1/100)')
    .replace(/\^/g, '**');
}

function evaluateExpression(expression: string): string {
  if (!expression.trim()) {
    return '0';
  }

  const normalized = normalizeExpression(expression);
  if (!/^[0-9+\-*/().\s%*MathPIsqrt]+$/.test(normalized)) {
    throw new Error('Invalid expression');
  }

  const result = Function(`"use strict"; return (${normalized});`)() as number;
  if (!Number.isFinite(result)) {
    throw new Error('Math error');
  }

  return Number(result.toFixed(10)).toString();
}

export default function CalculatorScreen() {
  const router = useRouter();
  const systemScheme = useColorScheme();
  const [preferences, setPreferences] = useState<AppPreferences | null>(null);
  const [expression, setExpression] = useState('');
  const [result, setResult] = useState('0');
  const [useScientificDisplay, setUseScientificDisplay] = useState(true);

  useEffect(() => {
    void getAppPreferences().then(setPreferences);
  }, []);

  const resolvedTheme =
    preferences?.theme_preference === 'system'
      ? systemScheme === 'dark' ? 'dark' : 'light'
      : preferences?.theme_preference;
  const isDark = resolvedTheme === 'dark';
  const colors = isDark
    ? {
        screen: '#07111F',
        card: '#101A2C',
        cardSoft: '#162235',
        text: '#F8FAFC',
        muted: '#94A3B8',
        border: '#22314A',
        accentKey: '#D7E6FB',
        accentKeyText: '#102A56',
      }
    : {
        screen: '#EAF0F8',
        card: '#FFFFFF',
        cardSoft: '#F8FAFC',
        text: '#0F172A',
        muted: '#64748B',
        border: '#D9E2EC',
        accentKey: '#DBEAFE',
        accentKeyText: '#1E3A8A',
      };

  const handlePress = (value: string) => {
    if (value === 'C') {
      setExpression('');
      setResult('0');
      return;
    }

    if (value === 'DEL') {
      setExpression((prev) => prev.slice(0, -1));
      return;
    }

    if (value === '=') {
      try {
        const nextResult = evaluateExpression(expression);
        setResult(nextResult);
      } catch {
        setResult('Error');
      }
      return;
    }

    if (value === 'sqrt') {
      setExpression((prev) => `${prev}sqrt(`);
      return;
    }

    if (value === 'pi') {
      setExpression((prev) => `${prev}pi`);
      return;
    }

    if (value === '^2') {
      setExpression((prev) => `${prev}^2`);
      return;
    }

    setExpression((prev) => `${prev}${value}`);
  };

  const quickActions = [
    { label: '50%', value: '50%' },
    { label: '\u221A(144)', value: 'sqrt(144)' },
    { label: '\u03C0', value: 'pi' },
  ];

  return (
    <SafeAreaView style={[styles.safe, { backgroundColor: colors.screen }]}>
      <ScrollView style={styles.scroll} showsVerticalScrollIndicator={false}>
        <LinearGradient colors={['#08101F', '#14315E', '#2563EB']} style={styles.hero}>
          <TouchableOpacity style={styles.backBtn} onPress={() => router.back()} activeOpacity={0.88}>
            <ArrowLeft size={18} color="#fff" strokeWidth={2.2} />
          </TouchableOpacity>
          <Text style={styles.eyebrow}>Study Tool</Text>
          <Text style={styles.title}>Built-in Calculator</Text>
          <Text style={styles.sub}>Useful for quick calculations during Mathematics, Physics, and Chemistry revision.</Text>
        </LinearGradient>

        <View style={styles.content}>
          <View style={[styles.displayCard, { backgroundColor: colors.card }]}>
            <View style={styles.displayTop}>
              <View style={styles.displayIcon}>
                <CalculatorIcon size={18} color="#1D4ED8" strokeWidth={2.2} />
              </View>
              <View style={styles.displayMeta}>
                <Text style={[styles.displayLabel, { color: colors.muted }]}>Expression</Text>
                <View style={styles.toggleRow}>
                  <Text style={[styles.toggleLabel, { color: colors.muted }]}>Scientific symbols</Text>
                  <Switch
                    value={useScientificDisplay}
                    onValueChange={setUseScientificDisplay}
                    trackColor={{ false: '#CBD5E1', true: '#60A5FA' }}
                    thumbColor="#FFFFFF"
                  />
                </View>
              </View>
            </View>
            <Text style={[styles.expression, { color: colors.text }]} numberOfLines={2}>
              {useScientificDisplay ? formatScientificText(expression || '0') : expression || '0'}
            </Text>
            <Text style={[styles.resultLabel, { color: colors.muted }]}>Result</Text>
            <Text style={[styles.resultValue, { color: result === 'Error' ? '#DC2626' : colors.text }]}>{result}</Text>
          </View>

          <View style={styles.quickRow}>
            {quickActions.map((action) => (
              <TouchableOpacity
                key={action.label}
                style={[styles.quickChip, { backgroundColor: colors.cardSoft, borderColor: colors.border }]}
                onPress={() => setExpression(action.value)}
                activeOpacity={0.88}
              >
                <Sigma size={14} color="#1D4ED8" strokeWidth={2.1} />
                <Text style={[styles.quickChipText, { color: colors.text }]}>{action.label}</Text>
              </TouchableOpacity>
            ))}
          </View>

          <View style={[styles.padCard, { backgroundColor: colors.card }]}>
            {BUTTON_ROWS.map((row, rowIndex) => (
              <View key={`row-${rowIndex}`} style={styles.padRow}>
                {row.map((button) => {
                  const isPrimary = button === '=';
                  const isAccent = ['/', '*', '-', '+', 'sqrt', '^2'].includes(button);
                  const isUtility = ['C', 'DEL', '(', ')', 'pi', '%'].includes(button);
                  const buttonTextColor = isPrimary ? '#0F172A' : isAccent ? colors.accentKeyText : colors.text;
                  const buttonLabel =
                    button === '^2'
                      ? `x${'\u00B2'}`
                      : useScientificDisplay
                        ? formatScientificText(button)
                        : button;

                  return (
                    <TouchableOpacity
                      key={button}
                      style={[
                        styles.padButton,
                        {
                          backgroundColor: isPrimary
                            ? '#F59E0B'
                            : isAccent
                              ? colors.accentKey
                              : isUtility
                                ? colors.cardSoft
                                : colors.screen,
                          borderColor: isPrimary ? '#F59E0B' : colors.border,
                        },
                      ]}
                      onPress={() => handlePress(button)}
                      activeOpacity={0.88}
                    >
                      {button === 'DEL' ? (
                        <Delete size={18} color={isDark ? '#F8FAFC' : '#0F172A'} strokeWidth={2.2} />
                      ) : button === 'C' ? (
                        <Eraser size={18} color={isDark ? '#F8FAFC' : '#0F172A'} strokeWidth={2.2} />
                      ) : (
                        <Text style={[styles.padButtonText, { color: buttonTextColor }]}>{buttonLabel}</Text>
                      )}
                    </TouchableOpacity>
                  );
                })}
              </View>
            ))}
          </View>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1 },
  scroll: { flex: 1 },
  hero: { padding: 24, paddingTop: 22, paddingBottom: 28, borderBottomLeftRadius: 28, borderBottomRightRadius: 28 },
  backBtn: {
    width: 40,
    height: 40,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'rgba(255,255,255,0.12)',
    marginBottom: 18,
  },
  eyebrow: { color: '#BFDBFE', fontSize: 12, fontWeight: '800', textTransform: 'uppercase', letterSpacing: 1, marginBottom: 8 },
  title: { color: '#fff', fontSize: 30, fontWeight: '800', marginBottom: 10 },
  sub: { color: 'rgba(255,255,255,0.74)', fontSize: 15, lineHeight: 23, maxWidth: 360 },
  content: { padding: 20, paddingBottom: 34, gap: 16 },
  displayCard: { borderRadius: 24, padding: 18 },
  displayTop: { flexDirection: 'row', alignItems: 'center', gap: 10, marginBottom: 12 },
  displayMeta: { flex: 1, gap: 8 },
  displayIcon: {
    width: 36,
    height: 36,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#DBEAFE',
  },
  toggleRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 12 },
  toggleLabel: { fontSize: 12, fontWeight: '700' },
  displayLabel: { fontSize: 12, fontWeight: '800', textTransform: 'uppercase', letterSpacing: 0.8 },
  expression: { fontSize: 26, fontWeight: '800', lineHeight: 34, marginBottom: 14, minHeight: 34 },
  resultLabel: { fontSize: 12, fontWeight: '800', textTransform: 'uppercase', letterSpacing: 0.8, marginBottom: 6 },
  resultValue: { fontSize: 30, fontWeight: '800' },
  quickRow: { flexDirection: 'row', gap: 10, flexWrap: 'wrap' },
  quickChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    borderWidth: 1,
    borderRadius: 999,
    paddingHorizontal: 12,
    paddingVertical: 10,
  },
  quickChipText: { fontSize: 12, fontWeight: '800' },
  padCard: { borderRadius: 24, padding: 16, gap: 10 },
  padRow: { flexDirection: 'row', gap: 10 },
  padButton: {
    flex: 1,
    minHeight: 58,
    borderRadius: 18,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  padButtonText: { fontSize: 18, fontWeight: '800' },
});
