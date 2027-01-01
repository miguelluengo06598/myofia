import { NextRequest, NextResponse } from 'next/server';
import { getClientIp } from '@/lib/security';
import { checkRateLimit } from '@/lib/validation';
import { takenCalls } from '@/lib/analisis/callsServer';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

// GET /api/public/analisis/agenda — horas de llamada ya pedidas. Solo fecha y hora: nunca de quién son.
export async function GET(req: NextRequest) {
  const allowed = checkRateLimit(`agenda:${getClientIp(req.headers)}`, 30, 60_000).allowed;
  // Si no se puede leer se ofrecen todas: al enviar se vuelve a comprobar
  const taken = allowed ? await takenCalls().catch(() => null) : null;
  return NextResponse.json({ taken: taken ?? [] }, { headers: { 'Cache-Control': 'no-store' } });
}
