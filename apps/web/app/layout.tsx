import type { ReactNode } from 'react';
import './globals.css';
export const metadata = { title: 'ONLY GENIUS', description: 'Plataforma de aprendizaje, investigación y conocimiento.' };
export default function RootLayout({ children }: { children: ReactNode }) {
  return <html lang="es"><body>{children}</body></html>;
}
