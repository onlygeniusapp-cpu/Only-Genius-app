import { notFound, redirect } from 'next/navigation';
import { createSupabaseServerClient } from '../../../../lib/supabase/server';
import ChatClient from './chat-client';

export default async function ConversationPage({ params }: { params: Promise<{ conversationId: string }> }) {
  const { conversationId } = await params;
  if (!/^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(conversationId)) notFound();
  if (!process.env.NEXT_PUBLIC_SUPABASE_URL || !process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY) redirect('/login');
  const supabase = await createSupabaseServerClient();
  const { data: { user }, error: authError } = await supabase.auth.getUser();
  if (authError || !user) redirect('/login');

  const { data: conversation, error: conversationError } = await supabase.from('conversations')
    .select('id,title,status').eq('id', conversationId).eq('user_id', user.id).maybeSingle();
  if (conversationError) {
    console.error('[conversation-page] load failed', { code: conversationError.code, message: conversationError.message });
    return <main className="chat-shell"><header className="chat-header"><a href="/dashboard/ai">← Conversaciones</a></header><section className="chat-transcript"><h1>No pudimos cargar esta conversación</h1><p>La conversación no se ha eliminado. Hay un problema temporal al consultar tus datos.</p></section></main>;
  }
  if (!conversation || conversation.status !== 'active') notFound();

  const { data: messages, error: messagesError } = await supabase.from('messages')
    .select('id,role,content,created_at').eq('conversation_id', conversationId).eq('user_id', user.id)
    .order('created_at', { ascending: true }).limit(100);
  if (messagesError) {
    console.error('[conversation-page] messages load failed', { code: messagesError.code, message: messagesError.message });
    return <main className="chat-shell"><header className="chat-header"><a href="/dashboard/ai">← Conversaciones</a></header><section className="chat-transcript"><h1>No pudimos cargar el historial</h1><p>La conversación existe, pero falló la lectura de sus mensajes.</p></section></main>;
  }
  return <ChatClient conversationId={conversation.id} title={conversation.title} initialMessages={(messages ?? []).map((m) => ({ id: m.id, role: m.role === 'assistant' ? 'assistant' as const : 'user' as const, content: m.content, status: 'complete' }))} />;
}
