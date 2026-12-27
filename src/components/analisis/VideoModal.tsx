'use client';

import { useEffect, useRef, useState } from 'react';
import { ChevronLeft, ChevronRight, Loader2, Pause, Play, RotateCcw, Volume2, VolumeX, X } from 'lucide-react';
import type { FanVideo } from '@/lib/analisis/portfolio';

const clock = (s: number) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`;

/**
 * Reproductor. Un solo <video>: al cambiar de anuncio o cerrar se le quita el archivo, y con eso el navegador
 * corta la descarga. <dialog> aporta el foco atrapado, Escape y el fondo inerte.
 */
export default function VideoModal({ video, position, onMove, onClose }: { video: FanVideo; position: string; onMove: (by: number) => void; onClose: () => void }) {
  const dialog = useRef<HTMLDialogElement>(null);
  const player = useRef<HTMLVideoElement>(null);
  const [state, setState] = useState<'loading' | 'playing' | 'paused' | 'error'>('loading');
  const [muted, setMuted] = useState(false);
  const [time, setTime] = useState({ at: 0, of: 0 });
  const close = useRef(onClose);
  close.current = onClose;

  useEffect(() => {
    const d = dialog.current;
    if (!d) return;
    const opener = document.activeElement as HTMLElement | null;
    const overflow = document.documentElement.style.overflow;
    d.showModal();
    document.documentElement.style.overflow = 'hidden';
    return () => {
      document.documentElement.style.overflow = overflow;
      d.close();
      opener?.focus({ preventScroll: true });
    };
  }, []);

  const start = () => {
    const v = player.current;
    if (!v) return;
    v.play().catch((e: DOMException) => {
      // Algunos móviles no dejan empezar con sonido: se intenta en silencio y queda el botón
      if (e.name !== 'NotAllowedError' || v.muted) return setState((s) => (s === 'error' ? s : 'paused'));
      v.muted = true;
      setMuted(true);
      v.play().catch(() => setState('paused'));
    });
  };

  const load = () => {
    const v = player.current;
    if (!v) return;
    setState('loading');
    setTime({ at: 0, of: 0 });
    v.src = `/media/${video.id}-720.mp4`;
    start();
  };

  useEffect(() => {
    load();
    const v = player.current;
    return () => {
      if (!v) return;
      v.pause();
      v.removeAttribute('src');
      v.load();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [video.id]);

  const toggle = () => {
    const v = player.current;
    if (!v) return;
    if (v.paused) start(); else v.pause();
  };

  return (
    <dialog
      ref={dialog} className="az-player" aria-label={`Anuncio: ${video.label}, ${video.detail}`}
      onCancel={(e) => { e.preventDefault(); close.current(); }}
      onClick={(e) => { if (e.target === e.currentTarget) close.current(); }}
      onKeyDown={(e) => {
        if ((e.target as HTMLElement).tagName === 'INPUT') return;
        if (e.key === 'ArrowLeft') onMove(-1);
        if (e.key === 'ArrowRight') onMove(1);
      }}
    >
      <div className="az-player__box">
        <div className="az-player__top">
          <p aria-live="polite"><strong>{video.label}</strong> <span>{position}</span></p>
          <button type="button" className="az-round" onClick={() => close.current()} aria-label="Cerrar"><X aria-hidden="true" /></button>
        </div>
        <div className="az-player__screen">
          {/* eslint-disable-next-line jsx-a11y/media-has-caption -- los anuncios llevan los rótulos incrustados */}
          <video
            ref={player} playsInline preload="none" poster={`/media/${video.id}.webp`} width={720} height={1280} onClick={toggle}
            onPlaying={() => setState('playing')} onPause={() => setState((s) => (s === 'playing' ? 'paused' : s))} onWaiting={() => setState('loading')}
            onError={() => { if (player.current?.getAttribute('src')) setState('error'); }}
            onTimeUpdate={(e) => setTime({ at: e.currentTarget.currentTime, of: e.currentTarget.duration || 0 })}
            onEnded={() => setState('paused')}
          />
          {state === 'loading' && <Loader2 className="az-player__wait animate-spin" aria-label="Cargando" />}
          {state === 'error' && (
            <div className="az-player__error" role="alert">
              <p>No se ha podido cargar el vídeo.</p>
              <button type="button" className="btn-glass btn-compact min-h-11!" onClick={load}><RotateCcw className="w-4 h-4" aria-hidden="true" /> Reintentar</button>
            </div>
          )}
        </div>
        <div className="az-player__bar">
          <button type="button" className="az-round" onClick={toggle} disabled={state === 'error'} aria-label={state === 'paused' ? 'Reproducir' : 'Pausar'}>{state === 'paused' ? <Play aria-hidden="true" /> : <Pause aria-hidden="true" />}</button>
          <input
            type="range" min={0} max={time.of || 1} step={0.1} value={time.at} disabled={!time.of} aria-label="Avance del vídeo" aria-valuetext={`${clock(time.at)} de ${clock(time.of)}`}
            style={{ '--p': `${time.of ? (time.at / time.of) * 100 : 0}%` } as React.CSSProperties}
            onChange={(e) => { const at = Number(e.target.value); if (player.current) player.current.currentTime = at; setTime((t) => ({ ...t, at })); }}
          />
          <button
            type="button" className="az-round" aria-label="Sonido" aria-pressed={!muted}
            onClick={() => { const v = player.current; if (!v) return; v.muted = !v.muted; setMuted(v.muted); }}
          >{muted ? <VolumeX aria-hidden="true" /> : <Volume2 aria-hidden="true" />}</button>
        </div>
        <button type="button" className="az-round az-player__prev" onClick={() => onMove(-1)} aria-label="Anuncio anterior"><ChevronLeft aria-hidden="true" /></button>
        <button type="button" className="az-round az-player__next" onClick={() => onMove(1)} aria-label="Anuncio siguiente"><ChevronRight aria-hidden="true" /></button>
      </div>
    </dialog>
  );
}
