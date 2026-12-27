import crypto from 'crypto';
import Anthropic from '@anthropic-ai/sdk';
import { NextRequest, NextResponse } from 'next/server';
import { getClientIp } from '@/lib/security';
import { supabaseAdmin } from '@/lib/supabaseAdmin';
import { isValidUUID } from '@/lib/validation';
import { DEMO_LIMITS } from './config';
import { ipScope } from './ip';
import { budgetNano, DEFAULT_MODEL, MAX_OUTPUT_TOKENS, MODELS, realCost } from './pricing';
import { tidyReply } from './prompt';

/** Demostración de IA: solo servidor. Ante cualquier duda (falta una clave, la base no responde…) no se llama a Claude. */

const COOKIE = 'myofia_demo';
const DAY = 86_400;
const CALL_TIMEOUT = 12_000;

const secret = () => (process.env.ENCRYPTION_SECRET || '').trim();
const hmac = (purpose: string, value: string) => crypto.createHmac('sha256', `${purpose}:${secret()}`).update(value).digest('base64url');

/** ¿Está todo lo necesario? El interruptor del panel (demo_settings) se comprueba aparte, en cada reserva. */
export function demoEnv() {
  const model = (process.env.DEMO_IA_MODEL || DEFAULT_MODEL).trim();
  const perIp = Number(process.env.DEMO_IA_MAX_PER_IP);
  const ready =
    process.env.DEMO_IA_ENABLED === 'true' && !!process.env.ANTHROPIC_API_KEY?.trim() && !!MODELS[model] && secret().length >= 32 &&
    !!process.env.TURNSTILE_SECRET_KEY?.trim() && !!process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY?.trim();
  return {
    ready, model,
    daily: budgetNano(process.env.DEMO_IA_DAILY_USD, 0.5),
    monthly: budgetNano(process.env.DEMO_IA_MONTHLY_USD, 5),
    perIp: Number.isInteger(perIp) && perIp > 0 ? perIp : 3,
  };
}

/* ── Sesión firmada ── */

export function signSession(id: string, now = Date.now()): string {
  const body = `${id}.${Math.floor(now / 1000) + DAY}`;
  return `${body}.${hmac('demo-session', body)}`;
}

export function readSession(token: string | undefined, now = Date.now()): string | null {
  const [id, exp, mac, extra] = (token || '').split('.');
  if (!id || !exp || !mac || extra !== undefined || !isValidUUID(id) || secret().length < 32) return null;
  const good = Buffer.from(hmac('demo-session', `${id}.${exp}`));
  const given = Buffer.from(mac);
  return good.length === given.length && crypto.timingSafeEqual(good, given) && Number(exp) * 1000 > now ? id : null;
}

export const sessionOf = (req: NextRequest) => readSession(req.cookies.get(COOKIE)?.value);

export function withSession(res: NextResponse, id: string): NextResponse {
  res.cookies.set(COOKIE, signSession(id), { httpOnly: true, sameSite: 'strict', secure: process.env.NODE_ENV === 'production', path: '/api/public/demo', maxAge: DAY });
  return res;
}

/* ── Visitante ── */

/** Huellas para contar sin guardar la IP ni el navegador. */
export function visitorOf(req: NextRequest) {
  const ip = ipScope(getClientIp(req.headers));
  return { ip: hmac('demo-ip', ip), visitor: hmac('demo-visitor', `${ip}|${(req.headers.get('user-agent') || '').slice(0, 300)}`) };
}

/** Solo desde nuestra propia página. */
export function sameOrigin(req: NextRequest): boolean {
  const origin = req.headers.get('origin');
  try { return !!origin && new URL(origin).host === req.headers.get('host'); } catch { return false; }
}

export async function passedTurnstile(token: unknown, ip: string): Promise<boolean> {
  if (typeof token !== 'string' || !token || token.length > 2048) return false;
  try {
    const res = await fetch('https://challenges.cloudflare.com/turnstile/v0/siteverify', {
      method: 'POST',
      body: new URLSearchParams({ secret: process.env.TURNSTILE_SECRET_KEY!.trim(), response: token, ...(ip !== 'unknown' && { remoteip: ip }) }),
      signal: AbortSignal.timeout(6000),
      cache: 'no-store',
    });
    return (await res.json())?.success === true;
  } catch {
    return false;
  }
}

/* ── Base de datos ── */

async function rpc(name: string, args: Record<string, unknown>): Promise<any> {
  const { data, error } = await supabaseAdmin.rpc(name, args);
  if (error) throw new Error(`${name}: ${error.message}`);
  return data;
}

export const startDemo = (v: { visitor: string; ip: string }, message: string, perIp: number): Promise<{ status: 'ok' | 'used' | 'off'; session?: string | null }> =>
  rpc('demo_start', { p_visitor: v.visitor, p_ip: v.ip, p_message: message, p_ttl_seconds: DEMO_LIMITS.seconds, p_max_per_ip: perIp });

