'use client';

import { useEffect, useRef, useState } from 'react';
import { CalendarCheck, Check, Megaphone, MessageCircle, Pause, Play, SquareKanban, type LucideIcon } from 'lucide-react';

/** Momento de la escena, en segundos, en que entra cada pieza. */
const at = (s: number): React.CSSProperties => ({ animationDelay: `${s}s` });

const PATH: [LucideIcon, string, string][] = [
  [Megaphone, 'Anuncio', 'Un mensaje para cada tipo de cliente'],
  [MessageCircle, 'Conversación', 'Preguntas para saber si encaja'],
  [CalendarCheck, 'Visita', 'Se propone día y hora'],
  [SquareKanban, 'Seguimiento', 'Cada propuesta con su próximo paso'],
];

/** Mensaje del asistente: primero «escribiendo», después el texto. */
const Reply = ({ s, children }: { s: number; children: React.ReactNode }) => (
  <div className="az-swap">
    <p className="az-msg az-typing az-blink" style={at(s)} aria-hidden="true"><i /><i /><i /></p>
    <p className="az-msg az-pop" style={at(s + 0.75)}>{children}</p>
  </div>
);

/** Una escena por fase, con la misma empresa de ejemplo. Van rotuladas y sin cifras de resultados. */
const PHASES = [
  {
    title: 'Entendemos tu negocio',
    text: 'Analizamos tu modelo comercial, tu cliente ideal, tus objetivos y tu proceso de venta actual.',
    demo: (
      <dl className="az-brief">
        {[['Qué vendes', 'Reformas integrales de vivienda'], ['Cliente ideal', 'Propietarios que quieren reformar toda la casa'], ['Cómo vendes hoy', 'Visita, presupuesto y seguimiento por teléfono'], ['Objetivo', 'Más visitas con proyectos que encajen']].map(([k, v], i) => (
          <div key={k} className="az-pop" style={at(i * 0.75)}><dt>{k}</dt><dd className="az-write" style={at(i * 0.75 + 0.2)}>{v}</dd></div>
        ))}
      </dl>
    ),
  },
  {
    title: 'Diseñamos tu estrategia',
    text: 'Definimos los canales de captación, los mensajes y el recorrido comercial de tus clientes.',
    demo: (
      <ol className="az-path">
        {PATH.map(([Icon, k, v], i) => (
          <li key={k}>
            <span className="az-node" style={at(i * 0.8)}><Icon aria-hidden="true" /></span>
            {i < PATH.length - 1 && <i className="az-line" style={at(i * 0.8 + 0.3)} aria-hidden="true" />}
            <div className="az-pop" style={at(i * 0.8 + 0.1)}><strong>{k}</strong><p>{v}</p></div>
          </li>
        ))}
      </ol>
    ),
  },
  {
    title: 'Creamos tus anuncios',
    note: 'Anuncios creados con IA',
    text: 'Producimos vídeos publicitarios y creatividades con inteligencia artificial adaptados a tu marca.',
    demo: (
      <div className="az-shots">
        {['caducado', 'clinica', 'podcast'].map((id, i) => (
          <div key={id} className="az-deal" style={{ ...at(i * 0.18), '--from': `${(1 - i) * 100}%`, '--tilt': `${(i - 1) * 9}deg` } as React.CSSProperties}>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img className="az-focus" style={at(1.3 + i * 1.1)} src={`/media/${id}-400.webp`} alt="" width={400} height={711} loading="lazy" decoding="async" />
          </div>
        ))}
      </div>
    ),
  },
  {
    title: 'Activamos la captación',
    text: 'Configuramos y optimizamos campañas publicitarias orientadas a generar oportunidades comerciales.',
    demo: (
      <div className="az-campaign">
        <div className="az-campaign__name">Reformas integrales <span className="az-swap"><span className="az-draft" style={at(3.4)}>Preparando</span><span className="az-live" style={at(3.5)}>Activa</span></span></div>
        <ul>
          {['Zona y público definidos', 'Tres anuncios para comparar', 'Preguntas antes de pedir el teléfono', 'Medición conectada con el CRM'].map((t, i) => (
            <li key={t}>{t}<i className="az-switch" style={at(0.6 + i * 0.7)} aria-hidden="true"><b style={at(0.6 + i * 0.7)} /></i></li>
          ))}
        </ul>
      </div>
    ),
  },
  {
    title: 'Automatizamos el seguimiento',
    text: 'Conectamos las campañas con tu CRM, WhatsApp y las herramientas de tu empresa.',
    demo: (
      <div className="space-y-2.5">
        <Reply s={0}>Hola, Marta. ¿Qué te gustaría reformar?</Reply>
        <p className="az-msg az-msg--lead az-pop" style={at(1.5)}>Toda la casa, queremos empezar en primavera</p>
        <Reply s={2.1}>¿Te viene bien una visita el martes por la tarde?</Reply>
        <div className="az-board az-pop" style={at(3.3)}>
          <span>Nuevo</span><span>Visita</span><span>Propuesta</span>
          <strong style={at(4)}><Check aria-hidden="true" />Marta</strong>
        </div>
      </div>
    ),
  },
  {
    title: 'Medimos y optimizamos',
    text: 'Analizamos los resultados y ajustamos la estrategia para mejorar el rendimiento comercial.',
    demo: (
      <div>
        <ol className="az-funnel">
          {([['Contactos', 100], ['Encajan', 64], ['Visitas', 40], ['Clientes', 18]] as const).map(([k, w], i) => (
            <li key={k} className="az-pop" style={at(i * 0.5)}><span>{k}</span><i><b style={{ width: `${w}%`, ...at(i * 0.5 + 0.15) }} /></i></li>
          ))}
        </ol>
        <p className="az-pop az-synced" style={at(2.8)}><Check aria-hidden="true" />Siguiente ajuste: reforzar el anuncio que trae más visitas</p>
      </div>
    ),
  },
];

