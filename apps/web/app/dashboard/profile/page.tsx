import { redirect } from 'next/navigation';
import { createSupabaseServerClient } from '../../../lib/supabase/server';
import { updateProfile, updatePreferences, addLearningGoal } from '../../actions/profile';

export default async function ProfilePage({ searchParams }: { searchParams: Promise<{ saved?: string; error?: string }> }) {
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
  const { data: { user }, error: authError } = await supabase.auth.getUser();
  if (authError || !user) redirect('/login');
  const { data: profile, error: profileError } = await supabase.from('profiles').select('display_name,preferences,locale,timezone').eq('id',user.id).maybeSingle();
  if (profileError) console.error('[profile-page] load failed', { code: profileError.code, message: profileError.message });
  const preferences = (profile?.preferences ?? {}) as Record<string, any>;
  const profileData = (preferences.profile ?? {}) as Record<string, any>;
  const prefs = preferences;
  const goals = Array.isArray(preferences.learningGoals) ? preferences.learningGoals as Array<{id:string;title:string;domain:string;status:string}> : [];
  const params = await searchParams;
  const accessibility = (prefs.accessibility ?? {}) as Record<string, unknown>;
  const communication = (prefs.communication ?? {}) as Record<string, unknown>;
  return <main className="dashboard-shell"><header><a href="/dashboard">← Mi espacio</a><p className="eyebrow">ONLY GENIUS / PERSONAL SPACE</p></header><section className="profile-layout"><p className="eyebrow">IDENTIDAD PERSONAL</p><h1>Mi espacio</h1><p className="muted">Administra tu perfil, preferencias, accesibilidad y objetivos de aprendizaje. Esta información es privada por defecto.</p>{params.saved && <p className="notice">Cambios guardados.</p>}{params.error && <p className="notice">No se pudieron guardar los cambios. Revisa los campos e inténtalo de nuevo.</p>}
  <section className="profile-card"><h2>Perfil personal</h2><form action={updateProfile} className="auth-form"><label>Nombre para mostrar<input name="displayName" required minLength={2} maxLength={80} defaultValue={profile?.display_name ?? String(user.user_metadata?.display_name ?? '')}/></label><label>Nombre de usuario<input name="handle" pattern="[A-Za-z0-9_]{3,30}" maxLength={30} defaultValue={profileData.handle ?? ''}/></label><label>Presentación breve<textarea name="bio" maxLength={280} rows={3} defaultValue={profileData.bio ?? ''}/></label><button type="submit">Guardar perfil</button></form></section>
  <section className="profile-card"><h2>Preferencias y accesibilidad</h2><form action={updatePreferences} className="auth-form"><label>Idioma<select name="locale" defaultValue={profile?.locale ?? prefs.locale ?? 'es-MX'}><option value="es-MX">Español</option><option value="en-US">English</option></select></label><label>Zona horaria<input name="timezone" maxLength={80} defaultValue={profile?.timezone ?? prefs.timezone ?? 'America/Hermosillo'}/></label><label>Tema<select name="theme" defaultValue={prefs.theme ?? 'dark'}><option value="dark">Oscuro</option><option value="light">Claro</option><option value="system">Sistema</option></select></label><label>Preferencia de aprendizaje<select name="learningStyle" defaultValue={String(communication.learningStyle ?? 'mixed')}><option value="mixed">Mixto / adaptable</option><option value="visual">Visual</option><option value="conversational">Conversacional</option><option value="practical">Práctico</option><option value="reading">Lectura</option></select></label><label>Visibilidad del perfil<select name="profileVisibility" defaultValue={String(communication.profileVisibility ?? 'private')}><option value="private">Privado</option><option value="community">Visible en comunidad</option></select></label><label className="check-label"><input type="checkbox" name="reducedMotion" defaultChecked={accessibility.reducedMotion === true}/> Reducir movimiento</label><label className="check-label"><input type="checkbox" name="captionsEnabled" defaultChecked={accessibility.captionsEnabled !== false}/> Preferir subtítulos</label><button type="submit">Guardar preferencias</button></form></section>
  <section className="profile-card"><h2>Mis objetivos de aprendizaje</h2><p className="muted">Define habilidades que quieras desarrollar. Son objetivos personales, no diagnósticos ni evaluaciones psicológicas.</p><form action={addLearningGoal} className="auth-form"><label>Objetivo<input name="title" required minLength={2} maxLength={120} placeholder="Ej. Aprender a poner límites con respeto"/></label><label>Área<select name="domain"><option value="communication">Comunicación</option><option value="personal_boundaries">Límites personales</option><option value="conflict_resolution">Resolución de conflictos</option><option value="critical_thinking">Pensamiento crítico</option><option value="professional">Habilidades profesionales</option><option value="other">Otra</option></select></label><button type="submit">Añadir objetivo</button></form><ul className="goal-list">{(goals ?? []).map(goal => <li key={goal.id}><strong>{goal.title}</strong><span>{goal.status === 'active' ? 'En progreso' : goal.status}</span></li>)}</ul></section>
  </section></main>;
}
