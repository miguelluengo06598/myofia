import { NextRequest, NextResponse } from 'next/server';
import { agencyUser } from '@/lib/routeAuth';
import { audit } from '@/lib/audit';
import { supabaseAdmin } from '@/lib/supabaseAdmin';
import { nanoToUsd } from '@/lib/demo/pricing';
import { demoEnv, spending } from '@/lib/demo/server';

async function state() {
  const env = demoEnv();
  const { data, error } = await supabaseAdmin.from('demo_settings').select('enabled').eq('id', true).maybeSingle();
  if (error || !data) throw new Error(error?.message || 'falta la fila de demo_settings');
  const s = await spending();
  return {
    enabled: data.enabled as boolean, ready: env.ready, model: env.model, calls: s.calls,
    day: { spent: nanoToUsd(s.day), limit: nanoToUsd(env.daily) }, month: { spent: nanoToUsd(s.month), limit: nanoToUsd(env.monthly) },
  };
}

const failed = (e: unknown) => {
  console.error('Demo IA:', (e as Error).message);
  return NextResponse.json({ error: 'No se pudo cargar. ¿Está aplicada la migración 2026-12-28-demo-ia.sql?' }, { status: 503 });
};

// GET /api/leads/demo → interruptor y gasto del asistente de prueba
export async function GET(req: NextRequest) {
  const auth = await agencyUser(req);
  if ('error' in auth) return auth.error;
  try { return NextResponse.json(await state()); } catch (e) { return failed(e); }
}

// PUT /api/leads/demo { enabled } → enciende o apaga las llamadas a Claude. Vale desde el siguiente mensaje.
export async function PUT(req: NextRequest) {
  const auth = await agencyUser(req, { write: true });
  if ('error' in auth) return auth.error;
  const body = await req.json().catch(() => null);
  if (typeof body?.enabled !== 'boolean') return NextResponse.json({ error: 'Datos no válidos' }, { status: 400 });
  try {
    const { error } = await supabaseAdmin.from('demo_settings').update({ enabled: body.enabled, updated_at: new Date().toISOString() }).eq('id', true);
    if (error) throw new Error(error.message);
    await audit(req, auth, body.enabled ? 'demo_on' : 'demo_off');
    return NextResponse.json(await state());
  } catch (e) { return failed(e); }
}
