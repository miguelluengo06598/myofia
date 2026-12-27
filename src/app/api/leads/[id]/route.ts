import { NextRequest, NextResponse } from 'next/server';
import { supabaseAdmin } from '@/lib/supabaseAdmin';
import { agencyUser } from '@/lib/routeAuth';
import { isValidUUID, sanitizeString } from '@/lib/validation';
import { audit } from '@/lib/audit';

const VALID_STATUSES = ['new', 'contacted', 'won', 'lost'];

// PATCH /api/leads/[id] { status?, notes?, score_manual? }  (score_manual null = volver a la puntuación automática)
export async function PATCH(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if (!isValidUUID(id)) return NextResponse.json({ error: 'Solicitud no válida' }, { status: 400 });
  const auth = await agencyUser(req, { write: true });
  if ('error' in auth) return auth.error;

  const body = await req.json().catch(() => null);
  if (!body || typeof body !== 'object') return NextResponse.json({ error: 'Datos no válidos' }, { status: 400 });

  const updates: Record<string, unknown> = { updated_at: new Date().toISOString() };
  if (body.status !== undefined) {
    if (!VALID_STATUSES.includes(body.status)) return NextResponse.json({ error: 'Estado no válido' }, { status: 400 });
    updates.status = body.status;
  }
  if (body.notes !== undefined) updates.notes = body.notes ? sanitizeString(body.notes, 4000) : null;

  if (body.score_manual !== undefined) {
    const v = body.score_manual;
    if (v !== null && !(Number.isInteger(v) && v >= 0 && v <= 100)) return NextResponse.json({ error: 'La puntuación va de 0 a 100' }, { status: 400 });
    updates.score_manual = v;
  }

  const { data, error } = await supabaseAdmin.from('leads').update(updates).eq('id', id).eq('owner_id', auth.ownerId).select('*').maybeSingle();
  if (error) {
    console.error('Lead update error:', error);
    return NextResponse.json({ error: 'No se pudo guardar' }, { status: 500 });
  }
  if (!data) return NextResponse.json({ error: 'No encontrada' }, { status: 404 });
  if (body.status !== undefined) await audit(req, auth, 'lead_updated');
  if (body.score_manual !== undefined) await audit(req, auth, 'lead_scored', body.score_manual === null ? 'automática' : `${body.score_manual}/100`);
  return NextResponse.json({ lead: data });
}

// DELETE /api/leads/[id]
export async function DELETE(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if (!isValidUUID(id)) return NextResponse.json({ error: 'Solicitud no válida' }, { status: 400 });
  const auth = await agencyUser(req, { write: true });
  if ('error' in auth) return auth.error;

  const { data, error } = await supabaseAdmin.from('leads').delete().eq('id', id).eq('owner_id', auth.ownerId).select('id');
  if (error) {
    console.error('Lead delete error:', error);
    return NextResponse.json({ error: 'No se pudo eliminar' }, { status: 500 });
  }
  if (!data?.length) return NextResponse.json({ error: 'No encontrada' }, { status: 404 });
  await audit(req, auth, 'lead_deleted');
  return NextResponse.json({ success: true });
}
