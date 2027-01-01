'use client';

import { motion } from 'framer-motion';

const CHAT = [
  { from: 'bot', text: 'Hola, soy el asistente automático de la clínica. ¿Qué tratamiento te interesa?' },
  { from: 'lead', text: 'Limpieza facial, ¿cuándo tenéis hueco?' },
  { from: 'bot', text: 'El jueves a las 10:00 o a las 17:30. ¿Cuál prefieres?' },
  { from: 'lead', text: 'El jueves a las 17:30' },
] as const;

const STAGES = [
  { name: 'Nuevo', done: true },
  { name: 'Respondido', done: true },
  { name: 'Cita', done: true, current: true },
  { name: 'Cliente', done: false },
];

function Card({ title, text, index, children }: { title: string; text: string; index: number; children: React.ReactNode }) {
  return (
    <motion.li
      initial={{ opacity: 0, y: 32 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, margin: '-40px' }}
      transition={{ duration: 0.8, delay: index * 0.1, ease: [0.16, 1, 0.3, 1] }}
      className="glass p-6 md:p-7 flex flex-col min-w-0"
    >
      <h3 className="text-xl font-semibold">{title}</h3>
      <p className="g-soft mt-2 text-[15px]">{text}</p>
      <div className="mt-6 flex-1 flex flex-col justify-end">{children}</div>
    </motion.li>
  );
}

/** Recorrido de un contacto por el sistema: anuncio → bot → CRM. Es un ejemplo inventado y se indica como tal. */
export default function SystemFlow() {
  return (
    <section id="sistema" className="g-section" aria-labelledby="sistema-title">
      <div className="g-wrap">
        <h2 id="sistema-title" className="g-title">Del anuncio a la cita</h2>
        <p className="g-soft mt-3 mb-8 md:mb-10 max-w-[60ch]">Cada contacto recibe respuesta y queda guardado en un solo sitio. Este es un recorrido de ejemplo en una clínica.</p>
        <ol className="grid grid-cols-[minmax(0,1fr)] lg:grid-cols-3 gap-4 md:gap-5">
          <Card index={0} title="El anuncio atrae" text="Una campaña en Meta o TikTok lleva a la persona interesada a escribirte por WhatsApp.">
            <div className="glass-inner p-5">
              <p className="text-sm g-soft">Anuncio</p>
              <p className="mt-2 text-lg font-semibold leading-snug">Reserva tu primera limpieza facial</p>
              <span className="mt-5 inline-block rounded-full bg-[var(--lime)] text-[#0c1208] px-4 py-2 text-sm font-semibold">Escribir por WhatsApp</span>
            </div>
          </Card>

          <Card index={1} title="El bot responde" text="Contesta por WhatsApp con las plantillas que has aprobado y avisa a tu equipo cuando hace falta una persona.">
            <ul className="space-y-2.5" aria-label="Conversación de ejemplo">
              {CHAT.map((m) => (
                <li
                  key={m.text}
                  className={`w-fit max-w-[88%] rounded-2xl px-3.5 py-2.5 text-sm leading-snug ${
                    m.from === 'bot' ? 'glass-inner rounded-bl-md' : 'ml-auto bg-[var(--lime)] text-[#0c1208] rounded-br-md'
                  }`}
                >
                  <span className="sr-only">{m.from === 'bot' ? 'Bot: ' : 'Contacto: '}</span>
                  {m.text}
                </li>
              ))}
            </ul>
          </Card>

          <Card index={2} title="El CRM lo ordena" text="El contacto avanza por las fases de tu negocio, con su conversación y el siguiente paso a la vista.">
            <div className="glass-inner p-5">
              <p className="font-semibold">Laura</p>
              <p className="mt-0.5 text-sm g-soft">Limpieza facial · jueves, 17:30</p>
              <ul className="mt-5 grid grid-cols-2 gap-2" aria-label="Fases del contacto">
                {STAGES.map((s) => (
                  <li
                    key={s.name}
                    aria-current={s.current ? 'step' : undefined}
                    className={`rounded-xl px-3 py-2.5 text-sm font-medium ${
                      s.current
                        ? 'bg-[var(--lime)] text-[#0c1208]'
                        : s.done
                          ? 'border border-[var(--accent)]/50 text-[var(--accent)]'
                          : 'border border-dashed border-[rgb(var(--fg)/0.35)] text-[var(--soft)]'
                    }`}
                  >
                    {s.name}
                  </li>
                ))}
              </ul>
              <p className="mt-5 text-sm g-soft">Siguiente paso: recordatorio el miércoles</p>
            </div>
          </Card>
        </ol>
      </div>
    </section>
  );
}
