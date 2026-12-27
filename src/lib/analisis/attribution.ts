/** De dónde viene la visita. Solo datos de la campaña: nunca identificadores de persona ni el clic (fbclid, gclid). */
export const UTM_KEYS = ['utm_source', 'utm_medium', 'utm_campaign', 'utm_content', 'utm_term'] as const;
export type Attribution = Partial<Record<(typeof UTM_KEYS)[number] | 'landing' | 'referrer', string>>;

const clean = (v: unknown, max = 150) => (typeof v === 'string' ? v.replace(/[<>\u0000-\u001f]/g, '').trim().slice(0, max) : '');

export function normalizeAttribution(raw: unknown): Attribution {
  const r = (raw && typeof raw === 'object' ? raw : {}) as Record<string, unknown>;
  const out: Attribution = {};
  for (const k of [...UTM_KEYS, 'landing', 'referrer'] as const) {
    const v = clean(r[k]);
    if (v) out[k] = v;
  }
  return out;
}

/** Lee la campaña de la URL. Del sitio de procedencia se queda solo con el dominio y la ruta, sin parámetros. */
export function readAttribution(url: string, referrer: string): Attribution {
  const u = new URL(url);
  let from = '';
  try {
    const r = new URL(referrer);
    from = r.host + (r.pathname === '/' ? '' : r.pathname);
  } catch { /* visita directa */ }
  return normalizeAttribution({ ...Object.fromEntries(UTM_KEYS.map((k) => [k, u.searchParams.get(k)])), landing: u.pathname, referrer: from });
}
