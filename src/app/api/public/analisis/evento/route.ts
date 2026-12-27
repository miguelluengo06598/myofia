import { NextRequest, NextResponse } from 'next/server';
import { getClientIp } from '@/lib/security';
import { checkRateLimit } from '@/lib/validation';
import { normalizeAttribution } from '@/lib/analisis/attribution';
import { CLIENT_EVENTS, type FunnelEvent } from '@/lib/analisis/funnel';
import { TOTAL_STEPS } from '@/lib/analisis/questions';
import { countFunnel } from '@/lib/analisis/server';

// POST /api/public/analisis/evento { event, step?, campaign? } — suma uno al recuento del día.
// No se guarda la IP, ni un identificador de la visita, ni lo que se ha contestado.
export async function POST(req: NextRequest) {
  const done = new NextResponse(null, { status: 204 });
  if (!checkRateLimit(`embudo:${getClientIp(req.headers)}`, 90, 60_000).allowed) return done;
  const text = await req.text().catch(() => '');
  if (text.length > 500) return done;
  let body: any = null;
  try { body = JSON.parse(text); } catch { return done; }
  if (!CLIENT_EVENTS.includes(body?.event)) return done;
  const step = Number.isInteger(body.step) && body.step >= 1 && body.step <= TOTAL_STEPS ? body.step : 0;
  await countFunnel(body.event as FunnelEvent, { step, campaign: normalizeAttribution({ utm_campaign: body.campaign }).utm_campaign });
  return done;
}
