import { useEffect, useMemo, useRef, useState } from 'react';
import { Image, ScrollView, StyleSheet, Switch, Text, TextInput, TouchableOpacity, View, useColorScheme } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { LinearGradient } from 'expo-linear-gradient';
import { useRouter } from 'expo-router';
import * as ImagePicker from 'expo-image-picker';
import { ArrowLeft, Bell, Camera, ChevronDown, ChevronUp, Flag, MoonStar, RotateCcw, Settings2, Sparkles, SunMedium, User } from 'lucide-react-native';
import { syncStudyReminder } from '@/lib/notifications';
import { getAppPreferences, getStudyInsights, resetAppPreferences, updateAppPreferences } from '@/lib/repository';
import type { AppPreferences, StudyInsights } from '@/types/database';
import ReleaseNotice from '@/components/ReleaseNotice';

type ThemePreference = AppPreferences['theme_preference'];

const THEME_OPTIONS: Array<{ key: ThemePreference; label: string; icon: typeof SunMedium }> = [
  { key: 'system', label: 'System', icon: Settings2 },
  { key: 'light', label: 'Light', icon: SunMedium },
  { key: 'dark', label: 'Dark', icon: MoonStar },
];

export default function SettingsScreen() {
  const router = useRouter();
  const systemScheme = useColorScheme();
  const [preferences, setPreferences] = useState<AppPreferences | null>(null);
  const [insights, setInsights] = useState<StudyInsights | null>(null);
  const [displayName, setDisplayName] = useState('Scholar');
  const [weeklyGoal, setWeeklyGoal] = useState('5');
  const [profileImageUri, setProfileImageUri] = useState<string | null>(null);
  const [themePreference, setThemePreference] = useState<ThemePreference>('system');
  const [hapticsEnabled, setHapticsEnabled] = useState(true);
  const [autoSyncEnabled, setAutoSyncEnabled] = useState(true);
  const [showStudyTips, setShowStudyTips] = useState(true);
  const [adaptiveFocusEnabled, setAdaptiveFocusEnabled] = useState(true);
  const [examDuration, setExamDuration] = useState('40');
  const [examQuestionCount, setExamQuestionCount] = useState('10');
  const [examTargetDate, setExamTargetDate] = useState('');
  const [studySessionMinutes, setStudySessionMinutes] = useState('25');
  const [shortBreakMinutes, setShortBreakMinutes] = useState('5');
  const [reminderEnabled, setReminderEnabled] = useState(false);
  const [reminderTime, setReminderTime] = useState('18:00');
  const [focusTopics, setFocusTopics] = useState('');
  const [studyDays, setStudyDays] = useState<string[]>(['Mon', 'Tue', 'Wed', 'Thu', 'Fri']);
  const [autoSaveStatus, setAutoSaveStatus] = useState<'saved' | 'saving'>('saved');
  const [openSections, setOpenSections] = useState({
    profile: true,
    appearance: false,
    behavior: false,
    exams: false,
    planner: false,
  });
  const [adminTapCount, setAdminTapCount] = useState(0);
  const adminTapResetRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const hydrated = useRef(false);

  useEffect(() => {
    void (async () => {
      const [prefs, stats] = await Promise.all([getAppPreferences(), getStudyInsights()]);
      setPreferences(prefs);
      setInsights(stats);
      setDisplayName(prefs.display_name);
      setWeeklyGoal(String(prefs.weekly_goal_sessions));
      setProfileImageUri(prefs.profile_image_uri);
      setThemePreference(prefs.theme_preference);
      setHapticsEnabled(prefs.haptics_enabled);
      setAutoSyncEnabled(prefs.auto_sync_enabled);
      setShowStudyTips(prefs.show_study_tips);
      setAdaptiveFocusEnabled(prefs.adaptive_focus_enabled);
      setExamDuration(String(prefs.exam_duration_minutes));
      setExamQuestionCount(String(prefs.exam_question_count));
      setExamTargetDate(prefs.exam_target_date ?? '');
      setStudySessionMinutes(String(prefs.study_session_minutes));
      setShortBreakMinutes(String(prefs.short_break_minutes));
      setReminderEnabled(prefs.reminder_enabled);
      setReminderTime(prefs.reminder_time);
      setFocusTopics(prefs.focus_topics);
      setStudyDays(prefs.study_days);
      hydrated.current = true;
    })();
  }, []);

  const resolvedTheme = themePreference === 'system' ? (systemScheme === 'dark' ? 'dark' : 'light') : themePreference;
  const isDark = resolvedTheme === 'dark';
  const colors = isDark
    ? {
        screen: '#07111F',
        card: '#101A2C',
        cardAlt: '#162235',
        text: '#F8FAFC',
        muted: '#94A3B8',
        border: '#22314A',
        input: '#0F172A',
        hero: ['#020617', '#132C52', '#1D4ED8'] as [string, string, string],
      }
    : {
        screen: '#EAF0F8',
        card: '#FFFFFF',
        cardAlt: '#F8FAFC',
        text: '#0F172A',
        muted: '#64748B',
        border: '#D9E2EC',
        input: '#F8FAFC',
        hero: ['#08101F', '#14315E', '#2563EB'] as [string, string, string],
      };

  const applyUpdate = async (update: Partial<AppPreferences>, refreshInsights = false) => {
    setAutoSaveStatus('saving');
    const updated = await updateAppPreferences(update);
    if (
      update.reminder_enabled !== undefined ||
      update.reminder_time !== undefined ||
      update.focus_topics !== undefined ||
      update.display_name !== undefined
    ) {
      void syncStudyReminder(updated);
    }
    setPreferences(updated);
    if (refreshInsights) {
      setInsights(await getStudyInsights());
    }
    setAutoSaveStatus('saved');
  };

  useEffect(() => {
    if (!hydrated.current) return;

    const timeout = setTimeout(() => {
      void applyUpdate(
        {
          display_name: displayName.trim() || 'Scholar',
          weekly_goal_sessions: Number(weeklyGoal) || 5,
        },
        true
      );
    }, 450);

    return () => clearTimeout(timeout);
  }, [displayName, weeklyGoal]);

  const themeDescription = useMemo(() => {
    if (themePreference === 'system') {
      return `Following your device/browser theme: ${resolvedTheme}.`;
    }
    return `Using ${themePreference} mode.`;
  }, [resolvedTheme, themePreference]);

  const resetDefaults = async () => {
    const updated = await resetAppPreferences();
    const stats = await getStudyInsights();
    void syncStudyReminder(updated);
    setPreferences(updated);
    setInsights(stats);
    setDisplayName(updated.display_name);
    setWeeklyGoal(String(updated.weekly_goal_sessions));
    setProfileImageUri(updated.profile_image_uri);
    setThemePreference(updated.theme_preference);
    setHapticsEnabled(updated.haptics_enabled);
    setAutoSyncEnabled(updated.auto_sync_enabled);
    setShowStudyTips(updated.show_study_tips);
    setAdaptiveFocusEnabled(updated.adaptive_focus_enabled);
    setExamDuration(String(updated.exam_duration_minutes));
    setExamQuestionCount(String(updated.exam_question_count));
    setExamTargetDate(updated.exam_target_date ?? '');
    setStudySessionMinutes(String(updated.study_session_minutes));
    setShortBreakMinutes(String(updated.short_break_minutes));
    setReminderEnabled(updated.reminder_enabled);
    setReminderTime(updated.reminder_time);
    setFocusTopics(updated.focus_topics);
    setStudyDays(updated.study_days);
    setAutoSaveStatus('saved');
  };

  const toggleStudyDay = (day: string) => {
    const nextDays = studyDays.includes(day) ? studyDays.filter((item) => item !== day) : [...studyDays, day];
    setStudyDays(nextDays);
    void applyUpdate({ study_days: nextDays.length > 0 ? nextDays : ['Mon'] });
  };

  const renderPreferenceRow = (
    title: string,
    subtitle: string,
    value: boolean,
    onToggle: (next: boolean) => void
  ) => (
    <View style={[styles.preferenceRow, { borderBottomColor: colors.border }]}>
      <View style={{ flex: 1 }}>
        <Text style={[styles.preferenceTitle, { color: colors.text }]}>{title}</Text>
        <Text style={[styles.preferenceText, { color: colors.muted }]}>{subtitle}</Text>
      </View>
      <Switch value={value} onValueChange={onToggle} trackColor={{ false: '#CBD5E1', true: '#60A5FA' }} thumbColor="#FFFFFF" />
    </View>
  );

  const renderSectionHeader = (
    key: keyof typeof openSections,
    title: string,
    subtitle: string,
    Icon: typeof User,
    accentColor: string,
    accentBg: string
  ) => (
    <TouchableOpacity
      style={[styles.sectionHeader, { borderBottomColor: colors.border }]}
      onPress={() => setOpenSections((prev) => ({ ...prev, [key]: !prev[key] }))}
      activeOpacity={0.88}
    >
      <View style={[styles.sectionHeaderIcon, { backgroundColor: accentBg }]}>
        <Icon size={20} color={accentColor} strokeWidth={2.2} />
      </View>
      <View style={{ flex: 1 }}>
        <Text style={[styles.sectionTitle, { color: colors.text, marginBottom: 4 }]}>{title}</Text>
        <Text style={[styles.sectionText, { color: colors.muted, marginBottom: 0 }]}>{subtitle}</Text>
      </View>
      {openSections[key] ? <ChevronUp size={18} color={colors.muted} strokeWidth={2.2} /> : <ChevronDown size={18} color={colors.muted} strokeWidth={2.2} />}
    </TouchableOpacity>
  );

  const pickProfileImage = async () => {
    const permission = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (!permission.granted) {
      return;
    }

    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ['images'],
      allowsEditing: true,
      aspect: [1, 1],
      quality: 0.7,
      base64: true,
    });

    if (result.canceled || !result.assets?.[0]) {
      return;
    }

    const asset = result.assets[0];
    const nextUri = asset.base64 ? `data:${asset.mimeType ?? 'image/jpeg'};base64,${asset.base64}` : asset.uri;
    setProfileImageUri(nextUri);
    void applyUpdate({ profile_image_uri: nextUri });
  };

  const removeProfileImage = () => {
    setProfileImageUri(null);
    void applyUpdate({ profile_image_uri: null });
  };

  const handleHiddenAdminTrigger = () => {
    if (adminTapResetRef.current) {
      clearTimeout(adminTapResetRef.current);
    }

    const nextCount = adminTapCount + 1;
    if (nextCount >= 7) {
      setAdminTapCount(0);
      router.push('/admin');
      return;
    }

    setAdminTapCount(nextCount);
    adminTapResetRef.current = setTimeout(() => {
      setAdminTapCount(0);
    }, 2500);
  };

  const initials = (displayName.trim() || preferences?.display_name || 'Scholar')
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part.charAt(0).toUpperCase())
    .join('');

  return (
    <SafeAreaView style={[styles.safe, { backgroundColor: colors.screen }]}>
      <ScrollView style={styles.scroll} showsVerticalScrollIndicator={false}>
        <LinearGradient colors={colors.hero} style={styles.hero}>
          <TouchableOpacity style={styles.backBtn} onPress={() => router.back()} activeOpacity={0.8}>
            <ArrowLeft size={18} color="#fff" strokeWidth={2.2} />
          </TouchableOpacity>
          <Text style={styles.eyebrow}>Settings</Text>
          <Text style={styles.title}>Your app preferences</Text>
          <Text style={styles.sub}>Control your study identity, appearance, and app behavior from one place.</Text>
        </LinearGradient>

        <View style={styles.content}>
          <View style={styles.summaryRow}>
            <View style={[styles.summaryCard, { backgroundColor: colors.card }]}>
              <User size={18} color="#2563EB" strokeWidth={2.2} />
              <Text style={[styles.summaryValue, { color: colors.text }]}>{preferences?.display_name ?? 'Scholar'}</Text>
              <Text style={[styles.summaryLabel, { color: colors.muted }]}>Display name</Text>
            </View>
            <View style={[styles.summaryCard, { backgroundColor: colors.card }]}>
              <Flag size={18} color="#D97706" strokeWidth={2.2} />
              <Text style={[styles.summaryValue, { color: colors.text }]}>{insights?.weeklyGoal ?? 0}</Text>
              <Text style={[styles.summaryLabel, { color: colors.muted }]}>Weekly goal</Text>
            </View>
          </View>

          <View style={[styles.statusCard, { backgroundColor: colors.cardAlt }]}>
            <Text style={[styles.statusText, { color: colors.text }]}>
              {autoSaveStatus === 'saving' ? 'Saving your changes...' : 'Your settings save automatically.'}
            </Text>
            <Text style={[styles.statusSubtext, { color: colors.muted }]}>You can reset everything to defaults anytime.</Text>
          </View>

          <ReleaseNotice
            preferences={preferences}
            textColor={colors.text}
            mutedColor={colors.muted}
            cardColor={colors.card}
            borderColor={colors.border}
            onPress={() => router.push('/about')}
            compact
          />

          <View style={[styles.formCard, { backgroundColor: colors.card }]}>
            {renderSectionHeader('profile', 'Profile', 'Identity, profile photo, and weekly study target.', User, '#8B5CF6', '#231942')}
            {openSections.profile ? (
              <>
                <View style={[styles.profileCard, { backgroundColor: colors.cardAlt, borderColor: colors.border }]}>
                  {profileImageUri ? (
                    <Image source={{ uri: profileImageUri }} style={styles.profileImage} />
                  ) : (
                    <View style={styles.profileFallback}>
                      <Text style={styles.profileInitials}>{initials || 'S'}</Text>
                    </View>
                  )}
                  <View style={{ flex: 1 }}>
                    <Text style={[styles.profileTitle, { color: colors.text }]}>Profile photo</Text>
                    <Text style={[styles.profileText, { color: colors.muted }]}>
                      Add a photo so the app feels personal across your dashboard and study flow.
                    </Text>
                    <View style={styles.profileActions}>
                      <TouchableOpacity style={styles.profileActionBtn} onPress={() => void pickProfileImage()} activeOpacity={0.88}>
                        <Camera size={16} color="#1D4ED8" strokeWidth={2.2} />
                        <Text style={styles.profileActionText}>{profileImageUri ? 'Change photo' : 'Upload photo'}</Text>
                      </TouchableOpacity>
                      {profileImageUri && (
                        <TouchableOpacity style={[styles.profileActionBtn, styles.profileActionBtnSoft]} onPress={removeProfileImage} activeOpacity={0.88}>
                          <Text style={styles.profileActionSoftText}>Remove</Text>
                        </TouchableOpacity>
                      )}
                    </View>
                  </View>
                </View>

                <Text style={[styles.fieldLabel, { color: colors.text }]}>Display name</Text>
                <TextInput
                  value={displayName}
                  onChangeText={setDisplayName}
                  style={[styles.input, { color: colors.text, borderColor: colors.border, backgroundColor: colors.input }]}
                  placeholder="Scholar"
                  placeholderTextColor={colors.muted}
                />

                <Text style={[styles.fieldLabel, { color: colors.text }]}>Weekly session goal</Text>
                <TextInput
                  value={weeklyGoal}
                  onChangeText={setWeeklyGoal}
                  keyboardType="numeric"
                  style={[styles.input, { color: colors.text, borderColor: colors.border, backgroundColor: colors.input }]}
                  placeholder="5"
                  placeholderTextColor={colors.muted}
                />

                <View style={[styles.goalCard, { backgroundColor: colors.cardAlt }]}>
                  <Text style={[styles.goalTitle, { color: colors.text }]}>Current week</Text>
                  <Text style={[styles.goalText, { color: colors.muted }]}>
                    {insights?.sessionsThisWeek ?? 0} sessions completed this week, {insights?.weeklyGoalProgress ?? 0}% of goal reached.
                  </Text>
                  <Text style={[styles.goalText, { color: colors.muted }]}>Current streak: {insights?.streakDays ?? 0} day(s)</Text>
                </View>
              </>
            ) : null}
          </View>

          <View style={[styles.formCard, { backgroundColor: colors.card }]}>
            {renderSectionHeader('appearance', 'Appearance', 'Theme and visual presentation on this device.', MoonStar, '#34D399', '#123227')}
            {openSections.appearance ? (
              <>
                <Text style={[styles.systemHint, { color: colors.muted }]}>{themeDescription}</Text>
                <View style={styles.themeRow}>
                  {THEME_OPTIONS.map((option) => {
                    const Icon = option.icon;
                    const active = themePreference === option.key;
                    return (
                      <TouchableOpacity
                        key={option.key}
                        style={[
                          styles.themeOption,
                          {
                            backgroundColor: active ? '#DBEAFE' : colors.cardAlt,
                            borderColor: active ? '#60A5FA' : colors.border,
                          },
                        ]}
                        onPress={() => {
                          setThemePreference(option.key);
                          void applyUpdate({ theme_preference: option.key });
                        }}
                        activeOpacity={0.88}
                      >
                        <Icon size={18} color={active ? '#1D4ED8' : colors.muted} strokeWidth={2.2} />
                        <Text style={[styles.themeOptionText, { color: active ? '#1D4ED8' : colors.text }]}>{option.label}</Text>
                      </TouchableOpacity>
                    );
                  })}
                </View>
              </>
            ) : null}
          </View>

          <View style={[styles.formCard, { backgroundColor: colors.card }]}>
            {renderSectionHeader('behavior', 'App behavior', 'Daily interaction controls, hints, and syncing.', Settings2, '#3B82F6', '#15294B')}
            {openSections.behavior ? (
              <>
                {renderPreferenceRow('Study tips', 'Show helpful guidance across practice and revision flows.', showStudyTips, (next) => {
                  setShowStudyTips(next);
                  void applyUpdate({ show_study_tips: next });
                })}
                {renderPreferenceRow('Adaptive focus', 'Let practice sessions automatically prioritize weak topics across quizzes and revision.', adaptiveFocusEnabled, (next) => {
                  setAdaptiveFocusEnabled(next);
                  void applyUpdate({ adaptive_focus_enabled: next });
                })}
                {renderPreferenceRow('Haptics', 'Use vibration feedback for taps and key actions on supported devices.', hapticsEnabled, (next) => {
                  setHapticsEnabled(next);
                  void applyUpdate({ haptics_enabled: next });
                })}
                {renderPreferenceRow('Auto sync', 'Sync local progress when a server connection is available.', autoSyncEnabled, (next) => {
                  setAutoSyncEnabled(next);
                  void applyUpdate({ auto_sync_enabled: next });
                })}
              </>
            ) : null}
          </View>

          <View style={[styles.formCard, { backgroundColor: colors.card }]}>
            {renderSectionHeader('exams', 'Exam defaults', 'Control your usual quiz and mock setup before you begin.', Flag, '#F59E0B', '#3A2811')}
            {openSections.exams ? (
              <>
                <Text style={[styles.fieldLabel, { color: colors.text }]}>Default exam duration (minutes)</Text>
                <TextInput
                  value={examDuration}
                  onChangeText={setExamDuration}
                  keyboardType="numeric"
                  style={[styles.input, { color: colors.text, borderColor: colors.border, backgroundColor: colors.input }]}
                  placeholder="40"
                  placeholderTextColor={colors.muted}
                />

                <Text style={[styles.fieldLabel, { color: colors.text }]}>Default question count</Text>
                <TextInput
                  value={examQuestionCount}
                  onChangeText={setExamQuestionCount}
                  keyboardType="numeric"
                  style={[styles.input, { color: colors.text, borderColor: colors.border, backgroundColor: colors.input }]}
                  placeholder="10"
                  placeholderTextColor={colors.muted}
                />

                <TouchableOpacity
                  style={styles.primarySaveBtn}
                  onPress={() =>
                    void applyUpdate({
                      exam_duration_minutes: Math.max(5, Number(examDuration) || 40),
                      exam_question_count: Math.max(1, Number(examQuestionCount) || 10),
                    })
                  }
                  activeOpacity={0.88}
                >
                  <Text style={styles.primarySaveBtnText}>Save Exam Defaults</Text>
                </TouchableOpacity>
              </>
            ) : null}
          </View>

          <View style={[styles.formCard, { backgroundColor: colors.card }]}>
            {renderSectionHeader('planner', 'Notifications & planner', 'Exam target, daily rhythm, reminder time, and focus areas.', Bell, '#22D3EE', '#113342')}
            {openSections.planner ? (
              <>
                <Text style={[styles.fieldLabel, { color: colors.text }]}>Target exam date</Text>
                <TextInput
                  value={examTargetDate}
                  onChangeText={setExamTargetDate}
                  style={[styles.input, { color: colors.text, borderColor: colors.border, backgroundColor: colors.input }]}
                  placeholder="YYYY-MM-DD"
                  placeholderTextColor={colors.muted}
                  autoCapitalize="none"
                />

                <Text style={[styles.fieldLabel, { color: colors.text }]}>Study session length (minutes)</Text>
                <TextInput
                  value={studySessionMinutes}
                  onChangeText={setStudySessionMinutes}
                  keyboardType="numeric"
                  style={[styles.input, { color: colors.text, borderColor: colors.border, backgroundColor: colors.input }]}
                  placeholder="25"
                  placeholderTextColor={colors.muted}
                />

                <Text style={[styles.fieldLabel, { color: colors.text }]}>Short break length (minutes)</Text>
                <TextInput
                  value={shortBreakMinutes}
                  onChangeText={setShortBreakMinutes}
                  keyboardType="numeric"
                  style={[styles.input, { color: colors.text, borderColor: colors.border, backgroundColor: colors.input }]}
                  placeholder="5"
                  placeholderTextColor={colors.muted}
                />

                {renderPreferenceRow('Study reminders', 'Schedule a real daily device reminder for your study plan.', reminderEnabled, (next) => {
                  setReminderEnabled(next);
                  void applyUpdate({ reminder_enabled: next });
                })}

                <Text style={[styles.fieldLabel, { color: colors.text }]}>Reminder time</Text>
                <TextInput
                  value={reminderTime}
                  onChangeText={setReminderTime}
                  style={[styles.input, { color: colors.text, borderColor: colors.border, backgroundColor: colors.input }]}
                  placeholder="18:00"
                  placeholderTextColor={colors.muted}
                />

                <Text style={[styles.fieldLabel, { color: colors.text }]}>Focus topics</Text>
                <TextInput
                  value={focusTopics}
                  onChangeText={setFocusTopics}
                  style={[styles.input, styles.multiLineInput, { color: colors.text, borderColor: colors.border, backgroundColor: colors.input }]}
                  placeholder="Differentiation, Integration, Organic Chemistry"
                  placeholderTextColor={colors.muted}
                  multiline
                />

                <Text style={[styles.fieldLabel, { color: colors.text }]}>Study days</Text>
                <View style={styles.daysRow}>
                  {['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'].map((day) => {
                    const active = studyDays.includes(day);
                    return (
                      <TouchableOpacity
                        key={day}
                        style={[
                          styles.dayChip,
                          {
                            backgroundColor: active ? '#DBEAFE' : colors.cardAlt,
                            borderColor: active ? '#60A5FA' : colors.border,
                          },
                        ]}
                        onPress={() => toggleStudyDay(day)}
                        activeOpacity={0.88}
                      >
                        <Text style={[styles.dayChipText, { color: active ? '#1D4ED8' : colors.text }]}>{day}</Text>
                      </TouchableOpacity>
                    );
                  })}
                </View>

                <TouchableOpacity
                  style={styles.primarySaveBtn}
                  onPress={() =>
                    void applyUpdate({
                      exam_target_date: examTargetDate.trim() || null,
                      study_session_minutes: Math.max(5, Number(studySessionMinutes) || 25),
                      short_break_minutes: Math.max(1, Number(shortBreakMinutes) || 5),
                      reminder_time: reminderTime.trim() || '18:00',
                      focus_topics: focusTopics.trim(),
                      study_days: studyDays.length > 0 ? studyDays : ['Mon'],
                    })
                  }
                  activeOpacity={0.88}
                >
                  <Text style={styles.primarySaveBtnText}>Save Planner Settings</Text>
                </TouchableOpacity>
              </>
            ) : null}
          </View>

          <TouchableOpacity style={[styles.resetCard, { backgroundColor: colors.cardAlt, borderColor: colors.border }]} onPress={() => void resetDefaults()} activeOpacity={0.88}>
            <View style={styles.resetIcon}>
              <RotateCcw size={18} color="#D97706" strokeWidth={2.2} />
            </View>
            <View style={{ flex: 1 }}>
              <Text style={[styles.resetTitle, { color: colors.text }]}>Restore default settings</Text>
              <Text style={[styles.resetText, { color: colors.muted }]}>Reset theme, toggles, and study preferences if something feels off.</Text>
            </View>
          </TouchableOpacity>

          <TouchableOpacity style={[styles.aboutCard, { backgroundColor: colors.card }]} onPress={() => router.push('/about')} activeOpacity={0.88}>
            <View style={styles.aboutIcon}>
              <Sparkles size={18} color="#2563EB" strokeWidth={2.2} />
            </View>
            <View style={{ flex: 1 }}>
              <Text style={[styles.aboutTitle, { color: colors.text }]}>About this app</Text>
              <Text style={[styles.aboutText, { color: colors.muted }]}>Learn what the app does, how offline mode helps you, and how your study data is handled.</Text>
            </View>
          </TouchableOpacity>

          <TouchableOpacity style={[styles.aboutCard, { backgroundColor: colors.card }]} onPress={() => router.push('/feedback')} activeOpacity={0.88}>
            <View style={styles.aboutIcon}>
              <Sparkles size={18} color="#DC2626" strokeWidth={2.2} />
            </View>
            <View style={{ flex: 1 }}>
              <Text style={[styles.aboutTitle, { color: colors.text }]}>Send feedback</Text>
              <Text style={[styles.aboutText, { color: colors.muted }]}>Report bugs, request more questions, and suggest features directly from inside the app.</Text>
            </View>
          </TouchableOpacity>

          <TouchableOpacity style={styles.ownerFooter} onPress={handleHiddenAdminTrigger} activeOpacity={0.92}>
            <Text style={[styles.ownerFooterText, { color: colors.muted }]}>
              {preferences?.app_title || 'StudyFlow by ZeeFlow'} v{preferences?.content_release_version || '1.0.0'}
            </Text>
          </TouchableOpacity>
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
  content: { padding: 20, paddingBottom: 34, gap: 18 },
  summaryRow: { flexDirection: 'row', gap: 12 },
  summaryCard: { flex: 1, borderRadius: 24, padding: 18, gap: 10, minHeight: 136 },
  summaryValue: { fontSize: 22, fontWeight: '800' },
  summaryLabel: { fontSize: 12, fontWeight: '700', textTransform: 'uppercase', letterSpacing: 0.7 },
  statusCard: { borderRadius: 22, padding: 16 },
  statusText: { fontSize: 14, fontWeight: '700', marginBottom: 2 },
  statusSubtext: { fontSize: 13, lineHeight: 20 },
  formCard: { borderRadius: 24, padding: 0, overflow: 'hidden' },
  sectionHeader: { flexDirection: 'row', alignItems: 'center', gap: 14, padding: 18, borderBottomWidth: 1 },
  sectionHeaderIcon: {
    width: 48,
    height: 48,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
  },
  profileCard: { flexDirection: 'row', gap: 14, borderRadius: 18, padding: 16, borderWidth: 1, marginBottom: 8, marginHorizontal: 18 },
  profileImage: { width: 72, height: 72, borderRadius: 36, backgroundColor: '#DBEAFE' },
  profileFallback: {
    width: 72,
    height: 72,
    borderRadius: 36,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#1D4ED8',
  },
  profileInitials: { color: '#fff', fontSize: 24, fontWeight: '800' },
  profileTitle: { fontSize: 16, fontWeight: '800', marginBottom: 4 },
  profileText: { fontSize: 13, lineHeight: 20, marginBottom: 12 },
  profileActions: { flexDirection: 'row', gap: 10, flexWrap: 'wrap' },
  profileActionBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: '#DBEAFE',
    paddingHorizontal: 12,
    paddingVertical: 10,
    borderRadius: 999,
  },
  profileActionBtnSoft: { backgroundColor: '#E2E8F0' },
  profileActionText: { color: '#1D4ED8', fontSize: 12, fontWeight: '800' },
  profileActionSoftText: { color: '#475569', fontSize: 12, fontWeight: '800' },
  sectionTitle: { fontSize: 18, fontWeight: '800', marginBottom: 6 },
  sectionText: { fontSize: 14, lineHeight: 21, marginBottom: 10 },
  systemHint: { fontSize: 12, lineHeight: 18, marginBottom: 14, paddingHorizontal: 18 },
  fieldLabel: { fontSize: 13, fontWeight: '700', marginBottom: 8, marginTop: 10, paddingHorizontal: 18 },
  input: { borderWidth: 1, borderRadius: 16, paddingHorizontal: 14, paddingVertical: 12, fontSize: 14, marginHorizontal: 18 },
  goalCard: { marginTop: 18, borderRadius: 18, padding: 16, marginHorizontal: 18 },
  goalTitle: { fontSize: 15, fontWeight: '800', marginBottom: 8 },
  goalText: { fontSize: 14, lineHeight: 22, marginBottom: 4 },
  themeRow: { flexDirection: 'row', gap: 10, paddingHorizontal: 18 },
  themeOption: { flex: 1, borderWidth: 1, borderRadius: 18, paddingVertical: 14, alignItems: 'center', gap: 8 },
  themeOptionText: { fontSize: 13, fontWeight: '800' },
  primarySaveBtn: {
    marginTop: 16,
    backgroundColor: '#1D4ED8',
    borderRadius: 16,
    paddingVertical: 13,
    alignItems: 'center',
    marginHorizontal: 18,
  },
  primarySaveBtnText: {
    color: '#FFFFFF',
    fontSize: 14,
    fontWeight: '800',
  },
  preferenceRow: { flexDirection: 'row', alignItems: 'center', gap: 14, paddingVertical: 14, paddingHorizontal: 18, borderBottomWidth: 1 },
  preferenceTitle: { fontSize: 15, fontWeight: '800', marginBottom: 3 },
  preferenceText: { fontSize: 13, lineHeight: 20 },
  multiLineInput: { minHeight: 92, textAlignVertical: 'top' },
  daysRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 10, marginTop: 2, paddingHorizontal: 18 },
  dayChip: { borderWidth: 1, borderRadius: 999, paddingHorizontal: 12, paddingVertical: 10 },
  dayChipText: { fontSize: 12, fontWeight: '800' },
  resetCard: { flexDirection: 'row', alignItems: 'center', gap: 14, borderRadius: 20, padding: 16, borderWidth: 1 },
  resetIcon: {
    width: 42,
    height: 42,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#FFEDD5',
  },
  resetTitle: { fontSize: 16, fontWeight: '800', marginBottom: 4 },
  resetText: { fontSize: 13, lineHeight: 20 },
  aboutCard: { flexDirection: 'row', alignItems: 'center', gap: 14, borderRadius: 20, padding: 16 },
  aboutIcon: {
    width: 42,
    height: 42,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#DBEAFE',
  },
  aboutTitle: { fontSize: 16, fontWeight: '800', marginBottom: 4 },
  aboutText: { fontSize: 13, lineHeight: 20 },
  ownerFooter: { alignItems: 'center', paddingVertical: 8 },
  ownerFooterText: { fontSize: 12, fontWeight: '700', letterSpacing: 0.4 },
});
