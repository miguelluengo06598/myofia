'use client';

import { useEffect, useRef, useState } from 'react';
import { Pause, Play } from 'lucide-react';
import { PORTFOLIO } from '@/lib/analisis/portfolio';
import { track } from '@/lib/analisis/track';
import VideoModal from './VideoModal';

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

const total = PORTFOLIO.length;

/** Panel de la portada: el plan cambia con el negocio. El clip se pide tras cargar la página y solo el del plan que se ve. */
export default function PlanStage() {
  const [now, setNow] = useState(0);
  const [clips, setClips] = useState(false);
  const [paused, setPaused] = useState(false);
  const [rolling, setRolling] = useState(false);
  const [open, setOpen] = useState<number | null>(null);
  const video = useRef<HTMLVideoElement>(null);
  const plan = PLANS[now];

  useEffect(() => {
    const saves = (navigator as { connection?: { saveData?: boolean } }).connection?.saveData;
    if (saves || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const go = () => setClips(true);
    if (document.readyState === 'complete') { go(); return; }
    window.addEventListener('load', go, { once: true });
    return () => window.removeEventListener('load', go);
  }, []);

  // Se para al salir de la pantalla, al pausar y mientras se ve el anuncio entero
  useEffect(() => {
    const v = video.current;
    if (!v) return;
    if (paused || open !== null) { v.pause(); return; }
    const io = new IntersectionObserver(([e]) => { if (e.isIntersecting) v.play().catch(() => {}); else v.pause(); }, { threshold: 0.2 });
    io.observe(v);
    return () => io.disconnect();
  }, [clips, now, paused, open]);

  const pick = (i: number) => { if (i === now) return; setRolling(false); setNow(i); };

  return (
    <div className="az-plan">
      <div className="az-plan__screen">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img key={plan.ad} src={`/media/${plan.ad}-400.webp`} alt="" width={400} height={711} fetchPriority="high" decoding="async" />
        {clips && <video key={`v-${plan.ad}`} ref={video} src={`/media/${plan.ad}-clip.mp4`} muted loop playsInline preload="auto" aria-hidden="true" tabIndex={-1} data-on={rolling} onPlaying={() => setRolling(true)} />}
        <button type="button" className="az-plan__watch" onClick={() => { setOpen(PORTFOLIO.findIndex((v) => v.id === plan.ad)); track('video_play'); }}><Play aria-hidden="true" />Ver anuncio</button>
        {clips && <button type="button" className="az-round az-plan__pause" onClick={() => setPaused((p) => !p)} aria-label={paused ? 'Reanudar el movimiento' : 'Pausar el movimiento'}>{paused ? <Play aria-hidden="true" /> : <Pause aria-hidden="true" />}</button>}
      </div>
      <div className="az-plan__body">
        <div className="az-plan__tabs" role="group" aria-label="Ver el plan de ejemplo de otro negocio">
          {PLANS.map((p, i) => <button key={p.ad} type="button" aria-pressed={i === now} onClick={() => pick(i)}>{p.tab}</button>)}
        </div>
        <p className="az-plan__title" aria-live="polite">{plan.title}</p>
        <dl key={plan.ad} className="az-plan__list">
          {[['Objetivo', plan.goal], ['A quién', plan.who], ['El anuncio', plan.idea], ['Cuando escribe', plan.then]].map(([k, v], i) => (
            <div key={k} style={{ animationDelay: `${0.15 + i * 0.12}s` }}><dt>{k}</dt><dd>{v}</dd></div>
          ))}
        </dl>
      </div>
      {open !== null && <VideoModal video={PORTFOLIO[open]} position={`${open + 1} de ${total}`} onMove={(by) => setOpen((o) => ((o ?? 0) + by + total) % total)} onClose={() => setOpen(null)} />}
    </div>
  );
}