/**
 * Las seis fases. En pantallas grandes avanzan solas con la escena al lado; elegir una detiene el avance.
 * En el móvil es un acordeón y no avanza, para no mover la página mientras se lee.
 * El reloj es la animación de la barra: el CSS la para fuera de la vista, con el ratón o el teclado encima, o en pausa.
 */
export default function Method() {
  const [open, setOpen] = useState(0);
  const [auto, setAuto] = useState(true);
  const [seen, setSeen] = useState(true); // sin JavaScript las escenas se ven igual
  const stage = useRef<HTMLDivElement>(null);

  useEffect(() => { if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) setAuto(false); }, []);

  useEffect(() => {
    const el = stage.current;
    if (!el || typeof IntersectionObserver === 'undefined') return;
    const io = new IntersectionObserver(([e]) => setSeen(e.isIntersecting), { threshold: 0.3 });
    io.observe(el);
    return () => io.disconnect();
  }, [open]);

  const choose = (i: number) => {
    setAuto(false);
    setOpen(open === i && window.matchMedia('(max-width: 1023px)').matches ? -1 : i);
  };

  return (
    <>
      <ol className="az-method" data-seen={seen} data-auto={auto}>
        {PHASES.map((p, i) => {
          const on = open === i;
          return (
            <li key={p.title} data-on={on}>
              {on && auto && <span className="az-method__bar" aria-hidden="true" onAnimationEnd={() => setOpen((i + 1) % PHASES.length)} />}
              <h3>
                <button type="button" id={`fase-${i}`} aria-expanded={on} aria-controls={`fase-${i}-texto`} onClick={() => choose(i)}>
                  <span className="az-num" aria-hidden="true">0{i + 1}</span>{p.title}<i aria-hidden="true" />
                </button>
              </h3>
              <div id={`fase-${i}-texto`} role="region" aria-labelledby={`fase-${i}`} className="az-fold">
                <div>
                  <p className="az-method__text">{p.text}</p>
                  {on && (
                    <div ref={stage} className="az-stage">
                      <p className="az-stage__note">{p.note ?? 'Ejemplo: una empresa de reformas'}</p>
                      <div className="az-stage__body">{p.demo}</div>
                    </div>
                  )}
                </div>
              </div>
            </li>
          );
        })}
      </ol>
      <button type="button" className="az-round az-method__pause" onClick={() => setAuto((a) => !a)} aria-label={auto ? 'Pausar el avance de las fases' : 'Reproducir las fases'}>
        {auto ? <Pause aria-hidden="true" /> : <Play aria-hidden="true" />}
      </button>
    </>
  );
}
