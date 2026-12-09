import { getClientIp, isBlocked, reportSuspicious } from '@/lib/security';
import { getSiteOwnerId } from '@/lib/agencyAccess';
import { NextRequest, NextResponse } from 'next/server';
import { supabaseAdmin } from '@/lib/supabaseAdmin';
import { checkRateLimit, isValidEmail, sanitizeString } from '@/lib/validation';
import { resolveLeadMailer, sendLeadMail } from '@/lib/leadMailer';
import { leadAlertText, sendTelegram } from '@/lib/telegram';
import { leadEmail } from '@/lib/emailTemplates';

const PHONE_RE = /^[+()\d\s.-]{6,25}$/;

// POST /api/public/contact — solicitud desde la web pública (sin sesión).
// Siempre se guarda primero como solicitud, así no se pierde nada aunque el correo no esté configurado.
// El aviso por Telegram y por email va encima y nunca bloquea.
export async function POST(req: NextRequest) {
  try {
    const ip = getClientIp(req.headers);
    if (await isBlocked(ip)) return NextResponse.json({ error: 'Acceso denegado' }, { status: 403 });
    if (!checkRateLimit(`contact:${ip}`, 5, 60 * 1000).allowed) {
      await reportSuspicious({ ip, kind: 'rate_limited', path: req.nextUrl?.pathname, userAgent: req.headers.get('user-agent') });
      return NextResponse.json({ error: 'Demasiados intentos. Espera un momento.' }, { status: 429 });
    }

    let body: any;
    try {
      body = await req.json();
    } catch {
      return NextResponse.json({ error: 'Invalid request body' }, { status: 400 });
    }

    // Honeypot: las personas no ven este campo. Se finge éxito para que los bots no reintenten.
    if (typeof body.website === 'string' && body.website.trim() !== '') {
      await reportSuspicious({ ip, kind: 'bot_honeypot', path: req.nextUrl?.pathname, userAgent: req.headers.get('user-agent') });
      return NextResponse.json({ success: true });
    }

    const name = sanitizeString(body.name || '', 200);
    const email = (body.email || '').trim();
    const company = sanitizeString(body.company || '', 200);
    const phone = sanitizeString(body.phone || '', 25);
    const message = sanitizeString(body.message || '', 4000);

    if (!name) return NextResponse.json({ error: 'Dinos tu nombre' }, { status: 400 });
    if (!isValidEmail(email)) return NextResponse.json({ error: 'Introduce un email válido' }, { status: 400 });
    if (phone && !PHONE_RE.test(phone)) return NextResponse.json({ error: 'Introduce un teléfono válido' }, { status: 400 });
    if (!message) return NextResponse.json({ error: 'Cuéntanos qué necesitas' }, { status: 400 });

    // Una sola agencia por instalación (mismo criterio que el panel: SITE_OWNER_USER_ID o el perfil más antiguo).
    const ownerId = await getSiteOwnerId(supabaseAdmin);
    const { data: owner } = ownerId
      ? await supabaseAdmin.from('profiles').select('id, business_name').eq('id', ownerId).maybeSingle()
      : { data: null };

    // Tope en base de datos (vale para todas las instancias del servidor): por IP y en total por hora.
    const since = new Date(Date.now() - 3600_000).toISOString();
    const [{ count: porHora }, { count: porEmail }] = await Promise.all([
      supabaseAdmin.from('leads').select('id', { count: 'exact', head: true }).eq('source', 'website').gte('created_at', since),
      supabaseAdmin.from('leads').select('id', { count: 'exact', head: true }).eq('source', 'website').ilike('email', email.replace(/[\\%_]/g, (c: string) => `\\${c}`)).gte('created_at', since),
    ]);
    if ((porHora ?? 0) >= 60 || (porEmail ?? 0) >= 3) {
      await reportSuspicious({ ip, kind: 'rate_limited', path: req.nextUrl?.pathname, userAgent: req.headers.get('user-agent') });
      return NextResponse.json({ error: 'Hemos recibido muchas solicitudes. Inténtalo de nuevo en un rato.' }, { status: 429 });
    }

    if (!owner) {
      console.error('Contact form: no agency profile found to attach the lead to');
      return NextResponse.json({ error: 'El formulario no está disponible todavía' }, { status: 503 });
    }

    const { data: lead, error: insertError } = await supabaseAdmin
      .from('leads')
      .insert({ owner_id: owner.id, name, email, company: company || null, phone: phone || null, message, source: 'website' })
      .select('id')
      .single();

    if (insertError) {
      console.error('Contact form: failed to save lead:', insertError);
      return NextResponse.json({ error: 'No se pudo enviar. Inténtalo de nuevo.' }, { status: 500 });
    }

    const siteUrl = process.env.NEXT_PUBLIC_SITE_URL || process.env.NEXT_PUBLIC_APP_URL || new URL(req.url).origin;
    const panelUrl = `${siteUrl}/portal/leads${lead?.id ? `?open=${lead.id}` : ''}`;

    await sendTelegram(
      leadAlertText({ id: lead?.id, name, email, phone: phone || null, company: company || null, message }),
      { label: 'Abrir en el panel', url: panelUrl }
    );

    const mailer = await resolveLeadMailer(supabaseAdmin, owner.id).catch(() => null);
    if (mailer) {
      try {
        const mail = leadEmail(
          { name, email, phone: phone || null, company: company || null, message },
          { brand: owner.business_name || undefined, panelUrl }
        );
        await sendLeadMail(mailer, { ...mail, replyTo: email, idempotencyKey: lead?.id ? `lead-${lead.id}` : undefined });
      } catch (emailError) {
        console.error('Contact form: lead saved but email notification failed:', emailError);
      }
    } else {
      console.warn('Contact form: no email configured (RESEND_API_KEY, Ajustes → Email, or SMTP_* env vars) — lead saved, no email sent.');
    }

    return NextResponse.json({ success: true, id: lead?.id });
  } catch (error: any) {
    console.error('Contact form error:', error);
    return NextResponse.json({ error: 'No se pudo enviar. Inténtalo de nuevo.' }, { status: 500 });
  }
}
