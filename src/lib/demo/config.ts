import { DEMO_SECTORS, sectorOf, type DaysId, type DemoSectorId, type GoalId } from './sectors';

/** Configuración de /demo. La limpian igual el navegador y el servidor. */
export const DEMO_LIMITS = { messages: 5, seconds: 180, messageChars: 250, configChars: 600 } as const;

/** El cliente ficticio de toda la demostración. Nunca se usa como dato de contacto real. */
export const LEAD_NAME = 'Lucía';

export const PERSONALITIES = [
  { id: 'cercano', label: 'Cercano', style: 'cercano y amable, tuteando' },
  { id: 'profesional', label: 'Profesional', style: 'profesional y cuidado, tratando de usted' },
  { id: 'directo', label: 'Directo', style: 'directo y breve, tuteando' },
] as const;

export const GOALS: readonly { id: GoalId; label: string; task: string }[] = [
  { id: 'reservas', label: 'Conseguir reservas', task: 'proponer una cita dentro del horario y acordar día y hora' },
  { id: 'llamadas', label: 'Agendar llamadas', task: 'proponer una llamada con el equipo y acordar día y hora' },
  { id: 'presupuestos', label: 'Solicitar presupuestos', task: 'entender qué necesita y proponer una visita o llamada para preparar el presupuesto' },
  { id: 'ventas', label: 'Vender servicios', task: 'ayudar a elegir el servicio que encaja y proponer el siguiente paso' },
  { id: 'consultas', label: 'Resolver consultas', task: 'resolver dudas sobre los servicios y los horarios y ofrecer una cita si encaja' },
];

export const DAYS: readonly { id: DaysId; label: string; days: readonly number[] }[] = [
  { id: 'lv', label: 'Lunes a viernes', days: [1, 2, 3, 4, 5] },
  { id: 'ls', label: 'Lunes a sábado', days: [1, 2, 3, 4, 5, 6] },
  { id: 'md', label: 'Martes a domingo', days: [2, 3, 4, 5, 6, 0] },
  { id: 'todos', label: 'Todos los días', days: [0, 1, 2, 3, 4, 5, 6] },
];

export type PersonalityId = (typeof PERSONALITIES)[number]['id'];

export interface DemoConfig {
  company: string;
  sector: DemoSectorId;
  service: string;
  assistant: string;
  /** Separados por comas */
  extras: string;
  days: DaysId;
  open: number;
  close: number;
  personality: PersonalityId;
  goal: GoalId;
}

/** Topes por texto libre. Juntos no pasan de DEMO_LIMITS.configChars. */
export const FIELD_MAX = { company: 60, service: 80, assistant: 30, extras: 200 } as const;

export function defaultsFor(sector: DemoSectorId): DemoConfig {
  const s = sectorOf(sector);
  return { company: '', sector, service: '', assistant: '', extras: '', days: s.days, open: s.open, close: s.close, personality: 'cercano', goal: s.goal };
}

/** Clínica Marea: la empresa de ejemplo. */
export const EXAMPLE: DemoConfig = { ...defaultsFor('estetica'), company: 'Clínica Marea', assistant: 'Laura' };

const clean = (v: unknown, max: number) => (typeof v === 'string' ? v.replace(/[\u0000-\u001f\u007f\u200b-\u200f\u2028-\u202e\u2060-\u2069<>{}]/g, ' ').replace(/\s+/g, ' ').trim().slice(0, max) : '');
const pick = <T extends string>(o: readonly { id: T }[], v: unknown, d: T): T => o.find((x) => x.id === v)?.id ?? d;
const hour = (v: unknown, d: number) => (Number.isInteger(v) && (v as number) >= 0 && (v as number) <= 24 ? (v as number) : d);

/** Limpia cualquier entrada: textos cortos en una línea, sin etiquetas ni caracteres invisibles, y un horario con sentido. */
export function normalizeDemo(raw: unknown): DemoConfig {
  const r = (raw && typeof raw === 'object' ? raw : {}) as Record<string, unknown>;
  const base = defaultsFor(pick(DEMO_SECTORS, r.sector, 'otro'));
  const open = hour(r.open, base.open);
  const close = hour(r.close, base.close);
  const valid = close - open >= 3;
  return {
    ...base,
    company: clean(r.company, FIELD_MAX.company),
    service: clean(r.service, FIELD_MAX.service),
    assistant: clean(r.assistant, FIELD_MAX.assistant),
    extras: clean(r.extras, FIELD_MAX.extras),
    days: pick(DAYS, r.days, base.days),
    open: valid ? open : base.open,
    close: valid ? close : base.close,
    personality: pick(PERSONALITIES, r.personality, base.personality),
    goal: pick(GOALS, r.goal, base.goal),
  };
}

export const cleanMessage = (v: unknown): string => clean(v, DEMO_LIMITS.messageChars + 1);

/* ── Lo que se enseña: los huecos se rellenan con la plantilla del sector ── */

export const companyOf = (c: DemoConfig) => c.company || 'Tu empresa';
export const assistantOf = (c: DemoConfig) => c.assistant || 'Laura';
export const serviceOf = (c: DemoConfig) => c.service || sectorOf(c.sector).service;
export const extrasOf = (c: DemoConfig) => (c.extras || sectorOf(c.sector).extras).split(',').map((x) => x.trim()).filter(Boolean).slice(0, 5);
export const phraseOf = (c: DemoConfig) => (c.service && c.service !== sectorOf(c.sector).service ? `«${c.service}»` : sectorOf(c.sector).phrase);
export const formal = (c: DemoConfig) => c.personality === 'profesional';
export const daysOf = (c: DemoConfig) => DAYS.find((d) => d.id === c.days)!;
export const clock = (minutes: number) => `${Math.floor(minutes / 60)}:${String(minutes % 60).padStart(2, '0')}`;
export const hoursOf = (c: DemoConfig) => `${daysOf(c).label}, de ${c.open}:00 a ${c.close}:00`;

/** Iniciales para el avatar de la empresa. */
export const initials = (name: string) => name.split(/\s+/).filter(Boolean).slice(0, 2).map((w) => w[0]!.toUpperCase()).join('') || 'M';

/** Primer mensaje del chat: se monta en el navegador, sin IA. */
export function greeting(c: DemoConfig): string {
  const who = `Soy ${assistantOf(c)}, asistente virtual de ${companyOf(c)}`;
  // La frase del sector tutea («tu vivienda»); de usted se nombra el servicio tal cual
  if (formal(c)) return `Hola, ${LEAD_NAME}. ${who}. He visto que le interesa «${serviceOf(c)}». ¿En qué puedo ayudarle?`;
  if (c.personality === 'directo') return `Hola, ${LEAD_NAME}. ${who}. Te interesa ${phraseOf(c)}, ¿verdad? Dime qué necesitas saber.`;
  return `Hola, ${LEAD_NAME}. ${who}. He visto que te interesa ${phraseOf(c)}. ¿En qué puedo ayudarte?`;
}
