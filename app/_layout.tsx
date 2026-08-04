import { useEffect, useState } from 'react';
import { useColorScheme } from 'react-native';
import { Stack, usePathname, useRouter } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useFrameworkReady } from '@/hooks/useFrameworkReady';
import { restoreCloudSession } from '@/lib/cloudAuth';
import { initializeNotifications, syncStudyReminder } from '@/lib/notifications';
import { getAppPreferences, initializeRepository } from '@/lib/repository';
import type { AppPreferences } from '@/types/database';

export default function RootLayout() {
  useFrameworkReady();
  const router = useRouter();
  const pathname = usePathname();
  const systemScheme = useColorScheme();
  const [preferences, setPreferences] = useState<AppPreferences | null>(null);

  useEffect(() => {
    void (async () => {
      await initializeRepository();
      await initializeNotifications();
      await restoreCloudSession();
      const preferences = await getAppPreferences();
      void syncStudyReminder(preferences);
      setPreferences(preferences);
      if (!preferences.onboarding_completed && pathname !== '/welcome') {
        router.replace('/welcome');
      }
    })();
  }, [pathname, router]);

  const resolvedTheme =
    preferences?.theme_preference === 'system'
      ? systemScheme === 'dark'
        ? 'dark'
        : 'light'
      : preferences?.theme_preference ?? (systemScheme === 'dark' ? 'dark' : 'light');

  return (
    <>
      <Stack screenOptions={{ headerShown: false }}>
        <Stack.Screen name="(tabs)" />
        <Stack.Screen name="welcome" options={{ presentation: 'card' }} />
        <Stack.Screen name="settings" options={{ presentation: 'card' }} />
        <Stack.Screen name="inbox" options={{ presentation: 'card' }} />
        <Stack.Screen name="search" options={{ presentation: 'card' }} />
        <Stack.Screen name="planner" options={{ presentation: 'card' }} />
        <Stack.Screen name="challenges" options={{ presentation: 'card' }} />
        <Stack.Screen name="learning-map" options={{ presentation: 'card' }} />
        <Stack.Screen name="study-balance" options={{ presentation: 'card' }} />
        <Stack.Screen name="mistake-bank" options={{ presentation: 'card' }} />
        <Stack.Screen name="weekly-report" options={{ presentation: 'card' }} />
        <Stack.Screen name="weak-notes" options={{ presentation: 'card' }} />
        <Stack.Screen name="upgrade" options={{ presentation: 'card' }} />
        <Stack.Screen name="account" options={{ presentation: 'card' }} />
        <Stack.Screen name="about" options={{ presentation: 'card' }} />
        <Stack.Screen name="feedback" options={{ presentation: 'card' }} />
        <Stack.Screen name="calculator" options={{ presentation: 'card' }} />
        <Stack.Screen name="flashcards" options={{ presentation: 'card' }} />
        <Stack.Screen name="cms-studio" options={{ presentation: 'card' }} />
        <Stack.Screen name="pages/[slug]" options={{ presentation: 'card' }} />
        <Stack.Screen name="admin" options={{ presentation: 'card' }} />
        <Stack.Screen name="review" options={{ presentation: 'card' }} />
        <Stack.Screen name="learn/[lessonId]" options={{ presentation: 'card' }} />
        <Stack.Screen name="practice/custom" options={{ presentation: 'card' }} />
        <Stack.Screen name="practice/[subject]" options={{ presentation: 'card' }} />
        <Stack.Screen name="exam/session" options={{ presentation: 'card' }} />
        <Stack.Screen name="results/[sessionId]" options={{ presentation: 'card' }} />
        <Stack.Screen name="+not-found" />
      </Stack>
      <StatusBar style={resolvedTheme === 'dark' ? 'light' : 'dark'} />
    </>
  );
}
