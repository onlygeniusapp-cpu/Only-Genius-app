import { redirect } from 'next/navigation';

/** Route the public entry point into the authenticated product experience. */
export default function HomePage() {
  redirect('/dashboard/ai');
}
