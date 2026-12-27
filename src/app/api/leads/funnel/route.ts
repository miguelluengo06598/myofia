import { NextRequest, NextResponse } from 'next/server';
import { agencyUser } from '@/lib/routeAuth';
import { supabaseAdmin } from '@/lib/supabaseAdmin';
import { summarizeFunnel, type FunnelRow } from '@/lib/analisis/funnel';

// GET /api/leads/funnel?days=30 → embudo de /analisis
export async function GET(req: NextRequest) {
  const auth = await agencyUser(req);
  if ('error' in auth) return auth.error;
  const days = [7, 30, 90].includes(Number(req.nextUrl.searchParams.get('days'))) ? Number(req.nextUrl.searchParams.get('days')) : 30;
  const since = new Date(Date.now() - (days - 1) * 86400_000).toISOString().slice(0, 10);

  // Supabase devuelve como mucho 1000 filas por consulta
  const rows: FunnelRow[] = [];
  for (let from = 0; from < 20_000; from += 1000) {
    const { data, error } = await supabaseAdmin
      .from('funnel_daily').select('event, step, campaign, hits, ms_total').gte('day', since)
      .order('day').order('event').order('step').order('campaign').range(from, from + 999);
    if (error) {
      console.error('Embudo:', error.message);
      return NextResponse.json({ error: 'No se pudo cargar el embudo. ¿Está aplicada la migración de /analisis?' }, { status: 503 });
    }
    rows.push(...(data as FunnelRow[]));
    if (data.length < 1000) break;
  }
  const visits: Record<string, number> = {};
  for (const r of rows) if (r.event === 'landing_view') visits[r.campaign] = (visits[r.campaign] || 0) + Number(r.hits);
  return NextResponse.json({ days, since, summary: summarizeFunnel(rows), visits });
}
