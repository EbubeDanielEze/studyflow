import { assertSupabaseConfigured, isSupabaseConfigured, supabase } from '@/lib/supabase';
import { canReachServer, getAppPreferences, linkProgressToCloudUser, syncWithServer, updateAppPreferences } from '@/lib/repository';

export type CloudAuthState = {
  isOnline: boolean;
  isAuthenticated: boolean;
  userId: string | null;
  email: string | null;
};

function ensureAuthInput(email: string, password: string): { email: string; password: string } {
  const normalizedEmail = email.trim().toLowerCase();
  const normalizedPassword = password.trim();

  if (!normalizedEmail) {
    throw new Error('Enter your email address.');
  }

  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(normalizedEmail)) {
    throw new Error('Enter a valid email address.');
  }

  if (!normalizedPassword) {
    throw new Error('Enter your password.');
  }

  if (normalizedPassword.length < 6) {
    throw new Error('Password must be at least 6 characters.');
  }

  return {
    email: normalizedEmail,
    password: normalizedPassword,
  };
}

export async function restoreCloudSession(): Promise<CloudAuthState> {
  const prefs = await getAppPreferences();
  const isOnline = await canReachServer();

  if (!isOnline) {
    return {
      isOnline,
      isAuthenticated: !!prefs.cloud_user_id,
      userId: prefs.cloud_user_id ?? null,
      email: prefs.cloud_user_email ?? null,
    };
  }

  if (!isSupabaseConfigured) {
    return {
      isOnline,
      isAuthenticated: !!prefs.cloud_user_id,
      userId: prefs.cloud_user_id ?? null,
      email: prefs.cloud_user_email ?? null,
    };
  }

  if (prefs.cloud_access_token && prefs.cloud_refresh_token) {
    const { data, error } = await supabase.auth.setSession({
      access_token: prefs.cloud_access_token,
      refresh_token: prefs.cloud_refresh_token,
    });

    if (!error && data.session?.user) {
      await updateAppPreferences({
        cloud_user_id: data.session.user.id,
        cloud_user_email: data.session.user.email ?? null,
        cloud_access_token: data.session.access_token,
        cloud_refresh_token: data.session.refresh_token,
      });
      return {
        isOnline,
        isAuthenticated: true,
        userId: data.session.user.id,
        email: data.session.user.email ?? null,
      };
    }
  }

  return {
    isOnline,
    isAuthenticated: !!prefs.cloud_user_id,
    userId: prefs.cloud_user_id ?? null,
    email: prefs.cloud_user_email ?? null,
  };
}

export async function getCloudAuthState(): Promise<CloudAuthState> {
  const prefs = await getAppPreferences();
  return {
    isOnline: await canReachServer(),
    isAuthenticated: !!prefs.cloud_user_id,
    userId: prefs.cloud_user_id ?? null,
    email: prefs.cloud_user_email ?? null,
  };
}

export async function signUpWithEmail(email: string, password: string): Promise<{ requiresConfirmation: boolean; message: string }> {
  assertSupabaseConfigured();
  const credentials = ensureAuthInput(email, password);
  const { data, error } = await supabase.auth.signUp({
    email: credentials.email,
    password: credentials.password,
  });

  if (error) {
    throw error;
  }

  if (data.session?.user) {
    await updateAppPreferences({
      cloud_user_id: data.session.user.id,
      cloud_user_email: data.session.user.email ?? null,
      cloud_access_token: data.session.access_token,
      cloud_refresh_token: data.session.refresh_token,
    });
    await linkProgressToCloudUser(data.session.user.id, data.session.user.email ?? null);
    void syncWithServer();
    return {
      requiresConfirmation: false,
      message: 'Account created and progress sync is now enabled.',
    };
  }

  return {
    requiresConfirmation: true,
    message: 'Account created. Confirm your email, then sign in to restore progress across devices.',
  };
}

export async function signInWithEmail(email: string, password: string): Promise<void> {
  assertSupabaseConfigured();
  const credentials = ensureAuthInput(email, password);
  const { data, error } = await supabase.auth.signInWithPassword({
    email: credentials.email,
    password: credentials.password,
  });

  if (error || !data.session?.user) {
    throw error ?? new Error('Unable to sign in.');
  }

  await updateAppPreferences({
    cloud_user_id: data.session.user.id,
    cloud_user_email: data.session.user.email ?? null,
    cloud_access_token: data.session.access_token,
    cloud_refresh_token: data.session.refresh_token,
  });
  await linkProgressToCloudUser(data.session.user.id, data.session.user.email ?? null);
  void syncWithServer();
}

export async function signOutCloudAccount(): Promise<void> {
  await supabase.auth.signOut();
  await updateAppPreferences({
    cloud_user_id: null,
    cloud_user_email: null,
    cloud_access_token: null,
    cloud_refresh_token: null,
  });
}
