import { ChevronDown } from 'lucide-react';

const QUESTIONS = [
  ['¿Cuánto cuesta?', 'Depende de las conexiones, los bots y los anuncios que necesites. La propuesta detalla el precio del montaje, la cuota mensual si la hay y los costes que van aparte.'],
  ['¿La inversión en anuncios está incluida?', 'No. La pagas tú directamente a Meta y TikTok. Los mensajes de WhatsApp también van aparte.'],
  ['¿El bot puede enviar algo que yo no haya visto?', 'Las plantillas no se activan sin tu aprobación y, además, las valida WhatsApp. Cuando hace falta una persona, el bot avisa a tu equipo.'],
  ['¿Lo lleváis vosotros o me lo quedo yo?', 'Como prefieras. Te lo entregamos montado, con formación para tu equipo, o lo llevamos y mejoramos cada mes.'],
  ['¿De quién son las cuentas y los contactos?', 'Tuyos. Trabajamos con acceso a tus cuentas publicitarias, y al terminar puedes pedir una copia de los datos de tus contactos.'],
  ['¿Cuánto se tarda en ponerlo en marcha?', 'Depende de lo que haya que conectar y de la validación de las plantillas. El calendario va en tu propuesta.'],
] as const;

export default function Faq() {
  return (
    <section id="preguntas" className="g-section" aria-labelledby="preguntas-title">
      <div className="g-wrap">
        <h2 id="preguntas-title" className="g-title">Antes de empezar</h2>
        <div className="glass faq mt-8 px-5 sm:px-8">
          {QUESTIONS.map(([q, a]) => (
            <details key={q}>
              <summary>{q}<ChevronDown className="w-5 h-5" aria-hidden="true" /></summary>
              <p className="g-soft pb-6 max-w-[70ch]">{a}</p>
            </details>
          ))}
        </div>
      </div>
    </section>
  );
}
