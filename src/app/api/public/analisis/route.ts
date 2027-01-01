import { after, NextRequest, NextResponse } from 'next/server';
import { getSiteOwnerId } from '@/lib/agencyAccess';
import { getClientIp, isBlocked, reportSuspicious } from '@/lib/security';
import { supabaseAdmin } from '@/lib/supabaseAdmin';
import { checkRateLimit, isValidUUID, sanitizeString } from '@/lib/validation';
import { notifyNewLead } from '@/lib/leadNotify';
import { LEGAL } from '@/lib/legal';
import { answerRows, DEMO_SOURCE, firstPendingStep, LEAD_SOURCE, LEAD_SOURCES, normalizeAnswers, QUESTIONNAIRE_VERSION, TOTAL_STEPS } from '@/lib/analisis/questions';
import { recommend } from '@/lib/analisis/recommendations';
import { scoreAnswers } from '@/lib/analisis/scoring';
import { normalizeAttribution } from '@/lib/analisis/attribution';
import { EMPTY_CONTACT, validateContact, type Contact } from '@/lib/analisis/contactFields';
import { toE164 } from '@/lib/analisis/phone';
import { countFunnel, getScoring } from '@/lib/analisis/server';
import { normalizeReport, reportRows } from '@/lib/demo/report';
import { callDays, callKey, callLabel, isFree, parseCall, type Call } from '@/lib/analisis/calls';
import { takenCalls } from '@/lib/analisis/callsServer';

export const runtime = 'nodejs';

const MAX_BODY = 16_000;
/** Topes por hora en base de datos. Son altos para no frenar una campaña que funcione. */
const MAX_PER_HOUR = 200;
const MAX_PER_EMAIL = 3;
const RETRY = 'No hemos podido guardar tu solicitud. Tus respuestas siguen aquí: inténtalo de nuevo.';

const fail = (error: string, status: number, extra: object = {}) => NextResponse.json({ error, ...extra }, { status });

