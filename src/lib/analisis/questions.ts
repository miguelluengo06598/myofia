/**
 * Cuestionario de /analisis: preguntas, opciones y reglas. ÚNICA fuente para la landing, la API y el panel.
 * Si cambias una pregunta o una opción, sube QUESTIONNAIRE_VERSION: cada solicitud guarda la versión que respondió.
 * No borres identificadores antiguos: el panel los necesita para leer solicitudes ya recibidas.
 */

export const QUESTIONNAIRE_VERSION = '2026-12-v1';
export const LEAD_SOURCE = 'landing_analisis_myofia';
export const DEMO_SOURCE = 'demo_interactiva_myofia';
/** Todo lo que entra por este cuestionario, desde /analisis o al final de /demo. */
export const LEAD_SOURCES: string[] = [LEAD_SOURCE, DEMO_SOURCE];

export interface Option<T extends string = string> { id: T; label: string }

export const SECTORS = [
  { id: 'salud', label: 'Salud y estética' },
  { id: 'inmobiliaria', label: 'Inmobiliaria' },
  { id: 'reformas', label: 'Construcción y reformas' },
  { id: 'formacion', label: 'Formación y educación' },
  { id: 'ecommerce', label: 'Comercio electrónico' },
  { id: 'restauracion', label: 'Restauración' },
  { id: 'servicios', label: 'Servicios profesionales' },
  { id: 'otro', label: 'Otro sector' },
] as const;

export const SERVICES = [
  { id: 'clientes', label: 'Conseguir más clientes' },
  { id: 'videos', label: 'Crear vídeos publicitarios con IA' },
  { id: 'campanas', label: 'Mejorar mis campañas de publicidad' },
  { id: 'whatsapp', label: 'Automatizar WhatsApp' },
  { id: 'telefono', label: 'Automatizar la atención telefónica' },
  { id: 'crm', label: 'Organizar mis clientes con un CRM' },
  { id: 'tareas', label: 'Automatizar tareas repetitivas' },
  { id: 'asesoria', label: 'Necesito que me asesoréis' },
] as const;

export const MANAGEMENT = [
  { id: 'whatsapp', label: 'WhatsApp y teléfono' },
  { id: 'excel', label: 'Excel u hojas de cálculo' },
  { id: 'crm', label: 'Un CRM' },
  { id: 'varias', label: 'Varias herramientas diferentes' },
  { id: 'ninguno', label: 'Todavía no tengo un sistema' },
  { id: 'otro', label: 'Otro' },
] as const;

export const ADS = [
  { id: 'meta', label: 'Sí, en Instagram y Facebook' },
  { id: 'google', label: 'Sí, en Google' },
  { id: 'varias', label: 'Sí, en varias plataformas' },
  { id: 'antes', label: 'He hecho publicidad anteriormente' },
  { id: 'no', label: 'Todavía no he empezado' },
] as const;

export const BUDGETS = [
  { id: 'lt500', label: 'Menos de 500 €' },
  { id: '500-1000', label: 'Entre 500 y 1.000 €' },
  { id: '1000-2000', label: 'Entre 1.000 y 2.000 €' },
  { id: '2000-5000', label: 'Entre 2.000 y 5.000 €' },
  { id: 'gt5000', label: 'Más de 5.000 €' },
  { id: 'asesoria', label: 'Prefiero que me asesoréis' },
] as const;

export const TIMINGS = [
  { id: 'ya', label: 'Lo antes posible' },
  { id: 'mes', label: 'Durante este mes' },
  { id: 'trimestre', label: 'En los próximos tres meses' },
  { id: 'explorando', label: 'Estoy explorando opciones' },
] as const;

export type SectorId = (typeof SECTORS)[number]['id'];
export type ServiceId = (typeof SERVICES)[number]['id'];
export type ManagementId = (typeof MANAGEMENT)[number]['id'];
export type AdsId = (typeof ADS)[number]['id'];
export type BudgetId = (typeof BUDGETS)[number]['id'];
export type TimingId = (typeof TIMINGS)[number]['id'];

