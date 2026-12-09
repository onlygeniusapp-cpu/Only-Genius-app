import { redirect } from 'next/navigation';
import { createSupabaseServerClient } from '../../lib/supabase/server';
import { signOut } from '../actions/auth';

export default async function DashboardPage() {
  if (!process.env.NEXT_PUBLIC_SUPABASE_URL || !process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY) {
    return <main className="dashboard-shell"><section className="welcome">
      <p className="eyebrow">ONLY GENIUS · CONFIGURACIÓN INICIAL</p>
      <h1>Conexión de datos pendiente</h1>
      <p className="muted">La plataforma está instalada. La autenticación, las conversaciones y el almacenamiento privado se habilitarán al conectar el proyecto propio de Supabase.</p>
      <p className="muted">No se utilizan credenciales ficticias ni se guardan conversaciones en un almacenamiento inseguro.</p>
      <a href="/">Volver al inicio</a>
    </section></main>;
  }
  const supabase = await createSupabaseServerClient();
  const { data: { user }, error } = await supabase.auth.getUser();
  if (error || !user) redirect('/login');
  const displayName = typeof user.user_metadata?.display_name === 'string' ? user.user_metadata.display_name : 'Usuario';
  return <main className="dashboard-shell"><header><p className="eyebrow">ONLY GENIUS</p><form action={signOut}><button className="secondary" type="submit">Cerrar sesión</button></form></header><section className="welcome"><p><a href="/dashboard/profile">Mi espacio personal y preferencias →</a></p><p className="muted">CUENTA PERSONAL</p><h1>Hola, {displayName}</h1><p className="muted">Tu identidad ya puede iniciar sesión en ONLY GENIUS. Los módulos se habilitarán cuando completen sus conexiones y verificaciones.</p><div className="module-grid"><article><h2>GENIUS AI</h2><p>Investiga, analiza, aprende y conversa con inteligencia artificial.</p><a href="/dashboard/ai">Abrir GENIUS AI →</a></article><article><h2>CAPACIDAD</h2><p>Aprende comunicación y habilidades para la vida.</p><span>En preparación</span></article><article><h2>ERUDITOS</h2><p>Practica conversaciones y habilidades con otras personas.</p><span>En preparación</span></article></div></section></main>;
}
