import { NextResponse } from 'next/server';
import { createSupabaseServerClient } from '../../../../lib/supabase/server';
import { generateAssistantReply } from '../../../../lib/ai/runtime';

export const runtime = 'nodejs';
const MAX_MESSAGE_CHARS = 12_000;
const MAX_HISTORY = 20;
const MAX_REQUESTS_PER_MINUTE = 8;

export async function POST(request: Request) {
  const supabase = await createSupabaseServerClient();
  const { data: { user }, error: authError } = await supabase.auth.getUser();
  if (authError || !user) return NextResponse.json({ error: 'unauthorized' }, { status: 401 });

  let body: { conversationId?: unknown; content?: unknown; clientMessageId?: unknown };
  try { body = await request.json(); } catch { return NextResponse.json({ error: 'invalid_json' }, { status: 400 }); }
  const conversationId = typeof body.conversationId === 'string' ? body.conversationId : '';
  const content = typeof body.content === 'string' ? body.content.trim() : '';
  const clientMessageId = typeof body.clientMessageId === 'string' ? body.clientMessageId : '';
  if (!/^[0-9a-f-]{36}$/i.test(conversationId) || !content || content.length > MAX_MESSAGE_CHARS || !/^[\w-]{8,100}$/.test(clientMessageId)) {
    return NextResponse.json({ error: 'invalid_message' }, { status: 400 });
  }

  const { data: conversation, error: conversationError } = await supabase.from('conversations')
    .select('id,title,status,provider,model,metadata').eq('id', conversationId).eq('user_id', user.id).maybeSingle();
  if (conversationError) {
    console.error('[ai-chat] conversation lookup failed', { code: conversationError.code, message: conversationError.message });
    return NextResponse.json({ error: 'conversation_lookup_failed' }, { status: 500 });
  }
  if (!conversation || conversation.status !== 'active') return NextResponse.json({ error: 'conversation_not_found' }, { status: 404 });

  const since = new Date(Date.now() - 60_000).toISOString();
  const { count, error: countError } = await supabase.from('messages').select('id', { count: 'exact', head: true })
    .eq('conversation_id', conversationId).eq('user_id', user.id).eq('role', 'user').gte('created_at', since);
  if (countError) return NextResponse.json({ error: 'rate_check_failed' }, { status: 500 });
  if ((count ?? 0) >= MAX_REQUESTS_PER_MINUTE) return NextResponse.json({ error: 'rate_limited' }, { status: 429 });

  const { error: insertError } = await supabase.from('messages').insert({
    conversation_id: conversationId, user_id: user.id, role: 'user', content,
    metadata: { client_message_id: clientMessageId },
  });
  if (insertError) {
    console.error('[ai-chat] user message insert failed', { code: insertError.code, message: insertError.message });
    return NextResponse.json({ error: insertError.code === '23505' ? 'duplicate_request' : 'message_save_failed' }, { status: insertError.code === '23505' ? 409 : 500 });
  }

  const { data: history, error: historyError } = await supabase.from('messages')
    .select('role,content').eq('conversation_id', conversationId).eq('user_id', user.id)
    .order('created_at', { ascending: false }).limit(MAX_HISTORY);
  if (historyError) {
    console.error('[ai-chat] history query failed', { code: historyError.code, message: historyError.message });
    return NextResponse.json({ error: 'history_load_failed', messageSaved: true }, { status: 500 });
  }

  try {
    const orderedHistory = (history ?? []).reverse();
    const reply = await generateAssistantReply([
      { role: 'system', content: 'Eres GENIUS AI, un asistente riguroso, claro y respetuoso. Distingue hechos, hipótesis y opiniones. No inventes fuentes. Responde en español salvo que el usuario solicite otro idioma.' },
      ...orderedHistory.map((item) => ({ role: item.role === 'assistant' ? 'assistant' as const : 'user' as const, content: item.content })),
    ]);
    const { error: saveReplyError } = await supabase.from('messages').insert({
      conversation_id: conversationId, user_id: user.id, role: 'assistant', content: reply.text,
      provider: reply.provider, model: reply.model, metadata: {},
    });
    if (saveReplyError) {
      console.error('[ai-chat] assistant message insert failed', { code: saveReplyError.code, message: saveReplyError.message });
      return NextResponse.json({ error: 'assistant_save_failed', reply: reply.text }, { status: 502 });
    }
    const { error: updateError } = await supabase.from('conversations').update({
      provider: reply.provider, model: reply.model, last_message_at: new Date().toISOString(),
    }).eq('id', conversationId).eq('user_id', user.id);
    if (updateError) console.error('[ai-chat] conversation timestamp update failed', { code: updateError.code, message: updateError.message });
    return NextResponse.json({ reply: reply.text, provider: reply.provider, model: reply.model });
  } catch (error) {
    const code = error instanceof Error ? error.message : 'AI_REQUEST_FAILED';
    const safeCode = code.startsWith('LOCAL_AI_UNAVAILABLE:') ? 'LOCAL_AI_UNAVAILABLE' :
      ['LOCAL_AI_NOT_CONFIGURED','LOCAL_LLM_DISABLED','AI_PROVIDER_NOT_CONFIGURED'].includes(code) ? 'LOCAL_AI_NOT_CONFIGURED' : 'AI_REQUEST_FAILED';
    return NextResponse.json({ error: safeCode, messageSaved: true }, { status: safeCode === 'AI_REQUEST_FAILED' ? 502 : 503 });
  }
}
