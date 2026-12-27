const STEPS = [
  ['Análisis y propuesta', 'Vemos cómo te llegan hoy los contactos y quién los atiende. Con eso preparamos la propuesta de campaña.'],
  ['Montaje', 'Creamos los anuncios y montamos el CRM a tu gusto, con las fases y los campos que usa tu equipo.'],
  ['WhatsApp y plantillas', 'Conectamos los bots, probamos cada recorrido y revisamos contigo las plantillas. Cuando las apruebas, las enviamos a WhatsApp para su validación.'],
  ['Lanzamiento', 'Activamos la campaña y el sistema. Te lo entregamos con formación o lo llevamos y mejoramos cada mes.'],
] as const;

export default function Process() {
  return (
    <section id="metodo" className="g-section" aria-labelledby="metodo-title">
      <div className="g-wrap">
        <h2 id="metodo-title" className="g-title">De la propuesta al lanzamiento</h2>
        <ol className="glass mt-8 md:mt-10 p-6 md:p-8 grid md:grid-cols-2 lg:grid-cols-4 gap-8">
          {STEPS.map(([title, text], i) => (
            <li key={title}>
              <span className="grid place-items-center w-9 h-9 rounded-full bg-[var(--lime)] text-[#0c1208] text-sm font-semibold" aria-hidden="true">{i + 1}</span>
              <h3 className="g-sub mt-5">{title}</h3>
              <p className="g-soft mt-2 text-[15px]">{text}</p>
            </li>
          ))}
        </ol>
      </div>
    </section>
  );
}
