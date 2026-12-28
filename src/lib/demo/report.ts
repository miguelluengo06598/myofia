import { DEMO_LIMITS } from './config';

/** Fases de /demo, en orden. */
export const PHASES = [
  { id: 'empresa', label: 'Tu empresa' },
  { id: 'anuncio', label: 'Tu anuncio' },
  { id: 'cliente', label: 'Tu cliente' },
  { id: 'asistente', label: 'Tu asistente IA' },
  { id: 'agenda', label: 'Tu agenda' },
  { id: 'crm', label: 'Tu CRM' },
  { id: 'propuesta', label: 'Tu propuesta' },
] as const;
export type PhaseId = (typeof PHASES)[number]['id'];

/** Qué ha probado quien pide la propuesta. Va con la solicitud real: sin la conversación ni datos ficticios. */
export interface DemoReport {
  started: boolean;
  completed: boolean;
  phases: PhaseId[];
  /** 'ia' si habló con Claude; 'guion' si fueron respuestas predefinidas */
  chat: 'ia' | 'guion' | null;
  messages: number;
  booked: boolean;
  /** Abrió alguna ficha o tarea del CRM */
  crm: boolean;
  /** Usó la empresa de ejemplo en vez de la suya */
  example: boolean;
}

/** Limpia lo que llega del navegador. null si no es un resumen de la demo. */
export function normalizeReport(raw: unknown): DemoReport | null {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return null;
  const r = raw as Record<string, unknown>;
  const seen = Array.isArray(r.phases) ? r.phases : [];
  const phases = PHASES.map((p) => p.id).filter((id) => seen.includes(id));
  const messages = Number.isInteger(r.messages) ? Math.min(DEMO_LIMITS.messages, Math.max(0, r.messages as number)) : 0;
  return {
    started: r.started === true,
    completed: r.completed === true && phases.length === PHASES.length,
    phases,
    chat: messages > 0 && (r.chat === 'ia' || r.chat === 'guion') ? r.chat : null,
    messages,
    booked: r.booked === true,
    crm: r.crm === true,
    example: r.example === true,
  };
}

/** Pregunta y respuesta en texto, para la ficha del panel y los avisos. */
export function reportRows(d: DemoReport): { label: string; value: string }[] {
  const name = (id: PhaseId) => PHASES.find((p) => p.id === id)!.label;
  return [
    { label: 'Recorrido', value: d.completed ? 'La completó' : d.started ? 'La empezó y saltó al formulario' : 'Fue directamente al formulario' },
    { label: 'Fases vistas', value: d.phases.length === PHASES.length ? 'Todas' : d.phases.map(name).join(', ') || 'Ninguna' },
    { label: 'Empresa usada', value: d.started ? (d.example ? 'La de ejemplo' : 'La suya') : 'Ninguna' },
    { label: 'Asistente', value: d.messages ? `${d.messages} ${d.messages === 1 ? 'mensaje' : 'mensajes'}${d.chat === 'ia' ? ' con la IA' : ' con respuestas predefinidas'}` : 'No escribió' },
    { label: 'Cita de prueba', value: d.booked ? 'La reservó (simulada)' : 'No la reservó' },
    { label: 'Interés en el CRM', value: d.crm ? 'Abrió fichas del CRM' : d.phases.includes('crm') ? 'Lo vio sin abrir fichas' : 'No llegó a verlo' },
  ];
}
