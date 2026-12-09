import Link from 'next/link';
import { signIn } from '../../actions/auth';

export default async function LoginPage({ searchParams }: { searchParams: Promise<{ error?: string }> }) {
  const params = await searchParams;
  return <main className="auth-shell"><section className="auth-card">
    <p className="eyebrow">ONLY GENIUS</p><h1>Bienvenido de nuevo</h1><p className="muted">Inicia sesión para continuar tu aprendizaje.</p>
    {params.error && <p className="notice" role="alert">No pudimos iniciar sesión. Revisa tus datos e inténtalo nuevamente.</p>}
    <form action={signIn} className="auth-form"><label>Correo electrónico<input name="email" type="email" autoComplete="email" required maxLength={254}/></label><label>Contraseña<input name="password" type="password" autoComplete="current-password" required maxLength={256}/></label><button type="submit">Iniciar sesión</button></form>
    <p className="muted">¿Aún no tienes cuenta? <Link href="/register">Crear cuenta</Link></p>
  </section></main>;
}
