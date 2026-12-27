import { NextRequest, NextResponse } from 'next/server';
import { agencyUser } from '@/lib/routeAuth';
import { audit } from '@/lib/audit';
import { supabaseAdmin } from '@/lib/supabaseAdmin';
import { normalizeScoring } from '@/lib/analisis/scoring';
import { getScoring } from '@/lib/analisis/server';

// GET /api/leads/scoring → pesos de la puntuación comercial
export async function GET(req: NextRequest) {
  const auth = await agencyUser(req);
  if ('error' in auth) return auth.error;
  return NextResponse.json({ scoring: await getScoring(auth.ownerId) });
}

// PUT /api/leads/scoring { scoring } → vale para las solicitudes nuevas; las recibidas conservan la suya
export async function PUT(req: NextRequest) {
  const auth = await agencyUser(req, { write: true });
  if ('error' in auth) return auth.error;
  const body = await req.json().catch(() => null);
  if (!body?.scoring || typeof body.scoring !== 'object') return NextResponse.json({ error: 'Datos no válidos' }, { status: 400 });
  const scoring = normalizeScoring(body.scoring);
  const { error } = await supabaseAdmin.from('lead_settings').upsert({ owner_id: auth.ownerId, scoring, updated_at: new Date().toISOString() });
  if (error) {
    console.error('Puntuación:', error.message);
    return NextResponse.json({ error: 'No se pudo guardar' }, { status: 500 });
  }
  await audit(req, auth, 'scoring_changed');
  return NextResponse.json({ scoring });
}
