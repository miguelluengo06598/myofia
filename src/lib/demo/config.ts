import { labelOf, SECTORS, type SectorId } from '@/lib/analisis/questions';

/**
 * Configuración del asistente de prueba de /analisis y sus plantillas. Lo usan el navegador y el servidor.
 * El saludo y la conversación de ejemplo salen de aquí: no consumen la API.
 */
export const DEMO_LIMITS = { messages: 5, seconds: 180, messageChars: 250, configChars: 600 } as const;

export const PERSONALITIES = [
  { id: 'cercano', label: 'Cercano', style: 'cercano y amable, tuteando' },
  { id: 'profesional', label: 'Profesional', style: 'profesional y cuidado, tratando de usted' },
  { id: 'directo', label: 'Directo', style: 'directo y breve, tuteando' },
] as const;

export const GOALS = [
  { id: 'citas', label: 'Concertar citas', task: 'proponer una cita y acordar día y hora' },
  { id: 'cualificar', label: 'Conocer qué necesita cada cliente', task: 'averiguar qué necesita, para cuándo y con qué prioridad' },
  { id: 'dudas', label: 'Resolver dudas', task: 'resolver dudas sobre los servicios y los horarios' },
] as const;

export type PersonalityId = (typeof PERSONALITIES)[number]['id'];
export type GoalId = (typeof GOALS)[number]['id'];

export interface DemoConfig {
  company: string;
  sector: SectorId;
  assistant: string;
  services: string;
  hours: string;
  personality: PersonalityId;
  goal: GoalId;
}

/** Topes por campo de texto. Juntos no pasan de DEMO_LIMITS.configChars. */
export const FIELD_MAX = { company: 80, assistant: 40, services: 330, hours: 150 } as const;
export type FreeField = keyof typeof FIELD_MAX;

export const EMPTY_DEMO: DemoConfig = { company: '', sector: 'servicios', assistant: 'Sara', services: '', hours: '', personality: 'cercano', goal: 'citas' };

const clean = (v: unknown, max: number) => (typeof v === 'string' ? v.replace(/[\u0000-\u001f\u007f\u200b-\u200f\u2028-\u202e\u2060-\u2069<>{}]/g, ' ').replace(/\s+/g, ' ').trim().slice(0, max) : '');
const pick = <T extends string>(o: readonly { id: T }[], v: unknown, d: T): T => o.find((x) => x.id === v)?.id ?? d;

/** Limpia cualquier entrada: textos cortos en una línea, sin etiquetas ni caracteres invisibles. */
export function normalizeDemo(raw: unknown): DemoConfig {
  const r = (raw && typeof raw === 'object' ? raw : {}) as Record<string, unknown>;
  return {
    company: clean(r.company, FIELD_MAX.company),
    sector: pick(SECTORS, r.sector, EMPTY_DEMO.sector),
    assistant: clean(r.assistant, FIELD_MAX.assistant) || EMPTY_DEMO.assistant,
    services: clean(r.services, FIELD_MAX.services),
    hours: clean(r.hours, FIELD_MAX.hours),
    personality: pick(PERSONALITIES, r.personality, EMPTY_DEMO.personality),
    goal: pick(GOALS, r.goal, EMPTY_DEMO.goal),
  };
}

export const cleanMessage = (v: unknown): string => clean(v, DEMO_LIMITS.messageChars + 1);

