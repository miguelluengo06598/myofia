/**
 * Vídeos: seguimiento interno de la agencia. Cada vídeo lo crea el equipo desde el panel
 * (cliente, avatar, lo que debe decir) y lo mueve por estados hasta entregarlo.
 */

const WORDS_PER_SECOND = 2.5;

/** Segundos aproximados que ocupa un texto hablado (voz natural ≈ 2,5 palabras/s). */
export function estimateSeconds(text: string): number {
  const words = (text.trim().match(/\S+/g) || []).length;
  return words === 0 ? 0 : Math.ceil(words / WORDS_PER_SECOND);
}

export type VideoStatus = 'requested' | 'scripting' | 'script_review' | 'production' | 'delivered' | 'cancelled';

export const STATUS_ORDER: VideoStatus[] = ['requested', 'scripting', 'script_review', 'production', 'delivered'];
export const ALL_STATUSES: VideoStatus[] = [...STATUS_ORDER, 'cancelled'];

export const STATUS_LABEL: Record<VideoStatus, string> = {
  requested: 'Por empezar',
  scripting: 'Guion',
  script_review: 'Revisión del cliente',
  production: 'En producción',
  delivered: 'Entregado',
  cancelled: 'Cancelado',
};

export const TONES = ['Cercano', 'Profesional', 'Divertido', 'Enérgico', 'Elegante', 'Directo'];

const clean = (v: unknown, max: number) => (typeof v === 'string' ? v.replace(/\u0000/g, '').trim().slice(0, max) : '');

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

/** Enlace http(s) o cadena vacía. Nunca javascript:, data:, etc. */
export function safeUrl(v: unknown): string {
  const s = clean(v, 500);
  if (!s) return '';
  try {
    const u = new URL(s);
    return u.protocol === 'https:' || u.protocol === 'http:' ? u.toString() : '';
  } catch {
    return '';
  }
}

export interface VideoInput {
  customerName: string;
  customerEmail: string;
  avatarId: string | null;
  scriptNotes: string;
  product: string;
  tone: string;
  cta: string;
  driveUrl: string;
  dueDate: string | null;
}

/** Valida un vídeo nuevo creado desde el panel. Devuelve el error en español o los datos limpios. */
export function validateVideoInput(body: any): { ok: true; value: VideoInput; seconds: number } | { ok: false; error: string } {
  const customerName = clean(body?.customerName, 200);
  if (!customerName) return { ok: false, error: 'Pon el nombre del cliente.' };
  const customerEmail = clean(body?.customerEmail, 200).toLowerCase();
  if (customerEmail && !EMAIL_RE.test(customerEmail)) return { ok: false, error: 'El email del cliente no es válido.' };
  const avatarRaw = clean(body?.avatarId, 40);
  if (avatarRaw && !UUID_RE.test(avatarRaw)) return { ok: false, error: 'Avatar no válido.' };
  const scriptNotes = clean(body?.scriptNotes, 4000);
  if (scriptNotes.length < 5) return { ok: false, error: 'Escribe qué debe contar el vídeo.' };
  const driveRaw = clean(body?.driveUrl, 500);
  const driveUrl = safeUrl(driveRaw);
  if (driveRaw && !driveUrl) return { ok: false, error: 'El enlace de los archivos no es válido.' };
  const dueRaw = clean(body?.dueDate, 10);
  const dueDate = /^\d{4}-\d{2}-\d{2}$/.test(dueRaw) ? dueRaw : null;
  return {
    ok: true,
    seconds: estimateSeconds(scriptNotes),
    value: {
      customerName,
      customerEmail,
      avatarId: avatarRaw || null,
      scriptNotes,
      product: clean(body?.product, 300),
      tone: clean(body?.tone, 40),
      cta: clean(body?.cta, 200),
      driveUrl,
      dueDate,
    },
  };
}

export interface AvatarInput {
  name: string;
  style: string;
  gender: string;
  tags: string[];
  image_url: string;
  preview_url: string | null;
  active: boolean;
}

/** Valida un avatar del catálogo (se pegan enlaces de imagen y, opcionalmente, de vídeo corto). */
export function sanitizeAvatar(input: any): AvatarInput | null {
  const name = clean(input?.name, 80);
  const imageUrl = safeUrl(input?.image_url);
  if (!name || !imageUrl) return null;
  const rawTags = Array.isArray(input?.tags) ? input.tags : typeof input?.tags === 'string' ? input.tags.split(',') : [];
  const tags: string[] = [];
  for (const t of rawTags) {
    const tag = clean(t, 24).toLowerCase().replace(/^#/, '');
    if (tag && !tags.includes(tag)) tags.push(tag);
  }
  return {
    name,
    style: clean(input?.style, 40),
    gender: clean(input?.gender, 20),
    tags: tags.slice(0, 10),
    image_url: imageUrl,
    preview_url: safeUrl(input?.preview_url) || null,
    active: input?.active !== false,
  };
}
