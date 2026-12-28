'use client';

import { useEffect, useRef, useState } from 'react';
import { companyOf, initials, phraseOf, serviceOf, type DemoConfig } from '@/lib/demo/config';
import { sectorOf } from '@/lib/demo/sectors';
import { Heading } from './ui';

/** Fase 2. Un vídeo ya existente, siempre identificado como ejemplo, con los textos de su empresa encima. */
export default function Ad({ config, focus, still, onPress }: { config: DemoConfig; focus: boolean; still: boolean; onPress: () => void }) {
  const s = sectorOf(config.sector);
  const custom = config.service && config.service !== s.service;
  const video = useRef<HTMLVideoElement>(null);
  const [move, setMove] = useState(false);
  const [on, setOn] = useState(false);

  useEffect(() => {
    const saves = (navigator as { connection?: { saveData?: boolean } }).connection?.saveData;
    setMove(!saves && !window.matchMedia('(prefers-reduced-motion: reduce)').matches);
  }, []);
  useEffect(() => { if (still) video.current?.pause(); else video.current?.play().catch(() => {}); }, [still, move]);

  return (
    <div className="dm-split">
      <div className="dm-copy">
        <Heading title="Todo empieza con una buena campaña." text="Analizamos tu mercado, diseñamos los guiones y producimos los anuncios." focus={focus} />
        <p className="dm-role">Ahora ponte en la piel de uno de tus clientes: ve el anuncio de {companyOf(config)} y toca el botón.</p>
      </div>
      <div className="dm-view">
        <article className="dm-phone dm-phone--ad" aria-label={`Anuncio de ejemplo de ${companyOf(config)}`}>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={`/media/${s.clip}-400.webp`} alt="" width={400} height={711} decoding="async" />
          {move && <video ref={video} src={`/media/${s.clip}-clip.mp4`} muted loop autoPlay={!still} playsInline preload="auto" aria-hidden="true" tabIndex={-1} data-on={on} onPlaying={() => setOn(true)} />}
          <header><span className="dm-mark">{initials(companyOf(config))}</span><p><strong>{companyOf(config)}</strong><small>Publicidad</small></p></header>
          <p className="dm-phone__note">Vídeo de ejemplo: {s.clipOf}</p>
          <footer>
            <h2>{custom ? serviceOf(config) : s.headline}</h2>
            <p>{custom ? `Descubre ${phraseOf(config)} en ${companyOf(config)}.` : s.copy}</p>
            <button type="button" className="btn-main w-full" onClick={onPress}>{custom ? 'Quiero información' : s.cta}</button>
          </footer>
        </article>
      </div>
    </div>
  );
}