// POST /api/public/analisis — solicitud completa del cuestionario, desde /analisis o al final de /demo (sin sesión).
// Con `demo` (qué ha probado) la solicitud queda marcada como llegada desde la demo.
// `submissionId` identifica el envío: repetirlo (doble clic, reintento sin conexión) nunca crea otra solicitud.
export async function POST(req: NextRequest) {
  try {
    const ip = getClientIp(req.headers);
    if (await isBlocked(ip)) return fail('Acceso denegado', 403);
    if (!checkRateLimit(`analisis:${ip}`, 8, 60_000).allowed) return fail('Demasiados intentos seguidos. Espera un minuto y vuelve a enviarlo.', 429);

    const text = await req.text();
    if (text.length > MAX_BODY) return fail('La solicitud es demasiado larga', 413);
    let body: Record<string, any>;
    try {
      body = JSON.parse(text);
      if (!body || typeof body !== 'object') throw new Error();
    } catch {
      return fail('No hemos entendido la solicitud', 400);
    }

    // Señuelo: las personas no ven este campo. Se responde como si nada para que el bot no reintente.
    if (typeof body.extra === 'string' && body.extra.trim()) {
      await reportSuspicious({ ip, kind: 'bot_honeypot', path: '/api/public/analisis', userAgent: req.headers.get('user-agent') });
      return NextResponse.json({ ok: true, recommendations: [] });
    }

    const submissionId = String(body.submissionId || '');
    if (!isValidUUID(submissionId)) return fail('No hemos entendido la solicitud', 400);

    const answers = normalizeAnswers(body.answers);
    const pending = firstPendingStep(answers);
    if (pending < TOTAL_STEPS - 1) return fail('Falta una respuesta por completar', 400, { step: pending });

    const raw = (body.contact && typeof body.contact === 'object' ? body.contact : {}) as Record<string, unknown>;
    const str = (k: keyof Contact, max: number) => sanitizeString(String(raw[k] ?? ''), max);
    const contact: Contact = {
      ...EMPTY_CONTACT,
      name: str('name', 120), company: str('company', 160), phone: str('phone', 25), country: str('country', 2) || 'ES',
      email: str('email', 254), website: str('website', 300), comments: str('comments', 2000), commercial: raw.commercial === true,
    };
    const errors = validateContact(contact, (p, c) => toE164(p, c) !== null);
    if (Object.keys(errors).length) return fail('Revisa los datos marcados', 400, { errors });

    const recommendations = recommend(answers);
    const done = (saved: Call | null) => NextResponse.json({ ok: true, recommendations, call: saved });

    const { data: previous, error: lookupError } = await supabaseAdmin.from('leads').select('id, questionnaire').eq('submission_id', submissionId).maybeSingle();
    if (lookupError) {
      console.error('Análisis: no se pudo consultar leads (¿falta migrations/2026-12-27-analisis.sql?):', lookupError.message);
      return fail(RETRY, 503);
    }
    // Repetida: se contesta con la hora que se guardó, no con la de ahora
    if (previous) return done(parseCall(previous.questionnaire?.call));

    // `call` solo llega desde /analisis: una hora, o null si prefiere que llamemos nosotros
    const asksCall = body.call !== undefined && !body.demo;
    const call = asksCall ? parseCall(body.call) : null;
    if (asksCall && body.call !== null && !(call && isFree(call, callDays()))) return fail('Esa hora ya no está disponible. Elige otra: tus datos siguen aquí.', 409, { slot: true });
    if (call && (await takenCalls())?.includes(callKey(call))) return fail('Esa hora se acaba de ocupar. Elige otra: tus datos siguen aquí.', 409, { slot: true });

    const since = new Date(Date.now() - 3600_000).toISOString();
    const recent = () => supabaseAdmin.from('leads').select('id', { count: 'exact', head: true }).in('source', LEAD_SOURCES).gte('created_at', since);
    const [{ count: total }, { count: sameEmail }] = await Promise.all([recent(), recent().ilike('email', contact.email.replace(/[\\%_]/g, (c) => `\\${c}`))]);
    if ((sameEmail ?? 0) >= MAX_PER_EMAIL) return fail('Ya hemos recibido tu solicitud. Te contactaremos pronto.', 429);
    if ((total ?? 0) >= MAX_PER_HOUR) return fail('Estamos recibiendo muchas solicitudes. Inténtalo de nuevo en unos minutos.', 429);

    const ownerId = await getSiteOwnerId(supabaseAdmin);
    const { data: owner } = ownerId ? await supabaseAdmin.from('profiles').select('id, business_name').eq('id', ownerId).maybeSingle() : { data: null };
    if (!owner) {
      console.error('Análisis: no hay perfil de agencia al que asignar la solicitud');
      return fail(RETRY, 503);
    }

    const demo = normalizeReport(body.demo);
    const attribution = normalizeAttribution(body.attribution);
    const seconds = Math.min(3600, Math.max(0, Math.round(Number(body.seconds) || 0)));
    const score = scoreAnswers(answers, await getScoring(owner.id));
    const now = new Date().toISOString();
    // Resumen legible: es lo que ven los avisos, el buscador y el CSV
    const message = [
      demo ? 'PROPUESTA DESDE LA DEMO INTERACTIVA' : asksCall ? 'LLAMADA PEDIDA' : 'ANÁLISIS GRATUITO',
      ...(asksCall ? [`Llamada: ${call ? `${callLabel(call)} (hora peninsular). Falta confirmarla` : 'sin hora elegida, prefiere que le llamemos'}`] : []),
      ...answerRows(answers).map((r) => `${r.label}: ${r.value}`),
      ...(contact.website ? [`Web o Instagram: ${contact.website}`] : []),
      ...(contact.comments ? [`Comentarios: ${contact.comments}`] : []),
      ...(demo ? reportRows(demo).map((r) => `Demo · ${r.label}: ${r.value}`) : []),
    ].join('\n');

    const lead = {
      name: contact.name, email: contact.email, company: contact.company, phone: toE164(contact.phone, contact.country), message,
    };
    const { data: saved, error } = await supabaseAdmin
      .from('leads')
      .insert({
        ...lead,
        owner_id: owner.id,
        source: demo ? DEMO_SOURCE : LEAD_SOURCE,
        website: contact.website || null,
        submission_id: submissionId,
        questionnaire: { version: QUESTIONNAIRE_VERSION, answers, comments: contact.comments || null, recommendations, seconds, ...(demo && { demo }), ...(asksCall && { call }) },
        attribution,
        consents: {
          privacy: { informed: true, basis: 'medidas precontractuales', policy: LEGAL.updated, at: now },
          commercial: { granted: contact.commercial, at: now },
        },
        score: score.total,
        score_detail: score,
      })
      .select('id')
      .single();

    if (error) {
      if (error.code === '23505') return done(call); // dos envíos a la vez: el otro ya la guardó
      console.error('Análisis: no se pudo guardar la solicitud:', error.message);
      return fail(RETRY, 500);
    }

    // Lo que no debe hacer esperar a la persona
    after(async () => {
      await countFunnel(demo ? 'demo_real_lead_created' : 'lead_created', { campaign: attribution.utm_campaign, ms: seconds * 1000 });
      if (call) await countFunnel('call_requested', { campaign: attribution.utm_campaign });
      await notifyNewLead(owner, { id: saved.id, ...lead }, req.url);
    });
    return done(call);
  } catch (err) {
    console.error('Análisis:', err);
    return fail(RETRY, 500);
  }
}
