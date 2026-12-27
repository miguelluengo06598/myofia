'use client';

import { useEffect, useRef, useState } from 'react';
import { motion } from 'framer-motion';
import { Volume2, VolumeX } from 'lucide-react';
import { EXAMPLE_VIDEOS } from '@/lib/exampleVideos';

/*
 * EJEMPLOS DE VÍDEO — los vídeos y sus etiquetas están en src/lib/exampleVideos.ts.
 *
 * Cada vídeo se reproduce solo mientras al menos la mitad está a la vista y se pausa al salir;
 * el único control es un botón para activar/silenciar el sonido.
 */

function ExampleCard({ label, src, poster, index }: { label: string; src: string; poster: string; index: number }) {
  const cardRef = useRef<HTMLDivElement>(null);
  const videoRef = useRef<HTMLVideoElement>(null);
  const [muted, setMuted] = useState(true);

  useEffect(() => {
    const card = cardRef.current;
    const video = videoRef.current;
    if (!card || !video || !src) return;
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) video.play().catch(() => {});
        else video.pause();
      },
      { threshold: 0.5 }
    );
    observer.observe(card);
    return () => observer.disconnect();
  }, [src]);

  const toggleSound = () => {
    const video = videoRef.current;
    if (!video) return;
    video.muted = !video.muted;
    setMuted(video.muted);
    if (!video.muted) video.play().catch(() => {});
  };

  return (
    <motion.figure
      initial={{ opacity: 0, y: 40 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, margin: '-40px' }}
      transition={{ duration: 0.9, delay: index * 0.09, ease: [0.16, 1, 0.3, 1] }}
    >
      <div ref={cardRef} className="relative aspect-[9/16] overflow-hidden rounded-[20px] border border-[var(--glass-line)] bg-[var(--ink-hi)]">
        {src ? (
          <>
            <video
              ref={videoRef}
              src={src}
              poster={poster || undefined}
              muted
              loop
              playsInline
              preload="metadata"
              aria-label={`Vídeo de ejemplo: ${label}`}
              className="absolute inset-0 w-full h-full object-cover"
            />
            <button
              type="button"
              onClick={toggleSound}
              aria-pressed={!muted}
              aria-label={muted ? 'Activar sonido' : 'Silenciar vídeo'}
              data-cursor="link"
              className="absolute z-10 right-3.5 bottom-3.5 grid place-items-center w-11 h-11 rounded-full bg-[var(--lime)] text-[#0c1208] cursor-pointer hover:bg-[#e2ff7d]"
            >
              {muted ? <VolumeX className="w-[18px] h-[18px]" aria-hidden="true" /> : <Volume2 className="w-[18px] h-[18px]" aria-hidden="true" />}
            </button>
          </>
        ) : (
          <div role="img" aria-label={`Espacio para vídeo: ${label}`} className="absolute inset-0 grid place-items-center text-sm text-white/40">
            Vídeo próximamente
          </div>
        )}
      </div>
      <figcaption className="mt-3 text-[15px] font-medium">{label}</figcaption>
    </motion.figure>
  );
}

export default function VideoExamples() {
  return (
    <section id="ejemplos" className="g-section" aria-labelledby="ejemplos-title">
      <div className="g-wrap">
        <h2 id="ejemplos-title" className="g-title">Los anuncios van incluidos</h2>
        <p className="g-soft mt-3 max-w-[60ch]">Cada sistema lleva los anuncios de su campaña. Estas cuatro piezas están creadas con IA: pulsa el altavoz para oírlas.</p>
        <div className="mt-8 md:mt-10 grid grid-cols-2 lg:grid-cols-4 gap-x-3 gap-y-6 md:gap-4">
          {EXAMPLE_VIDEOS.map((ex, i) => (
            <ExampleCard key={ex.label} {...ex} index={i} />
          ))}
        </div>
      </div>
    </section>
  );
}
