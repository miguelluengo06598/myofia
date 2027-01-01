import { Check } from 'lucide-react';

const ROWS = [
  ['Antes de anunciar', 'Se publica y se ve qué pasa', 'Un plan pensado para tu negocio'],
  ['Los vídeos', 'Buscar quién grabe y esperar', 'Guion y vídeos hechos por nosotros'],
  ['Alguien escribe a las once', 'Se le contesta al día siguiente', 'El asistente le responde al momento'],
  ['El seguimiento', 'Chats, notas y hojas de cálculo', 'Cada contacto en tu CRM, con su historia'],
  ['Si algo no funciona', 'Cada proveedor mira solo su parte', 'Un equipo que responde de todo'],
  ['Las cuentas y los contactos', 'Repartidos entre varios', 'Son tuyos, también si dejamos de trabajar juntos'],
];

/** Por qué un solo equipo. Compara formas de trabajar, no a competidores concretos. */
export default function Versus() {
  return (
    <table className="az-versus">
      <thead><tr><td /><th scope="col">Cada pieza por su lado</th><th scope="col">Con Myofia</th></tr></thead>
      <tbody>
        {ROWS.map(([what, apart, us]) => <tr key={what}><th scope="row">{what}</th><td>{apart}</td><td><Check aria-hidden="true" /><span>{us}</span></td></tr>)}
      </tbody>
    </table>
  );
}
