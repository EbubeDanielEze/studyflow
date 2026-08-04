import { useState } from 'react';
import { ScrollView, StyleSheet, Text, TextInput, TouchableOpacity, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { LinearGradient } from 'expo-linear-gradient';
import { useRouter } from 'expo-router';
import { BookOpen, Target, WifiOff } from 'lucide-react-native';
import { updateAppPreferences } from '@/lib/repository';

export default function WelcomeScreen() {
  const router = useRouter();
  const [displayName, setDisplayName] = useState('Scholar');
  const [weeklyGoal, setWeeklyGoal] = useState('5');

  const handleContinue = async () => {
    await updateAppPreferences({
      onboarding_completed: true,
      display_name: displayName.trim() || 'Scholar',
      weekly_goal_sessions: Number(weeklyGoal) || 5,
    });
    router.replace('/(tabs)');
  };

  return (
    <SafeAreaView style={styles.safe}>
      <ScrollView contentContainerStyle={styles.wrap}>
        <LinearGradient colors={['#08101F', '#14315E', '#2563EB']} style={styles.card}>
          <Text style={styles.eyebrow}>Welcome to V3</Text>
          <Text style={styles.title}>Build your study system</Text>
          <Text style={styles.sub}>Set up your name and weekly goal, then step into the full ZeeFlow v3 learning flow with offline study, mock exams, review, and planner tools.</Text>

          <View style={styles.featureRow}>
            <View style={styles.featureIcon}><WifiOff size={18} color="#fff" strokeWidth={2.2} /></View>
            <Text style={styles.featureText}>Works offline with local storage first</Text>
          </View>
          <View style={styles.featureRow}>
            <View style={styles.featureIcon}><BookOpen size={18} color="#fff" strokeWidth={2.2} /></View>
            <Text style={styles.featureText}>Practice, review, and revision stay in one loop</Text>
          </View>
          <View style={styles.featureRow}>
            <View style={styles.featureIcon}><Target size={18} color="#fff" strokeWidth={2.2} /></View>
            <Text style={styles.featureText}>Weekly goals and streaks keep you consistent</Text>
          </View>

          <Text style={styles.label}>What should we call you?</Text>
          <TextInput
            value={displayName}
            onChangeText={setDisplayName}
            style={styles.input}
            placeholder="Scholar"
            placeholderTextColor="rgba(255,255,255,0.58)"
          />

          <Text style={styles.label}>Weekly study goal (sessions)</Text>
          <TextInput
            value={weeklyGoal}
            onChangeText={setWeeklyGoal}
            keyboardType="numeric"
            style={styles.input}
            placeholder="5"
            placeholderTextColor="rgba(255,255,255,0.58)"
          />

          <TouchableOpacity style={styles.continueBtn} onPress={() => void handleContinue()} activeOpacity={0.88}>
            <Text style={styles.continueText}>Enter ZeeFlow V3</Text>
          </TouchableOpacity>
        </LinearGradient>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: {
    flex: 1,
    backgroundColor: '#EAF0F8',
  },
  wrap: {
    flexGrow: 1,
    justifyContent: 'center',
    padding: 20,
  },
  card: {
    borderRadius: 30,
    padding: 24,
  },
  eyebrow: {
    color: '#BFDBFE',
    fontSize: 12,
    fontWeight: '800',
    textTransform: 'uppercase',
    letterSpacing: 1,
    marginBottom: 8,
  },
  title: {
    color: '#fff',
    fontSize: 32,
    fontWeight: '800',
    marginBottom: 10,
  },
  sub: {
    color: 'rgba(255,255,255,0.74)',
    fontSize: 15,
    lineHeight: 23,
    marginBottom: 20,
  },
  featureRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    marginBottom: 10,
  },
  featureIcon: {
    width: 34,
    height: 34,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'rgba(255,255,255,0.12)',
  },
  featureText: {
    color: '#F8FAFC',
    fontSize: 14,
    lineHeight: 21,
    flex: 1,
  },
  label: {
    color: '#DBEAFE',
    fontSize: 13,
    fontWeight: '700',
    marginTop: 16,
    marginBottom: 8,
  },
  input: {
    borderRadius: 16,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.14)',
    backgroundColor: 'rgba(255,255,255,0.08)',
    paddingHorizontal: 14,
    paddingVertical: 12,
    color: '#fff',
    fontSize: 14,
  },
  continueBtn: {
    marginTop: 22,
    backgroundColor: '#F59E0B',
    borderRadius: 16,
    alignItems: 'center',
    paddingVertical: 14,
  },
  continueText: {
    color: '#0F172A',
    fontSize: 15,
    fontWeight: '800',
  },
});
