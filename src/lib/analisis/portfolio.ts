/**
 * Anuncios del portfolio de /analisis. Por cada `id` hay tres archivos en public/media:
 * `<id>-720.mp4` (vídeo, solo se pide al reproducir), `<id>.webp` (portada) y `<id>-400.webp` (miniatura del abanico).
 */
export const PORTFOLIO = [
  { id: 'sin-grabarte', label: 'Myofia', detail: '¿Odias grabarte?' },
  { id: 'restaurante', label: 'Restaurante', detail: 'Presentación del local' },
  { id: 'que-vendes', label: 'Myofia', detail: 'Dime qué vendes' },
  { id: 'clinica', label: 'Clínica estética', detail: 'Presentación a cámara' },
  { id: 'microfono', label: 'Myofia', detail: 'Entrevista en la calle' },
  { id: 'caducado', label: 'Formación', detail: 'Plano roto' },
  { id: 'ecommerce', label: 'Tienda online', detail: 'Producto en la calle' },
  { id: 'podcast', label: 'Formación', detail: 'Formato pódcast' },
  { id: 'experiencia', label: 'Formación', detail: 'Historia con giro' },
] as const;

export interface FanVideo { id: string; label: string; detail: string }

/** Cuántas cartas se ven a la vez. */
export const FAN_VISIBLE = 5;

/**
 * Lugar de cada carta respecto a la del centro (…-2, -1, 0, 1, 2…), dando la vuelta al llegar al final.
 * Con un número par sobra una carta: queda detrás, a la derecha.
 */
export function fanOffset(index: number, active: number, total: number): number {
  const d = (((index - active) % total) + total) % total;
  return d > Math.floor(total / 2) ? d - total : d;
}
