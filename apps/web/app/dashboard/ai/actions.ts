'use server';

import { redirect } from 'next/navigation';
import { createSupabaseServerClient } from '../../../lib/supabase/server';

export async function createConversation() {
  const supabase = await createSupabaseServerClient();
  const { data: { user }, error: authError } = await supabase.auth.getUser();

  if (authError || !user) redirect('/login');

  const { data, error } = await supabase
    .from('conversations')
    .insert({
      user_id: user.id,
      title: 'Nueva conversación',
    })
    .select('id')
    .single();

  if (error || !data) {
    console.error('[createConversation]', error);
    redirect('/dashboard/ai?error=create');
  }

  redirect(`/dashboard/ai/${data.id}`);
}
