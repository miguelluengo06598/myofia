'use client';

import { useEffect, useRef, useState } from 'react';
import { ArrowRight, Bot, CalendarCheck, Check, Pause, Play, RotateCcw, Search } from 'lucide-react';
import { track } from '@/lib/analisis/track';
import DemoLink from './DemoLink';
import { goToForm } from './goToForm';
import { prefillForm } from './shared';

/** Segundo de la escena en que entra cada pieza. */
const at = (s: number): React.CSSProperties => ({ animationDelay: `${s}s` });
const pop = (s: number) => ({ className: 'az-pop', style: at(s) });

const Reply = ({ s, children }: { s: number; children: React.ReactNode }) => (
  <div className="az-swap">
    <p className="az-msg az-typing az-blink" style={at(s)}><i /><i /><i /></p>
    <p className="az-msg az-pop" style={at(s + 0.75)}>{children}</p>
  </div>
);
const Lead = ({ s, children }: { s: number; children: React.ReactNode }) => <p className="az-msg az-msg--lead az-pop" style={at(s)}>{children}</p>;

const DAYS = ['Lun', 'Mar', 'Mié', 'Jue', 'Vie'];
const HOURS = ['10:00', '11:00', '12:00', '17:30'];
const TAKEN = ['0-0', '1-0', '1-1', '0-2', '2-1', '2-2', '3-0', '3-2', '4-1', '0-3', '2-3', '4-3'];

const PREP = 'Preparamos tu campaña';
const TRACKS: [string, number[]][] = [['Vídeo', [38, 26, 36]], ['Voz', [62, 30]], ['Subtítulos', [24, 34, 28]]];

