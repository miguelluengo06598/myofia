import { NextRequest, NextResponse } from 'next/server';
import { getClientIp, isBlocked } from '@/lib/security';
import { supabaseAdmin } from '@/lib/supabaseAdmin';
import { checkRateLimit, isValidUUID } from '@/lib/validation';
import { cleanMessage, DEMO_LIMITS, normalizeDemo } from '@/lib/demo/config';
import { maxCost, maxInputTokens } from '@/lib/demo/pricing';
import { systemPrompt } from '@/lib/demo/prompt';
import { askClaude, demoEnv, demoOpen, history, passedTurnstile, reserve, sameOrigin, sessionOf, settle, startDemo, visitorOf, withSession, type Turn } from '@/lib/demo/server';

export const runtime = 'nodejs';
export const maxDuration = 25;

const MAX_BODY = 4_000;
const say = (code: string, error: string, status: number, extra: object = {}) => NextResponse.json({ code, error, ...extra }, { status });
const SAMPLE = () => say('sample', 'Ahora mismo te enseñamos una conversación de ejemplo.', 503);

/** Estado de una sesión: lo que queda y lo ya hablado, para que recargar no reinicie nada. */
async function stateOf(session: string) {
  const [{ data: s, error }, { count, error: e2 }, turns] = await Promise.all([
    supabaseAdmin.from('demo_sessions').select('expires_at').eq('id', session).maybeSingle(),
    supabaseAdmin.from('demo_turns').select('message_id', { count: 'exact', head: true }).eq('session_id', session).neq('status', 'failed'),
    history(session),
  ]);
  if (error || e2) throw new Error((error || e2)!.message);
  if (!s) return null;
  return { left: Math.max(0, DEMO_LIMITS.messages - (count ?? 0)), seconds: Math.max(0, Math.round((new Date(s.expires_at).getTime() - Date.now()) / 1000)), turns };
}

// GET /api/public/demo → ¿IA en directo, conversación de ejemplo o demostración ya empezada?
export async function GET(req: NextRequest) {
  try {
    if (!checkRateLimit(`demo-estado:${getClientIp(req.headers)}`, 30, 60_000).allowed) return SAMPLE();
    const env = demoEnv();
    if (!env.ready) return NextResponse.json({ mode: 'sample' });
    const id = sessionOf(req);
    const mine = id ? await stateOf(id) : null;
    if (mine) return NextResponse.json({ mode: 'live', started: true, ...mine });
    return NextResponse.json({ mode: (await demoOpen(env)) ? 'live' : 'sample' });
  } catch (e) {
    console.error('Demo IA:', (e as Error).message);
    return NextResponse.json({ mode: 'sample' });
  }
}

// POST /api/public/demo { id, text, config, token? } → un mensaje. El primero abre la demostración y exige Turnstile.
export async function POST(req: NextRequest) {
  try {
    const ip = getClientIp(req.headers);
    const env = demoEnv();
    if (!env.ready) return SAMPLE();
    if (!sameOrigin(req) || (await isBlocked(ip))) return say('forbidden', 'Acceso denegado', 403);
    if (!checkRateLimit(`demo:${ip}`, 12, 60_000).allowed) return say('slow', 'Vas muy rápido. Espera un momento.', 429);

    const raw = await req.text();
    if (raw.length > MAX_BODY) return say('invalid', 'El mensaje es demasiado largo', 413);
    let body: Record<string, unknown>;
    try { body = JSON.parse(raw); if (!body || typeof body !== 'object') throw new Error(); } catch { return say('invalid', 'No hemos entendido el mensaje', 400); }

    const messageId = String(body.id || '');
    const text = cleanMessage(body.text);
    if (!isValidUUID(messageId) || !text) return say('invalid', 'Escribe un mensaje', 400);
    if (text.length > DEMO_LIMITS.messageChars) return say('invalid', `Máximo ${DEMO_LIMITS.messageChars} caracteres`, 400);
    const config = normalizeDemo(body.config);

    let session = sessionOf(req);
    let fresh = false;
    if (!session) {
      if (!(await demoOpen(env))) return SAMPLE();
      if (!(await passedTurnstile(body.token, ip))) return say('check', 'No hemos podido comprobar que eres una persona. Inténtalo de nuevo.', 403);
      const started = await startDemo(visitorOf(req), messageId, env.perIp);
      if (started.status === 'off') return SAMPLE();
      if (started.status !== 'ok' || !started.session) return say('used', 'Ya has probado la demostración hoy. Puedes repetirla dentro de 24 horas.', 429);
      session = started.session;
      fresh = true;
    }
    const answer = (res: NextResponse) => (fresh ? withSession(res, session!) : res);

    const turns: Turn[] = await history(session);
    const system = systemPrompt(config);
    const cost = maxCost(env.model, maxInputTokens([system, text, ...turns.flatMap((t) => [t.question, t.reply])]));
    if (cost === null) return answer(SAMPLE());

    const r = await reserve(session, messageId, text, cost, env);
    const left = Math.max(0, DEMO_LIMITS.messages - (r.used ?? 0));
    switch (r.status) {
      case 'ok': break;
      case 'replay': return answer(NextResponse.json({ reply: r.reply, left }));
      case 'busy': return answer(say('busy', 'Todavía estoy respondiendo al mensaje anterior.', 409, { left }));
      case 'failed': return answer(say('failed', 'No he podido responder. Vuelve a enviarlo.', 502, { left }));
      case 'expired': return answer(say('ended', 'La demostración ha terminado.', 410, { left }));
      case 'exhausted': return answer(say('ended', 'Has usado los mensajes de la demostración.', 429, { left: 0 }));
      default: return answer(SAMPLE()); // presupuesto agotado, interruptor apagado o un estado que no conocemos
    }

    const { reply, cost: spent } = await askClaude(env.model, system, turns, text);
    await settle(session, messageId, reply, spent);
    if (!reply) return answer(say('failed', 'No he podido responder. Vuelve a enviarlo.', 502, { left: left + 1 }));
    const state = await stateOf(session).catch(() => null);
    return answer(NextResponse.json({ reply, left, seconds: state?.seconds }));
  } catch (e) {
    // Si falla la comprobación del presupuesto, se llega aquí sin haber llamado a Claude
    console.error('Demo IA:', (e as Error).message);
    return SAMPLE();
  }
}
