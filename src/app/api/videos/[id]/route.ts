import { NextRequest, NextResponse } from 'next/server';
import { supabaseAdmin } from '@/lib/supabaseAdmin';
import { agencyUser } from '@/lib/routeAuth';
import { audit } from '@/lib/audit';
import { isValidUUID } from '@/lib/validation';
import { ALL_STATUSES, safeUrl, type VideoStatus } from '@/lib/videos';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

const clean = (v: unknown, max: number) => (typeof v === 'string' ? v.replace(/\u0000/g, '').trim().slice(0, max) : '');

// PATCH /api/videos/[id]  { status?, script_text?, delivery_url?, admin_notes?, client_feedback?, due_date? }
export async function PATCH(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if (!isValidUUID(id)) return NextResponse.json({ error: 'Invalid ID' }, { status: 400 });
  const auth = await agencyUser(req, { write: true });
  if ('error' in auth) return auth.error;

  const { data: current } = await supabaseAdmin.from('video_requests').select('*').eq('id', id).eq('owner_id', auth.ownerId).maybeSingle();
  if (!current) return NextResponse.json({ error: 'No encontrado' }, { status: 404 });

  const body = await req.json().catch(() => ({}));
  const update: Record<string, unknown> = { updated_at: new Date().toISOString() };

  if (body.script_text !== undefined) update.script_text = clean(body.script_text, 6000) || null;
  if (body.admin_notes !== undefined) update.admin_notes = clean(body.admin_notes, 4000) || null;
  if (body.client_feedback !== undefined) update.client_feedback = clean(body.client_feedback, 4000) || null;
  if (body.due_date !== undefined) {
    const d = clean(body.due_date, 10);
    update.due_date = /^\d{4}-\d{2}-\d{2}$/.test(d) ? d : null;
  }
  if (body.delivery_url !== undefined) {
    const url = safeUrl(body.delivery_url);
    if (clean(body.delivery_url, 500) && !url) return NextResponse.json({ error: 'El enlace del vídeo no es válido.' }, { status: 400 });
    update.delivery_url = url || null;
  }

  if (body.status !== undefined) {
    if (!ALL_STATUSES.includes(body.status)) return NextResponse.json({ error: 'Estado no válido' }, { status: 400 });
    const next = body.status as VideoStatus;
    const delivery = (update.delivery_url as string | null | undefined) ?? current.delivery_url;
    if (next === 'delivered' && !delivery) return NextResponse.json({ error: 'Pega el enlace del vídeo terminado antes de marcarlo entregado.' }, { status: 400 });
    update.status = next;
  }

  const { data: updated, error } = await supabaseAdmin.from('video_requests').update(update).eq('id', id).eq('owner_id', auth.ownerId).select('*').single();
  if (error || !updated) return NextResponse.json({ error: 'No se pudo guardar' }, { status: 500 });
  return NextResponse.json({ request: updated });
}

// DELETE /api/videos/[id]
export async function DELETE(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if (!isValidUUID(id)) return NextResponse.json({ error: 'Invalid ID' }, { status: 400 });
  const auth = await agencyUser(req, { write: true });
  if ('error' in auth) return auth.error;
  const { error } = await supabaseAdmin.from('video_requests').delete().eq('id', id).eq('owner_id', auth.ownerId);
  if (error) return NextResponse.json({ error: 'No se pudo eliminar' }, { status: 500 });
  await audit(req, auth, 'video_deleted');
  return NextResponse.json({ ok: true });
}
