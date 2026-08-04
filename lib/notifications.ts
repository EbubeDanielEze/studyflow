import { Platform } from 'react-native';
import * as Notifications from 'expo-notifications';
import type { AppPreferences } from '@/types/database';

let initialized = false;

Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldPlaySound: true,
    shouldSetBadge: false,
    shouldShowBanner: true,
    shouldShowList: true,
  }),
});

function parseReminderTime(value: string | undefined | null) {
  const fallback = { hour: 18, minute: 0 };
  if (!value) return fallback;
  const match = /^(\d{1,2}):(\d{2})$/.exec(value.trim());
  if (!match) return fallback;
  const hour = Number(match[1]);
  const minute = Number(match[2]);
  if (Number.isNaN(hour) || Number.isNaN(minute)) return fallback;
  return {
    hour: Math.max(0, Math.min(23, hour)),
    minute: Math.max(0, Math.min(59, minute)),
  };
}

function buildReminderBody(preferences: AppPreferences) {
  const topics = preferences.focus_topics?.trim();
  if (topics) {
    return `Today's focus: ${topics}. Open StudyFlow and start a guided session.`;
  }
  return 'Your study session is due. Open StudyFlow and keep your streak alive.';
}

export async function initializeNotifications() {
  if (initialized || Platform.OS === 'web') return;
  if (Platform.OS === 'android') {
    await Notifications.setNotificationChannelAsync('study-reminders', {
      name: 'Study reminders',
      importance: Notifications.AndroidImportance.HIGH,
      vibrationPattern: [0, 200, 120, 200],
      lightColor: '#2E68FF',
      sound: 'default',
    });
  }
  initialized = true;
}

export async function requestNotificationAccess() {
  if (Platform.OS === 'web') {
    return { granted: false, canAskAgain: false };
  }

  await initializeNotifications();
  const current = await Notifications.getPermissionsAsync();
  if (current.granted) {
    return { granted: true, canAskAgain: current.canAskAgain };
  }

  const requested = await Notifications.requestPermissionsAsync();
  return { granted: requested.granted, canAskAgain: requested.canAskAgain };
}

export async function syncStudyReminder(preferences: AppPreferences) {
  if (Platform.OS === 'web') {
    return { scheduled: false, reason: 'web' as const };
  }

  await initializeNotifications();
  await Notifications.cancelAllScheduledNotificationsAsync();

  if (!preferences.reminder_enabled) {
    return { scheduled: false, reason: 'disabled' as const };
  }

  const permission = await requestNotificationAccess();
  if (!permission.granted) {
    return { scheduled: false, reason: 'permission' as const };
  }

  const { hour, minute } = parseReminderTime(preferences.reminder_time);
  await Notifications.scheduleNotificationAsync({
    content: {
      title: `StudyFlow reminder for ${preferences.display_name || 'Scholar'}`,
      body: buildReminderBody(preferences),
      sound: 'default',
    },
    trigger: {
      type: Notifications.SchedulableTriggerInputTypes.DAILY,
      hour,
      minute,
      channelId: Platform.OS === 'android' ? 'study-reminders' : undefined,
    },
  });

  return { scheduled: true, reason: 'ok' as const };
}
