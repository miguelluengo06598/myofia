import { extrasOf, serviceOf, type DemoConfig } from './config';

/** Contactos inventados del CRM de demostración. Las cifras del panel se cuentan sobre ellos: no son resultados de nadie. */
export const COLUMNS = ['Nuevos', 'Contactados', 'Cualificados', 'Cita reservada', 'Clientes'] as const;
export type Source = 'Instagram Ads' | 'Facebook Ads' | 'TikTok Ads';
export interface Card { id: string; name: string; service: string; source: Source; column: number; next: string; reminder: string; talk: { from: 'bot' | 'lead'; text: string }[] }

export function sampleCards(c: DemoConfig): Card[] {
  const main = serviceOf(c);
  const all = [...extrasOf(c), main];
  const pick = (i: number) => all[i % all.length];
  return [
    { id: 'hugo', name: 'Hugo', service: pick(0), source: 'TikTok Ads', column: 0, next: 'Escribirle por WhatsApp', reminder: 'Hoy, si no contesta', talk: [] },
    { id: 'marta', name: 'Marta', service: main, source: 'Facebook Ads', column: 1, next: 'Resolver su duda', reminder: 'Mañana, si no contesta', talk: [{ from: 'bot', text: 'Hola, Marta. ¿En qué puedo ayudarte?' }, { from: 'lead', text: '¿Atendéis también los viernes?' }] },
    { id: 'ivan', name: 'Iván', service: pick(1), source: 'Instagram Ads', column: 2, next: 'Llamada del equipo', reminder: 'Hoy, a última hora', talk: [{ from: 'lead', text: 'Prefiero hablarlo con una persona' }, { from: 'bot', text: 'Claro. Aviso al equipo con el resumen de esta conversación.' }] },
    { id: 'diego', name: 'Diego', service: main, source: 'Instagram Ads', column: 3, next: 'Enviar el recordatorio', reminder: 'El día antes de la cita', talk: [{ from: 'lead', text: 'Quiero reservar una cita' }, { from: 'bot', text: 'Hecho. Queda anotada en la agenda.' }] },
    { id: 'nuria', name: 'Nuria', service: pick(2), source: 'Facebook Ads', column: 4, next: 'Preguntar cómo ha ido', reminder: 'Dentro de una semana', talk: [{ from: 'bot', text: 'Hola, Nuria. ¿Qué tal ha ido?' }, { from: 'lead', text: 'Muy bien, gracias' }] },
  ];
}

export const FOLLOW_UPS = [
  { id: 'cita', name: 'Recordatorio de cita', when: 'El día antes', text: 'Hola, {nombre}. Te recordamos tu cita de mañana. ¿Nos confirmas que vienes?' },
  { id: 'silencio', name: 'Si no contesta', when: 'A los dos días', text: 'Hola, {nombre}. ¿Quieres que te busquemos un hueco esta semana?' },
  { id: 'despues', name: 'Después de la cita', when: 'Al día siguiente', text: 'Hola, {nombre}. ¿Qué tal fue? Si tienes dudas, escríbenos por aquí.' },
] as const;
