'use client';

import { useCallback, useRef, useState } from 'react';
import { ChevronLeft, ChevronRight, Play } from 'lucide-react';
import { FAN_VISIBLE, fanOffset, type FanVideo } from '@/lib/analisis/portfolio';
import { track } from '@/lib/analisis/track';
import VideoModal from './VideoModal';

const SWIPE = 36;

/**
 * Abanico de anuncios: solo miniaturas. El vídeo se pide al elegir una carta, en VideoModal.
 * Las posiciones salen de --d (distancia al centro), así que sirve para cualquier número de vídeos.
 */
export default function VideoFan({ videos }: { videos: readonly FanVideo[] }) {
  const total = videos.length;
  const [active, setActive] = useState(Math.floor((Math.min(total, FAN_VISIBLE) - 1) / 2));
  const [playing, setPlaying] = useState<number | null>(null);
  const [broken, setBroken] = useState<Record<string, boolean>>({});
  const from = useRef<{ x: number; y: number } | null>(null);
  const swiped = useRef(false);
  const side = Math.floor(Math.min(total, FAN_VISIBLE) / 2);

  const move = useCallback((by: number) => setActive((a) => (a + by + total) % total), [total]);
  const go = useCallback((by: number) => setPlaying((p) => {
    if (p === null) return p;
    const next = (p + by + total) % total;
    setActive(next);
    return next;
  }), [total]);

  const release = (e: React.PointerEvent) => {
    const start = from.current;
    from.current = null;
    if (!start) return;
    const dx = e.clientX - start.x;
    if (Math.abs(dx) < SWIPE || Math.abs(dx) < Math.abs(e.clientY - start.y)) return;
    swiped.current = true; // el toque que cierra el gesto no debe abrir un vídeo
    setTimeout(() => { swiped.current = false; }, 60);
    move(dx < 0 ? 1 : -1);
  };

  const current = videos[active];
  return (
    <div className="az-fan" role="group" aria-label="Anuncios de ejemplo">
      <ul
        className="az-fan__cards"
        onPointerDown={(e) => { from.current = { x: e.clientX, y: e.clientY }; }}
        onPointerUp={release}
        onPointerCancel={() => { from.current = null; }}
      >
        {videos.map((v, i) => {
          const d = fanOffset(i, active, total);
          const hidden = Math.abs(d) > side;
          return (
            <li key={v.id} style={{ '--d': d, '--a': Math.abs(d), zIndex: 10 - Math.abs(d) } as React.CSSProperties} data-hidden={hidden}>
              <button
                type="button" aria-label={`Reproducir anuncio: ${v.label}, ${v.detail}`} tabIndex={hidden ? -1 : 0} aria-hidden={hidden}
                onClick={() => { if (swiped.current) return; setActive(i); setPlaying(i); track('video_play'); }}
              >
                {broken[v.id] ? <span className="az-fan__fallback">{v.label}</span> : (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={`/media/${v.id}-400.webp`} alt="" width={400} height={711} loading="lazy" decoding="async" draggable={false} onError={() => setBroken((b) => ({ ...b, [v.id]: true }))} />
                )}
                <span className="az-fan__play" aria-hidden="true"><Play /></span>
              </button>
            </li>
          );
        })}
      </ul>
      <div className="az-fan__nav">
        <button type="button" className="az-round" onClick={() => move(-1)} aria-label="Anuncio anterior"><ChevronLeft aria-hidden="true" /></button>
        <p aria-live="polite"><strong>{current.label}</strong> {current.detail}</p>
        <button type="button" className="az-round" onClick={() => move(1)} aria-label="Anuncio siguiente"><ChevronRight aria-hidden="true" /></button>
      </div>
      {playing !== null && <VideoModal video={videos[playing]} position={`${playing + 1} de ${total}`} onMove={go} onClose={() => setPlaying(null)} />}
    </div>
  );
}
