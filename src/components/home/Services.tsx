import { SERVICES } from '@/lib/services';

export default function Services() {
  return (
    <section id="servicios" className="g-section" aria-labelledby="servicios-title">
      <div className="g-wrap">
        <h2 id="servicios-title" className="g-title">Qué montamos por ti</h2>
        <p className="g-soft mt-3 max-w-[60ch]">
          Cuatro piezas conectadas entre sí. Te las entregamos montadas o las llevamos cada mes; la inversión en anuncios la pagas tú directamente a cada plataforma.
        </p>
        <ul className="mt-8 md:mt-10 grid md:grid-cols-2 gap-4">
          {SERVICES.map(({ id, icon: Icon, title, text }) => (
            <li key={id} id={id} className="glass p-6 md:p-8 scroll-mt-24">
              <Icon className="w-7 h-7 text-[var(--accent)]" aria-hidden="true" />
              <h3 className="text-xl font-semibold mt-6">{title}</h3>
              <p className="g-soft mt-2 max-w-[52ch]">{text}</p>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
