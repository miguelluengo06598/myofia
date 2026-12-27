'use client';

import { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { ArrowRight, ChevronDown, Menu, X } from 'lucide-react';
import { SERVICES } from '@/lib/services';
import KineticWordmark from './KineticWordmark';

type Item = { href: string; label: string };

const HOME_ITEMS: Item[] = [
  { href: '/#sistema', label: 'Cómo funciona' },
  { href: '/#metodo', label: 'Paso a paso' },
  { href: '/#ejemplos', label: 'Anuncios' },
  { href: '/#preguntas', label: 'Preguntas' },
];

/** Barra de cristal siempre visible: desplegable de servicios en escritorio y menú completo en móvil. */
export default function SiteNav({ businessName, items }: { businessName: string; items?: Item[] }) {
  const [open, setOpen] = useState<'servicios' | 'menu' | null>(null);
  const ref = useRef<HTMLElement>(null);
  const servicesBtn = useRef<HTMLButtonElement>(null);
  const menuBtn = useRef<HTMLButtonElement>(null);
  const links = items ?? HOME_ITEMS;
  const close = () => setOpen(null);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== 'Escape') return;
      setOpen(null);
      (open === 'menu' ? menuBtn : servicesBtn).current?.focus();
    };
    const outside = (e: Event) => {
      if (!ref.current?.contains(e.target as Node)) setOpen(null);
    };
    document.addEventListener('keydown', onKey);
    document.addEventListener('pointerdown', outside);
    document.addEventListener('focusin', outside);
    // El desplegable se cierra al bajar; el menú de móvil no, porque tiene su propio scroll
    const from = window.scrollY;
    const onScroll = () => {
      if (open === 'servicios' && Math.abs(window.scrollY - from) > 120) setOpen(null);
    };
    window.addEventListener('scroll', onScroll, { passive: true });
    // Al cambiar de tamaño, el panel abierto puede no tener ya su botón a la vista
    const wide = window.matchMedia('(min-width: 1024px)');
    wide.addEventListener('change', close);
    return () => {
      window.removeEventListener('scroll', onScroll);
      document.removeEventListener('keydown', onKey);
      document.removeEventListener('pointerdown', outside);
      document.removeEventListener('focusin', outside);
      wide.removeEventListener('change', close);
    };
  }, [open]);

  return (
    <header ref={ref} className="gnav">
      <div className="glass gnav__bar">
        <Link href="/" aria-label={`${businessName}, inicio`} onClick={close} className="rounded-full">
          <KineticWordmark name={businessName} className="text-lg" />
        </Link>

        <nav aria-label="Principal" className="hidden lg:block mx-auto">
          <ul className="flex items-center gap-0.5">
            {!items && (
              <li>
                <button
                  ref={servicesBtn}
                  type="button"
                  className="gnav__link"
                  aria-expanded={open === 'servicios'}
                  aria-controls="nav-servicios"
                  onClick={() => setOpen(open === 'servicios' ? null : 'servicios')}
                >
                  Servicios
                  <ChevronDown className={`w-3.5 h-3.5 transition-transform motion-reduce:transition-none ${open === 'servicios' ? 'rotate-180' : ''}`} aria-hidden="true" />
                </button>
              </li>
            )}
            {links.map((it) => (
              <li key={it.href}><Link href={it.href} className="gnav__link" onClick={close}>{it.label}</Link></li>
            ))}
          </ul>
        </nav>

        <div className="ml-auto lg:ml-0 flex items-center gap-1.5">
          <Link href="/auth" className="gnav__link !hidden sm:!inline-flex" onClick={close}>Acceder</Link>
          <Link href="/#analisis" className="btn-main btn-compact" onClick={close}>Análisis gratis</Link>
          <button
            ref={menuBtn}
            type="button"
            className="lg:hidden grid place-items-center w-11 h-11 rounded-full cursor-pointer hover:bg-[rgba(236,242,224,0.1)]"
            aria-label={open === 'menu' ? 'Cerrar menú' : 'Abrir menú'}
            aria-expanded={open === 'menu'}
            aria-controls="nav-menu"
            onClick={() => setOpen(open === 'menu' ? null : 'menu')}
          >
            {open === 'menu' ? <X className="w-5 h-5" aria-hidden="true" /> : <Menu className="w-5 h-5" aria-hidden="true" />}
          </button>
        </div>
      </div>

      {!items && (
        <div id="nav-servicios" hidden={open !== 'servicios'} className="glass gnav__panel p-3">
          <ul className="grid grid-cols-4 gap-1">
            {SERVICES.map(({ id, icon: Icon, title, short }) => (
              <li key={id}>
                <Link href={`/#${id}`} className="gnav__card h-full" onClick={close}>
                  <Icon className="w-6 h-6 text-[var(--lime)]" aria-hidden="true" />
                  <span className="block mt-4 font-semibold">{title}</span>
                  <span className="block mt-1 text-sm g-soft">{short}</span>
                </Link>
              </li>
            ))}
          </ul>
          <div className="mt-2 pt-3 pb-1 px-4 border-t border-[var(--glass-line)] flex items-center justify-between gap-4 text-sm">
            <p className="g-soft">Todo junto forma un solo sistema: entregado montado o gestionado cada mes.</p>
            <Link href="/#servicios" className="inline-flex items-center gap-2 font-semibold min-h-10 shrink-0 hover:text-[var(--lime)]" onClick={close}>
              Ver los servicios <ArrowRight className="w-4 h-4" aria-hidden="true" />
            </Link>
          </div>
        </div>
      )}

      <nav id="nav-menu" aria-label="Menú" hidden={open !== 'menu'} className="glass gnav__panel lg:!hidden p-3 max-h-[calc(100dvh-96px)] overflow-y-auto overscroll-contain">
        {!items && (
          <ul className="pb-2 mb-2 border-b border-[var(--glass-line)]">
            {SERVICES.map(({ id, icon: Icon, title }) => (
              <li key={id}>
                <Link href={`/#${id}`} className="flex items-center gap-3 min-h-12 px-3 rounded-xl font-medium hover:bg-[rgba(236,242,224,0.08)]" onClick={close}>
                  <Icon className="w-5 h-5 text-[var(--lime)]" aria-hidden="true" /> {title}
                </Link>
              </li>
            ))}
          </ul>
        )}
        <ul>
          {[...links, { href: '/#contacto', label: 'Contacto' }, { href: '/auth', label: 'Acceder' }].map((it) => (
            <li key={it.href}>
              <Link href={it.href} className="flex items-center min-h-12 px-3 rounded-xl hover:bg-[rgba(236,242,224,0.08)]" onClick={close}>{it.label}</Link>
            </li>
          ))}
        </ul>
      </nav>
    </header>
  );
}
