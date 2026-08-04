import { useEffect, useState } from 'react';
import { Alert, ScrollView, StyleSheet, Text, TextInput, TouchableOpacity, View, useColorScheme } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { LinearGradient } from 'expo-linear-gradient';
import { useRouter } from 'expo-router';
import { ArrowLeft, LogIn, UserPlus } from 'lucide-react-native';
import { getAppPreferences } from '@/lib/repository';
import { signInWithEmail, signUpWithEmail } from '@/lib/cloudAuth';
import { isSupabaseConfigured } from '@/lib/supabase';
import type { AppPreferences } from '@/types/database';

function validateEmail(value: string): string | null {
  if (!value.trim()) {
    return 'Enter your email address.';
  }
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value.trim())) {
    return 'Enter a valid email address.';
  }
  return null;
}

function validatePassword(value: string): string | null {
  if (!value.trim()) {
    return 'Enter your password.';
  }
  if (value.trim().length < 6) {
    return 'Password must be at least 6 characters.';
  }
  return null;
}

export default function AccountScreen() {
  const router = useRouter();
  const systemScheme = useColorScheme();
  const [preferences, setPreferences] = useState<AppPreferences | null>(null);
  const [mode, setMode] = useState<'signin' | 'signup'>('signin');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [saving, setSaving] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [touched, setTouched] = useState<{ email: boolean; password: boolean }>({ email: false, password: false });

  useEffect(() => {
    void getAppPreferences().then(setPreferences);
  }, []);

  const resolvedTheme =
    preferences?.theme_preference === 'system'
      ? systemScheme === 'dark' ? 'dark' : 'light'
      : preferences?.theme_preference;
  const isDark = resolvedTheme === 'dark';
  const colors = isDark
    ? { screen: '#07111F', card: '#101A2C', text: '#F8FAFC', muted: '#94A3B8', border: '#22314A', input: '#0F172A' }
    : { screen: '#EAF0F8', card: '#FFFFFF', text: '#0F172A', muted: '#64748B', border: '#D9E2EC', input: '#FFFFFF' };
  const emailError = touched.email ? validateEmail(email) : null;
  const passwordError = touched.password ? validatePassword(password) : null;

  const handleSubmit = async () => {
    if (!isSupabaseConfigured) {
      setSubmitError('Cloud backup is not configured for this app build yet.');
      return;
    }
    const nextEmailError = validateEmail(email);
    const nextPasswordError = validatePassword(password);
    setTouched({ email: true, password: true });
    setSubmitError(null);

    if (nextEmailError || nextPasswordError) {
      setSubmitError(nextEmailError ?? nextPasswordError);
      return;
    }

    setSaving(true);
    try {
      if (mode === 'signin') {
        await signInWithEmail(email, password);
        Alert.alert('Signed in', 'Your progress can now sync and restore on another device.');
        router.back();
      } else {
        const result = await signUpWithEmail(email, password);
        Alert.alert('Account ready', result.message);
        if (!result.requiresConfirmation) {
          router.back();
        } else {
          setMode('signin');
        }
      }
    } catch (error) {
      setSubmitError(error instanceof Error ? error.message : 'Unable to continue.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <SafeAreaView style={[styles.safe, { backgroundColor: colors.screen }]}>
      <ScrollView style={styles.scroll} showsVerticalScrollIndicator={false}>
        <LinearGradient colors={['#08101F', '#14315E', '#2563EB']} style={styles.hero}>
          <TouchableOpacity style={styles.backBtn} onPress={() => router.back()} activeOpacity={0.85}>
            <ArrowLeft size={18} color="#fff" strokeWidth={2.2} />
          </TouchableOpacity>
          <Text style={styles.eyebrow}>Cloud Backup</Text>
          <Text style={styles.title}>Keep your progress across devices</Text>
          <Text style={styles.sub}>Sign in when you have internet and your study progress can follow you to another phone.</Text>
        </LinearGradient>

        <View style={styles.content}>
          <View style={[styles.card, { backgroundColor: colors.card }]}>
            {!isSupabaseConfigured ? (
              <View style={styles.infoCard}>
                <Text style={styles.infoTitle}>Cloud backup unavailable</Text>
                <Text style={styles.infoText}>
                  This build does not have cloud auth configured yet, so account creation and cross-device restore are currently unavailable.
                </Text>
              </View>
            ) : null}
            <View style={styles.modeRow}>
              <TouchableOpacity style={[styles.modeBtn, mode === 'signin' && styles.modeBtnActive]} onPress={() => setMode('signin')} activeOpacity={0.88}>
                <Text style={[styles.modeText, mode === 'signin' && styles.modeTextActive]}>Sign in</Text>
              </TouchableOpacity>
              <TouchableOpacity style={[styles.modeBtn, mode === 'signup' && styles.modeBtnActive]} onPress={() => setMode('signup')} activeOpacity={0.88}>
                <Text style={[styles.modeText, mode === 'signup' && styles.modeTextActive]}>Create account</Text>
              </TouchableOpacity>
            </View>

            <Text style={[styles.label, { color: colors.text }]}>Email</Text>
            <TextInput
              value={email}
              onChangeText={(value) => {
                setEmail(value);
                setSubmitError(null);
              }}
              onBlur={() => setTouched((current) => ({ ...current, email: true }))}
              autoCapitalize="none"
              keyboardType="email-address"
              style={[
                styles.input,
                { color: colors.text, borderColor: emailError ? '#DC2626' : colors.border, backgroundColor: colors.input },
              ]}
              placeholder="you@example.com"
              placeholderTextColor={colors.muted}
            />
            {emailError ? <Text style={styles.errorText}>{emailError}</Text> : null}

            <Text style={[styles.label, { color: colors.text }]}>Password</Text>
            <TextInput
              value={password}
              onChangeText={(value) => {
                setPassword(value);
                setSubmitError(null);
              }}
              onBlur={() => setTouched((current) => ({ ...current, password: true }))}
              secureTextEntry
              style={[
                styles.input,
                { color: colors.text, borderColor: passwordError ? '#DC2626' : colors.border, backgroundColor: colors.input },
              ]}
              placeholder="Minimum 6 characters"
              placeholderTextColor={colors.muted}
            />
            {passwordError ? <Text style={styles.errorText}>{passwordError}</Text> : null}
            {submitError ? <Text style={styles.errorText}>{submitError}</Text> : null}

            <TouchableOpacity style={[styles.submitBtn, (!isSupabaseConfigured || saving) && styles.submitBtnDisabled]} onPress={() => void handleSubmit()} activeOpacity={0.88} disabled={saving || !isSupabaseConfigured}>
              {mode === 'signin' ? <LogIn size={18} color="#fff" strokeWidth={2.2} /> : <UserPlus size={18} color="#fff" strokeWidth={2.2} />}
              <Text style={styles.submitBtnText}>
                {!isSupabaseConfigured ? 'Cloud backup unavailable' : saving ? 'Please wait...' : mode === 'signin' ? 'Sign in and restore progress' : 'Create account'}
              </Text>
            </TouchableOpacity>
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
  backBtn: { width: 40, height: 40, borderRadius: 14, alignItems: 'center', justifyContent: 'center', backgroundColor: 'rgba(255,255,255,0.12)', marginBottom: 18 },
  eyebrow: { color: '#BFDBFE', fontSize: 12, fontWeight: '800', textTransform: 'uppercase', letterSpacing: 1, marginBottom: 8 },
  title: { color: '#fff', fontSize: 30, fontWeight: '800', marginBottom: 10 },
  sub: { color: 'rgba(255,255,255,0.74)', fontSize: 15, lineHeight: 23, maxWidth: 420 },
  content: { padding: 20, paddingBottom: 34 },
  card: { borderRadius: 22, padding: 18 },
  infoCard: { borderRadius: 16, padding: 14, backgroundColor: '#FFF7ED', marginBottom: 16 },
  infoTitle: { fontSize: 14, fontWeight: '800', color: '#9A3412', marginBottom: 4 },
  infoText: { fontSize: 13, lineHeight: 20, color: '#9A3412' },
  modeRow: { flexDirection: 'row', gap: 10, marginBottom: 18 },
  modeBtn: { flex: 1, borderRadius: 14, paddingVertical: 12, alignItems: 'center', backgroundColor: '#E2E8F0' },
  modeBtnActive: { backgroundColor: '#DBEAFE' },
  modeText: { fontSize: 13, fontWeight: '800', color: '#475569' },
  modeTextActive: { color: '#1D4ED8' },
  label: { fontSize: 13, fontWeight: '700', marginBottom: 8, marginTop: 8 },
  input: { borderWidth: 1, borderRadius: 16, paddingHorizontal: 14, paddingVertical: 12, fontSize: 14 },
  errorText: { marginTop: 8, color: '#DC2626', fontSize: 12, lineHeight: 18, fontWeight: '600' },
  submitBtn: { marginTop: 18, borderRadius: 16, paddingVertical: 14, alignItems: 'center', justifyContent: 'center', gap: 8, flexDirection: 'row', backgroundColor: '#1D4ED8' },
  submitBtnDisabled: { opacity: 0.6 },
  submitBtnText: { color: '#fff', fontSize: 14, fontWeight: '800' },
});
