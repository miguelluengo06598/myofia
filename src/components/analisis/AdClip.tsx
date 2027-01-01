'use client';

import { useEffect, useRef, useState } from 'react';
import { Pause, Play } from 'lucide-react';
import { PORTFOLIO } from '@/lib/analisis/portfolio';
import { track } from '@/lib/analisis/track';
import VideoModal from './VideoModal';

const total = PORTFOLIO.length;
const NOTHING = 'data:image/gif;base64,R0lGODlhAQABAIAAAAAAAP///yH5BAEAAAAALAAAAAABAAEAAAIBRAA7';

/**
 * Pantalla con un anuncio de PORTFOLIO: foto, clip mudo (public/media/<ad>-clip.mp4) y botón para verlo entero.
 * El clip se pide con la página ya cargada y solo si la pantalla está a la vista. `wide`: en móvil no se usa y no descarga nada.
 */
export default function AdClip({ ad, first = false, wide = false }: { ad: string; first?: boolean; wide?: boolean }) {
  const box = useRef<HTMLDivElement>(null);
  const video = useRef<HTMLVideoElement>(null);
  const [near, setNear] = useState(false);
  const [paused, setPaused] = useState(false);
  const [rolling, setRolling] = useState('');
  const [open, setOpen] = useState<number | null>(null);

  useEffect(() => {
    const saves = (navigator as { connection?: { saveData?: boolean } }).connection?.saveData;
    if (saves || window.matchMedia('(prefers-reduced-motion: reduce)').matches || !box.current) return;
    const io = new IntersectionObserver(([e]) => { if (e.isIntersecting) { io.disconnect(); setNear(true); } });
    const go = () => { if (box.current) io.observe(box.current); };
    if (document.readyState === 'complete') go();
    else window.addEventListener('load', go, { once: true });
    return () => { window.removeEventListener('load', go); io.disconnect(); };
  }, []);

  // Se para al salir de la pantalla, al pausar y mientras se ve el anuncio entero
  useEffect(() => {
    const v = video.current;
    if (!v) return;
    if (paused || open !== null) { v.pause(); return; }
    const io = new IntersectionObserver(([e]) => { if (e.isIntersecting) v.play().catch(() => {}); else v.pause(); }, { threshold: 0.2 });
    io.observe(v);
    return () => io.disconnect();
  }, [near, ad, paused, open]);

  return (
    <div ref={box} className="az-clipbox">
      <picture key={ad}>
        {wide && <source media="(max-width: 639px)" srcSet={NOTHING} />}
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={`/media/${ad}-400.webp`} alt="" width={400} height={711} decoding="async" {...(first ? { fetchPriority: 'high' as const } : { loading: 'lazy' as const })} />
      </picture>
      {near && <video key={`v-${ad}`} ref={video} src={`/media/${ad}-clip.mp4`} muted loop playsInline preload="auto" aria-hidden="true" tabIndex={-1} data-on={rolling === ad} onPlaying={() => setRolling(ad)} />}
      <button type="button" className="az-plan__watch" onClick={() => { setOpen(PORTFOLIO.findIndex((v) => v.id === ad)); track('video_play'); }}><Play aria-hidden="true" />Ver anuncio</button>
      {near && <button type="button" className="az-round az-plan__pause" onClick={() => setPaused((p) => !p)} aria-label={paused ? 'Reanudar el movimiento' : 'Pausar el movimiento'}>{paused ? <Play aria-hidden="true" /> : <Pause aria-hidden="true" />}</button>}
      {open !== null && <VideoModal video={PORTFOLIO[open]} position={`${open + 1} de ${total}`} onMove={(by) => setOpen((o) => ((o ?? 0) + by + total) % total)} onClose={() => setOpen(null)} />}
    </div>
  );
}
