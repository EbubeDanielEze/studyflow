import { useCallback, useEffect, useMemo, useState } from 'react';
import { Modal, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { useFocusEffect, useRouter } from 'expo-router';
import { MessageSquareQuote, ShieldCheck } from 'lucide-react-native';
import { canReachServer, getAppPreferences, getRecentCompletedSessions, updateAppPreferences } from '@/lib/repository';
import { getCloudAuthState } from '@/lib/cloudAuth';
import { isSupabaseConfigured } from '@/lib/supabase';

type PromptKind = 'auth' | 'feedback' | null;

const AUTH_PROMPT_INTERVAL_MS = 1000 * 60 * 60 * 24 * 3;
const FEEDBACK_PROMPT_INTERVAL_MS = 1000 * 60 * 60 * 24 * 5;

export default function OnlinePromptModal() {
  const router = useRouter();
  const [prompt, setPrompt] = useState<PromptKind>(null);

  const evaluatePrompt = useCallback(async () => {
    const online = await canReachServer();
    if (!online) {
      setPrompt(null);
      return;
    }

    const [prefs, authState, sessions] = await Promise.all([
      getAppPreferences(),
      getCloudAuthState(),
      getRecentCompletedSessions(3),
    ]);

    const now = Date.now();
    const lastAuthPrompt = prefs.cloud_auth_prompt_last_shown_at ? new Date(prefs.cloud_auth_prompt_last_shown_at).getTime() : 0;
    const lastFeedbackPrompt = prefs.feedback_prompt_last_shown_at ? new Date(prefs.feedback_prompt_last_shown_at).getTime() : 0;
    const feedbackAlreadySent = !!prefs.feedback_prompt_completed_at;

    if (isSupabaseConfigured && !authState.isAuthenticated && now - lastAuthPrompt > AUTH_PROMPT_INTERVAL_MS) {
      await updateAppPreferences({ cloud_auth_prompt_last_shown_at: new Date(now).toISOString() });
      setPrompt('auth');
      return;
    }

    if (!feedbackAlreadySent && sessions.length > 0 && now - lastFeedbackPrompt > FEEDBACK_PROMPT_INTERVAL_MS) {
      await updateAppPreferences({ feedback_prompt_last_shown_at: new Date(now).toISOString() });
      setPrompt('feedback');
      return;
    }

    setPrompt(null);
  }, []);

  useEffect(() => {
    void evaluatePrompt();
  }, [evaluatePrompt]);

  useFocusEffect(
    useCallback(() => {
      void evaluatePrompt();
    }, [evaluatePrompt])
  );

  const content = useMemo(() => {
    if (prompt === 'auth') {
      return {
        icon: <ShieldCheck size={20} color="#1D4ED8" strokeWidth={2.2} />,
        title: 'Save progress online',
        body: 'Sign in when internet is available so your study progress can be restored on another device.',
        primaryLabel: 'Sign in or create account',
        primaryAction: () => {
          setPrompt(null);
          router.push('/account');
        },
        secondaryLabel: 'Maybe later',
        secondaryAction: async () => {
          await updateAppPreferences({ cloud_auth_prompt_dismissed_at: new Date().toISOString() });
          setPrompt(null);
        },
      };
    }

    if (prompt === 'feedback') {
      return {
        icon: <MessageSquareQuote size={20} color="#DC2626" strokeWidth={2.2} />,
        title: 'Quick feedback?',
        body: 'You are online now. If anything feels off or you want more content, send a quick note and it will reach the owner.',
        primaryLabel: 'Send feedback',
        primaryAction: () => {
          setPrompt(null);
          router.push('/feedback');
        },
        secondaryLabel: 'Later',
        secondaryAction: async () => {
          await updateAppPreferences({ feedback_prompt_dismissed_at: new Date().toISOString() });
          setPrompt(null);
        },
      };
    }

    return null;
  }, [prompt, router]);

  if (!content) {
    return null;
  }

  return (
    <Modal visible transparent animationType="fade" onRequestClose={() => setPrompt(null)}>
      <View style={styles.overlay}>
        <View style={styles.card}>
          <View style={styles.iconWrap}>{content.icon}</View>
          <Text style={styles.title}>{content.title}</Text>
          <Text style={styles.body}>{content.body}</Text>
          <TouchableOpacity style={styles.primaryBtn} onPress={() => void content.primaryAction()} activeOpacity={0.88}>
            <Text style={styles.primaryBtnText}>{content.primaryLabel}</Text>
          </TouchableOpacity>
          <TouchableOpacity style={styles.secondaryBtn} onPress={() => void content.secondaryAction()} activeOpacity={0.88}>
            <Text style={styles.secondaryBtnText}>{content.secondaryLabel}</Text>
          </TouchableOpacity>
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: 'rgba(2, 6, 23, 0.58)',
    alignItems: 'center',
    justifyContent: 'center',
    padding: 24,
  },
  card: {
    width: '100%',
    maxWidth: 360,
    borderRadius: 24,
    backgroundColor: '#FFFFFF',
    padding: 22,
  },
  iconWrap: {
    width: 44,
    height: 44,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#EFF6FF',
    marginBottom: 14,
  },
  title: {
    fontSize: 20,
    fontWeight: '800',
    color: '#0F172A',
    marginBottom: 8,
  },
  body: {
    fontSize: 14,
    lineHeight: 22,
    color: '#475569',
    marginBottom: 18,
  },
  primaryBtn: {
    borderRadius: 16,
    backgroundColor: '#1D4ED8',
    paddingVertical: 14,
    alignItems: 'center',
    marginBottom: 10,
  },
  primaryBtnText: {
    color: '#fff',
    fontSize: 14,
    fontWeight: '800',
  },
  secondaryBtn: {
    borderRadius: 16,
    backgroundColor: '#EFF6FF',
    paddingVertical: 14,
    alignItems: 'center',
  },
  secondaryBtnText: {
    color: '#1D4ED8',
    fontSize: 14,
    fontWeight: '800',
  },
});
