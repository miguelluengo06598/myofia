import type { SectorId } from '@/lib/analisis/questions';

/**
 * Plantillas de /demo por sector: anuncio, servicio, horario y tipos de cita. No consumen ninguna API.
 * `form` es el sector equivalente en el cuestionario real. `clip` es un vídeo de public/media (`<clip>-clip.mp4`).
 * Ningún texto promete precios, plazos ni resultados.
 */
export type DaysId = 'lv' | 'ls' | 'md' | 'todos';
export type GoalId = 'reservas' | 'llamadas' | 'presupuestos' | 'ventas' | 'consultas';

interface SectorTemplate {
  id: string;
  label: string;
  form: SectorId;
  company: string;
  service: string;
  /** El servicio dentro de una frase: «te interesa…» */
  phrase: string;
  extras: string;
  days: DaysId;
  open: number;
  close: number;
  goal: GoalId;
  clip: 'clinica' | 'restaurante' | 'ecommerce' | 'caducado';
  clipOf: string;
  headline: string;
  copy: string;
  cta: string;
  meetings: readonly [string, string];
}

export const DEMO_SECTORS = [
  {
    id: 'estetica', label: 'Clínica estética', form: 'salud', company: 'Clínica Marea', service: 'Primera valoración', phrase: 'una primera valoración',
    extras: 'Tratamiento facial, Tratamiento corporal, Depilación láser', days: 'lv', open: 10, close: 20, goal: 'reservas', clip: 'clinica', clipOf: 'clínica estética',
    headline: 'Reserva tu primera valoración', copy: '¿No sabes qué tratamiento te conviene? Cuéntanoslo y te orientamos.', cta: 'Reservar valoración', meetings: ['Visita en la clínica', 'Llamada'],
  },
  {
    id: 'dental', label: 'Clínica dental', form: 'salud', company: 'Dental Marea', service: 'Primera revisión', phrase: 'una primera revisión',
    extras: 'Limpieza dental, Ortodoncia, Implantes', days: 'lv', open: 9, close: 20, goal: 'reservas', clip: 'clinica', clipOf: 'clínica estética',
    headline: 'Pide tu primera revisión', copy: '¿Llevas tiempo aplazándolo? Elige tú el día y la hora.', cta: 'Pedir revisión', meetings: ['Visita en la clínica', 'Llamada'],
  },
  {
    id: 'inmobiliaria', label: 'Inmobiliaria', form: 'inmobiliaria', company: 'Casa Norte', service: 'Valoración de vivienda', phrase: 'una valoración de tu vivienda',
    extras: 'Venta de vivienda, Alquiler, Búsqueda de vivienda', days: 'ls', open: 10, close: 19, goal: 'llamadas', clip: 'caducado', clipOf: 'formación técnica',
    headline: '¿Piensas vender tu casa?', copy: 'Empieza por saber cuánto puede valer. Lo vemos contigo.', cta: 'Pedir valoración', meetings: ['Visita a la vivienda', 'Llamada'],
  },
  {
    id: 'reformas', label: 'Construcción y reformas', form: 'reformas', company: 'Reformas Alba', service: 'Reforma integral', phrase: 'una reforma integral',
    extras: 'Reforma de cocina, Reforma de baño, Ampliaciones', days: 'lv', open: 9, close: 18, goal: 'presupuestos', clip: 'caducado', clipOf: 'formación técnica',
    headline: 'Solicita tu presupuesto personalizado', copy: 'Cuéntanos qué quieres cambiar y vamos a verlo.', cta: 'Pedir presupuesto', meetings: ['Visita a la obra', 'Videollamada'],
  },
  {
    id: 'formacion', label: 'Formación', form: 'formacion', company: 'Escuela Faro', service: 'Programa formativo', phrase: 'nuestro programa formativo',
    extras: 'Curso especializado, Máster, Formación para empresas', days: 'lv', open: 9, close: 19, goal: 'llamadas', clip: 'caducado', clipOf: 'formación técnica',
    headline: 'Descubre nuestro programa formativo', copy: 'Habla con nosotros y averigua si encaja con lo que buscas.', cta: 'Quiero información', meetings: ['Llamada con orientación', 'Visita a la escuela'],
  },
  {
    id: 'ecommerce', label: 'Comercio electrónico', form: 'ecommerce', company: 'Tienda Lumbre', service: 'Asesoría de producto', phrase: 'una asesoría de producto',
    extras: 'Novedades, Pedidos para regalo, Cambios y devoluciones', days: 'lv', open: 9, close: 18, goal: 'ventas', clip: 'ecommerce', clipOf: 'tienda online',
    headline: 'Encuentra el tuyo', copy: '¿Dudas entre varios? Escríbenos y te ayudamos a elegir.', cta: 'Quiero que me ayudéis', meetings: ['Videollamada', 'Llamada'],
  },
  {
    id: 'restauracion', label: 'Restauración', form: 'restauracion', company: 'Casa Brasa', service: 'Reserva de mesa', phrase: 'una reserva de mesa',
    extras: 'Comida de grupo, Evento privado, Menú del día', days: 'md', open: 13, close: 23, goal: 'reservas', clip: 'restaurante', clipOf: 'restaurante',
    headline: 'Tu mesa te está esperando', copy: 'Reserva en un minuto y ven a probar la carta.', cta: 'Reservar mesa', meetings: ['Mesa en sala', 'Mesa en terraza'],
  },
  {
    id: 'servicios', label: 'Servicios profesionales', form: 'servicios', company: 'Estudio Vega', service: 'Consulta inicial', phrase: 'una consulta inicial',
    extras: 'Propuesta a medida, Acompañamiento, Revisión', days: 'lv', open: 9, close: 18, goal: 'llamadas', clip: 'clinica', clipOf: 'clínica estética',
    headline: 'Cuéntanos tu caso', copy: 'Te escuchamos y te decimos cómo podemos ayudarte.', cta: 'Pedir consulta', meetings: ['Videollamada', 'Reunión en persona'],
  },
  {
    id: 'otro', label: 'Otro', form: 'otro', company: 'Tu Marca', service: 'Primera consulta', phrase: 'una primera consulta',
    extras: 'Información general, Presupuesto, Seguimiento', days: 'lv', open: 9, close: 18, goal: 'consultas', clip: 'ecommerce', clipOf: 'tienda online',
    headline: 'Hablemos de lo que necesitas', copy: 'Escríbenos y te contamos cómo podemos ayudarte.', cta: 'Quiero información', meetings: ['Llamada', 'Reunión en persona'],
  },
] as const satisfies readonly SectorTemplate[];

export type DemoSectorId = (typeof DEMO_SECTORS)[number]['id'];
export const sectorOf = (id: DemoSectorId): SectorTemplate => DEMO_SECTORS.find((s) => s.id === id) ?? DEMO_SECTORS[DEMO_SECTORS.length - 1];

/** Sector del cuestionario → sector de la demo, para quien ya lo había contestado en /analisis. */
export const fromFormSector = (id: unknown): DemoSectorId | null => DEMO_SECTORS.find((s) => s.form === id)?.id ?? null;