/** Un capítulo por paso: una empresa inventada, desde el estudio previo hasta su primera cita. `seconds` incluye el tiempo de leerlo. */
const SCENES = [
  {
    title: 'Analizamos el mercado', text: 'Estudiamos qué buscan tus clientes y qué anuncia tu competencia.', time: PREP, seconds: 5.5,
    view: (
      <div className="az-card">
        <p className="az-card__title">Estudio de mercado <span>Clínica Marea</span></p>
        <p className="az-search"><Search /><span className="az-write" style={at(0.4)}>tratamiento facial Madrid</span></p>
        <div className="az-rivals">{[0, 1, 2, 3].map((i) => <div key={i} className="az-pop" style={at(1.1 + i * 0.12)}><i className="az-scan" style={at(1.7 + i * 0.35)} /><b /><b /></div>)}</div>
        <dl className="az-brief az-brief--tight">
          {[['Qué buscan', 'Resultados naturales'], ['Qué les frena', 'Esperar días a que les contesten'], ['Tu oportunidad', 'Responder al momento']].map(([k, v], i) => <div key={k} {...pop(2.4 + i * 0.6)}><dt>{k}</dt><dd>{v}</dd></div>)}
        </dl>
      </div>
    ),
  },
  {
    title: 'Planificamos los guiones', text: 'Cada anuncio nace de lo que hemos aprendido de tu cliente.', time: PREP, seconds: 6,
    view: (
      <div className="az-card">
        <div className="az-card__title">Guion del anuncio <span className="az-swap"><span className="az-draft" style={at(4.2)}>Borrador</span><span className="az-live" style={at(4.3)}>Aprobado</span></span></div>
        <dl className="az-script">
          {[['Gancho', '«¿Llevas días esperando a que te contesten?»'], ['Problema', 'Pides información y nadie te responde.'], ['Solución', 'En Clínica Marea te atendemos al momento.'], ['Cierre', 'Pide tu cita en un minuto.']].map(([k, v], i) => (
            <div key={k} {...pop(0.2 + i * 0.95)}><dt>{k}</dt><dd className="az-write" style={at(0.4 + i * 0.95)}>{v}</dd></div>
          ))}
        </dl>
      </div>
    ),
  },
  {
    title: 'Preparamos los vídeos', text: 'Los producimos con inteligencia artificial y los dejamos listos para publicar.', time: PREP, seconds: 5.5,
    view: (
      <div className="az-card az-edit">
        <div className="az-edit__screen">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/media/clinica-400.webp" alt="" width={400} height={711} loading="lazy" decoding="async" />
          <i style={at(0.4)} />
        </div>
        <div className="az-edit__tracks">
          <i className="az-edit__head" />
          {TRACKS.map(([k, clips], t) => <div key={k}><span>{k}</span><p>{clips.map((w, i) => <b key={i} className="az-clip" style={{ width: `${w}%`, ...at(0.4 + t * 0.5 + i * 0.35) }} />)}</p></div>)}
          <p className="az-synced az-pop" style={at(3.6)}><Check />Listo para publicar</p>
        </div>
      </div>
    ),
  },
  {
    title: 'Una clienta ve el anuncio', text: 'Lucía encuentra tu campaña y toca «Pedir cita».', time: 'Martes, 22:47', seconds: 5,
    view: (
      <div className="az-phone az-phone--ad">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img className="az-zoom" src="/media/clinica-400.webp" alt="" width={400} height={711} loading="lazy" decoding="async" />
        <p className="az-ad__brand"><b>CM</b><span>Clínica Marea<small>Publicidad</small></span></p>
        <p className="az-ad__cta az-pop" style={at(1)}><span className="az-press" style={at(3)}>Pedir cita</span><i className="az-tap" style={at(2.6)} /></p>
      </div>
    ),
  },
  {
    title: 'Rellena el formulario', text: 'Deja sus datos en unos segundos.', time: 'Martes, 22:48', seconds: 5.5,
    view: (
      <div className="az-phone az-phone--form">
        <p className="az-phone__title">Pide tu cita</p>
        {[['Nombre', 'Lucía Ferrer'], ['Teléfono', '6•• ••• •42'], ['¿Qué te interesa?', 'Tratamiento facial']].map(([k, v], i) => (
          <div key={k} className="az-input" style={at(0.4 + i * 0.9)}><span>{k}</span><strong className="az-write" style={at(0.5 + i * 0.9)}>{v}</strong></div>
        ))}
        <p className="az-swap az-submit"><span className="az-draft" style={at(4)}>Enviar</span><span className="az-live" style={at(4)}><Check />Enviado</span><i className="az-tap" style={at(3.4)} /></p>
      </div>
    ),
  },
  {
    title: 'El asistente le escribe', text: 'Responde al momento por WhatsApp, también de noche.', time: 'Martes, 22:48', seconds: 10,
    view: (
      <div className="az-phone az-phone--chat">
        <p className="az-phone__bar"><b><Bot /></b><span>Clínica Marea<small>Asistente virtual</small></span></p>
        <div className="az-phone__log">
          <Reply s={0.3}>Hola, Lucía. ¿Prefieres que te llamemos o venir a la clínica?</Reply>
          <Lead s={2.4}>Mejor ir a la clínica</Lead>
          <Reply s={3.3}>El jueves tengo hueco a las 11:00 o a las 17:30.</Reply>
          <Lead s={5.6}>A las 11:00</Lead>
          <Reply s={6.4}>Reservado. ¡Nos vemos el jueves!</Reply>
        </div>
      </div>
    ),
  },
  {
    title: 'La cita queda en la agenda', text: 'Llamada o visita, en un hueco libre de verdad.', time: 'Martes, 22:50', seconds: 5.5,
    view: (
      <div className="az-card">
        <p className="az-card__title">Agenda <span>Esta semana</span></p>
        <div className="az-week">
          <span />{DAYS.map((d, i) => <span key={d} className={i === 3 ? 'az-week__day' : ''}>{d}</span>)}
          {HOURS.map((h, r) => [<span key={h}>{h}</span>, ...DAYS.map((d, c) => (
            <i key={d + h} data-taken={TAKEN.includes(`${c}-${r}`)}>{c === 3 && r === 1 && <b className="az-drop" style={at(1)}>Lucía</b>}</i>
          ))])}
        </div>
        <p className="az-synced az-pop" style={at(2.4)}><CalendarCheck />Jueves a las 11:00. Recordatorio programado</p>
      </div>
    ),
  },
  {
    title: 'El CRM se actualiza solo', text: 'Ficha, conversación y cita, sin copiar nada a mano.', time: 'Martes, 22:50', seconds: 7,
    view: (
      <div className="az-card">
        <p className="az-card__title">Clientes <span>CRM</span></p>
        <div className="az-kanban">
          {['Nuevo', 'Contactado', 'Con cita'].map((c, i) => <div key={c}><span>{c}</span>{i < 2 && <i />}<i /></div>)}
          <p className="az-kanban__card"><strong>Lucía Ferrer</strong><small>Tratamiento facial</small></p>
        </div>
        <ul className="az-log">
          {['Contacto creado', 'Conversación guardada', 'Cita añadida', 'Equipo avisado'].map((t, i) => <li key={t} {...pop(0.6 + i * 1)}><Check />{t}</li>)}
        </ul>
      </div>
    ),
  },
];

