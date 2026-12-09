import { NextRequest, NextResponse } from 'next/server';
import { supabaseAdmin } from '@/lib/supabaseAdmin';
import { agencyUser } from '@/lib/routeAuth';
import { checkRateLimit } from '@/lib/validation';
import { missingTable } from '@/lib/videoServer';
import { validateVideoInput } from '@/lib/videos';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

// GET /api/videos → todos los vídeos de la agencia
export async function GET(req: NextRequest) {
  const auth = await agencyUser(req);
  if ('error' in auth) return auth.error;
  const { data, error } = await supabaseAdmin.from('video_requests').select('*').eq('owner_id', auth.ownerId).order('created_at', { ascending: false }).limit(500);
  if (missingTable(error)) return NextResponse.json({ setup: true });
  if (error) return NextResponse.json({ error: 'No se pudieron cargar los vídeos' }, { status: 500 });
  return NextResponse.json({ requests: data || [] });
}

// POST /api/videos { customerName, customerEmail?, avatarId?, scriptNotes, product?, tone?, cta?, driveUrl?, dueDate? }
export async function POST(req: NextRequest) {
  const auth = await agencyUser(req, { write: true });
  if ('error' in auth) return auth.error;
  if (!checkRateLimit(`video-create:${auth.userId}`, 60, 60 * 60 * 1000).allowed) {
    return NextResponse.json({ error: 'Demasiados vídeos seguidos. Espera un poco.' }, { status: 429 });
  }
  const parsed = validateVideoInput(await req.json().catch(() => ({})));
  if ('error' in parsed) return NextResponse.json({ error: parsed.error }, { status: 400 });
  const v = parsed.value;

  let avatar: { name: string; image_url: string | null } | null = null;
  if (v.avatarId) {
    const { data } = await supabaseAdmin.from('avatars').select('name, image_url').eq('id', v.avatarId).eq('owner_id', auth.ownerId).maybeSingle();
    if (!data) return NextResponse.json({ error: 'Ese avatar ya no existe.' }, { status: 400 });
    avatar = data;
  }

  const { data, error } = await supabaseAdmin
    .from('video_requests')
    .insert({
      owner_id: auth.ownerId,
      customer_name: v.customerName,
      customer_email: v.customerEmail || null,
      avatar_id: v.avatarId,
      avatar_name: avatar?.name || '',
      avatar_image_url: avatar?.image_url || null,
      script_notes: v.scriptNotes,
      est_seconds: parsed.seconds,
      product: v.product || null,
      tone: v.tone || null,
      cta: v.cta || null,
      drive_url: v.driveUrl || null,
      due_date: v.dueDate,
    })
    .select('*')
    .single();
  if (missingTable(error)) return NextResponse.json({ error: 'Falta crear las tablas', setup: true }, { status: 409 });
  if (error || !data) return NextResponse.json({ error: 'No se pudo crear el vídeo' }, { status: 500 });
  return NextResponse.json({ request: data });
}
