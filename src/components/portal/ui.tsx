'use client';

import Link from 'next/link';
import { cn } from '@/lib/utils';

/** Página del panel: cabecera (título + acciones) fija y contenido con scroll, con el mismo ancho y márgenes en todas. */
export function Page({ title, subtitle, actions, tabs, children, width = 'max-w-[1240px]' }: {
  title: string;
  subtitle?: string;
  actions?: React.ReactNode;
  /** Pestañas de la pantalla: quedan fijas bajo el título */
  tabs?: React.ReactNode;
  children: React.ReactNode;
  width?: string;
}) {
  return (
    <div className="flex-1 min-w-0 min-h-0 flex flex-col overflow-hidden">
      <header className="flex-shrink-0 px-4 md:px-8 pt-5 md:pt-7 pb-4">
        <div className={cn('w-full flex items-center justify-between gap-3', width)}>
          <div className="min-w-0">
            <h1 className="text-[22px] md:text-[28px] leading-tight">{title}</h1>
            {subtitle && <p className="text-sm text-white/70 mt-1.5">{subtitle}</p>}
          </div>
          {actions && <div className="flex items-center gap-2 shrink-0">{actions}</div>}
        </div>
        {tabs && <div className={cn('mt-3', width)}>{tabs}</div>}
      </header>
      <div className="flex-1 overflow-y-auto overscroll-contain px-4 md:px-8 pb-10 pt-1">
        <div className={cn('space-y-5', width)}>{children}</div>
      </div>
    </div>
  );
}

/** Pestañas de una pantalla. */
export function Tabs<T extends string>({ value, onChange, items, label }: { value: T; onChange: (v: NoInfer<T>) => void; items: { id: NoInfer<T>; label: string; count?: number }[]; label: string }) {
  return (
    <div className="pn-tabs" role="tablist" aria-label={label}>
      {items.map((t) => (
        <button key={t.id} type="button" role="tab" aria-selected={value === t.id} onClick={() => onChange(t.id)} className="pn-tab">
          {t.label}{t.count ? <span className="ml-1.5 text-white/60 tabular-nums">{t.count}</span> : null}
        </button>
      ))}
    </div>
  );
}

/** Bloque con título, explicación y enlace opcionales. */
export function Panel({ title, text, action, children, className }: { title?: string; text?: string; action?: { label: string; href: string }; children?: React.ReactNode; className?: string }) {
  return (
    <section className={cn('card-liquid p-4 md:p-6 min-w-0', className)}>
      {title && (
        <div className="mb-4">
          <div className="flex items-baseline justify-between gap-3">
            <h2 className="text-[17px] font-semibold">{title}</h2>
            {action && <Link href={action.href} className="text-sm text-white/75 underline underline-offset-4 decoration-white/30 hover:text-[var(--signal)] shrink-0">{action.label}</Link>}
          </div>
          {text && <p className="text-sm text-white/70 mt-1 max-w-2xl">{text}</p>}
        </div>
      )}
      {children}
    </section>
  );
}

export function Skeleton({ className }: { className?: string }) {
  return <div className={cn('pn-skeleton', className)} aria-hidden="true" />;
}

/** Zona sin datos: dice qué aparecerá aquí y, si procede, qué hacer. */
export function EmptyState({ icon, title, text, action }: { icon?: React.ReactNode; title: string; text?: string; action?: React.ReactNode }) {
  return (
    <div className="py-8 px-4 flex flex-col items-center text-center">
      {icon && <span className="mb-3 text-white/60" aria-hidden="true">{icon}</span>}
      <h3 className="text-base font-semibold">{title}</h3>
      {text && <p className="text-sm text-white/70 max-w-sm mt-1">{text}</p>}
      {action && <div className="mt-4">{action}</div>}
    </div>
  );
}

export type Msg = { ok: boolean; text: string } | null;

/** Resultado de guardar algo. */
export function Notice({ msg }: { msg: Msg }) {
  return <p role="status" className={cn('text-sm', !msg && 'sr-only', msg?.ok ? 'text-[var(--signal)]' : 'text-red-300')}>{msg?.text}</p>;
}
