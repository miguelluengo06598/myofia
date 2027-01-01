'use client';

import { useState } from 'react';
import AdClip from './AdClip';

/**
 * Planes de ejemplo, uno por tipo de negocio. Describen la estrategia, nunca resultados.
 * `ad` es un anuncio de PORTFOLIO; su clip mudo de unos segundos es public/media/<ad>-clip.mp4.
 */
const PLANS = [
  { ad: 'restaurante', tab: 'Restaurante', title: 'El plan de un restaurante', goal: 'Llenar las mesas entre semana', who: 'Gente que vive o trabaja cerca', idea: 'Los platos recién hechos, contados en la mesa', then: 'El asistente reserva la mesa por WhatsApp' },
  { ad: 'clinica', tab: 'Clínica', title: 'El plan de una clínica', goal: 'Conseguir más primeras consultas', who: 'Personas que comparan tratamientos en su ciudad', idea: 'Una profesional resuelve la duda a cámara', then: 'El asistente propone hueco y agenda la visita' },
  { ad: 'ecommerce', tab: 'Tienda online', title: 'El plan de una tienda online', goal: 'Vender más el producto estrella', who: 'Personas que ya compran productos parecidos', idea: 'Alguien lo prueba en la calle, sin decorado', then: 'El asistente aclara dudas antes de la compra' },
  { ad: 'caducado', tab: 'Formación', title: 'El plan de una escuela', goal: 'Completar la próxima convocatoria', who: 'Profesionales que quieren ponerse al día', idea: 'Una escena que les suena: rompe con lo de antes', then: 'El asistente informa y agenda la llamada' },
] as const;

/** El plan cambia con el negocio, y con él su anuncio. */
export default function PlanStage() {
  const [now, setNow] = useState(0);
  const plan = PLANS[now];
  return (
    <div className="az-plan">
      <div className="az-plan__screen"><AdClip ad={plan.ad} /></div>
      <div className="az-plan__body">
        <div className="az-plan__tabs" role="group" aria-label="Ver el plan de ejemplo de otro negocio">
          {PLANS.map((p, i) => <button key={p.ad} type="button" aria-pressed={i === now} onClick={() => setNow(i)}>{p.tab}</button>)}
        </div>
        <p className="az-plan__title" aria-live="polite">{plan.title}</p>
        <dl key={plan.ad} className="az-plan__list">
          {[['Objetivo', plan.goal], ['A quién', plan.who], ['El anuncio', plan.idea], ['Cuando escribe', plan.then]].map(([k, v], i) => (
            <div key={k} style={{ animationDelay: `${0.15 + i * 0.12}s` }}><dt>{k}</dt><dd>{v}</dd></div>
          ))}
        </dl>
      </div>
    </div>
  );
}
