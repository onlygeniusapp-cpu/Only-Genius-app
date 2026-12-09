import { redirect } from 'next/navigation';

/**
 * ONLY GENIUS entry point.
 * The standalone HTML demo is intentionally not the product entry point.
 * Route visitors into the authenticated application; dashboard pages handle
 * missing Supabase configuration and unauthenticated sessions explicitly.
 */
export default function HomePage() {
  redirect('/dashboard/ai');
}
