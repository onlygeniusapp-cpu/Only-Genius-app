import { NextResponse } from 'next/server';
import { createSupabaseServerClient } from '../../../../lib/supabase/server';
import { getLocalRuntimeStatus } from '../../../../lib/ai/runtime';

export const runtime = 'nodejs';
export async function GET() {
  const supabase = await createSupabaseServerClient();
  const { data: { user }, error } = await supabase.auth.getUser();
  if (error || !user) return NextResponse.json({ error: 'unauthorized' }, { status: 401 });
  return NextResponse.json({ engine: 'only-genius-local-first', ...getLocalRuntimeStatus() });
}