/** Lo que se contesta en los pasos 1 a 5: nada de esto identifica a una persona. */
export interface Answers {
  sector: SectorId | null;
  sectorOther: string;
  services: ServiceId[];
  management: ManagementId | null;
  ads: AdsId | null;
  budget: BudgetId | null;
  timing: TimingId | null;
}

export const EMPTY_ANSWERS: Answers = { sector: null, sectorOther: '', services: [], management: null, ads: null, budget: null, timing: null };

export const TOTAL_STEPS = 6;
export const SECTOR_OTHER_MAX = 80;

/** Solo vídeos o publicidad: en el paso 3 se pregunta por su publicidad y no por cómo gestiona a sus clientes. */
export function asksAboutAds(services: readonly ServiceId[]): boolean {
  return services.length > 0 && services.every((s) => s === 'videos' || s === 'campanas');
}

const pick = <T extends string>(options: readonly { id: T }[], v: unknown): T | null => options.find((o) => o.id === v)?.id ?? null;

/** Limpia cualquier entrada (navegador o red): solo quedan opciones que existen, y solo una de las dos variantes del paso 3. */
export function normalizeAnswers(raw: unknown): Answers {
  const r = (raw && typeof raw === 'object' ? raw : {}) as Record<string, unknown>;
  const sector = pick(SECTORS, r.sector);
  const wanted = Array.isArray(r.services) ? r.services : [];
  const services = SERVICES.filter((s) => wanted.includes(s.id)).map((s) => s.id);
  const adsVariant = asksAboutAds(services);
  return {
    sector,
    sectorOther: sector === 'otro' && typeof r.sectorOther === 'string' ? r.sectorOther.replace(/[<>]/g, '').slice(0, SECTOR_OTHER_MAX) : '',
    services,
    management: adsVariant ? null : pick(MANAGEMENT, r.management),
    ads: adsVariant ? pick(ADS, r.ads) : null,
    budget: pick(BUDGETS, r.budget),
    timing: pick(TIMINGS, r.timing),
  };
}

/** ¿Está contestado el paso (0-4)? */
export function isStepDone(step: number, a: Answers): boolean {
  switch (step) {
    case 0: return a.sector !== null && (a.sector !== 'otro' || a.sectorOther.trim().length >= 2);
    case 1: return a.services.length > 0;
    case 2: return asksAboutAds(a.services) ? a.ads !== null : a.management !== null;
    case 3: return a.budget !== null;
    case 4: return a.timing !== null;
    default: return true;
  }
}

/** Primer paso sin contestar (0-4), o 5 si ya solo faltan los datos de contacto. */
export function firstPendingStep(a: Answers): number {
  for (let i = 0; i < TOTAL_STEPS - 1; i++) if (!isStepDone(i, a)) return i;
  return TOTAL_STEPS - 1;
}

export const labelOf = (options: readonly Option[], id: string | null | undefined): string => options.find((o) => o.id === id)?.label ?? id ?? '';

/** Pregunta y respuesta en texto, en orden. Lo usan la ficha del panel, los avisos y el CSV. */
export function answerRows(a: Answers): { label: string; value: string }[] {
  const rows = [
    { label: 'Sector', value: a.sector === 'otro' ? a.sectorOther.trim() || 'Otro sector' : labelOf(SECTORS, a.sector) },
    { label: 'Qué necesita', value: a.services.map((s) => labelOf(SERVICES, s)).join(', ') },
    a.ads ? { label: 'Publicidad actual', value: labelOf(ADS, a.ads) } : { label: 'Cómo gestiona sus clientes', value: labelOf(MANAGEMENT, a.management) },
    { label: 'Presupuesto al mes', value: labelOf(BUDGETS, a.budget) },
    { label: 'Cuándo quiere empezar', value: labelOf(TIMINGS, a.timing) },
  ];
  return rows.filter((r) => r.value);
}