export type Reserve = { status: 'ok' | 'replay' | 'busy' | 'failed' | 'expired' | 'exhausted' | 'budget' | 'off'; used?: number; reply?: string };
export const reserve = (session: string, message: string, question: string, cost: number, env: ReturnType<typeof demoEnv>): Promise<Reserve> =>
  rpc('demo_reserve', {
    p_session: session, p_message: message, p_question: question, p_cost_nano: cost,
    p_daily_nano: env.daily, p_monthly_nano: env.monthly, p_max_messages: DEMO_LIMITS.messages,
  });

/** Nunca lanza: si no se puede ajustar, se queda contado el máximo reservado. */
export async function settle(session: string, message: string, reply: string | null, cost: number | null): Promise<void> {
  for (let i = 0; i < 2; i++) {
    try { return await rpc('demo_settle', { p_session: session, p_message: message, p_reply: reply, p_cost_nano: cost }); } catch (e) { console.error('Demo IA:', (e as Error).message); }
  }
}

export interface Turn { question: string; reply: string }

/** Lo ya hablado sale de la base, no del navegador: nadie puede inventarse respuestas del asistente. */
export async function history(session: string): Promise<Turn[]> {
  const { data, error } = await supabaseAdmin.from('demo_turns').select('question, reply').eq('session_id', session).eq('status', 'done').order('created_at');
  if (error) throw new Error(error.message);
  return (data as Turn[]).filter((t) => t.question && t.reply).slice(-DEMO_LIMITS.messages);
}

/** Interruptor y saldo, para saber qué enseñar. La decisión de verdad se toma en demo_reserve. */
export async function demoOpen(env: ReturnType<typeof demoEnv>): Promise<boolean> {
  if (!env.ready) return false;
  const [{ data: s, error }, usage] = await Promise.all([supabaseAdmin.from('demo_settings').select('enabled').eq('id', true).maybeSingle(), spending()]);
  return !error && s?.enabled === true && usage.day < env.daily && usage.month < env.monthly;
}

export async function spending(): Promise<{ day: number; month: number; calls: number }> {
  const today = new Intl.DateTimeFormat('en-CA', { timeZone: 'Europe/Madrid', year: 'numeric', month: '2-digit', day: '2-digit' }).format(new Date());
  const { data, error } = await supabaseAdmin.from('demo_budget').select('period, spent_nano, calls').like('period', `%:${today.slice(0, 7)}%`);
  if (error) throw new Error(error.message);
  const of = (p: string) => data.find((r) => r.period === p);
  return { day: Number(of(`d:${today}`)?.spent_nano ?? 0), month: Number(of(`m:${today.slice(0, 7)}`)?.spent_nano ?? 0), calls: Number(of(`m:${today.slice(0, 7)}`)?.calls ?? 0) };
}

/* ── Claude ── */

let client: Anthropic | null = null;

/**
 * Una sola llamada, sin reintentos: cada reintento sería un gasto sin reservar.
 * `cost`: el real; 0 si la API la rechazó; null si no se sabe (corte o tiempo agotado) y hay que contar lo reservado.
 */
export async function askClaude(model: string, system: string, turns: Turn[], question: string): Promise<{ reply: string | null; cost: number | null }> {
  client ??= new Anthropic({ apiKey: process.env.ANTHROPIC_API_KEY!.trim(), maxRetries: 0, timeout: CALL_TIMEOUT });
  try {
    const res = await client.messages.create({
      model,
      max_tokens: MAX_OUTPUT_TOKENS,
      // Sin razonamiento: contaría dentro de los 150 tokens y dejaría la respuesta a medias
      thinking: { type: 'disabled' },
      output_config: { effort: 'low' },
      system,
      messages: [...turns.flatMap((t): Anthropic.MessageParam[] => [{ role: 'user', content: t.question }, { role: 'assistant', content: t.reply }]), { role: 'user', content: question }],
    });
    const text = res.content.map((b) => (b.type === 'text' ? b.text : '')).join('');
    const reply = res.stop_reason === 'refusal' ? '' : tidyReply(text, res.stop_reason === 'max_tokens');
    return { reply: reply || 'Con eso no puedo ayudarte en esta demostración. ¿Quieres saber algo de nuestros servicios o del horario?', cost: realCost(model, res.usage) };
  } catch (e) {
    if (e instanceof Anthropic.APIConnectionError) { console.error('Demo IA: sin respuesta de Claude'); return { reply: null, cost: null }; }
    if (e instanceof Anthropic.APIError && typeof e.status === 'number') {
      console.error('Demo IA: Claude devolvió', e.status);
      return { reply: null, cost: e.status < 500 ? 0 : null };
    }
    console.error('Demo IA:', (e as Error).message);
    return { reply: null, cost: null };
  }
}
