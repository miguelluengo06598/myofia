'use client';

import { useEffect, useRef, useState } from 'react';
import { ArrowRight, Pause, Play } from 'lucide-react';
import { EXAMPLE_VIDEOS } from '@/lib/exampleVideos';

// El tercer ejemplo no sale aquí: la sudadera lleva el nombre anterior de la marca
const HERO_VIDEOS = [EXAMPLE_VIDEOS[0]!, EXAMPLE_VIDEOS[1]!, EXAMPLE_VIDEOS[3]!];

// Un hueco entre cada vídeo: ni entre ellos ni con el titular se pisan
const PLACES = [
  'left-[1.5%] top-[11%] w-[30%] -rotate-3',
  'left-[34.5%] top-0 w-[31%]',
  'right-[1.5%] top-[15%] w-[30%] rotate-3',
];

export default function Hero({ businessName }: { businessName: string }) {
  const videos = useRef<HTMLDivElement>(null);
  const [playing, setPlaying] = useState(false);

  const play = (on: boolean) => {
    videos.current?.querySelectorAll('video').forEach((v) => (on ? v.play().catch(() => {}) : v.pause()));
    setPlaying(on);
  };

  useEffect(() => {
    if (!window.matchMedia('(prefers-reduced-motion: reduce)').matches) play(true);
  }, []);

  return (
    <section className="min-h-[100svh] flex items-center pt-24 pb-12">
      <div className="g-wrap grid grid-cols-[minmax(0,1fr)] lg:grid-cols-12 items-center gap-8">
        <div className="glass p-6 sm:p-9 lg:col-span-7">
          <h1 className="g-hero">Campañas con un CRM que <span className="g-mark">responde</span></h1>
          <p className="g-soft mt-5 text-[17px] md:text-lg max-w-[54ch]">
            {businessName} monta tu sistema de captación: campañas en Meta y TikTok, un CRM a tu gusto y bots de WhatsApp que atienden a cada contacto.
          </p>
          <div className="mt-8 flex flex-col sm:flex-row gap-3">
            <a href="#analisis" className="btn-main">Pide tu análisis gratis <ArrowRight className="w-4 h-4" aria-hidden="true" /></a>
            <a href="#sistema" className="btn-glass">Ver cómo funciona</a>
          </div>
        </div>

        <div className="w-full max-w-[620px] mx-auto lg:col-span-5">
          <div ref={videos} className="relative aspect-[100/66]">
            {HERO_VIDEOS.map((ex, i) => (
              <div key={ex.label} className={`absolute aspect-[9/16] overflow-hidden rounded-[20px] border border-[var(--glass-line)] bg-[var(--ink-hi)] shadow-[0_30px_60px_-30px_rgba(12,18,8,0.4)] ${PLACES[i]}`}>
                <video src={ex.src} poster={ex.poster || undefined} muted loop playsInline preload="metadata" aria-label={`Anuncio de ejemplo: ${ex.label}`} className="w-full h-full object-cover" />
              </div>
            ))}
          </div>
          <button
            type="button"
            onClick={() => play(!playing)}
            aria-label={playing ? 'Pausar los vídeos' : 'Reproducir los vídeos'}
            className="glass mt-4 ml-auto grid place-items-center w-11 h-11 !rounded-full cursor-pointer"
          >
            {playing ? <Pause className="w-4 h-4" aria-hidden="true" /> : <Play className="w-4 h-4" aria-hidden="true" />}
          </button>
        </div>
      </div>
    </section>
  );
}
