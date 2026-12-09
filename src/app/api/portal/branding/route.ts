/**
 * GET /api/portal/branding
 *
 * Logo y nombre de la agencia para el panel (necesita sesión). Una instalación sirve a una sola agencia,
 * así que es la marca del dueño del sitio, la misma que ve la web pública.
 */
import { NextRequest, NextResponse } from 'next/server';
import { supabaseAdmin } from '@/lib/supabaseAdmin';
import { getSiteOwnerId } from '@/lib/agencyAccess';

export async function GET(req: NextRequest) {
  try {
    const token = req.headers.get('authorization')?.replace('Bearer ', '');
    if (!token) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

    const { data: { user }, error: authError } = await supabaseAdmin.auth.getUser(token);
    if (authError || !user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

    const ownerId = await getSiteOwnerId(supabaseAdmin);
    if (!ownerId) return NextResponse.json({ agency_logo_url: null, business_name: null });

    const { data } = await supabaseAdmin
      .from('profiles')
      .select('agency_logo_url, business_name')
      .eq('id', ownerId)
      .maybeSingle();

    return NextResponse.json({
      agency_logo_url: data?.agency_logo_url ?? null,
      business_name: data?.business_name ?? null,
    });
  } catch (err) {
    console.error('[portal/branding]', err);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}
