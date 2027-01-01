/** Pasos que se miden en /analisis. Se guardan como recuentos por día: sin IP, sin identificadores y sin respuestas. */
export const FUNNEL_EVENTS = [
  'landing_view', 'form_start', 'form_step_view', 'form_step_complete', 'form_back', 'form_submit', 'lead_created',
  'whatsapp_click', 'meeting_click', 'meeting_booked', 'video_play', 'demo_cta',
  // Llamadas de /analisis: hora elegida en el calendario y solicitud guardada con hora
  'call_slot', 'call_requested',
  // Demo interactiva (/demo). Ninguno es una conversión: el contacto y la cita de la demo son ficticios.
  'demo_view', 'demo_start', 'demo_config_complete', 'demo_ad_view', 'demo_simulated_lead', 'demo_chat_start', 'demo_chat_complete',
  'demo_booking_simulated', 'demo_crm_view', 'demo_complete', 'demo_form_start', 'demo_form_submit', 'demo_real_lead_created',
] as const;
export type FunnelEvent = (typeof FUNNEL_EVENTS)[number];

/** Las solicitudes reales las cuenta solo el servidor, al guardar: el navegador no puede inventárselas. */
export const CLIENT_EVENTS: readonly FunnelEvent[] = FUNNEL_EVENTS.filter((e) => e !== 'lead_created' && e !== 'demo_real_lead_created' && e !== 'call_requested');

/** Recorrido de /demo, en orden, tal y como se lee en el panel. */
export const DEMO_FUNNEL: { event: FunnelEvent; label: string }[] = [
  { event: 'demo_view', label: 'Entran en la demo' },
  { event: 'demo_config_complete', label: 'Configuran su empresa' },
  { event: 'demo_simulated_lead', label: 'Envían el formulario ficticio' },
  { event: 'demo_chat_start', label: 'Hablan con el asistente' },
  { event: 'demo_booking_simulated', label: 'Reservan la cita ficticia' },
  { event: 'demo_crm_view', label: 'Ven el CRM' },
  { event: 'demo_complete', label: 'Terminan la demo' },
  { event: 'demo_form_start', label: 'Empiezan el formulario real' },
  { event: 'demo_real_lead_created', label: 'Solicitudes reales' },
];

export const STEP_NAMES = ['Sector', 'Qué necesita', 'Situación actual', 'Presupuesto', 'Cuándo empezar', 'Datos de contacto'];

export interface FunnelRow { event: string; step: number; campaign: string; hits: number; ms_total: number }

export interface FunnelSummary {
  views: number;
  starts: number;
  submits: number;
  leads: number;
  avgSeconds: number | null;
  videos: number;
  demoCtas: number;
  callSlots: number;
  calls: number;
  demo: { label: string; hits: number }[];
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
    demoCtas: sum('demo_cta'),
    callSlots: sum('call_slot'),
    calls: sum('call_requested'),
    demo: DEMO_FUNNEL.map((d) => ({ label: d.label, hits: sum(d.event) })),
    avgSeconds: hits ? Math.round(timed.reduce((t, r) => t + Number(r.ms_total), 0) / hits / 1000) : null,
    steps: STEP_NAMES.map((name, i) => ({ name, views: sum('form_step_view', i + 1), done: i === STEP_NAMES.length - 1 ? sum('lead_created') : sum('form_step_complete', i + 1) })),
  };
}
