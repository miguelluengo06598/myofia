/**
 * Google Analytics 4. Solo se carga si hay ID y la persona ha aceptado las cookies de análisis.
 * El ID («G-…») está en next.config.ts y solo se usa en la web publicada; NEXT_PUBLIC_GA_ID lo sustituye. Ver docs/GOOGLE_ANALYTICS.md
 */
export const GA_ID = /^G-[A-Z0-9]{6,12}$/.test((process.env.NEXT_PUBLIC_GA_ID || '').trim()) ? process.env.NEXT_PUBLIC_GA_ID!.trim() : '';

/** Nunca se mide en los paneles ni en las páginas de acceso o invitación. */
export const GA_EXCLUDED_PREFIXES = ['/portal', '/cliente', '/propuesta', '/auth', '/invite'];

type Gtag = (...args: unknown[]) => void;
declare global {
  interface Window { dataLayer?: unknown[]; gtag?: Gtag }
}

const UTM = ['utm_source', 'utm_medium', 'utm_campaign', 'utm_content', 'utm_term', 'utm_id'];

/** Dirección que se envía a Google: la ruta y, de los parámetros, solo los de campaña (en el resto puede haber enlaces de acceso). */
export function cleanLocation(href: string): string {
  const url = new URL(href);
  const keep = new URLSearchParams();
  for (const k of UTM) { const v = url.searchParams.get(k); if (v) keep.set(k, v.slice(0, 100)); }
  const q = keep.toString();
  return `${url.origin}${url.pathname}${q ? `?${q}` : ''}`;
}

/** De la web anterior solo se envía el dominio. */
export function cleanReferrer(referrer: string, origin: string): string {
  try { const r = new URL(referrer); return r.origin === origin || r.protocol === 'about:' ? '' : `${r.origin}/`; } catch { return ''; }
}

/** Apaga o enciende el envío. Google respeta esta marca incluso con su código ya cargado. */
export function setGaEnabled(on: boolean) {
  (window as unknown as Record<string, unknown>)[`ga-disable-${GA_ID}`] = !on;
}

export function loadGoogleAnalytics() {
  if (!GA_ID || window.gtag) return;
  window.dataLayer = window.dataLayer || [];
  // Google exige el objeto `arguments`, no un array
  window.gtag = function () { window.dataLayer!.push(arguments); }; // eslint-disable-line prefer-rest-params
  window.gtag('consent', 'default', { analytics_storage: 'granted', ad_storage: 'denied', ad_user_data: 'denied', ad_personalization: 'denied' });
  window.gtag('js', new Date());
  window.gtag('config', GA_ID, { send_page_view: false, allow_google_signals: false, allow_ad_personalization_signals: false, page_location: cleanLocation(location.href), page_referrer: cleanReferrer(document.referrer, location.origin) });
  const script = document.createElement('script');
  script.async = true;
  script.src = `https://www.googletagmanager.com/gtag/js?id=${GA_ID}`;
  document.head.appendChild(script);
}

export function gaPageView() {
  const page_location = cleanLocation(location.href);
  window.gtag?.('set', { page_location });
  window.gtag?.('event', 'page_view', { page_location, page_title: document.title });
}

/** Evento sin datos personales. No hace nada si no hay permiso o no hay ID. */
export function gaEvent(name: string, params: Record<string, string | number | undefined> = {}) {
  if (typeof window !== 'undefined') window.gtag?.('event', name, params);
}

/** Al retirar el permiso se deja de medir y se borran las cookies de Google Analytics. */
export function stopGoogleAnalytics() {
  if (!GA_ID) return;
  setGaEnabled(false);
  const parts = location.hostname.split('.');
  const domains = ['', ...parts.map((_, i) => `; domain=.${parts.slice(i).join('.')}`)];
  for (const c of document.cookie.split(';')) {
    const name = c.split('=')[0].trim();
    if (name === '_ga' || name.startsWith('_ga_')) for (const d of domains) document.cookie = `${name}=; max-age=0; path=/${d}`;
  }
}
