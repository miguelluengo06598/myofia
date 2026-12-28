import { readAttribution, type Attribution } from '@/lib/analisis/attribution';
import { normalizeAnswers } from '@/lib/analisis/questions';
import { defaultsFor, normalizeDemo, type DemoConfig } from '@/lib/demo/config';
import { PHASES, type DemoReport, type PhaseId } from '@/lib/demo/report';
import type { Facts } from '@/lib/demo/rules';
import { fromFormSector } from '@/lib/demo/sectors';

export interface Booking { day: string; date: string; time: string; meeting: string; service: string }
export interface Line { from: 'bot' | 'lead'; text: string }

/** Estado de la demostración. Todo es ficticio o de la empresa: aquí no entra ningún dato personal. */
export interface Demo {
  phase: number;
  seen: PhaseId[];
  /** null hasta que se pulsa «Crear mi demostración» */
  config: DemoConfig | null;
  example: boolean;
  leadSent: boolean;
  messages: number;
  chat: DemoReport['chat'];
  /** Empresa con la que empezó la conversación con IA: si cambia, no se mezclan */
  chatFor: string;
  facts: Facts | null;
  booking: Booking | null;
  crm: boolean;
}

export const START: Demo = { phase: 0, seen: [], config: null, example: false, leadSent: false, messages: 0, chat: null, chatFor: '', facts: null, booking: null, crm: false };

/** Identifica la empresa de una conversación. */
export const chatKey = (c: DemoConfig) => `${c.company}|${c.sector}|${c.service}`;

const STORE = 'demo';
/** Lo que guarda el cuestionario de /analisis en esta misma pestaña */
const FORM_STORE = 'analisis';

const read = (key: string): Record<string, any> | null => {
  try { const v = JSON.parse(sessionStorage.getItem(key) || 'null'); return v && typeof v === 'object' ? v : null; } catch { return null; }
};

export function saveDemo(d: Demo): void {
  try { sessionStorage.setItem(STORE, JSON.stringify(d)); } catch { /* sin almacenamiento: sigue en memoria */ }
}

export function loadDemo(): Demo {
  const s = read(STORE);
  if (!s) return START;
  const config = s.config ? normalizeDemo(s.config) : null;
  const phase = Number.isInteger(s.phase) && s.phase >= 0 && s.phase < PHASES.length ? s.phase : 0;
  // Sin empresa configurada solo tienen sentido la primera pantalla y el formulario
  return { ...START, ...s, config, phase: config || phase === PHASES.length - 1 ? phase : 0, seen: PHASES.map((p) => p.id).filter((id) => Array.isArray(s.seen) && s.seen.includes(id)) };
}

/** Punto de partida: el sector y los servicios que ya se marcaron en /analisis. */
export function initialConfig(): DemoConfig {
  const a = normalizeAnswers(read(FORM_STORE)?.answers);
  const c = defaultsFor(fromFormSector(a.sector) ?? 'estetica');
  if (a.services.includes('telefono')) c.goal = 'llamadas';
  return c;
}

/** Campaña de la que viene la visita, también si entró por /analisis. */
export function demoAttribution(): Attribution {
  const now = readAttribution(window.location.href, document.referrer.startsWith(window.location.origin) ? '' : document.referrer);
  const before = read(FORM_STORE)?.attribution as Attribution | undefined;
  return now.utm_source || now.utm_campaign || !before ? now : before;
}

/** Pregunta en la que está el cuestionario, para que el botón «Atrás» del navegador la recupere. */
export const formStep = (): number => Number(read(FORM_STORE)?.step) || 0;

export function reportOf(d: Demo): DemoReport {
  const visited = PHASES.slice(0, -1).every((p) => d.seen.includes(p.id));
  return { started: !!d.config, completed: visited && !!d.config, phases: d.seen, chat: d.chat, messages: d.messages, booked: !!d.booking, crm: d.crm, example: d.example };
}
