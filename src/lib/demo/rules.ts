import { offer, type Preference } from './agenda';
import { companyOf, extrasOf, formal, hoursOf, serviceOf, type DemoConfig } from './config';

/**
 * Reglas locales de la conversación: qué se entiende de cada mensaje, qué se contesta sin IA y cómo cambia la ficha.
 * Sirven con la IA encendida (la ficha nunca gasta una llamada extra) y sin ella (dan también la respuesta).
 */
export const QUICK_REPLIES = ['Quiero más información', '¿Cuánto cuesta?', '¿Tenéis disponibilidad?', 'Quiero reservar una cita'] as const;

export type Intent = 'reservar' | 'disponibilidad' | 'precio' | 'persona' | 'salud' | 'horario' | 'informacion' | 'gracias' | 'otro';

const plain = (t: string) => t.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');

const PATTERNS: [Intent, RegExp][] = [
  ['persona', /\b(persona|humano|humana|agente|hablar con alguien|que me llam|llamadme|llamarme)/],
  ['salud', /\b(embaraz|medicaci|alergi|enferm|dolor|duele|diagnost|sintoma)/],
  ['precio', /\b(precio|cuesta|cuestan|coste|costo|tarifa|vale|cuanto|presupuesto|financia|descuento)/],
  ['reservar', /\b(reserv|cita|apunt|agendar|quedamos|me viene bien|perfecto|vale,|de acuerdo|a las \d|las \d{1,2}[:.]\d{2})/],
  ['disponibilidad', /\b(disponib|hueco|cuando|manana|tarde|lunes|martes|miercoles|jueves|viernes|sabado|domingo|semana)/],
  ['horario', /\b(horario|abris|abierto|cerrais|cerrado)/],
  ['informacion', /\b(informaci|servicio|ofrec|haceis|como funciona|que incluye|en que consiste|saber mas|detalle)/],
  ['gracias', /\b(gracias|adios|hasta luego)/],
];

export const intentOf = (text: string): Intent => PATTERNS.find(([, re]) => re.test(plain(text)))?.[0] ?? 'otro';

export function preferenceOf(text: string): Preference | null {
  const t = plain(text);
  if (/\b(por la tarde|tarde|tardes|despues de comer|al salir del trabajo)\b/.test(t)) return 'tarde';
  if (/\b(por la manana|de manana|mananas|primera hora|temprano)\b/.test(t)) return 'mañana';
  const at = t.match(/\ba las (\d{1,2})\b/);
  if (at) return Number(at[1]) >= 15 || Number(at[1]) < 8 ? 'tarde' : 'mañana';
  return null;
}

/** Respuesta predefinida. Nunca inventa precios, plazos ni valoraciones médicas. */
export function ruleReply(c: DemoConfig, text: string, known: Preference | null = null, now = new Date()): string {
  const u = formal(c);
  const { day, times } = offer(c, preferenceOf(text) ?? known, now);
  const slot = `el ${day.name.toLowerCase()} ${times.length > 1 ? `a las ${times[0]} o a las ${times[1]}` : `a las ${times[0]}`}`;
  const extras = extrasOf(c);
  switch (intentOf(text)) {
    case 'persona': return u ? 'Por supuesto. Aviso al equipo con el resumen de esta conversación para que hablen con usted.' : 'Claro. Aviso al equipo con el resumen de esta conversación para que hablen contigo.';
    case 'salud': return u ? 'Eso debe valorarlo un profesional. Se lo dejo anotado para que lo revisen con usted en la cita.' : 'Eso tiene que valorarlo un profesional. Lo dejo anotado para que lo vean contigo en la cita.';
    case 'precio': return u ? `Depende de lo que necesite, y prefiero no darle una cifra sin verlo. ¿Le propongo una cita para concretarlo? Tengo hueco ${slot}.` : `Depende de lo que necesites, y prefiero no darte una cifra sin verlo. ¿Te busco cita para concretarlo? Tengo hueco ${slot}.`;
    case 'reservar': return u ? `Perfecto. Puedo ofrecerle ${slot}. Elija la hora en la agenda y queda anotado.` : `¡Genial! Puedo ofrecerte ${slot}. Elige la hora en la agenda y lo dejo anotado.`;
    case 'disponibilidad': return u ? `Sí. El primer hueco que le encaja es ${slot}. ¿Cuál prefiere?` : `Sí. El primer hueco que te encaja es ${slot}. ¿Cuál prefieres?`;
    case 'horario': return `Nuestro horario es: ${hoursOf(c).toLowerCase()}. Por aquí ${u ? 'puede escribirnos' : 'puedes escribirnos'} también fuera de esas horas.`;
    case 'informacion': return `En ${companyOf(c)} ${u ? 'podemos ayudarle con' : 'podemos ayudarte con'}: ${[serviceOf(c), ...extras.slice(0, 3)].join(', ').toLowerCase()}. ${u ? '¿Prefiere que le atendamos por la mañana o por la tarde?' : '¿Te viene mejor por la mañana o por la tarde?'}`;
    case 'gracias': return u ? 'A usted. Si quiere, dejamos la cita reservada ahora mismo.' : '¡A ti! Si quieres, dejamos la cita reservada ahora mismo.';
    default: return u ? `Lo dejo anotado para el equipo. ¿Quiere que le busque un hueco? Tengo ${slot}.` : `Lo dejo anotado para el equipo. ¿Quieres que te busque un hueco? Tengo ${slot}.`;
  }
}

/* ── Ficha comercial ── */

export const STAGES = ['Nuevo', 'Contactado', 'Cualificado', 'Cita reservada'] as const;

export interface Facts {
  /** Posición en STAGES */
  stage: 0 | 1 | 2 | 3;
  service: string;
  interest: string;
  preference: Preference | null;
  next: string;
}

const INTEREST: Record<Intent, string> = {
  reservar: 'Quiere reservar', disponibilidad: 'Pregunta por fechas', precio: 'Pregunta por el precio', persona: 'Quiere hablar con una persona', salud: 'Consulta que debe ver un profesional',
  horario: 'Pregunta por el horario', informacion: 'Pide información', gracias: 'Conversación cerrada', otro: 'Ha hecho una consulta',
};
/** De más a menos fuerza: manda la intención más clara de toda la conversación, no la última. */
const STRENGTH: Intent[] = ['reservar', 'disponibilidad', 'precio', 'persona', 'salud', 'informacion', 'horario', 'otro', 'gracias'];

/** La ficha sale de lo que ha escrito el cliente. Lucía ya dijo en el formulario que prefiere la tarde. */
export function factsOf(c: DemoConfig, said: string[], o: { contacted: boolean; booked: boolean }): Facts {
  const intents = said.map(intentOf);
  const best = STRENGTH.find((i) => intents.includes(i));
  const all = plain(said.join(' '));
  const service = extrasOf(c).find((s) => all.includes(plain(s))) ?? serviceOf(c);
  const preference = said.reduce<Preference | null>((p, t) => preferenceOf(t) ?? p, 'tarde');
  const qualified = !!best && (['reservar', 'disponibilidad', 'precio'].includes(best) || said.length >= 3);
  const stage = o.booked ? 3 : qualified ? 2 : o.contacted || said.length ? 1 : 0;
  const next = o.booked ? 'Enviar el recordatorio' : best === 'persona' || best === 'salud' ? 'Llamada del equipo' : qualified ? 'Reservar la cita' : stage === 1 ? 'Resolver sus dudas' : 'Escribirle por WhatsApp';
  return { stage, service, interest: best ? INTEREST[best] : 'Solicitud recibida', preference, next };
}
