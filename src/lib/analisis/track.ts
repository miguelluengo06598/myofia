import { gaEvent } from '@/lib/googleAnalytics';
import { metaTrackOnce } from '@/lib/metaPixel';
import type { FunnelEvent } from './funnel';
import type { Attribution } from './attribution';

const sent = new Set<string>();

/**
 * Mide un paso del embudo. Solo viajan el nombre del evento, el número de paso y la campaña: ni respuestas ni datos
 * de contacto, y sin guardar nada en el navegador. Cada evento cuenta una vez por visita; las vueltas atrás, todas.
 */
export function track(event: FunnelEvent, attribution: Attribution = {}, step?: number): void {
  const key = `${event}:${step ?? 0}`;
  if (event !== 'form_back' && sent.has(key)) return;
  sent.add(key);
  gaEvent(event, step === undefined ? {} : { step }); // Google Analytics, solo con permiso de análisis
  const body = JSON.stringify({ event, step, campaign: attribution.utm_campaign });
  try {
    if (!navigator.sendBeacon?.('/api/public/analisis/evento', body)) {
      void fetch('/api/public/analisis/evento', { method: 'POST', body, keepalive: true }).catch(() => {});
    }
  } catch { /* medir no puede estropear la visita */ }
}

/**
 * Conversiones. Google: con las cookies de análisis aceptadas. Meta: solo con el píxel cargado, es decir, con las cookies de publicidad aceptadas.
 * Sin respuestas ni datos personales. `id` evita contarla dos veces.
 */
export function metaConversion(event: 'Lead' | 'Contact' | 'Schedule', id: string, from: 'analisis' | 'demo' = 'analisis'): void {
  // En Google solo cuenta como contacto la solicitud; WhatsApp y las reuniones ya llegan con track()
  if (event === 'Lead' && !sent.has(`lead:${id}`)) { sent.add(`lead:${id}`); gaEvent('generate_lead', { lead_source: from }); }
  if (typeof window === 'undefined' || typeof window.fbq !== 'function') return;
  metaTrackOnce(`${event}_${id}`, event, { content_name: from });
}