/** Ejemplos por sector: rellenan los huecos que deje el visitante y sirven de pista en los campos. */
export const SECTOR_HINTS: Record<SectorId, { services: string; hours: string; ask: string }> = {
  salud: { services: 'Primera consulta, tratamientos faciales y corporales', hours: 'Lunes a viernes, de 10:00 a 20:00', ask: 'qué tratamiento te interesa' },
  inmobiliaria: { services: 'Venta de vivienda, valoraciones y búsqueda de inversión', hours: 'Lunes a sábado, de 10:00 a 19:00', ask: 'si quieres comprar o vender' },
  reformas: { services: 'Reformas integrales, cocinas y baños', hours: 'Lunes a viernes, de 9:00 a 18:00', ask: 'qué te gustaría reformar' },
  formacion: { services: 'Másteres y cursos especializados', hours: 'Lunes a viernes, de 9:00 a 19:00', ask: 'qué formación buscas' },
  ecommerce: { services: 'Asesoramiento de producto, envíos y devoluciones', hours: 'Lunes a viernes, de 9:00 a 18:00', ask: 'qué producto te interesa' },
  restauracion: { services: 'Reservas, grupos y eventos privados', hours: 'Martes a domingo, de 13:00 a 24:00', ask: 'para cuántas personas sería' },
  servicios: { services: 'Consulta inicial, propuesta y acompañamiento', hours: 'Lunes a viernes, de 9:00 a 18:00', ask: 'en qué podemos ayudarte' },
  otro: { services: 'Información, presupuestos y citas', hours: 'Lunes a viernes, de 9:00 a 18:00', ask: 'en qué podemos ayudarte' },
};

export const servicesOf = (c: DemoConfig) => c.services || SECTOR_HINTS[c.sector].services;
export const hoursOf = (c: DemoConfig) => c.hours || SECTOR_HINTS[c.sector].hours;
export const companyOf = (c: DemoConfig) => c.company || 'tu empresa';
export const sectorLabel = (c: DemoConfig) => labelOf(SECTORS, c.sector);
const formal = (c: DemoConfig) => c.personality === 'profesional';

/** Primer mensaje del chat, montado en el navegador. */
export function greeting(c: DemoConfig): string {
  const who = c.company ? `el asistente virtual de ${c.company}` : 'tu asistente virtual';
  const ask = SECTOR_HINTS[c.sector].ask;
  if (formal(c)) return `Buenos días. Soy ${c.assistant}, ${who}. ¿En qué puedo ayudarle?`;
  if (c.personality === 'directo') return `Hola, soy ${c.assistant}, ${who}. Cuéntame ${ask}.`;
  return `¡Hola! Soy ${c.assistant}, ${who}. ¿Me cuentas ${ask}?`;
}

/** Conversación de ejemplo para cuando la IA no está disponible. Preguntas y respuestas fijas con sus datos. */
export function sampleScript(c: DemoConfig): { question: string; reply: string }[] {
  const f = formal(c);
  const end = {
    citas: f ? '¿Le vendría bien el jueves a las 11:00 o a las 17:30?' : '¿Te viene mejor el jueves a las 11:00 o a las 17:30?',
    cualificar: f ? '¿Para cuándo lo necesitaría?' : '¿Para cuándo lo necesitarías?',
    dudas: f ? '¿Desea que le amplíe alguno?' : '¿Quieres que te cuente más de alguno?',
  }[c.goal];
  return [
    { question: '¿Qué servicios ofrecéis?', reply: `${f ? 'Trabajamos con' : 'Esto es lo que hacemos:'} ${servicesOf(c).replace(/\.$/, '')}. ${end}` },
    { question: '¿Qué horario tenéis?', reply: `${f ? 'Nuestro horario es' : 'Estamos'} ${hoursOf(c).replace(/^./, (x) => x.toLowerCase()).replace(/\.$/, '')}. Fuera de ese horario también ${f ? 'puede' : 'puedes'} escribir por aquí.` },
    { question: 'Quiero hablar con una persona', reply: f ? 'Por supuesto. Dejaría avisado al equipo con el resumen de esta conversación para que le llamen.' : 'Claro. Avisaría al equipo con el resumen de esta conversación para que te llamen.' },
  ];
}

/** Resumen de una línea para que el equipo sepa qué ha probado quien pide el análisis. */
export function demoSummary(c: DemoConfig): string {
  return [
    `He probado el asistente IA: ${c.assistant}${c.company ? ` para ${c.company}` : ''}`,
    `Objetivo: ${labelOf(GOALS, c.goal).toLowerCase()}`,
    ...(c.services ? [`Servicios: ${c.services}`] : []),
    ...(c.hours ? [`Horario: ${c.hours}`] : []),
  ].join('. ') + '.';
}
