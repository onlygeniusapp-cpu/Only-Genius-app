import { redirect } from 'next/navigation';
import { createSupabaseServerClient } from '../../../lib/supabase/server';
import { createConversation } from './actions';

export default async function AiHomePage() {
  if (!process.env.NEXT_PUBLIC_SUPABASE_URL || !process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY) {
    return <main className="dashboard-shell"><section className="welcome"><p className="eyebrow">ONLY GENIUS · CONFIGURACIÓN INICIAL</p><h1>Conexión de datos pendiente</h1><p className="muted">Configura Supabase para habilitar conversaciones privadas.</p><a href="/">Volver al inicio</a></section></main>;
  }
  const supabase = await createSupabaseServerClient();
  const { data: { user }, error: authError } = await supabase.auth.getUser();
  if (authError || !user) redirect('/login');

  const { data: conversations, error } = await supabase.from('conversations')
    .select('id,title,updated_at,last_message_at,status')
    .eq('user_id', user.id).eq('status', 'active')
    .order('updated_at', { ascending: false }).limit(30);
  if (error) {
    console.error('[ai-home] conversations query failed', { code: error.code, message: error.message });
    return <main className="ai-shell"><header className="ai-header"><a href="/dashboard">← ONLY GENIUS</a><span className="eyebrow">GENIUS AI</span></header><section className="ai-home"><h1>No pudimos cargar tu historial</h1><p className="muted">Tu sesión sigue activa. El historial no se ha eliminado. Intenta actualizar la página.</p><form action={createConversation}><button type="submit">＋ Nueva conversación</button></form></section></main>;
  }
  return <main className="ai-shell">
    <header className="ai-header"><a href="/dashboard">← ONLY GENIUS</a><span className="eyebrow">GENIUS AI</span></header>
    <section className="ai-home"><p className="eyebrow">INTELIGENCIA · CONOCIMIENTO · RAZONAMIENTO</p><h1>¿Qué vamos a descubrir?</h1><p className="muted">Inicia una conversación. Tu historial permanece privado.</p>
      <form action={createConversation}><button type="submit">＋ Nueva conversación</button></form>
      <div className="conversation-list"><h2>Conversaciones recientes</h2>{(conversations ?? []).length ? conversations!.map((item) => <a className="conversation-row" href={`/dashboard/ai/${item.id}`} key={item.id}><span>{item.title}</span><small>{item.last_message_at ? new Date(item.last_message_at).toLocaleString('es-MX') : 'Sin mensajes'}</small></a>) : <p className="muted">Todavía no tienes conversaciones.</p>}</div>
    </section>
  </main>;
}