/**
 * La historia completa, del estudio de mercado al CRM, en una sola toma: la cámara va de un paso al siguiente.
 * Es HTML animado, no un archivo de vídeo: no descarga nada y se lee en cualquier pantalla.
 * El reloj es la animación de la barra de cada capítulo; al acabar el último se queda quieto.
 */
export default function ProcessFilm() {
  const [now, setNow] = useState(0);
  const [take, setTake] = useState(0);
  const [playing, setPlaying] = useState(true);
  const [ended, setEnded] = useState(false);
  const [seen, setSeen] = useState(true); // sin JavaScript se ve la primera escena
  const stage = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const el = stage.current;
    if (!el || typeof IntersectionObserver === 'undefined') return;
    const io = new IntersectionObserver(([e]) => setSeen(e.isIntersecting), { threshold: 0.45 });
    io.observe(el);
    return () => io.disconnect();
  }, []);

  const jump = (i: number) => { setNow(i); setTake((t) => t + 1); setEnded(false); setPlaying(true); };
  const finish = () => { if (now < SCENES.length - 1) setNow(now + 1); else setEnded(true); };
  const Icon = ended ? RotateCcw : playing ? Pause : Play;

  return (
    <div className="az-film" data-run={playing && seen}>
      <div ref={stage} className="az-film__stage" aria-hidden="true">
        <div className="az-film__track" style={{ '--i': now } as React.CSSProperties}>
          {SCENES.map((s, i) => (
            <div key={s.title} className="az-film__scene" data-state={i === now ? 'now' : i < now ? 'done' : 'next'}>
              <div key={take} className="az-film__view">{s.view}</div>
            </div>
          ))}
        </div>
      </div>

      <div className="az-film__controls">
        <button type="button" className="az-round" onClick={() => (ended ? jump(0) : setPlaying((p) => !p))} aria-label={ended ? 'Ver otra vez' : playing ? 'Pausar' : 'Reproducir'}><Icon aria-hidden="true" /></button>
        <p>Ejemplo · <span className="tabular-nums">{SCENES[now].time}</span></p>
      </div>

      <ol className="az-film__steps">
        {SCENES.map((s, i) => (
          <li key={s.title} data-state={i === now ? 'now' : i < now ? 'done' : 'next'}>
            <button type="button" onClick={() => jump(i)} aria-current={i === now ? 'step' : undefined}>
              <span className="az-film__bar" aria-hidden="true">
                <i key={`${take}-${i === now}`} style={{ animationDuration: `${s.seconds}s` }} onAnimationEnd={i === now ? finish : undefined} />
              </span>
              <strong>{s.title}</strong>
              <span className="az-film__text">{s.text}</span>
            </button>
          </li>
        ))}
      </ol>

      <div className="mt-10 flex flex-col items-center text-center">
        <DemoLink />
        <p className="az-hint mt-3">Personalízala con tu empresa. Sin registro.</p>
        <button type="button" className="btn-glass mt-6" onClick={() => { track('demo_cta'); prefillForm(['whatsapp', 'crm']); goToForm(); }}>
          Quiero este sistema en mi empresa <ArrowRight className="w-4 h-4 shrink-0" aria-hidden="true" />
        </button>
      </div>
    </div>
  );
}
