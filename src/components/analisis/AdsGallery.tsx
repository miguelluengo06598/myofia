'use client';

import { useEffect, useRef, useState } from 'react';
import { Pause, Play, Volume2, VolumeX } from 'lucide-react';

/** Los mismos anuncios que publica la web, en versión ligera (unos 2 MB en vez de 25) y con portada. Se generan en public/media. */
const ADS = [
  { id: 'restaurante', label: 'Restaurante' },
  { id: 'clinica', label: 'Clínica estética' },
  { id: 'ecommerce', label: 'Tienda online' },
  { id: 'caducado', label: 'Formación · Plano roto' },
  { id: 'podcast', label: 'Formación · Pódcast' },
  { id: 'experiencia', label: 'Formación · Experiencia' },
];

function Ad({ id, label, sound, onSound }: { id: string; label: string; sound: boolean; onSound: (on: boolean) => void }) {
  const box = useRef<HTMLDivElement>(null);
  const video = useRef<HTMLVideoElement>(null);
  /** El archivo no se pide hasta que está cerca de la pantalla */
  const [near, setNear] = useState(false);
  const [visible, setVisible] = useState(false);
  const [wanted, setWanted] = useState(false);
  const [playing, setPlaying] = useState(false);
  const [ready, setReady] = useState(false);
  const [broken, setBroken] = useState(false);

  useEffect(() => {
    const el = box.current;
    if (!el || typeof IntersectionObserver === 'undefined') return;
    const save = (navigator as { connection?: { saveData?: boolean } }).connection?.saveData;
    // Con «reducir movimiento» o ahorro de datos no arranca solo: se queda la portada y el botón
    setWanted(!save && !window.matchMedia('(prefers-reduced-motion: reduce)').matches);
    const close = new IntersectionObserver(([e]) => { if (e.isIntersecting) { setNear(true); close.disconnect(); } }, { rootMargin: '200px' });
    const seen = new IntersectionObserver(([e]) => setVisible(e.isIntersecting), { threshold: 0.6 });
    close.observe(el);
    seen.observe(el);
    return () => { close.disconnect(); seen.disconnect(); };
  }, []);

  useEffect(() => {
    const v = video.current;
    if (!v) return;
    if (visible && wanted) v.play().catch(() => {});
    else v.pause();
  }, [visible, wanted, near]);

  useEffect(() => { if (video.current) video.current.muted = !sound; }, [sound, near]);

  return (
    <figure className="az-ad">
      <div ref={box} className="az-ad__frame">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={`/media/${id}.webp`} alt={`Fotograma del anuncio: ${label}`} width={540} height={960} loading="lazy" decoding="async" />
        {near && !broken && (
          <video
            ref={video} src={`/media/${id}.mp4`} muted loop playsInline preload="none" aria-label={`Anuncio de ejemplo: ${label}`} data-ready={ready}
            onPlaying={() => { setReady(true); setPlaying(true); }} onPause={() => setPlaying(false)} onError={() => setBroken(true)}
          />
        )}
        {!broken && (
          <div className="az-ad__controls">
            <button type="button" aria-label={playing ? `Pausar: ${label}` : `Reproducir: ${label}`} onClick={() => setWanted(!playing)}>
              {playing ? <Pause aria-hidden="true" /> : <Play aria-hidden="true" />}
            </button>
            <button type="button" aria-label={`Sonido: ${label}`} aria-pressed={sound} onClick={() => { onSound(!sound); if (!sound) setWanted(true); }}>
              {sound ? <Volume2 aria-hidden="true" /> : <VolumeX aria-hidden="true" />}
            </button>
          </div>
        )}
      </div>
      <figcaption>{label}</figcaption>
    </figure>
  );
}

export default function AdsGallery() {
  // Solo suena uno a la vez
  const [sound, setSound] = useState<string | null>(null);
  return (
    <div className="az-ads" role="group" aria-label="Anuncios de ejemplo">
      {ADS.map((ad) => <Ad key={ad.id} {...ad} sound={sound === ad.id} onSound={(on) => setSound(on ? ad.id : null)} />)}
    </div>
  );
}
