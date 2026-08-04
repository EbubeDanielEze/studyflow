import { createClient } from '@supabase/supabase-js';

const supabaseUrl = process.env.EXPO_PUBLIC_SUPABASE_URL ?? '';
const supabaseAnonKey = process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY ?? '';

export const isSupabaseConfigured = Boolean(supabaseUrl && supabaseAnonKey);

export function assertSupabaseConfigured(): void {
  if (!isSupabaseConfigured) {
    throw new Error('Cloud backup is not configured for this app build yet.');
  }
}

export const supabase = createClient(
  supabaseUrl || 'https://placeholder.supabase.local',
  supabaseAnonKey || 'placeholder-anon-key'
);

export async function getSupabaseAccessToken(): Promise<string | null> {
  if (!isSupabaseConfigured) {
    return null;
  }

  const { data } = await supabase.auth.getSession();
  return data.session?.access_token ?? null;
}

export async function getSupabaseUserId(): Promise<string | null> {
  if (!isSupabaseConfigured) {
    return null;
  }

  const { data, error } = await supabase.auth.getUser();
  return error ? null : data.user?.id ?? null;
}

export async function isCurrentUserAdmin(): Promise<boolean> {
  if (!isSupabaseConfigured) {
    return false;
  }

  const { data: userData, error: userError } = await supabase.auth.getUser();
  if (userError || !userData.user) {
    return false;
  }

  const { data, error } = await supabase
    .from('admin_users')
    .select('user_id')
    .eq('user_id', userData.user.id)
    .maybeSingle();

  return !error && Boolean(data);
}
