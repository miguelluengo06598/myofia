'use client';

import { useEffect, useRef } from 'react';
import { Check } from 'lucide-react';
import { LEAD_NAME } from '@/lib/demo/config';
import { STAGES, type Facts } from '@/lib/demo/rules';
import type { Booking } from './state';

/** Titular de cada pantalla. Recibe el foco al llegar para que el lector de pantalla anuncie el cambio. */
export function Heading({ title, text, focus }: { title: string; text: string; focus: boolean }) {
  const ref = useRef<HTMLHeadingElement>(null);
  useEffect(() => { if (focus) ref.current?.focus({ preventScroll: true }); }, [focus]);
  return (
    <>
      <h1 ref={ref} tabIndex={-1} className="g-title dm-title">{title}</h1>
      <p className="dm-lead">{text}</p>
    </>
  );
}

/** Lleva la vista y el foco a lo que acaba de aparecer; al volver a la pantalla no hace nada. */
export function useReveal<T extends HTMLElement>(shown: boolean) {
  const ref = useRef<T>(null);
  const before = useRef(shown);
  useEffect(() => {
    if (shown && !before.current) { ref.current?.focus({ preventScroll: true }); ref.current?.scrollIntoView({ block: 'nearest' }); }
    before.current = shown;
  }, [shown]);
  return ref;
}

/** Etapas del contacto, de «Nuevo» a «Cita reservada». */
export function Stages({ stage }: { stage: number }) {
  return (
    <ol className="dm-stages" aria-label={`Estado: ${STAGES[stage]}`}>
      {STAGES.map((s, i) => <li key={s} data-on={i <= stage} aria-current={i === stage ? 'step' : undefined}><i style={{ transitionDelay: `${i * 0.14}s` }} aria-hidden="true" /><span>{s}</span></li>)}
    </ol>
  );
}

/** La ficha de la clienta ficticia: nace con el formulario y la acompaña hasta el CRM. */
export function LeadCard({ facts, booking, compact = false }: { facts: Facts; booking: Booking | null; compact?: boolean }) {
  const rows: [string, string][] = [
    ['Interés', facts.interest],
    ['Servicio', booking?.service ?? facts.service],
    ['Prefiere', booking ? `${booking.day}, ${booking.time}` : facts.preference === 'mañana' ? 'Por la mañana' : 'Por la tarde'],
    ['Siguiente paso', facts.next],
  ];
  return (
    <section className="dm-lead-card" data-compact={compact} aria-label={`Ficha de ${LEAD_NAME} en el CRM de demostración`}>
      <div className="dm-lead-card__top">
        <span className="dm-avatar" aria-hidden="true">{LEAD_NAME[0]}</span>
        <div className="min-w-0"><p className="font-semibold">{LEAD_NAME}</p><p className="dm-small">Instagram Ads</p></div>
        <span className="dm-fake">Datos ficticios</span>
      </div>
      <Stages stage={facts.stage} />
      <dl aria-live="polite">
        {rows.map(([k, v]) => <div key={k}><dt>{k}</dt><dd key={v} className="dm-change">{v}</dd></div>)}
      </dl>
    </section>
  );
}

export const Done = ({ children }: { children: React.ReactNode }) => <span className="dm-done"><Check aria-hidden="true" strokeWidth={3} />{children}</span>;
