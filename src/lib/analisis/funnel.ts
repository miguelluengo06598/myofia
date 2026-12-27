/** Pasos que se miden en /analisis. Se guardan como recuentos por día: sin IP, sin identificadores y sin respuestas. */
export const FUNNEL_EVENTS = [
  'landing_view', 'form_start', 'form_step_view', 'form_step_complete', 'form_back', 'form_submit', 'lead_created',
  'whatsapp_click', 'meeting_click', 'meeting_booked', 'video_play', 'demo_start', 'demo_cta',
] as const;
export type FunnelEvent = (typeof FUNNEL_EVENTS)[number];

/** `lead_created` lo cuenta solo el servidor, al guardar: el navegador no puede inventárselo. */
export const CLIENT_EVENTS: readonly FunnelEvent[] = FUNNEL_EVENTS.filter((e) => e !== 'lead_created');

export const STEP_NAMES = ['Sector', 'Qué necesita', 'Situación actual', 'Presupuesto', 'Cuándo empezar', 'Datos de contacto'];

export interface FunnelRow { event: string; step: number; campaign: string; hits: number; ms_total: number }

export interface FunnelSummary {
  views: number;
  starts: number;
  submits: number;
  leads: number;
  avgSeconds: number | null;
  videos: number;
  demos: number;
  demoCtas: number;
  steps: { name: string; views: number; done: number }[];
}

export function summarizeFunnel(rows: FunnelRow[]): FunnelSummary {
  const sum = (event: FunnelEvent, step?: number) => rows.filter((r) => r.event === event && (step === undefined || r.step === step)).reduce((t, r) => t + Number(r.hits), 0);
  const leads = rows.filter((r) => r.event === 'lead_created');
  const timed = leads.filter((r) => Number(r.ms_total) > 0);
  const hits = timed.reduce((t, r) => t + Number(r.hits), 0);
  return {
    views: sum('landing_view'),
    starts: sum('form_start'),
    submits: sum('form_submit'),
    leads: sum('lead_created'),
    videos: sum('video_play'),
    demos: sum('demo_start'),
    demoCtas: sum('demo_cta'),
    avgSeconds: hits ? Math.round(timed.reduce((t, r) => t + Number(r.ms_total), 0) / hits / 1000) : null,
    steps: STEP_NAMES.map((name, i) => ({ name, views: sum('form_step_view', i + 1), done: i === STEP_NAMES.length - 1 ? sum('lead_created') : sum('form_step_complete', i + 1) })),
  };
}
