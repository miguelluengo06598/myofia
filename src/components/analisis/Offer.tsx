/** Las cinco piezas, cada una con una muestra de lo que es. Los datos de las muestras son de ejemplo. */
const PIECES = [
  {
    name: 'Estrategia',
    text: 'Estudiamos tu negocio, tu cliente y lo que anuncia tu competencia. De ahí sale un plan: a quién hablar, qué decirle y dónde.',
    get: 'Un plan por escrito antes de invertir en anuncios.',
    show: (
      <dl className="az-sheet">
        {[['A quién', 'Familias que van a reformar'], ['Qué les frena', 'Que el precio suba a mitad de obra'], ['Qué decimos', 'Presupuesto cerrado antes de empezar']].map(([k, v]) => <div key={k}><dt>{k}</dt><dd>{v}</dd></div>)}
      </dl>
    ),
  },
  {
    name: 'Vídeos',
    text: 'Escribimos los guiones y creamos los vídeos con inteligencia artificial. Sin rodajes, sin actores y sin que tengas que ponerte delante de la cámara.',
    get: 'Anuncios distintos para probar cuál funciona mejor.',
    show: (
      <div className="az-trio">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        {['ecommerce', 'podcast', 'restaurante'].map((id) => <img key={id} src={`/media/${id}-400.webp`} alt="" width={400} height={711} loading="lazy" decoding="async" />)}
      </div>
    ),
  },
  {
    name: 'Campañas',
    text: 'Publicamos en Instagram, Facebook y TikTok, miramos qué trae contactos de verdad y movemos el presupuesto hacia lo que responde.',
    get: 'Campañas en tus propias cuentas publicitarias.',
    show: (
      <ul className="az-runs">
        {[['Presupuesto cerrado', 'Se queda', true], ['Antes y después', 'Se queda', true], ['Oferta de temporada', 'En pausa', false]].map(([n, s, on]) => <li key={String(n)} data-on={on}><i /><b>{n}</b><span>{s}</span></li>)}
      </ul>
    ),
  },
  {
    name: 'Asistente de WhatsApp',
    text: 'Responde al momento a quien llega de un anuncio, resuelve sus dudas y le propone una cita. Si hace falta una persona, avisa a tu equipo.',
    get: 'Respuesta inmediata, también de noche y en festivo.',
    show: (
      <div className="az-talk">
        <p className="az-msg az-msg--lead">¿Hacéis reformas de cocina?</p>
        <p className="az-msg">Sí. ¿Te va bien que vayamos a verla el jueves a las 17:00?</p>
        <p className="az-msg az-msg--lead">Perfecto</p>
      </div>
    ),
  },
  {
    name: 'CRM a tu medida',
    text: 'Cada contacto queda guardado con su conversación, su cita y el anuncio del que vino, en las fases que ya usa tu equipo.',
    get: 'Saber en qué punto está cada cliente sin preguntar.',
    show: (
      <ol className="az-lanes">
        {[['Nuevos', ['Iván', 'Marta']], ['Con cita', ['Lucía']], ['Clientes', ['Pablo']]].map(([t, people]) => <li key={String(t)}><span>{t}</span>{(people as string[]).map((n) => <b key={n}>{n}</b>)}</li>)}
      </ol>
    ),
  },
];

export default function Offer() {
  return (
    <ul className="az-offer">
      {PIECES.map((p) => (
        <li key={p.name}>
          <h3>{p.name}</h3>
          <div><p>{p.text}</p><p className="az-offer__get">{p.get}</p></div>
          <div className="az-offer__show" aria-hidden="true">{p.show}</div>
        </li>
      ))}
    </ul>
  );
}
