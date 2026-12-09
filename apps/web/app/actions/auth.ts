'use server';

import { redirect } from 'next/navigation';
import { createSupabaseServerClient } from '../../lib/supabase/server';

function readString(formData: FormData, key: string): string {
  const value = formData.get(key);
  return typeof value === 'string' ? value.trim() : '';
}

export async function signIn(formData: FormData) {
  const email = readString(formData, 'email').toLowerCase();
  const password = readString(formData, 'password');
  if (!email || !password || password.length > 256) redirect('/login?error=invalid_input');
  const supabase = await createSupabaseServerClient();
  const { error } = await supabase.auth.signInWithPassword({ email, password });
  if (error) redirect('/login?error=credentials');
  redirect('/dashboard');
}

export async function signUp(formData: FormData) {
  const displayName = readString(formData, 'displayName');
  const email = readString(formData, 'email').toLowerCase();
  const password = readString(formData, 'password');
  if (displayName.length < 2 || displayName.length > 80 || !email || password.length < 12 || password.length > 256) {
    redirect('/register?error=invalid_input');
  }
  const supabase = await createSupabaseServerClient();
  const { error } = await supabase.auth.signUp({
    email,
    password,
    options: {
      data: { display_name: displayName },
      emailRedirectTo: `${process.env.NEXT_PUBLIC_SITE_URL ?? 'http://localhost:3000'}/auth/callback?next=/dashboard`,
    },
  });
  if (error) redirect('/register?error=registration');
  redirect('/register?message=check_email');
}

export async function signOut() {
  const supabase = await createSupabaseServerClient();
  await supabase.auth.signOut();
  redirect('/login');
}
