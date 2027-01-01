import Link from 'next/link';
import { ArrowRight } from 'lucide-react';
import CookieSettingsLink from '@/components/legal/CookieSettingsLink';
import { LEGAL_LINKS } from '@/components/legal/LegalPage';
import { SERVICES } from '@/lib/services';

/** Pie de la web pública: cierre, enlaces y textos legales en una tarjeta de cristal. */
export default function SiteFooter({ businessName }: { businessName: string }) {
  const link = 'inline-flex items-center min-h-8 text-left hover:text-[var(--accent)] transition-colors cursor-pointer';
  const web = [
    { href: '/#sistema', label: 'Cómo funciona' },
    { href: '/#ejemplos', label: 'Anuncios' },
    { href: '/#preguntas', label: 'Preguntas' },
    { href: '/#contacto', label: 'Contacto' },
  ];

  return (
    <footer className="g-wrap relative z-[2] pt-10 pb-4">
      <div className="glass p-6 sm:p-9 lg:p-11">
        <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-6 pb-9 border-b border-[var(--glass-line)]">
          <p className="g-title">¿Montamos tu sistema?</p>
          <Link href="/#analisis" className="btn-main w-full sm:w-fit shrink-0">
            Pide tu análisis gratis <ArrowRight className="w-4 h-4" aria-hidden="true" />
          </Link>
        </div>

        <div className="grid grid-cols-2 md:grid-cols-3 gap-8 py-9 text-[15px] text-[var(--soft)]">
          <nav aria-label="Servicios">
            <h2 className="mb-2 font-semibold text-[var(--text)]">Servicios</h2>
            <ul>{SERVICES.map((s) => <li key={s.id}><Link href={`/#${s.id}`} className={link}>{s.title}</Link></li>)}</ul>
          </nav>
          <nav aria-label="Web">
            <h2 className="mb-2 font-semibold text-[var(--text)]">Myofia</h2>
            <ul>{web.map((l) => <li key={l.href}><Link href={l.href} className={link}>{l.label}</Link></li>)}</ul>
          </nav>
          <nav aria-label="Legal">
            <h2 className="mb-2 font-semibold text-[var(--text)]">Legal</h2>
            <ul>
              {LEGAL_LINKS.map((l) => <li key={l.href}><Link href={l.href} className={link}>{l.label}</Link></li>)}
              <li><CookieSettingsLink className={link} /></li>
            </ul>
          </nav>
        </div>

        <div className="pt-6 border-t border-[var(--glass-line)] flex flex-wrap items-center justify-between gap-3 text-sm text-[var(--soft)]">
          <p>© {new Date().getFullYear()} {businessName}. Todos los derechos reservados.</p>
          <Link href="/auth" className={link}>Acceso equipo</Link>
        </div>
      </div>
    </footer>
  );
}
