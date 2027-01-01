import Link from 'next/link';
import Scene from '@/components/home/Scene';
import { ArrowLeft } from 'lucide-react';
import KineticWordmark from '@/components/home/KineticWordmark';

/** Marco de las páginas de acceso (entrar, crear contraseña, invitaciones, errores): una tarjeta de cristal sobre la escena de la web. */
export default function AuthShell({ businessName = 'myofia', children }: { businessName?: string; children: React.ReactNode }) {
  return (
    <div className="home-root glass-site min-h-screen flex flex-col">
      <Scene />
      <header className="g-wrap pt-5 flex items-center justify-between gap-4">
        <Link href="/" aria-label={`${businessName}, ir a la web`}>
          <KineticWordmark name={businessName} className="text-xl" />
        </Link>
        <Link href="/" className="btn-glass btn-compact">
          <ArrowLeft className="w-4 h-4" aria-hidden="true" /> Volver a la web
        </Link>
      </header>
      <main id="contenido" className="flex-1 grid place-items-center px-4 py-10">
        <div className="glass auth-panel w-full max-w-md p-6 sm:p-9">{children}</div>
      </main>
    </div>
  );
}
