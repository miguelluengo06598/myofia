import type { ReactNode } from 'react';
import Scene from '@/components/home/Scene';
import SiteNav from '@/components/home/SiteNav';
import SiteFooter from '@/components/home/SiteFooter';
import { LEGAL, isPending } from '@/lib/legal';

/** Un dato legal del titular; si falta, sale resaltado para que no pase desapercibido. */
export function Legal({ v }: { v: string }) {
  return isPending(v) ? <mark className="bg-yellow-300 text-black px-1 rounded">{v}</mark> : <>{v}</>;
}

export const LEGAL_LINKS = [
  { href: '/aviso-legal', label: 'Aviso legal' },
  { href: '/privacidad', label: 'Privacidad' },
  { href: '/cookies', label: 'Cookies' },
  { href: '/terminos', label: 'Términos y condiciones' },
];

export function H2({ children }: { children: ReactNode }) {
  return (
    <h2 className="text-xl font-semibold text-[#fff] mt-10 mb-3 pt-8 border-t border-[var(--glass-line)]">
      {children}
    </h2>
  );
}

export default function LegalPage({ title, children }: { title: string; children: ReactNode }) {
  return (
    <div className="home-root glass-site min-h-screen">
      <Scene />
      <SiteNav businessName={LEGAL.brand} items={LEGAL_LINKS.map((l) => ({ href: l.href, label: l.label.replace(' y condiciones', '') }))} />

      <main id="contenido" className="g-wrap relative z-[2] pt-28 md:pt-32">
          <article className="glass legal-text mx-auto max-w-4xl p-6 sm:p-10 lg:p-12 [&_p]:my-3.5 [&_ul]:list-disc [&_ul]:pl-6 [&_ul]:my-3.5 [&_li]:my-1.5 [&_table]:w-full [&_table]:text-sm [&_th]:text-left [&_th]:py-2.5 [&_th]:pr-3 [&_td]:py-2.5 [&_td]:pr-3 [&_td]:align-top [&_table]:block [&_table]:overflow-x-auto">
            <h1 className="g-title">{title}</h1>
            <p className="text-sm">Última actualización: {LEGAL.updated}</p>
            {children}
          </article>
      </main>

      <SiteFooter businessName={LEGAL.brand} />
    </div>
  );
}
