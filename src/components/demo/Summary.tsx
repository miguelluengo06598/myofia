'use client';

import dynamic from 'next/dynamic';
import type { FormDemo } from '@/components/analisis/AnalisisForm';
import { companyOf } from '@/lib/demo/config';
import { sectorOf } from '@/lib/demo/sectors';
import { reportOf, type Demo } from './state';
import { Done, Heading } from './ui';

const AnalisisForm = dynamic(() => import('@/components/analisis/AnalisisForm'));

/** Fase 7. Solo se enumera lo que se ha hecho de verdad en la demo; el formulario real va justo al lado. */
export default function Summary({ demo, focus, booking, whatsapp }: { demo: Demo; focus: boolean; booking: string | null; whatsapp: string | null }) {
  const c = demo.config;
  const did = [
    demo.seen.includes('anuncio') && 'Anuncio visualizado',
    demo.leadSent && 'Contacto generado',
    demo.messages > 0 && 'Conversación iniciada',
    (demo.facts?.stage ?? 0) >= 2 && 'Oportunidad cualificada',
    demo.booking && 'Cita reservada',
    demo.seen.includes('crm') && 'CRM actualizado',
  ].filter((x): x is string => !!x);
  // La empresa de ejemplo nunca pasa al formulario
  const own: FormDemo['own'] = c && !demo.example && c.company ? { company: c.company, sector: sectorOf(c.sector).form, sectorLabel: sectorOf(c.sector).label } : null;

  return (
    <div className="dm-split dm-split--end">
      <div className="dm-copy">
        {did.length ? (
          <>
            <Heading title={`Así podría funcionar ${c ? companyOf(c) : 'tu empresa'}.`} text="Acabas de experimentar cómo conectamos publicidad, inteligencia artificial y gestión comercial." focus={focus} />
            <ol className="dm-line">{did.map((d, i) => <li key={d} style={{ animationDelay: `${0.15 + i * 0.12}s` }}><Done>{d}</Done></li>)}</ol>
            <p className="dm-now">Ahora podemos diseñar este sistema para tu empresa.</p>
          </>
        ) : <Heading title="Diseñemos este sistema para tu empresa." text="Puedes volver a la demo cuando quieras: lo que escribas aquí se conserva." focus={focus} />}
      </div>
      <div className="dm-real">
        <h2 className="dm-real__title">Vamos a hacerlo realidad.</h2>
        <p className="g-soft">{demo.example ? 'Cuéntanos cómo es tu empresa de verdad y prepararemos una propuesta personalizada.' : 'Cuéntanos qué necesitas y prepararemos una propuesta personalizada para tu empresa.'}</p>
        <AnalisisForm booking={booking} whatsapp={whatsapp} demo={{ own, report: () => reportOf(demo), submitLabel: 'Quiero mi propuesta personalizada' }} />
      </div>
    </div>
  );
}
