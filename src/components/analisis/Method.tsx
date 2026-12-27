'use client';

import { useState } from 'react';
import { CalendarCheck, Check, Megaphone, MessageCircle, SquareKanban } from 'lucide-react';

const Msg = ({ lead, children }: { lead?: boolean; children: React.ReactNode }) => <p className={`az-msg ${lead ? 'az-msg--lead' : ''}`}>{children}</p>;

/** Una demostración por fase. Son ejemplos: van rotulados y sin cifras de resultados. */
const PHASES = [
  {
    title: 'Entendemos tu negocio',
    text: 'Analizamos tu modelo comercial, tu cliente ideal, tus objetivos y tu proceso de venta actual.',
    demo: (
      <dl className="az-brief">
        {[['Qué vendes', 'Reformas integrales de vivienda'], ['Cliente ideal', 'Propietarios que quieren reformar toda la casa'], ['Cómo vendes hoy', 'Visita, presupuesto y seguimiento por teléfono'], ['Objetivo', 'Más visitas con proyectos que encajen']].map(([k, v]) => <div key={k} className="az-pop"><dt>{k}</dt><dd>{v}</dd></div>)}
      </dl>
    ),
  },
  {
    title: 'Diseñamos tu estrategia',
    text: 'Definimos los canales de captación, los mensajes y el recorrido comercial de tus clientes.',
    demo: (
      <ol className="az-path">
        {[[Megaphone, 'Anuncio', 'Un mensaje para cada tipo de cliente'], [MessageCircle, 'Conversación', 'Preguntas para saber si encaja'], [CalendarCheck, 'Visita', 'Se propone día y hora'], [SquareKanban, 'Seguimiento', 'Cada propuesta con su próximo paso']].map(([Icon, k, v]) => {
          const I = Icon as typeof Megaphone;
          return <li key={k as string} className="az-pop"><span><I aria-hidden="true" /></span><div><strong>{k as string}</strong><p>{v as string}</p></div></li>;
        })}
      </ol>
    ),
  },
  {
    title: 'Creamos tus anuncios',
    text: 'Producimos vídeos publicitarios y creatividades con inteligencia artificial adaptados a tu marca.',
    demo: (
      <div className="az-shots">
        {['caducado', 'clinica', 'podcast'].map((id) => (
          // eslint-disable-next-line @next/next/no-img-element
          <img key={id} className="az-pop" src={`/media/${id}-400.webp`} alt="" width={400} height={711} loading="lazy" decoding="async" />
        ))}
      </div>
    ),
  },
  {
    title: 'Activamos la captación',
    text: 'Configuramos y optimizamos campañas publicitarias orientadas a generar oportunidades comerciales.',
    demo: (
      <div className="az-campaign">
        <p className="az-pop az-campaign__name">Reformas integrales <span>Activa</span></p>
        <ul>
          {['Zona y público definidos', 'Tres anuncios para comparar', 'Preguntas antes de pedir el teléfono', 'Medición conectada con el CRM'].map((t) => <li key={t} className="az-pop"><Check aria-hidden="true" />{t}</li>)}
        </ul>
      </div>
    ),
  },
  {
    title: 'Automatizamos el seguimiento',
    text: 'Conectamos las campañas con tu CRM, WhatsApp y las herramientas de tu empresa.',
    demo: (
      <div className="space-y-2.5">
        <div className="az-pop"><Msg>Hola, Marta. ¿Qué te gustaría reformar?</Msg></div>
        <div className="az-pop"><Msg lead>Toda la casa, queremos empezar en primavera</Msg></div>
        <div className="az-pop"><Msg>¿Te viene bien una visita el martes por la tarde?</Msg></div>
        <p className="az-pop az-synced"><Check aria-hidden="true" />Contacto guardado en el CRM y equipo avisado</p>
      </div>
    ),
  },
  {
    title: 'Medimos y optimizamos',
    text: 'Analizamos los resultados y ajustamos la estrategia para mejorar el rendimiento comercial.',
    demo: (
      <div>
        <ol className="az-funnel">
          {[['Contactos', 100], ['Encajan', 64], ['Visitas', 40], ['Clientes', 18]].map(([k, w]) => <li key={k}><span>{k}</span><i><b style={{ width: `${w}%` }} /></i></li>)}
        </ol>
        <p className="az-pop az-synced"><Check aria-hidden="true" />Siguiente ajuste: reforzar el anuncio que trae más visitas</p>
      </div>
    ),
  },
];

/** Las seis fases: índice con demostración al lado en pantallas grandes y acordeón en el móvil. */
export default function Method() {
  const [open, setOpen] = useState(0);
  return (
    <ol className="az-method" data-open={open >= 0}>
      {PHASES.map((p, i) => {
        const on = open === i;
        return (
          <li key={p.title} data-on={on}>
            <h3>
              <button
                type="button" id={`fase-${i}`} aria-expanded={on} aria-controls={`fase-${i}-texto`}
                onClick={() => setOpen(on && window.matchMedia('(max-width: 1023px)').matches ? -1 : i)}
              >
                <span className="az-num" aria-hidden="true">0{i + 1}</span>{p.title}<i aria-hidden="true" />
              </button>
            </h3>
            <div id={`fase-${i}-texto`} role="region" aria-labelledby={`fase-${i}`} hidden={!on}>
              <p className="az-method__text">{p.text}</p>
              <div className="az-stage">
                <p className="az-stage__note">Ejemplo</p>
                <div className="az-stage__body">{p.demo}</div>
              </div>
            </div>
          </li>
        );
      })}
    </ol>
  );
}
