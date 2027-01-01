'use client';

import { useRef, useState } from 'react';
import { motion, useMotionValueEvent, useScroll } from 'framer-motion';

const row = 'flex items-center justify-between gap-4 py-3 border-t border-[var(--glass-line)] first:border-t-0';

const PROBLEMS = [
  {
    title: 'Te escriben de noche y contestas por la mañana',
    text: 'Para entonces esa persona ya ha preguntado en otro sitio.',
    visual: (
      <>
        <p className="text-sm g-soft">Martes, 21:47</p>
        <p className="mt-2 w-fit max-w-[90%] rounded-2xl rounded-tl-md bg-[#e4e8d8] text-[#0c1208] px-4 py-2.5 text-[15px]">Hola, ¿tenéis hueco esta semana?</p>
        <p className="mt-6 text-sm g-soft text-right">Miércoles, 10:12</p>
        <p className="mt-2 ml-auto w-fit max-w-[90%] rounded-2xl rounded-tr-md bg-[var(--lime)] text-[#0c1208] px-4 py-2.5 text-[15px]">¡Hola! Sí, ¿qué día te viene bien?</p>
        <p className="mt-6 text-sm text-[#7d5200]">Sin respuesta del contacto</p>
      </>
    ),
  },
  {
    title: 'Cada contacto está en un sitio distinto',
    text: 'Tu equipo busca en cuatro lugares y el cliente repite su historia.',
    visual: (
      <ul className="text-[15px]">
        {[['WhatsApp', 'en el móvil de Ana'], ['Instagram', 'mensajes sin leer'], ['Correo', 'dos presupuestos'], ['Libreta', 'un teléfono sin nombre']].map(([a, b]) => (
          <li key={a} className={row}><span className="font-medium">{a}</span><span className="g-soft text-right">{b}</span></li>
        ))}
      </ul>
    ),
  },
  {
    title: 'Pagas anuncios y no sabes cuáles acaban en venta',
    text: 'Ves clics y mensajes, pero no qué pasó después con cada persona.',
    visual: (
      <dl className="text-[15px]">
        {[['Mensajes recibidos', '38'], ['Personas atendidas', 'Sin apuntar'], ['Ventas', 'Sin apuntar'], ['Anuncio que funciona', 'No se sabe']].map(([a, b]) => (
          <div key={a} className={row}><dt className="font-medium">{a}</dt><dd className={b === '38' ? 'tabular-nums' : 'text-[#7d5200]'}>{b}</dd></div>
        ))}
      </dl>
    ),
  },
];

/** Tres problemas en una tarjeta fija que cambia al bajar. Con «reducir movimiento» se ven los tres seguidos. */
export default function Problems() {
  const ref = useRef<HTMLElement>(null);
  const [active, setActive] = useState(0);
  const { scrollYProgress } = useScroll({ target: ref, offset: ['start start', 'end end'] });
  useMotionValueEvent(scrollYProgress, 'change', (v) => setActive(Math.min(PROBLEMS.length - 1, Math.floor(v * PROBLEMS.length))));

  return (
    <section ref={ref} id="problema" className="story" aria-labelledby="problema-title">
      <div className="story__stage">
        <div className="g-wrap">
          <h2 id="problema-title" className="g-title mb-6 md:mb-8">Lo que se pierde sin un sistema</h2>
          <div className="glass p-5 sm:p-8 lg:p-10 flex gap-5 sm:gap-8">
            <div className="story__bar relative w-[3px] shrink-0 rounded-full bg-[var(--glass-line)] overflow-hidden" aria-hidden="true">
              <motion.div className="absolute inset-0 origin-top bg-[var(--lime)]" style={{ scaleY: scrollYProgress }} />
            </div>
            <ol className="story__items flex-1 min-w-0">
              {PROBLEMS.map((p, i) => (
                <li key={p.title} className="story__item grid md:grid-cols-2 gap-6 md:gap-12 items-center" data-on={i === active}>
                  <div>
                    <h3 className="text-2xl md:text-3xl font-semibold tracking-tight leading-tight text-balance">{p.title}</h3>
                    <p className="g-soft mt-3 max-w-[42ch]">{p.text}</p>
                  </div>
                  <div className="glass-inner p-5 min-h-[232px] flex flex-col justify-center">{p.visual}</div>
                </li>
              ))}
            </ol>
          </div>
        </div>
      </div>
    </section>
  );
}
