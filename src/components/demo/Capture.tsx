'use client';

import { BellRing, Check } from 'lucide-react';
import { companyOf, LEAD_NAME, serviceOf, type DemoConfig } from '@/lib/demo/config';
import type { Facts } from '@/lib/demo/rules';
import { Heading, LeadCard, useReveal } from './ui';

/** Fase 3. El formulario del anuncio con datos inventados. No sale del navegador. */
export default function Capture({ config, facts, sent, focus, onSend }: { config: DemoConfig; facts: Facts; sent: boolean; focus: boolean; onSend: () => void }) {
  const arrival = useReveal<HTMLDivElement>(sent);
  return (
    <div className="dm-split">
      <div className="dm-copy">
        <Heading title="Tu cliente deja sus datos en segundos." text={sent ? 'La solicitud ya está en tu CRM, con su origen y lo que necesita. Nadie ha tenido que copiarla.' : `Eres ${LEAD_NAME} y acabas de tocar el anuncio. El formulario ya está relleno con datos inventados: envíalo.`} focus={focus} />
        {sent && (
          <div ref={arrival} tabIndex={-1} className="dm-arrival">
            <p className="dm-notice" role="status"><BellRing aria-hidden="true" /><span><strong>Nuevo contacto recibido</strong><small>{companyOf(config)}, ahora mismo</small></span></p>
            <LeadCard facts={facts} booking={null} />
          </div>
        )}
      </div>
      <div className="dm-view" data-sent={sent}>
        <div className="dm-phone dm-phone--form" data-sent={sent}>
          <p className="dm-phone__brand">{companyOf(config)}</p>
          <p className="dm-phone__title">Déjanos tus datos y te escribimos</p>
          <dl>
            {[['Nombre', LEAD_NAME], ['Servicio', serviceOf(config)], ['Disponibilidad', 'Por la tarde']].map(([k, v]) => <div key={k}><dt>{k}</dt><dd>{v}</dd></div>)}
          </dl>
          <p className="dm-small">Datos ficticios de la demostración</p>
          <button type="button" className="btn-main w-full" disabled={sent} onClick={onSend}>{sent ? <><Check className="w-4 h-4" aria-hidden="true" /> Solicitud enviada</> : 'Enviar solicitud'}</button>
        </div>
      </div>
    </div>
  );
}
