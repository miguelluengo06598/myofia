import { createHmac, randomBytes, scrypt as scryptCb, timingSafeEqual } from 'crypto';
import { promisify } from 'util';
import { supabaseAdmin } from '@/lib/supabaseAdmin';

/**
 * Páginas privadas protegidas con una clave que pone la agencia desde el panel.
 *
 * - La clave se guarda como hash scrypt con sal en `private_pages` (migrations/myofia-schema.sql).
 * - Quien acierta la clave recibe una cookie firmada con HMAC (ENCRYPTION_SECRET). La firma incluye el hash,
 *   así que al cambiar la clave todas las sesiones abiertas dejan de valer.
 */

const scrypt = promisify(scryptCb) as (pwd: string, salt: Buffer, keylen: number) => Promise<Buffer>;

export { PRIVATE_PAGES, PASSWORD_MIN, PASSWORD_MAX, SESSION_DAYS, type PrivateSlug } from '@/lib/privatePageConstants';
import { SESSION_DAYS, type PrivateSlug } from '@/lib/privatePageConstants';

export function cookieName(slug: PrivateSlug) {
  return `myofia_pp_${slug}`;
}

/* ── Hash de la clave ─────────────────────────────────────────────────────── */

export async function hashPassword(password: string): Promise<string> {
  const salt = randomBytes(16);
  const hash = await scrypt(password, salt, 32);
  return `scrypt$${salt.toString('base64')}$${hash.toString('base64')}`;
}

export async function verifyPassword(password: string, stored: string): Promise<boolean> {
  const [algo, saltB64, hashB64] = stored.split('$');
  if (algo !== 'scrypt' || !saltB64 || !hashB64) return false;
  const expected = Buffer.from(hashB64, 'base64');
  const actual = await scrypt(password, Buffer.from(saltB64, 'base64'), expected.length);
  return actual.length === expected.length && timingSafeEqual(actual, expected);
}

/* ── Clave guardada ───────────────────────────────────────────────────────── */

function isMissingTable(error: { code?: string; message?: string } | null) {
  return !!error && (error.code === '42P01' || error.code === 'PGRST205' || /private_pages/.test(error.message || ''));
}

/** Hash guardado para la página. `setup: true` si la tabla aún no existe en Supabase. */
export async function getPageHash(slug: PrivateSlug): Promise<{ hash: string | null; updatedAt: string | null; setup: boolean }> {
  const { data, error } = await supabaseAdmin.from('private_pages').select('password_hash, updated_at').eq('slug', slug).maybeSingle();
  if (error) return { hash: null, updatedAt: null, setup: isMissingTable(error) };
  return { hash: data?.password_hash ?? null, updatedAt: data?.updated_at ?? null, setup: false };
}

export async function setPagePassword(slug: PrivateSlug, password: string, userId: string): Promise<{ ok: boolean; setup?: boolean }> {
  const password_hash = await hashPassword(password);
  const { error } = await supabaseAdmin
    .from('private_pages')
    .upsert({ slug, password_hash, updated_by: userId, updated_at: new Date().toISOString() }, { onConflict: 'slug' });
  if (error) return { ok: false, setup: isMissingTable(error) };
  return { ok: true };
}

/* ── Sesión (cookie firmada) ──────────────────────────────────────────────── */

function secret(): string {
  const s = process.env.ENCRYPTION_SECRET;
  if (!s || s.length < 16) throw new Error('Falta ENCRYPTION_SECRET (mínimo 16 caracteres)');
  return s;
}

function sign(slug: string, exp: number, hash: string) {
  return createHmac('sha256', secret()).update(`${slug}.${exp}.${hash}`).digest('base64url');
}

export function makeSession(slug: PrivateSlug, hash: string): { value: string; maxAge: number } {
  const maxAge = SESSION_DAYS * 24 * 3600;
  const exp = Math.floor(Date.now() / 1000) + maxAge;
  return { value: `${exp}.${sign(slug, exp, hash)}`, maxAge };
}

export function checkSession(slug: PrivateSlug, value: string | undefined, hash: string | null): boolean {
  if (!value || !hash) return false;
  const [expStr, sig] = value.split('.');
  const exp = Number(expStr);
  if (!Number.isFinite(exp) || exp < Date.now() / 1000 || !sig) return false;
  const expected = Buffer.from(sign(slug, exp, hash));
  const given = Buffer.from(sig);
  return expected.length === given.length && timingSafeEqual(expected, given);
}
