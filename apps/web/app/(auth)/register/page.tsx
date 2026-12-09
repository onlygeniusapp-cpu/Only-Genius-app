import Link from 'next/link';
import { signUp } from '../../actions/auth';

export default async function RegisterPage({ searchParams }: { searchParams: Promise<{ error?: string; message?: string }> }) {
  const params = await searchParams;
  return <main className="auth-shell"><section className="auth-card">
    <p className="eyebrow">ONLY GENIUS</p><h1>Crea tu cuenta</h1><p className="muted">Una identidad personal para todo el ecosistema.</p>
    {params.error && <p className="notice" role="alert">No fue posible completar el registro. Verifica los datos e inténtalo otra vez.</p>}
    {params.message === 'check_email' && <p className="notice" role="status">Revisa tu correo para completar la verificación antes de iniciar sesión.</p>}
    <form action={signUp} className="auth-form"><label>Nombre para mostrar<input name="displayName" autoComplete="name" required minLength={2} maxLength={80}/></label><label>Correo electrónico<input name="email" type="email" autoComplete="email" required maxLength={254}/></label><label>Contraseña<input name="password" type="password" autoComplete="new-password" required minLength={12} maxLength={256}/><small>Utiliza al menos 12 caracteres.</small></label><button type="submit">Crear cuenta</button></form>
    <p className="muted">¿Ya tienes cuenta? <Link href="/login">Iniciar sesión</Link></p>
  </section></main>;
}
