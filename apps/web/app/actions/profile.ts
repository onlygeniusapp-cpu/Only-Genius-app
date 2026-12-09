'use server';

import { revalidatePath } from 'next/cache';
import { redirect } from 'next/navigation';
import { createSupabaseServerClient } from '../../lib/supabase/server';
import { validateProfile } from '../../../../packages/profile/src/contracts';

function field(data: FormData, key: string): string {
  const value = data.get(key);
  return typeof value === 'string' ? value.trim() : '';
}
type JsonObject = Record<string, unknown>;

async function getOwnPreferences(supabase: Awaited<ReturnType<typeof createSupabaseServerClient>>, userId: string): Promise<JsonObject> {
  const { data, error } = await supabase.from('profiles').select('preferences').eq('id', userId).maybeSingle();
  if (error) throw error;
  return (data?.preferences && typeof data.preferences === 'object' ? data.preferences : {}) as JsonObject;
}
async function savePreferences(supabase: Awaited<ReturnType<typeof createSupabaseServerClient>>, userId: string, preferences: JsonObject) {
  const profileUpdate: Record<string, unknown> = { preferences };
  if (typeof preferences.locale === 'string') profileUpdate.locale = preferences.locale;
  if (typeof preferences.timezone === 'string') profileUpdate.timezone = preferences.timezone;
  const { error } = await supabase.from('profiles').update(profileUpdate).eq('id', userId);
  if (error) throw error;
}

export async function updateProfile(data: FormData) {
  const supabase = await createSupabaseServerClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect('/login');
  const profile = { displayName: field(data,'displayName'), handle: field(data,'handle') || null, bio: field(data,'bio') };
  if (validateProfile(profile).length) redirect('/dashboard/profile?error=invalid_profile');
  try {
    const current = await getOwnPreferences(supabase, user.id);
    const { error } = await supabase.from('profiles').update({
      display_name: profile.displayName,
      preferences: { ...current, profile: { handle: profile.handle, bio: profile.bio } },
    }).eq('id', user.id);
    if (error) throw error;
  } catch (error) {
    console.error('[profile] update failed', error);
    redirect('/dashboard/profile?error=save_failed');
  }
  revalidatePath('/dashboard'); revalidatePath('/dashboard/profile');
  redirect('/dashboard/profile?saved=1');
}

export async function updatePreferences(data: FormData) {
  const supabase = await createSupabaseServerClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect('/login');
  const locale = field(data,'locale'), timezone = field(data,'timezone'), theme = field(data,'theme');
  const learningStyle = field(data,'learningStyle'), visibility = field(data,'profileVisibility');
  const reducedMotion = data.get('reducedMotion') === 'on', captionsEnabled = data.get('captionsEnabled') === 'on';
  if (!['es-MX','en-US'].includes(locale) || !['dark','light','system'].includes(theme) ||
      !['visual','conversational','practical','reading','mixed'].includes(learningStyle) ||
      !['private','community'].includes(visibility) || timezone.length > 80) redirect('/dashboard/profile?error=invalid_preferences');
  try {
    const current = await getOwnPreferences(supabase, user.id);
    await savePreferences(supabase, user.id, {
      ...current, locale, timezone, theme,
      accessibility: { reducedMotion, captionsEnabled },
      communication: { learningStyle, profileVisibility: visibility },
    });
  } catch (error) {
    console.error('[profile] preferences update failed', error);
    redirect('/dashboard/profile?error=save_failed');
  }
  revalidatePath('/dashboard/profile');
  redirect('/dashboard/profile?saved=1');
}

export async function addLearningGoal(data: FormData) {
  const supabase = await createSupabaseServerClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect('/login');
  const title = field(data,'title'), domain = field(data,'domain');
  if (title.length < 2 || title.length > 120 || !['communication','personal_boundaries','conflict_resolution','critical_thinking','professional','other'].includes(domain)) redirect('/dashboard/profile?error=invalid_goal');
  try {
    const current = await getOwnPreferences(supabase, user.id);
    const goals = Array.isArray(current.learningGoals) ? current.learningGoals as JsonObject[] : [];
    await savePreferences(supabase, user.id, {
      ...current,
      learningGoals: [{ id: crypto.randomUUID(), title, domain, status: 'active', createdAt: new Date().toISOString() }, ...goals].slice(0, 50),
    });
  } catch (error) {
    console.error('[profile] learning goal insert failed', error);
    redirect('/dashboard/profile?error=goal_failed');
  }
  revalidatePath('/dashboard/profile');
  redirect('/dashboard/profile?saved=1');
}
